'use strict';
// 一排由冰珠唤出的棱晶。觉醒时两翼在敌阵后方升起，矮棱沿前缘破土。
const frost = (() => {
  const { draw, glint, ring } = contractArt;
  const { sky, paper, slate } = pigment;

  /**
   * @param {CanvasRenderingContext2D} c 敌阵局部空间 @param {number} a 命中时差
   * @param {number} z,k 行间距与高度系数 @param {boolean} front,reduced 前沿、减动
   * @returns {void} 先显地裂，晶簇从地平面下钻出。高光过去后让裂口两侧飞散的碎晶接替冰尖
   */
  function area(c, a, z, k, front, reduced) {
    const land = (front ? 1 : -1) * z;
    const open = easePhase(a, z ? -.44 : -.27, -.061);
    const crack = easePhase(a, .09, .33);
    if (!front) {
      c.save();
      c.scale(1, (z + 15) / 100);
      c.globalAlpha *= open * (1 - crack);
      ring(c, 102, a * 1.9, sky, 8, 6);
      ring(c, 90, -a, paper, 5, 3);
      c.restore();
      if (z) {
        const d = 2 * z + 112 * k;
        draw(c, 'snow', 6, -d * .29, d * 1.24, d, -.81 + a * 2, open * (1 - crack));
      }
    }
    const row = front ? [[-79, 38], [-30, 20], [32, 30], [76, 42]]
      : z ? [[-78, 100], [-47, 139], [0, 167], [55, 130], [81, 92]] : [[-69, 73], [-7, 99], [62, 79]];
    for (const [i, [x, span]] of row.entries()) {
      const t = a - i * .018 - (front ? .03 : 0);
      const rise = easePhase(t, -.19, -.022);
      const split = easePhase(t, .047, .235);
      const h = span * k;
      const y = land + (front ? 7 : 2) - Math.abs(x) * .0015 * land;
      const w = front ? 59 : z ? 82 : 88;
      c.save();
      c.translate(x, y);
      if (rise && split < 1) {
        c.beginPath();
        c.rect(-80, -h * (1.1 - .78 * split), 160, h * (1.1 - .78 * split) + 2);
        c.clip();
        draw(c, 'peak', 0, -h * (.46 - .95 * (1 - rise)), x < 0 ? -w : w, h, x * .001, 1 - split);
      }
      c.restore();
      if (!reduced && t >= .043 && t < .45) {
        for (let j = 0; j < 3; j++) {
          const u = clamp01((t - .043 - .018 * j) / (.31 + .029 * j));
          const d = (front ? 12 : 25) * (1 - u * .79);
          const dx = (j - 1) * (8 + 26 * u) + x * .16 * u;
          const dy = -(j === 1 ? .79 : .38) * h + 21 * u * u - 35 * Math.sin(Math.PI * u);
          draw(c, 'ice', x + dx, y + dy, d, d, dx * .05 + 3 * u, Math.min(1, u * 7) * (1 - u));
        }
      }
    }
    if (front) {
      const end = easePhase(a, -.285, -.048), start = easePhase(a, .044, .25);
      clanStroke(c, [[-119, land - 4], [-8, land + 17], [108, land - 6]], start, end, 10, sky);
      clanStroke(c, [[-91, land + 5], [37, land - 3], [118, land - 25]], start, end, 4, slate);
    }
  }

  /**
   * @param {CanvasRenderingContext2D} c 战场 @param {object} f 冰珠与前爪的落点帧
   * @param {Function} pin 当前实际骨骼位置 @returns {void} 冰角和冰珠相继蓄光，触地时绽开六道晶棱
   */
  function cast(c, { age, big, size, reduced, hidden }, pin) {
    const gem = pin('gem'), horn = pin('horn');
    const v = easePhase(age, big ? -.75 : -.39, -.16) * (1 - easePhase(age, -.03, .24));
    if (!v) return;
    glint(c, horn.x, horn.y, size * (big ? 21 : 11), sky, -.61, v);
    if (hidden?.has(big ? 'pose_orb' : 'orb')) return;
    c.save();
    c.translate(gem.x, gem.y);
    c.scale(size, size);
    c.globalAlpha *= v;
    const s = reduced ? 0 : age * 3;
    ring(c, 16, s, paper, 2.2, 3);
    ring(c, 19, -s, sky, 3);
    glint(c, 3, -3, 15, sky, s);
    if (age >= -.063) {
      const r = easePhase(age, -.063, .19);
      for (let i = 0; i < 6; i++) {
        c.rotate(fullTurn / 6);
        draw(c, 'ice', 0, -15 - 18 * r, 12, 19, -.38, 1 - r);
      }
    }
    c.restore();
  }
  return { tint: sky, particle: 'ice', land: 4, size: 1.06, floor: 213, clear: 144,
    props: ['crystal', 'crystalFar'], arc: 34, ease: 1.42, area, cast };
})();
