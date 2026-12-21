'use strict';
// 双镰分别沿上挑与下切方向移动。单行沿脚面剪过，觉醒跨过三路形成一座枫岚。
const maple = (() => {
  const { draw, glint } = contractArt;
  const { amber, gold, paper, red } = pigment;
  /**
   * @param {CanvasRenderingContext2D} c 敌阵局部空间 @param {number} a,z,k 命中时差、纵深、高度
   * @param {boolean} front,reduced 前后景与减动
   * @returns {void} 两道金风交剪，各自沿刀路缩短。风停后，红叶旋下并逐片消失
   */
  function area(c, a, z, k, front, reduced) {
    const speed = easePhase(a, z ? -.46 : -.255, .19);
    const high = z ? z + 92 * k : 52 * k;
    const near = front ? z + 3 : -z * .72;
    // 觉醒的主剪口沿三路对角线合拢，中心穿过阵地。尾端随风口一起向外抽走。
    if (z && !front) {
      for (const side of [-1, 1]) {
        const end = easePhase(a, -.203 + side * .02, .002 + side * .02);
        const start = easePhase(a, .026 + side * .025, .247);
        const reach = z + 43 * k;
        const arc = [[-115, -22 + side * reach], [17, -31 - 46 * side], [111, -21 - side * reach]];
        clanStroke(c, arc, start, end, 16 * k, red, .64 * (1 - start));
        clanStroke(c, arc, start, end, 7 * k, gold, .91 * (1 - start));
      }
    }
    for (const sign of [1, -1]) {
      const t = a - (sign === 1 ? 0 : .049);
      const open = easePhase(t, z ? -.34 : -.21, -.025);
      const fade = easePhase(t, .037, .245);
      if (!open || fade === 1) continue;
      c.save();
      c.translate(0, near);
      c.scale((z ? .84 : .93) * sign, 1);
      if (front) {
        const blade = [[-125, -27], [14, 42], [119, -34 - high * .28]];
        clanStroke(c, blade, fade, open, z ? 17 : 12, amber, .9 * (1 - fade));
        clanStroke(c, [[-116, -16], [34, 28], [126, -28 - high * .39]], fade, open, 5, paper, 1 - fade);
        clanStroke(c, [[-82, -11], [15, 12], [106, -17 - high * .22]], fade, open, 3, gold);
      } else {
        const curve = [[-111, -high * .8], [-73, -high * 1.3], [110, 16]];
        clanStroke(c, curve, fade, open, 8, gold, open * (1 - fade));
        // 两片手绘镰风围绕同一阵眼交错掠过，前端在消失前继续切向外侧。
        const d = z ? Math.min(high * 1.28, 192) : high * 1.8;
        draw(c, 'gust', -28 + 98 * speed, -high * .41 - fade * 14, z ? 209 : 192, d,
          (speed - .5) * .93, open * (1 - fade));
      }
      c.restore();
    }
    if (reduced) return;
    const n = z ? 22 : 11;
    for (let i = front ? 0 : 1; i < n; i += 2) {
      const u = (a + .205 - (i * 7 % 13) * .014) / (.45 + (i % 5) * .029);
      if (u <= 0 || u >= 1) continue;
      const angle = i * 2.4 + 4.1 * u;
      const x = Math.cos(angle) * (55 + u * 54);
      const y = near - (front ? 10 : high * .45) + Math.sin(angle) * (front ? 19 : high * .48)
        - 23 * Math.sin(u * Math.PI) + (u * u) * 39;
      const d = (front ? 14 : 11) * (.7 + i % 3 * .3) * (1 - u * .33);
      draw(c, 'leaf', x, y, d, d, i + 5 * u, Math.min(u * 6, 1) * (1 - easePhase(u, .59, 1)));
    }
  }

  /**
   * @param {CanvasRenderingContext2D} c 画布 @param {object} f 当前动作
   * @param {Function} pin 双腕刃尖挂点 @returns {void} 先由长尾引风，再于双镰交错时划出近身刀光
   */
  function cast(c, { big, age, size, reduced, hidden, trails }, pin) {
    if (big && !hidden?.has('pose_avatar')) {
      const eye = pin('eye'), fang = pin('fang');
      glint(c, eye.x, eye.y, size * 14, red, -.13, easePhase(age,-.39,-.1) * (1-easePhase(age,.01,.18)));
      if (!reduced) {
        // 残影消散时叶片顺着兽灵的鬃尖抛出，最后一片离开后才撤掉背景。
        for (let i = 0; i < 13; i++) {
          const u = (age + .103 - .017 * i) / .385;
          if (u < 0 || u > 1) continue;
          const d = (i % 3 + 2) * 5 * size * (1 - .43 * u);
          draw(c, 'leaf', fang.x - size * (57 + i * 9 - 55 * u), fang.y + size * ((i % 5 - 2) * 15 - 39 * u),
            d, d * Math.cos(8 * u + i), i + 4 * u, Math.sin(u * Math.PI));
        }
      }
    }
    for (const [i, key] of ['point', 'other'].entries()) {
      if (hidden?.has((big ? 'pose_' : '') + (i ? 'bladeFar' : 'blade'))) continue;
      const t = age - .038 * i;
      const glow = easePhase(t, big ? -.46 : -.265, -.109) * (1 - easePhase(t, .035, .214));
      if (!glow) continue;
      const { x, y } = pin(key);
      glint(c, x, y, size * (i ? 9 : 14), i ? paper : gold, -.58, glow);
      if (!trails) continue;
      const [ax, ay] = trails[0][key], [mx, my] = trails[1][key];
      const path = [[ax, ay], [2 * mx - .5 * (x + ax), 2 * my - .5 * (y + ay)], [x, y]];
      const width = Math.min(10 * size, Math.hypot(ax - x, ay - y) * .29);
      clanStroke(c, path, 0, 1, width, i ? red : gold, glow);
    }
  }
  /** @param {CanvasRenderingContext2D} c 受击中心 @param {number} v,q 强度与进度 @returns {void} 一道上挑，一道反切 */
  function impact(c, v, q) {
    for (const s of [-1, 1]) {
      clanStroke(c, [[-17, 19 * s], [2, -5 * s], [20, -14 * s]], q * .82, 1, 7 * v, s > 0 ? gold : red);
    }
    glint(c, 0, 0, 14 * v, paper);
  }
  return { tint: gold, impact, marks: 2, trails: ['point', 'other'], particle: 'leaf', size: 1.07, floor: 191, clear: 191, low: 122, spirit: .819, line: .555, origin: 107, inspectX: 136,
    props: ['avatar'], entry: [[.603, .953], [1.308, 1.7]], arc: 16, ease: 1.23, area, cast };
})();
