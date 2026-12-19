'use strict';
// 原画按四格留白拆分。双股绢风沿曲线运行，花瓣的转轴在瓣根，整花的转轴在花蕊。
const sakuraDance = Object.assign(new Image(), { src: 'assets/sakura-dance.webp' });
const sakuraCells = {
  silk: [32, 0, 580, 620, 0.29, 0.5],
  veil: [770, 28, 424, 536, 0.2, 0.5],
  petal: [59, 632, 498, 596, 0.429, 0.974],
  flower: [631, 632, 618, 580, 0.491, 0.541],
};
/**
 * @param {CanvasRenderingContext2D} c 镜头画笔 @param {string} name 原画格
 * @param {number} x,y 旋转中心 @param {number} size 高度，等比保留笔触
 * @param {number} angle 弧度 @param {number} opacity 透明度 @param {number} side 左右镜像
 * @returns {void} 仅改变绕心旋转、大小和透明度。
 */
function sakuraInk(c, name, x, y, size, angle, opacity = 1, side = 1) {
  if (!sakuraDance.naturalWidth || size < 0.4 || opacity <= 0) return;
  const [sx, sy, w, h, u, v] = sakuraCells[name];
  c.save();
  c.globalAlpha *= clamp01(opacity);
  c.translate(x, y);
  c.rotate(angle);
  c.scale((side * size) / h, size / h);
  c.drawImage(sakuraDance, sx, sy, w, h, -w * u, -h * v, w, h);
  c.restore();
}

/**
 * @param {number} open 开度，1 时直接显示整扇
 * @returns {Function|undefined} 按扇钉旋转两侧的扇骨，折叠时相邻扇叶重合。指节仍叠在钉上。
 */
function sakuraFold(open) {
  if (open >= 0.999) return;
  return (c, atlas, frame, region) => {
    const { x, y, w, h } = frame;
    const { width, height } = region;
    const half = 1.25 / 11;
    // 从外到内合拢，正中一叶始终朝向武器轴。给裁剪边一小段交叠，消除像素缝。
    for (let j = 5; j >= 0; j--) {
      for (const side of j ? [-1, 1] : [1]) {
        const a = side * 2 * j * half;
        c.save();
        c.rotate(a * open);
        c.beginPath();
        c.moveTo(0, 0);
        const rim = j === 5 ? 0.48 : half + 0.012;
        c.arc(
          0,
          0,
          width,
          -Math.PI / 2 - (side < 0 ? rim : half + 0.012),
          -Math.PI / 2 + (side > 0 ? rim : half + 0.012),
        );
        c.closePath();
        c.clip();
        c.rotate(-a);
        c.drawImage(atlas, x, y, w, h, region.x - width / 2, -region.y - height / 2, width, height);
        c.restore();
      }
    }
  };
}

// 花瓣的缺口、背面暗红切面与迎光边界分开。翻滚经过侧面时仅剩一笔金白。
const sakuraPetalFace = new Path2D(
  'M-1 0Q-.4 -.8 .66 -.59Q1 -.53 1 -.23L.68 -.04Q1.2 .02 .82 .32Q.26 .86 -1 0Z',
);
const sakuraPetalShade = new Path2D('M-1 0Q-.14 .17 .68 -.04Q1.2 .02 .82 .32Q.26 .86 -1 0Z');
const sakuraPetalLight = new Path2D('M-.9 -.05Q-.22 -.86 .85 -.43Q.28 -.59 -.9 -.05Z');
/**
 * @param {CanvasRenderingContext2D} c 画布 @param {number} x,y 位置
 * @param {number} r 半长 @param {number} angle 顺时针弧度 @param {number} roll 翻面相位
 * @param {number} opacity 浓度 @returns {void} 只绘单瓣，逆风翻面时交替露出深色背面。
 */
function sakuraPetal(c, x, y, r, angle, roll, opacity = 1) {
  if (opacity <= 0 || r <= 0) return;
  const { red, wine, paper, gold } = pigment;
  const depth = Math.cos(roll);
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(r, r * (depth < 0 ? -1 : 1) * (0.12 + 0.88 * Math.abs(depth)));
  c.globalAlpha *= clamp01(opacity);
  c.fillStyle = depth > 0 ? paper : red;
  c.fill(sakuraPetalFace);
  c.fillStyle = depth > 0 ? red + '77' : paper + '60';
  c.fill(sakuraPetalFace);
  c.fillStyle = depth > 0 ? red : wine;
  c.fill(sakuraPetalShade);
  c.fillStyle = depth > 0 ? paper : gold;
  c.fill(sakuraPetalLight);
  c.restore();
}

/**
 * @param {object} stage 实战画笔 @param {number} x,y 光心 @param {number} size 主锋长
 * @param {number} theta 主锋弧度 @param {number} opacity 浓度 @returns {void} 扇钉和水面共用的十字反光。
 */
function sakuraGleam({ c, stroke }, x, y, size, theta, opacity) {
  if (size < 0.5 || opacity <= 0) return;
  c.save();
  c.translate(x, y);
  c.rotate(theta);
  c.globalAlpha *= clamp01(opacity);
  for (const w of [size, size * 0.42]) {
    stroke(
      [
        [-w, 0],
        [0, 0],
        [w, 0],
      ],
      0,
      1,
      1 + size * 0.105,
      pigment.gold,
    );
    c.rotate(Math.PI / 2);
  }
  c.restore();
}

/**
 * @param {object} stage 画笔与实秒 @param {Function} joint 含缩放的骨骼取点函数
 * @returns {void} 逐瓣打开掌心的樱花。用花骨的中心和边缘恢复画面大小，回拖时也跟手。
 */
function sakuraOffering(stage, joint) {
  const { c, elapsed: t, quiet } = stage;
  const [x, y] = joint('blossom');
  const [u, v] = joint('blossom', boards[1].strike.blossom[3] / 2, 0);
  const r = Math.hypot(u - x, v - y);
  const spin = quiet ? 0 : Math.atan2(v - y, u - x);
  const open = easePhase(t, 0.71, 1.25);
  const leave = easePhase(t, 1.8, 1.93);
  const alpha = easePhase(t, 0.7, 0.87) * (1 - leave);
  for (let i = 0; i < 5; i++) {
    const a = spin + i * Math.PI * 0.4;
    const size = quiet ? r : r * (0.47 + 0.53 * easePhase(open, i * 0.08, 0.68 + i * 0.08));
    const drift = quiet ? 0 : leave * r;
    sakuraInk(c, 'petal', x + drift * Math.sin(a), y - drift * Math.cos(a), size, a, alpha);
  }
  sakuraInk(c, 'flower', x, y, r * 0.93, spin, alpha);
  if (quiet) return;
  sakuraGleam(stage, x, y, r * (0.55 + leave), spin, alpha);
  // 花粉顺着升起的花冠散开，留出掌指下方的空隙。
  for (let i = 0; i < 9; i++) {
    const p = (t * 1.65 + i / 9) % 1;
    const a = i * 2.7 + p * 0.8;
    const d = r * (0.78 + p * 0.9);
    sakuraGleam(stage, x + d * Math.cos(a), y + d * Math.sin(a) - p * 13,
      2 + (i % 3) * 1.6, a, alpha * Math.sin(Math.PI * p));
  }
}

/**
 * @param {object} stage 场景画笔与实秒 @param {Function} tipAt 以实秒取扇面外沿位置
 * @returns {void} 从背后绕过足尖再扬起，取中间时刻的扇尖反求控制点，避免弦线横切腰身。
 */
function sakuraSweep({ c, stroke, elapsed: t }, tipAt) {
  const start = tipAt(1.54), end = tipAt(Math.min(t, 1.81));
  const strength = easePhase(t, 1.54, 1.77);
  const tail = easePhase(t, 1.78, 1.98);
  const alpha = strength * (1 - tail);
  const mid = tipAt((1.54 + Math.min(t, 1.81)) / 2);
  const bend = mid.map((v, i) => 2 * v - 0.5 * (start[i] + end[i]));
  const path = [start, bend, end];
  stroke(path, tail, 1, 18, pigment.jade, alpha);
  stroke([[start[0] + 12, start[1] - 7], [bend[0] + 16, bend[1] - 7], end], tail, 1, 4, pigment.gold, alpha);
  for (let i = 0; i < 14; i++) {
    const u = (i + 0.5) / 14;
    const [x, y] = sakuraPath(path, u);
    const theta = i * 9.7 + (t - 1.54) * 6;
    const dx = 26 * Math.sin(theta) + 50 * tail;
    const dy = 18 * Math.cos(i * 4.1) + tail * (i * 4 - 31);
    sakuraPetal(c, x + dx, y + dy, 3 + i % 5, u + 0.4, theta, alpha);
  }
}
