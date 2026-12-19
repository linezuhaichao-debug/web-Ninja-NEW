'use strict';
/**
 * 火弧起点固定在刀镡。沿两段三次曲线的法线取样，火舌分层向刃尾流动。
 * @param {CanvasRenderingContext2D} c 人物局部坐标系
 * @param {object} pose 当前空中骨架世界变换
 * @param {number} t 演出秒数
 * @param {boolean} reduced 固定火纹，保留刀尖轨迹
 * @returns {void}
 */
function lotusFire(c, pose, t, reduced) {
  const { wine, red, amber, gold, paper } = pigment;
  const a = pose.edge;
  const reach = easePhase(t, 0.44, 0.97),
    cut = easePhase(t, 1.21, 1.51);
  const fade = easePhase(t, 0.38, 0.61) - easePhase(t, 1.46, 1.78);
  if (fade <= 0) return;
  const time = reduced ? 1 : t;
  const x = a.x + a.c * 10,
    y = a.y + a.s * 10;
  const crest = x + 52 - cut * 11,
    bend = y + 36 + a.s * 21;
  // 第一段贴着刀身走，卷向外侧。第二段沿脚下掠过，留下能看到后蹬腿的负空间。
  const upper = [x, y, x + a.c * 31, y + a.s * 29 - 10, crest + 5, bend - 35, crest, bend];
  const lower = [crest, bend, crest - 6, bend + 49, -6 + 35 * cut, -19 + 27 * cut, -55, -24 + 20 * cut];
  const samples = [];
  for (let i = 0; i <= 120; i++) {
    const [x0, y0, x1, y1, x2, y2, x3, y3] = i < 48 ? upper : lower;
    const u = i < 48 ? i / 48 : (i - 48) / 72,
      v = 1 - u;
    const dx = (x1 - x0) * v * v + 2 * (x2 - x1) * u * v + (x3 - x2) * u * u;
    const dy = (y1 - y0) * v * v + 2 * (y2 - y1) * u * v + (y3 - y2) * u * u;
    const len = Math.max(0.01, Math.hypot(dx, dy));
    samples.push([
      x0 * v * v * v + 3 * x1 * v * v * u + 3 * x2 * u * u * v + x3 * u * u * u,
      y0 * v * v * v + 3 * y1 * v * v * u + 3 * y2 * u * u * v + y3 * u * u * u,
      dy / len,
      -dx / len,
    ]);
  }
  const end = 0.22 + 0.78 * reach;
  /**
   * @param {string} color 色板色值 @param {number} from 起点 @param {number} to 终点
   * @param {number} offset 法线偏移 @param {number} width 半宽 @param {number} hook 尾部卷曲
   * @returns {void} 首尾收尖的焰片，内外弧共享切线。
   */
  function tongue(color, from, to, offset, width, hook) {
    const stop = Math.min(end, to);
    if (stop <= from) return;
    c.beginPath();
    for (const side of [1, -1]) {
      const n = Math.max(9, Math.ceil(120 * (stop - from)));
      for (let j = 0; j <= n; j++) {
        const u = side > 0 ? j / n : 1 - j / n;
        const k = (from + u * (stop - from)) * 120;
        const index = Math.min(119, Math.floor(k)),
          f = k - index;
        const a = samples[index],
          b = samples[index + 1];
        const arch = Math.sin(Math.PI * u);
        const flame = Math.sin(0.28 * k - 18 * time) + 0.42 * Math.sin(0.66 * k - 27 * time);
        const d =
          offset + hook * (u ** 3 - 0.3 * arch) + arch * width * (0.24 * flame + side * (1.25 - 0.65 * u));
        c.lineTo(a[0] + f * (b[0] - a[0]) + a[2] * d, a[1] + f * (b[1] - a[1]) + a[3] * d);
      }
    }
    c.fillStyle = color;
    c.fill();
  }
  c.save();
  c.globalAlpha *= fade;
  tongue(wine, 0, 0.99, 0, 12, 2);
  tongue(red, 0, 1, 0.6, 11.5, 3);
  // 游离火苗的前端先长出，经过转弯后分叉、缩短并熄灭。
  for (let i = 0; i < 19; i++) {
    const u = (i * 0.618 + time * 0.46) % 1;
    const b = i % 3 ? 1 : -1,
      h = Math.sin(Math.PI * u);
    const d = (7 + (i % 4) * 2.9) * b * h;
    const span = (0.09 + 0.014 * (i % 5)) * h;
    tongue(red, u, u + span, d, 4.2 * h, b * (5 + (i % 6)));
    tongue(i % 3 ? amber : gold, u + 0.01, u + span * 0.83, d, 2 * h, b * 3);
  }
  tongue(amber, 0, 0.94, 1, 8.6, 0);
  tongue(gold, 0.012, 0.96, -1, 6.6, -3);
  for (let i = 0; i < 7; i++) {
    const u = (0.137 * i + time * 0.67) % 0.88;
    const b = i % 2 ? 1 : -1;
    tongue(i % 3 ? gold : paper, u, u + 0.15, b * 4, 3.5, b * 8);
  }
  tongue(paper, 0, 0.89, -1.3, 3.1, -1);
  tongue(paper, 0.46, 0.95, 2.5, 1.7, 2.2);
  c.restore();
}

/**
 * 在刀刃劈开画面的一刻由内向外翻开七片莲焰，尖端先行，暗部随即收束。
 * @param {CanvasRenderingContext2D} c 已对准命中点的画布
 * @param {number} t 从命中开始的秒数 @param {boolean} reduced 减少膨胀范围
 * @returns {void}
 */
function lotusBloom(c, t, reduced) {
  if (t < -0.025 || t > 0.53) return;
  const { wine, red, amber, gold, paper } = pigment;
  const wave = easePhase(t, -0.025, 0.19);
  const fall = easePhase(t, 0.19, 0.52);
  c.save();
  c.globalAlpha *= (1 - fall) * (reduced ? 0.62 : 1);
  for (let j = -3; j <= 3; j++) {
    c.save();
    c.rotate(j * (0.25 + 0.21 * wave + 0.09 * fall) + 0.22);
    const r = (0.5 + wave - 0.42 * fall) * (1 - 0.12 * Math.abs(j));
    c.scale(r, r);
    c.translate(0, -13 * fall);
    for (const [i, color] of [wine, red, amber, gold, paper].entries()) {
      c.scale(0.81, 0.91);
      c.fillStyle = color;
      c.beginPath();
      c.moveTo(0, 6);
      c.bezierCurveTo(-54, -55, 0, -85, -17, -148);
      c.quadraticCurveTo(16, -111, 13, -80);
      c.lineTo(23, -99);
      c.bezierCurveTo(31, -64, 30, -34, 0, 6);
      c.fill();
      if (i === 1) c.translate(-2, 0);
    }
    c.restore();
  }
  c.restore();
}
