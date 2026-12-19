'use strict';

/**
 * 手绘弧光的亮刃中心线。转弯前后分段取样，火屑沿刀路离开，起点随刀镡而动。
 * @param {number} u 沿线位置，0 为刀镡，1 为脚下的收锋
 * @returns {number[]} 图集局部位置和单位切向量
 */
function lotusBladePoint(u) {
  const [x0, y0, x1, y1, x2, y2, x3, y3] =
    u < 0.48 ? [143, 91, 435, 20, 799, 231, 794, 443] : [794, 443, 783, 768, 401, 908, 21, 939];
  const a = u < 0.48 ? u / 0.48 : (u - 0.48) / 0.52,
    b = 1 - a;
  const dx = (x1 - x0) * b * b + 2 * (x2 - x1) * a * b + (x3 - x2) * a * a;
  const dy = (y1 - y0) * b * b + 2 * (y2 - y1) * a * b + (y3 - y2) * a * a;
  const len = Math.hypot(dx, dy);
  return [
    x0 * b ** 3 + 3 * x1 * a * b * b + 3 * x2 * a * a * b + x3 * a ** 3,
    y0 * b ** 3 + 3 * y1 * a * b * b + 3 * y2 * a * a * b + y3 * a ** 3,
    dx / len,
    dy / len,
  ];
}

/**
 * 火刃从真实握刀点向前展开，沿切线收锋。游火有独立的运动和脱离时刻。
 * @param {CanvasRenderingContext2D} c 人物局部画布 @param {object} pose 当前骨架
 * @param {number} t 腾空轨道的秒数 @param {boolean} reduced 固定火纹，保留刀尖轨迹
 * @returns {void}
 */
function lotusFire(c, pose, t, reduced) {
  const a = pose.edge;
  const open = easePhase(t, 0.41, 0.96);
  if (!open) return;
  const clock = reduced ? 1 : t;
  const end = 0.12 + 0.88 * open;
  const [tx, ty, tangentX, tangentY] = lotusBladePoint(end);
  c.save();
  c.globalAlpha *= easePhase(t, 0.414, 0.6);
  // 以拳心为原点，火刀翻面后的刀尖在局部坐标 (62, 10)，将弧光白芯锁在该点。
  c.translate(a.x + 62 * a.c - 10 * a.s, a.y + 62 * a.s + 10 * a.c);
  c.rotate(a.r + 0.24);
  c.scale(0.08, 0.14);
  c.translate(-575, -128);
  c.save();
  if (end < 1) {
    c.beginPath();
    c.moveTo(180, 443);
    c.arc(180, 443, 1290, -2.26, Math.atan2(ty - 443, tx - 180));
    c.closePath();
    c.clip();
  }
  lotusEdge.draw(c, 'arc', 512, 487, 1024, 974);
  c.restore();
  // 刀尖与光弧交汇处保留白芯，亮度随刀腕的二次发力增强。
  lotusEdge.draw(c, 'flash', 575, 128, 465, 171, 0.23, 0.72 + 0.22 * Math.sin(clock * 17));
  if (!reduced && open < 1) {
    c.save();
    c.translate(tx, ty);
    c.rotate(Math.atan2(tangentY, tangentX));
    const burn = 1 - easePhase(open, 0.7, 1);
    lotusInk.draw(c, 'flame', -81, 0, 413, 159, 0.15, burn);
    lotusEdge.draw(c, 'flash', 89, 0, 421, 191, 0, burn);
    c.restore();
  }
  for (let i = 0; i < 23; i++) {
    const u = (i * 0.618 + clock * (0.64 + 0.13 * (i % 5))) % 1;
    if (u > end) continue;
    const [x, y, dx, dy] = lotusBladePoint(u);
    const k = Math.sin(u * Math.PI);
    const d = k * ((i % 3 ? 1 : -1) * (28 + (i % 6) * 25) + 22 * Math.sin(15 * clock + 13 * i));
    const w = (i % 5 === 0 ? 215 : 76) * k;
    c.save();
    c.translate(x + dy * d, y - dx * d);
    c.rotate(Math.atan2(dy, dx) - 0.36 * k);
    c.fillStyle = i % 3 === 0 ? pigment.red : i % 2 ? pigment.gold : pigment.paper;
    c.beginPath();
    c.moveTo(-w, 8 * k);
    c.quadraticCurveTo(-0.4 * w, -12 * k, 0, 0);
    c.quadraticCurveTo(-0.4 * w, 2 * k, -w, 8 * k);
    c.fill();
    c.restore();
  }
  c.restore();
}
