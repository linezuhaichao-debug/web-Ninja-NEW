'use strict';
/**
 * @param {CanvasRenderingContext2D} c 弧心在原点的局部画布
 * @param {number} a 尾端角度 @param {number} b 刀尖角度 @param {number} r 刀弧半径
 * @param {number} width 最宽位置的半宽 @param {string} color 色板颜色
 * @returns {void} 沿刀弧两侧同时收尖。拖尾消失时缩短笔触，头尾仍保持尖锐。
 */
function emberStroke(c, a, b, r, width, color) {
  if (b <= a || width <= 0) return;
  c.fillStyle = color;
  c.beginPath();
  for (const side of [1, -1]) {
    for (let i = 0; i <= 28; i++) {
      const u = side === 1 ? i / 28 : 1 - i / 28;
      const angle = a + (b - a) * u;
      const radius = r + side * width * (4 * u * (1 - u)) ** 0.86;
      c.lineTo(radius * Math.cos(angle), radius * Math.sin(angle));
    }
  }
  c.closePath();
  c.fill();
}

/**
 * @param {CanvasRenderingContext2D} c 弧心坐标 @param {number} back 焰尾角度
 * @param {number} front 本帧刀尖所及角度 @param {number} flow 火焰脱离刀背的进度
 * @param {boolean} reduced 减少动态时只保留弧形亮刃
 * @returns {void} 保持一笔连续的刀光，沿切线卷出与红莲一闪同源的火舌。
 */
function emberArc(c, back, front, flow, reduced) {
  const { wine, red, gold, paper, amber } = pigment;
  const width = Math.min(1, (front - back) / 1.16) * (reduced ? 0.73 : 1);
  emberStroke(c, back, front, 93, width * 7.6, wine);
  emberStroke(c, back, front, 94, width * 6.8, red);
  if (!reduced && typeof lotusInk !== 'undefined') {
    // 火舌从掠过的刀口向背风侧翻卷，错开内外缘与长短。离开轨迹的尾焰先熄灭。
    for (let i = 0; i < 6; i++) {
      const outer = i % 2 === 0;
      const a = -1.29 + 0.248 * i + flow * 0.16;
      const k = easePhase(front, a - 0.13, a + 0.13) * easePhase(a - back, -0.07, 0.35);
      if (!k) continue;
      const r = outer ? 99 + 4 * flow : 88 - 3 * flow;
      const w = (outer ? 68 : 54) * (0.65 + k * 0.35);
      c.save();
      c.translate(r * Math.cos(a), r * Math.sin(a));
      c.rotate(a + Math.PI / 2 + (outer ? 0.21 : -0.05) + flow * 0.2);
      lotusInk.draw(c, 'flame', -4, 0, w, (outer ? 39 : -26) * k, 0, k);
      if (outer) {
        // 主焰贴着刀口，最后一缕火朝刀背外翻，露出两道负形。
        const tilt = i === 0 ? -2.32 : i === 2 ? -2.12 : -2.03;
        emberRain.draw(c, 'jet', -11, -4, (i === 2 ? 41 : 30) * k, i === 2 ? 70 : 48, tilt + flow * 0.23, k);
      }
      c.restore();
    }
  }
  emberStroke(c, back - 0.07, front, 94, width * 4.2, amber);
  emberStroke(c, back + 0.05, front + 0.035, 95, width * 3, gold);
  emberStroke(c, back, front + 0.04, 95, width * 1.51, paper);
  if (!reduced) {
    emberStroke(c, back + 0.33, front - 0.15, 102 + 5 * flow, width * 0.84, gold);
    emberStroke(c, back + 0.05, front - 0.59, 84 - 4 * flow, width * 0.81, paper);
  }
}

/**
 * @param {CanvasRenderingContext2D} c 战斗画布 @param {object} p 当帧位置、比例与握柄的世界变换
 * @param {number} age 相对命中时刻的秒数 @param {boolean} reduced 减少动态效果
 * @returns {void} 起手从刀锷点火。劈下时以实际刀尖为揭开边界，收刀后余焰继续顺势下卷。
 */
function emberSlash(c, p, age, reduced) {
  if (age < -0.16 || age >= 0.21) return;
  const a = p.hand;
  const scale = p.size;
  const x = a ? (a.x - p.x) / scale : 46;
  const y = a ? (a.y - p.y) / scale : -38;
  const cos = a?.c ?? 1, sin = a?.s ?? 0;
  const tx = x + 50 * cos + 5.5 * sin;
  const ty = y + 50 * sin - 5.5 * cos;
  c.save();
  c.translate(p.x, p.y);
  c.scale(scale, scale);
  if (a && !reduced && age < 0.075 && typeof lotusInk !== 'undefined') {
    const burn = easePhase(age, -0.16, -0.054) * (1 - easePhase(age, -0.023, 0.075));
    c.save();
    c.translate(x, y);
    c.rotate(Math.atan2(sin, cos));
    lotusInk.draw(c, 'flame', 29, -1.7, 50, 9 + 13 * burn, -0.09, burn);
    lotusEdge.draw(c, 'flash', 54, -5.5, 35, 15, -0.32, burn);
    c.restore();
  }
  if (age > -0.045) {
    const flow = reduced ? 0 : easePhase(age, -0.025, 0.139);
    const tail = easePhase(age, 0.021, 0.21);
    // 以刀尖的圆周角控制斩出范围。命中后纹理继续前卷，不能跟着回收的手腕倒放。
    const angle = Math.atan2(ty + 19, tx - 3);
    const front = reduced ? 0.19 : age < 0 ? angle : Math.max(angle, -0.14 + 0.34 * easePhase(age, 0, 0.071));
    const back = -1.68 + tail * 1.83;
    c.translate(3, -19);
    c.globalAlpha *= (reduced ? 0.8 : 1) * (1 - tail) * easePhase(age, -0.045, -0.026);
    emberArc(c, back, front, flow, reduced);
  }
  c.restore();
}

/**
 * @param {CanvasRenderingContext2D} c 画布 @param {number} x 命中横坐标 @param {number} y 命中高度
 * @param {number} size 敌人比例 @param {number} age 命中后的秒数 @param {boolean} reduced 减少动态效果
 * @returns {void} 留在伤口的窄光与迸出的碎焰。主刀弧始终只有一条。
 */
function emberContact(c, x, y, size, age, reduced) {
  if (age < 0 || age >= 0.29) return;
  const z = Math.max(0.82, Math.min(1.12, size));
  const out = easePhase(age, 0.025, 0.17);
  c.save();
  c.translate(x, y);
  c.scale(z, z);
  lotusEdge.draw(c, 'flash', 22, -7, reduced ? 86 : 152, 58, -0.31, 1 - out);
  if (!reduced) {
    const fly = 1 - (1 - age / 0.29) ** 3;
    c.globalAlpha *= 1 - easePhase(age, 0.09, 0.29);
    for (let i = 0; i < 9; i++) {
      const angle = -1.46 + i * 0.38;
      const r = 6 + (i % 3 === 1 ? 57 : 28 + i * 2) * fly;
      const d = (i % 2 ? 19 : 10) * (1 - 0.75 * fly);
      c.save();
      c.translate(r * Math.cos(angle), r * Math.sin(angle) + 80 * age * age);
      c.rotate(angle + age * 1.45);
      c.fillStyle = i % 3 === 1 ? pigment.gold : pigment.red;
      c.beginPath();
      c.moveTo(-d, 1);
      c.quadraticCurveTo(-2, -3, 4, 0);
      c.quadraticCurveTo(0, 1, -d, 1);
      c.fill();
      c.restore();
    }
  }
  c.restore();
}
