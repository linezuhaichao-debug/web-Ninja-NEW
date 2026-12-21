'use strict';
// 灵雨没有敌方范围。仙瓢回春才会在同一拍展开另一侧的潮阵。
const lotusRain = (() => {
  const { draw, ring, glint } = contractArt;
  const { jade, paper, gold, sky } = pigment;
  const cross = new Path2D('M-3 -11H3V-3H11V3H3V11H-3V3H-11V-3H-3Z');
  /**
   * @param {CanvasRenderingContext2D} c 战场 @param {object} f 治疗蓄力帧
   * @returns {void} 整片药雨按固定相位下落。水滴数量与存活人数无关，减动只保留莲花和水纹
   */
  function charge(c, { t, age, big, h, reduced, preview }) {
    if (t < 0 || age < (big ? -.59 : -.36) || age > .37) return;
    const v = easePhase(age, big ? -.59 : -.36, -.12) * (1 - easePhase(age, .07, .37));
    const floor = preview ? 279 : h * .82;
    // 雨落在己方三路中央。先有水面反光，近景莲花和回复符号再在命中时展开。
    c.save();
    c.translate(101, floor);
    c.scale(1, (preview ? 42 : .13 * h) / 98);
    c.globalAlpha *= v * .83;
    draw(c, 'wave', 0, 0, 210, 216, -.11, .36);
    ring(c, 92, reduced ? 0 : t * 1.6, jade, 7);
    ring(c, 104, reduced ? 0 : -t * 1.1, paper, 4);
    c.restore();
    if (reduced) return;
    c.save();
    c.globalAlpha *= v;
    for (let i = 0; i < 19; i++) {
      const x = 13 + i * 59 % 184;
      const p = (i * .261 + t * 1.69) % 1;
      const y = floor - (1 - p) * 144 + i % 3 * .104 * h - .105 * h;
      const length = 15 + i % 4 * 4;
      clanStroke(c, [[x + 5, y - length], [x + 1, y - length / 2], [x, y]], 0, 1,
        3.2, jade, .95 * Math.sin(p * Math.PI));
      if (i % 3 === 0) glint(c, x, y, 4.7, paper, 0, .76);
    }
    c.restore();
  }

  /**
   * @param {CanvasRenderingContext2D} c 战场 @param {object} f 命中后仍在场的友军和手势挂点
   * @param {Function} pin 指尖或壶口 @returns {void} 壶口短流只落在莲台前。每名队友脚下各开一朵莲花
   */
  function cast(c, f, pin) {
    const { age, big, allies, reduced, size, hidden } = f;
    const power = easePhase(age, big ? -.54 : -.28, -.05) * (1 - easePhase(age, .06, .29));
    if (power > 0 && !hidden?.has(big ? 'pose_flask' : 'hand')) {
      const p = pin(big ? 'spout' : 'sign');
      if (big) {
        // 瓶底和瓶口同时随腕转动。瓶口低过瓶底才出水，回正时先断流，最后几滴继续下落。
        const base = pin('base');
        const tilt = clamp01((p.y - base.y) / (14 * size));
        const end = reduced ? 1 : easePhase(age, -.084, .018);
        const start = reduced ? 0 : easePhase(age, .155, .225);
        const from = [p.x, p.y];
        const to = [p.x + 29 * size, p.y + 55 * size];
        const flow = [from, [p.x + (p.x-base.x) * .61, p.y + (p.y-base.y) * .61], to];
        clanStroke(c, flow, start, end, 13 * size, jade, power * tilt);
        clanStroke(c, flow, start, end, 6 * size, sky, power * tilt);
        if (!reduced && age > 0) {
          for (let i = 0; i < 7; i++) {
            const u = (age - .014 * i) / .19;
            if (u < 0 || u >= 1) continue;
            const dx = (i - 3) * 8 * u, dy = 23 * u * u - 17 * Math.sin(u * Math.PI);
            glint(c, to[0] + size * dx, to[1] + size * dy, (5 + i % 3) * (1 - u) * size, sky, .24 + i);
          }
        }
      } else {
        const other = pin('signFar');
        p.x = .5 * (p.x + other.x);
        p.y = .5 * (p.y + other.y);
        const gather = reduced ? .68 : easePhase(age, -.17, .024);
        c.save();
        c.translate(p.x, p.y);
        c.scale(size, size * .57);
        c.globalAlpha *= power;
        ring(c, 23 - gather * 14, gather * 2, jade, 3, 4);
        c.restore();
      }
      glint(c, p.x, p.y, 11 * size, gold, -.56, power);
    }
    if (age < -.16 || age >= .49) return;
    const open = easePhase(age, -.16, .04);
    const out = easePhase(age, .13, .49);
    const wave = reduced ? 1 : easePhase(age, -.14, .31);
    for (const p of allies || []) {
      const s = Math.max(.71, p.size);
      c.save();
      c.translate(p.x, p.y);
      c.scale(s, s);
      c.globalAlpha *= open * (1 - out);
      c.save();
      c.scale(1, .265);
      ring(c, 25 + 27 * wave, wave * 2, jade, 8);
      ring(c, 34 + 10 * wave, -.9 - wave, paper, 3);
      c.restore();
      const d = (big ? 55 : 49) * (reduced ? 1 : .56 + .44 * open);
      draw(c, 'lotus', 0, -9 - 10 * out, d, d * .87);
      if (age >= 0) {
        c.translate(0, -49 - (reduced ? 0 : 19 * wave));
        c.fillStyle = jade;
        c.strokeStyle = pigment.night;
        c.lineWidth = 3;
        c.stroke(cross);
        c.fill(cross);
        glint(c, 11, -8, 6, paper);
      }
      c.restore();
    }
  }

  /**
   * @param {CanvasRenderingContext2D} c 敌阵中心 @param {number} a,z,k 时差、三路深度、体型系数
   * @param {boolean} front,reduced 前景、减动
   * @returns {void} 两股青潮对卷，前景只保留退潮的白沫与细浪，水珠在落下时消失
   */
  function area(c, a, z, k, front, reduced) {
    if (!z) return;
    const up = easePhase(a, -.36, -.019);
    const back = easePhase(a, .046, .355);
    if (!up) return;
    if (!front) {
      c.save();
      c.scale(1, (z + 15) / 96);
      ring(c, 111, a * 3, jade, up * (1 - back) * 14);
      ring(c, 95, -a * 3, paper, up * (1 - back) * 7);
      c.restore();
    }
    for (const dir of [-1, 1]) {
      const phase = easePhase(a - dir * .026, -.29, -.01);
      const h = (front ? 42 : dir === 1 ? 179 : 130) * k;
      const y = front ? z + 9 : -z * .54;
      const x = dir * (98 - phase * 47 + 34 * back);
      const w = (front ? 154 : 184) * (1 - .25 * back);
      c.save();
      c.translate(x, y);
      c.beginPath();
      c.rect(-123, -202, 246, 209);
      c.clip();
      draw(c, 'wave', 0, h * (.44 - phase * .85 + back * .92), w * dir, h,
        dir * (.14 - phase * .12 + back * .3), phase * (1 - back));
      c.restore();
    }
    if (front) {
      // 潮头贴近前排，次浪沿远近排之间错开，退潮只留下两道收窄的浪白。
      const roll = easePhase(a, -.136, .19);
      for (let i = 0; i < 2; i++) {
        const y = z * (.52 + .35 * roll) - i * 12;
        const foam = [[-103, y - 31 + 13*i], [-37 + roll * 80, y + 13], [114, y - 36]];
        clanStroke(c, foam, back, up, i ? 4 : 9, i ? paper : sky, .79 * (1 - back));
      }
      for (let i = 0; i < 3; i++) {
        const y = z - i * 5;
        clanStroke(c, [[-116, y - 27], [21, y + 32], [120, y - 37]], back, up, i ? 4 : 13,
          i ? paper : jade, 1 - back);
      }
    } else if (!reduced) {
      for (let i = 0; i < 21; i++) {
        const u = (a + .1 - i % 5 * .025) / .48;
        if (u < 0 || u > 1) continue;
        const x = (i * 59 % 182 - 90) * (.74 + u * .67);
        const y = -z - Math.sin(u * Math.PI) * (32 + (i * 15 % 97)) * k + u * 47;
        glint(c, x, y, (4 + i % 4) * (1 - u), jade, i + 3 * u);
      }
    }
  }
  /** @param {CanvasRenderingContext2D} c 受击中心 @param {number} v,q 强度与进度 @returns {void} 上涌的药浪与溅水 */
  function impact(c, v, q) {
    const d = v * (20 + 13 * q);
    draw(c, 'wave', 0, 6 - q * 7, d * 1.25, d, -.34);
    glint(c, 0, -2, 13 * v, sky, -.41);
  }
  return { tint: jade, marks: 4, impact, particle: 'wave', size: 1.04, floor: 190, clear: 177, low: 141, spirit: .9, line: .538, origin: 109,
    props: ['lotus','bud','budFar'], entry: [[.50,.95],[1.48,1.835]], arc: 44, ease: 1.32, charge, area, cast };
})();
