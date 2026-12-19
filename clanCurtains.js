'use strict';
// 开场前景按各自的负形透出角色，所有点位以画面中线为纵坐标原点。
/**
 * @param {object} stage 画笔 @param {object} shot 展开进度 @param {Function} mask 负形描线
 * @returns {void} 雪樱从扇心向两侧展扇。折扇外沿先展开，扇轴随后下沉到画外。
 */
function petalFan(stage, shot, mask) {
  const { c, h, stamp, stroke } = stage,
    { phase, release, time } = shot;
  const { jade, gold, ink, paper } = pigment;
  const spread = 0.02 + phase(0, 0.186) * 1.27 + 0.24 * release;
  const base = 119 + h * 0.77 * release,
    radius = base + 103 + h * 0.84 * release;
  const a = -1.64 - spread,
    b = -1.64 + spread;
  const path = new Path2D();
  path.moveTo(202, base);
  path.arc(202, base, radius, a, b);
  path.closePath();
  mask(path, jade, 6);
  for (let j = 0; j <= 10; j++) {
    const r = a + ((b - a) * j) / 10;
    c.save();
    c.translate(202, base);
    c.rotate(r);
    c.fillStyle = ink;
    c.fillRect(radius - 3, -5, 14, 10);
    c.fillStyle = gold;
    c.fillRect(radius - 4, -1, 13, 2);
    c.fillStyle = paper;
    c.fillRect(radius + 5, -2, 5, 4);
    c.restore();
  }
  c.strokeStyle = gold;
  c.lineWidth = 2;
  c.beginPath();
  c.arc(202, base, radius + 9, a, b);
  c.stroke();
  const d = phase(0.04, 0.27);
  for (const dir of [-1, 1]) {
    const from = 202 - dir * 219;
    stroke(
      [
        [from, base - 113],
        [202 - dir * 151, base + 19],
        [202, base - 6],
      ],
      0,
      d,
      12,
      jade,
    );
    for (let j = 0; j < 5; j++) {
      const u = (j * 0.208 + 0.45 * time) % 1;
      const w = 12 + (j % 3) * 11;
      stamp(
        'flower',
        202 + dir * (222 * u + release * 95),
        base - 132 * u * u + 16 * Math.sin(8 * u + dir),
        w,
        w,
        j + time * 3,
        d,
      );
    }
  }
  stamp('flower', 202, base - 12, 59, 59, 0.24 - time, d);
  // 上缘过花，几片近景花瓣顺着展扇的风向绕开眼睛。
  for (let j = 0; j < 14; j++) {
    const u = (0.674 * j + time * 0.57) % 1;
    const y = (j % 2 === 0 ? -1 : 1) * (144 + Math.sin(u * 6 + j) * 29 + release * 96);
    const r = 4 + (j % 4) * 2.6;
    c.save();
    c.translate(465 - 545 * u, y);
    c.rotate(j + time * 4);
    c.beginPath();
    c.moveTo(-r, 0);
    c.quadraticCurveTo(0, -r, r, -r * 0.21);
    c.lineTo(0.66 * r, -0.04 * r);
    c.lineTo(r, 0.17 * r);
    c.quadraticCurveTo(0, r, -r, 0);
    c.fillStyle = paper;
    c.fill();
    c.globalAlpha *= 0.49;
    c.fillStyle = pigment.red;
    c.fill();
    c.restore();
  }
}
/**
 * @param {object} stage 画笔 @param {object} shot 破裂进度 @param {Function} mask 裂口
 * @returns {void} 岩藏先崩开一道发亮的岩缝，顶板先动，底部的碎石晚一拍落下。
 */
function stoneSplit(stage, shot, mask) {
  const { c, h, stamp } = stage,
    { phase, release, time } = shot;
  const { gold, amber, night, paper } = pigment;
  const snap = phase(0.028, 0.124);
  const rattle = 5 * Math.sin(time * 81) * (snap - phase(0.13, 0.25));
  const path = new Path2D();
  const ledges = [];
  for (const side of [-1, 1]) {
    const gap = (7 + 92 * snap + rattle + release * h * 0.91) * side;
    const points = [
      [-22, -26],
      [68, -22],
      [93, -6],
      [124, -17],
      [204, 0],
      [241, 3],
      [226, 11],
      [306, 16],
      [346, 3],
      [422, 29],
    ].map(([x, y]) => [side > 0 ? 400 - x : x, gap + side * y * snap]);
    for (const [x, y] of points) path.lineTo(x, y);
    ledges.push(points);
  }
  path.closePath();
  mask(path, amber, 7);
  for (const [n, points] of ledges.entries()) {
    const side = n * 2 - 1;
    for (let j = 1; j < points.length; j++) {
      const [x, y] = points[j - 1],
        [u, v] = points[j];
      const d = 11 + ((j * 2) % 15);
      c.fillStyle = night;
      c.beginPath();
      c.moveTo(x, y + 4 * side);
      c.lineTo(u, v + 5 * side);
      c.lineTo(u - 24 * side, v + d * side);
      c.lineTo(x - 11 * side, y + side * (29 + j));
      c.fill();
      c.strokeStyle = j % 3 ? gold : paper;
      c.lineWidth = j % 3 ? 2 : 4;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(u, v);
      c.stroke();
    }
    for (let j = 0; j < 15; j++) {
      const u = (time - 0.067) * ((j % 3) + 1);
      const x = ((j * 73 + 23 + n * 25) % 415) + Math.sin(j) * u * 31;
      const y = side * (83 + ((j * 33) % 55) + u * 56 + release * h * 0.8) + u * u * 33;
      const d = j % 4 === 1 ? 19 : 6;
      stamp('spike', x, y, d, 1.66 * d, side * j + u * 3, snap);
    }
  }
}

/**
 * @param {object} stage 画笔 @param {object} shot 展翅进度 @param {Function} mask 蝶形轮廓
 * @returns {void} 夜蝶的眼睛留在左翼内侧，右翅透出藤月，蝶群掠过后揭开屋脊。
 */
function duskWings(stage, shot, mask) {
  const { c, stamp, hidden } = stage,
    { phase, release, time } = shot;
  const { violet } = pigment;
  const spread = 0.04 + 0.96 * phase(0.006, 0.163) - 0.092 * phase(0.25, 0.33);
  const wing = new Path2D();
  c.save();
  c.translate(218, 0);
  c.rotate(-0.112);
  const k = 1 + release * 3.4;
  c.scale(k * spread, k);
  wing.moveTo(0, -33);

  wing.bezierCurveTo(-68, -104, -169, -146, -228, -134);
  wing.bezierCurveTo(-211, -74, -200, -15, -149, 9);
  wing.bezierCurveTo(-188, 21, -165, 61, -134, 65);
  wing.bezierCurveTo(-153, 97, -108, 130, -130, 161);
  wing.bezierCurveTo(-48, 133, -24, 91, 0, 43);
  wing.bezierCurveTo(32, 88, 44, 117, 115, 143);
  wing.bezierCurveTo(91, 99, 148, 94, 129, 57);
  wing.bezierCurveTo(178, 57, 177, 16, 142, 9);
  wing.bezierCurveTo(187, -16, 196, -74, 214, -141);
  wing.bezierCurveTo(163, -149, 56, -83, 0, -33);
  wing.closePath();
  // 覆盖区域用屏幕空间计算，展翅初期极窄也不产生未遮住的竖边。
  const transform = c.getTransform();
  c.restore();
  const pane = new Path2D();
  pane.addPath(wing, c.getTransform().inverse().multiply(transform));
  mask(pane, violet, 4);
  if (hidden('butterfly')) return;
  for (let j = 0; j < 13; j++) {
    const s = j % 2 ? -1 : 1,
      d = 18 + ((j * 7) % 28);
    const r = 0.37 + ((j * 0.731 + time * 0.42) % 1) * 1.02;
    const x = 218 + s * (r * 211 + release * 74);
    const y = (j % 4 < 2 ? 1 : -1) * (76 + r * 92) + Math.sin(j * 7 + time * 8) * 14;
    stamp(
      'butterfly',
      x,
      y,
      d * (0.22 + 0.78 * Math.abs(Math.sin(j + time * 9))),
      d * 0.85,
      s * -0.4,
      phase(0.01, 0.12),
    );
  }
}
/**
 * @param {object} stage 画笔 @param {object} shot 雷击进度 @param {Function} mask 电痕
 * @returns {void} 雷牙的闪电由右上贯入，蓝白双线沿断面散开。尖角不扫过瞳孔。
 */
function chargeCut(stage, shot, mask) {
  const { h, stroke, stamp } = stage,
    { time, phase, release } = shot;
  const { sky, paper } = pigment;
  const snap = phase(0.005, 0.068);
  const cut = new Path2D();
  for (const side of [-1, 1]) {
    const gap = (6 + 67 * snap + h * 0.83 * release) * side;
    for (const [x, y] of [
      [-48, 89],
      [114, 20],
      [85, 51],
      [239, -8],
      [217, 10],
      [450, -92],
    ]) {
      cut.lineTo(side < 0 ? x : 400 - x, gap + (side < 0 ? y : -y));
    }
  }
  cut.closePath();
  mask(cut, sky, 8);
  for (const side of [-1, 1]) {
    const d = phase(0.036, 0.166);
    const gap = (9 + 72 * snap + h * 0.83 * release) * side;
    stamp('bolt', 198 + (time - 0.16) * 248 * side, gap, 50, 512, 1.25 + (side > 0 ? 0.056 : 0), snap);
    for (let j = 0; j < 13; j++) {
      const x = (j * 97 + 913 - time * 778) % 508,
        y = gap + side * (12 + j * 5) + (194 - x) * 0.335;
      stroke(
        [
          [x - 110, y + 41],
          [x - 63, y + 25],
          [x, y],
        ],
        0,
        1,
        (j % 4) + 1,
        j % 3 ? sky : paper,
        d,
      );
    }
  }
}
/**
 * @param {object} stage 画笔 @param {object} shot 旋镜进度 @param {Function} mask 镜内景
 * @returns {void} 空山由镜中现身，镂空原件只保留外框，推近后让位给山水中的大铜镜。
 */
function mirrorGate(stage, shot, mask) {
  const { c, stamp, h, hidden } = stage,
    { phase, time, release } = shot;
  const { gold } = pigment;
  const turn = phase(0.006, 0.236);
  const radius = 7 + 105 * turn + 0.72 * h * release;
  const path = new Path2D();
  path.arc(200, 0, radius, 0, 2 * Math.PI);
  mask(path, gold);
  if (hidden('mirror')) return;
  const rim = new Path2D(path);
  rim.rect(-260, -h, 920, 2 * h);
  c.save();
  c.clip(rim, 'evenodd');
  stamp('mirror', 200, 0, radius * 3.04, radius * 3.04, 0.54 * turn + release * 0.33, 1);
  c.restore();
  for (const dir of [-1, 1]) {
    stamp(
      'ray',
      200 + dir * (radius + 104 - 16 * time),
      dir * (54 + release * 108),
      179 * dir,
      48,
      -0.18,
      turn,
    );
    const a = dir > 0 ? -1.9 + time * 3 : 1.24 + time * 3;
    stamp('star', 200 + Math.cos(a) * radius, Math.sin(a) * radius, 43, 43, time, turn);
  }
}
