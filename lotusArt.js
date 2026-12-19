'use strict';
// 原画、提示词及图集坐标均对应 design/moonrise/lotus-ink.png。末行四瓣独立翻飞。
const lotusMoon = Object.assign(new Image(), { src: 'assets/lotus-moon.webp' });
// 斩痕和金火星继续使用原图集下方两格。上撩的卷焰由 lotusCrescent.js 分层绘制。
const lotusEdge = awakeningSheet('assets/lotus-edge.webp', {
  cut: [0, 1010, 1024, 200],
  flash: [0, 1238, 1024, 298],
});
const lotusInk = awakeningSheet('assets/lotus-ink.webp', {
  bloom: [0, 0, 1024, 718],
  flame: [0, 719, 1024, 266],
  brush: [0, 986, 1024, 272],
  petal0: [0, 1259, 280, 277],
  petal1: [280, 1259, 214, 277],
  petal2: [494, 1259, 265, 277],
  petal3: [759, 1259, 265, 277],
});

/**
 * 花瓣顺着风向自旋。用投影宽度切换正背面，翻面时短暂地只看见一条亮边。
 * @param {CanvasRenderingContext2D} c 画布 @param {number} i 花瓣编号
 * @param {number} x 横坐标 @param {number} y 纵坐标 @param {number} d 尺寸
 * @param {number} turn 翻转相位 @param {number} angle 行进方向 @param {number} alpha 可见度
 * @returns {void}
 */
function lotusPetal(c, i, x, y, d, turn, angle, alpha) {
  if (alpha <= 0) return;
  c.save();
  c.translate(x, y);
  c.rotate(angle + 0.57 * Math.sin(turn * 0.64));
  c.scale(1, Math.cos(turn));
  lotusInk.draw(c, 'petal' + (i % 4), 0, 0, d, d, 0.78, alpha);
  c.restore();
}

/**
 * 以同一火心发散。外层花瓣在人物背后升起，近景大瓣越过镜头，偏航和下坠分别计算。
 * @param {CanvasRenderingContext2D} c 已移到火心的画布
 * @param {number} age 莲瓣运动的局部秒数 @param {boolean} front 前景层
 * @returns {void}
 */
function lotusScatter(c, age, front) {
  const count = front ? 11 : 27;
  for (let i = 0; i < count; i++) {
    const id = i + (front ? 31 : 0);
    const delay = 0.023 + ((id * 0.0671) % 0.165);
    const t = age - delay;
    if (t <= 0) continue;
    const a = -3.44 + ((id * 2.39996) % 4.05);
    // 命中时沿刀痕飞溅，保留定格时的构图。解冻后各瓣从各自停下的位置分散。
    const launch = Math.min(t, Math.max(0, lotusStop.peak - delay));
    const radius = (front ? 335 : 211) * (0.44 + ((id * 0.763) % 0.77)) * (1 - Math.exp(-6 * launch));
    // 近景和远景有各自的射程。沿半径冲出后减速，让侧风和重力接手。
    const range = (front ? 245 : 189) * (0.63 + 0.53 * ((id * 0.75488) % 1));
    const reach = radius + (range - radius) * (1 - Math.exp(-8 * (t - launch)));
    const sway = easePhase(t, 0.12, 0.46) * Math.sin(id * 2.4 + 8 * t);
    const turn = id * 6.92 + t * (7 + (id % 12));
    const x = reach * Math.cos(a) - 57 * t + (front ? 19 : 11) * sway;
    const y = reach * Math.sin(a) + 185 * t * t - 18 * t;
    const d =
      (front ? 17 + (id % 6) * 4 : 6 + (id % 9)) * easePhase(t, 0, 0.075) * (front ? 0.65 + t * 2 : 1);
    const out = 1 - easePhase(age, 0.47 + delay * 0.55, 0.685);
    lotusPetal(c, id, x, y, d, turn, a + 0.65 * t, out);
  }
}

/**
 * 金火屑沿惯性向外喷射，空气阻力令亮线缩短成零星残火。绝对时间保证停帧和回拖一致。
 * @param {CanvasRenderingContext2D} c 原点为发射点 @param {number} age 命中后秒数
 * @returns {void}
 */
function lotusSparks(c, age) {
  const { gold, red, paper } = pigment;
  for (let i = 0; i < 64; i++) {
    const t = age - ((i * 0.0323) % 0.09);
    if (t <= 0.015) continue;
    const phase = i * 2.39996;
    const speed = 0.3 + ((i * 0.273) % 0.91);
    const decay = Math.exp(-10 * t);
    const r = (1 - decay) * 196 * speed;
    const x = Math.cos(phase) * r - 24 * t,
      y = Math.sin(phase) * r * 0.77 + 159 * t * t;
    const len = 1.2 + 31 * speed * decay;
    c.save();
    c.globalAlpha *= 1 - easePhase(t, 0.04, 0.17 + 0.29 * speed);
    c.translate(x, y);
    c.rotate(phase + t * t * 5);
    c.fillStyle = i % 3 === 0 ? red : i % 2 ? gold : paper;
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(-len * 0.17, -1.4 * speed);
    c.lineTo(-len, 0);
    c.lineTo(-len * 0.24, 0.7 * speed);
    c.fill();
    c.restore();
  }
}

// 仅缓存一张遮罩和一张合成画布。预计算墨迹扩散与燃尽先后，每帧按时钟揭开当前区域。
let lotusMask;

/**
 * 绽开从火心到瓣尖，燃尽则由下向上，沿风向卷断。只在第一次演出时生成两张时间表。
 * @returns {Function} 输入开合进度，返回当前画幅。内部画布可复用，不依赖上一帧。
 */
function lotusBurnMask() {
  const w = 192,
    h = 134;
  const mask = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const sheet = Object.assign(document.createElement('canvas'), { width: w * 4, height: h * 4 });
  const m = mask.getContext('2d'),
    c = sheet.getContext('2d');
  const pixels = m.createImageData(w, h);
  const start = new Float32Array(w * h),
    end = new Float32Array(w * h);
  for (let i = 0; i < start.length; i++) {
    const x = (2 * (i % w)) / w - 1,
      y = Math.floor(i / w) / h;
    const grain = 0.044 * Math.sin(48 * x - 55 * y) + 0.019 * Math.sin(105 * y + 92 * x);
    const curl = 0.115 * Math.sin(21 * x + 9 * Math.sin(y * 6)) + 0.06 * Math.sin(31 * y - 9 * x) + grain;
    start[i] = Math.hypot(0.78 * x, 1.14 * (y - 0.67)) + 0.72 * curl;
    end[i] = 0.81 - 0.69 * y + curl + 0.1 * Math.cos(x * 9);
  }
  return (open, out) => {
    for (let i = 0; i < start.length; i++) {
      const reveal = open * 1.55 - 0.18 - start[i];
      const ash = end[i] - out * 1.46 + 0.28;
      pixels.data[4 * i + 3] = Math.min(reveal, ash) * 2580;
    }
    m.putImageData(pixels, 0, 0);
    c.clearRect(0, 0, sheet.width, sheet.height);
    lotusInk.draw(c, 'bloom', sheet.width / 2, sheet.height / 2, sheet.width, sheet.height);
    c.save();
    c.globalCompositeOperation = 'destination-in';
    c.drawImage(mask, 0, 0, sheet.width, sheet.height);
    c.restore();
    return sheet;
  };
}

/**
 * @param {CanvasRenderingContext2D} c 已移动到莲花根部的画布
 * @param {number} petalAge 花冠和飞瓣共用的展开时间，单位秒
 * @param {number} age 战场特效的局部秒数，保持火莲燃尽与背景恢复同步
 * @param {boolean} reduced 减少动态时只做淡入淡出 @returns {void}
 */
function lotusBloom(c, petalAge, age, reduced) {
  // 火心先喷出飞瓣，外层大瓣稍后跟上，让从中心到瓣尖的展开过程可见。
  const open = easePhase(age + 0.6 * (petalAge - age), 0.025, 0.229);
  const out = easePhase(age, 0.228, 0.586);
  if (!open || out >= 1) return;
  if (reduced) {
    lotusInk.draw(c, 'bloom', 0, -60, 366, 246, -0.08, 0.67 * open * (1 - out));
    return;
  }
  lotusMask ??= lotusBurnMask();
  c.save();
  c.globalAlpha *= 1 - 0.52 * out;
  c.translate(-17 * out, -60 - 39 * out);
  c.rotate(-0.08 - 0.083 * out);
  c.drawImage(lotusMask(open, out), -183, -123, 366, 246);
  c.restore();
}
