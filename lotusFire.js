'use strict';

/**
 * 以刀镡为起点，沿火刀向外再向下找到真实的刀尖。以弧心到刀尖的射线分隔
 * 已经划过的焰尾与尚未划过的区域，拖动时间轴时也不依赖上一帧。
 * @param {CanvasRenderingContext2D} c 已变换到角色局部空间的画布
 * @param {object} pose 当帧关节世界坐标 @param {number} t 骨架时间，单位秒
 * @param {boolean} reduced 减少动态时取消游火和飞散碎焰 @returns {void}
 */
function lotusFire(c, pose, t, reduced) {
  if (t <= 0.55) return;
  const a = pose.edge;
  const tx = a.x + 62 * a.c - 10 * a.s;
  const ty = a.y + 62 * a.s + 10 * a.c;
  // 亮刃跟随加速后的刀腕，余焰的扩散和粒子寿命仍按真实经过的时间计算。
  const flare = easePhase(t, 0.55, 0.65);
  const swing = easePhase(t, 0.58, 0.75);
  const coast = easePhase(t, 0.79, 1.16);
  const phase = reduced ? 0 : (t - 0.56) * 19;
  c.save();
  c.globalAlpha *= flare;
  c.scale(0.414, 0.513);
  c.translate(-265, -293);
  const x = tx / 0.414 + 265, y = ty / 0.513 + 293;
  const turn = Math.atan2(y - 130, x - 305);
  const front = turn - 1.56 * easePhase(t, 0.719, 0.81);
  c.save();
  if (t < 0.81) {
    // 径向外侧拖长、内侧沿刀身合拢。用弯曲的前缘逐笔揭开火舌，避免扇形裁切留下直边。
    const transform = c.getTransform();
    const r = Math.hypot(x - 305, y - 130);
    c.translate(305, 130);
    c.rotate(front);
    c.beginPath();
    c.moveTo(0, 0);
    c.arc(0, 0, 430, 2.84 - front, 0.3, true);
    c.lineTo(r + 64, 92);
    c.bezierCurveTo(r + 23, 21, r + 40, 61, r + 13, 22);
    c.quadraticCurveTo(r + 4, 11, r, -3);
    // 将内缘藏在刀镡到刀尖的弯刃之下。收刀时让最后几簇火越过刀背。
    c.rotate(-turn);
    c.translate(-305, -130);
    c.quadraticCurveTo(
      265 + (a.x + 47 * a.c + 2 * a.s) / 0.414,
      293 + (a.y + 47 * a.s - 2 * a.c) / 0.513,
      265 + (a.x + 9 * a.c) / 0.414,
      293 + (a.y + 9 * a.s) / 0.513,
    );
    c.closePath();
    c.clip();
    c.setTransform(transform);
  }
  // 撩到最高点后，残焰延迟外扩，焰尾开始向左散去。
  c.translate(-9 * coast, 5 * coast);
  c.scale(1 + 0.025 * coast, 1);
  lotusCrescent(c, phase, pigment);
  if (!reduced) lotusCurrent(c, t);
  c.restore();
  if (!reduced) {
    const hot = 1 - easePhase(t, 0.719, 0.81);
    if (hot) {
      c.save();
      c.translate(x, y);
      c.rotate(turn - Math.PI / 2);
      c.scale(0.4 + 0.6 * swing, hot);
      c.fillStyle = pigment.gold;
      c.beginPath();
      c.moveTo(24, 0);
      c.quadraticCurveTo(-2, -9, -36, 7);
      c.quadraticCurveTo(-15, -13, -2, -10);
      c.lineTo(0, -22);
      c.lineTo(5, -7);
      c.fill();
      lotusEdge.draw(c, 'flash', 23, -8, 110, 41, -0.22, 0.87);
      c.restore();
    }
    lotusCinders(c, front, t);
  }
  c.restore();
}

/**
 * 火星在刀经过后才飞出，沿弧线切向翻起，越过亮刃后逐渐熄灭。
 * @param {CanvasRenderingContext2D} c 原画空间 @param {number} front 刀尖极角
 * @param {number} t 骨架秒数 @returns {void}
 */
function lotusCinders(c, front, t) {
  for (let i = 0; i < 21; i++) {
    const u = (i * 0.618 + 0.19) % 1;
    const angle = 1.91 - 2.91 * u;
    const life = (t - 0.554 - u * 0.19 - 0.025 * (i % 4)) / 0.34;
    if (life <= 0 || life >= 1 || angle < front) continue;
    const k = Math.sin(life * Math.PI);
    const side = i % 3 ? 1 : -1;
    const b = angle - 0.36 * life;
    const radius = side * (15 + (24 + 6 * (i % 4)) * life);
    const x = 301 + (205 + radius) * Math.cos(b);
    const y = 138 + (110 + radius) * Math.sin(b);
    const d = (7 + (i % 5) * 4) * k;
    c.save();
    c.translate(x, y);
    c.rotate(b - 1.45 - 0.15 * i);
    c.fillStyle = i % 4 ? pigment.red : pigment.gold;
    c.beginPath();
    c.moveTo(-d, d * 0.21);
    c.quadraticCurveTo(0, -d * 0.35, d * 0.47, 0);
    c.lineTo(0, d * 0.13);
    c.lineTo(d * 0.09, 0);
    c.fill();
    c.restore();
  }
}

/**
 * 快慢两道窄光沿金焰追上刀尖。前后端分别加速收细，完整上撩后仍有余焰向上游动。
 * @param {CanvasRenderingContext2D} c 原画空间 @param {number} t 骨架秒数 @returns {void}
 */
function lotusCurrent(c, t) {
  for (let i = 0; i < 2; i++) {
    const age = (t - 0.57 - i * 0.11) / 0.26;
    if (age < 0 || age > 1) continue;
    const center = 1.95 - 2.82 * age;
    const span = 0.67 * Math.sin(Math.PI * age);
    c.fillStyle = i ? pigment.gold : pigment.paper;
    c.beginPath();
    for (const side of [1, -1]) {
      for (let j = 0; j <= 24; j++) {
        const u = side === 1 ? j / 24 : 1 - j / 24;
        const a = center + (u - 0.5) * span;
        const d = side * Math.sin(Math.PI * u) * span * 7 - 12 * i;
        c.lineTo(306 + (203 + d) * Math.cos(a), 143 + (113 + d) * Math.sin(a));
      }
    }
    c.fill();
  }
}
