'use strict';
// 九尾流火共用狐火的焰芯和笔锋。阵心由敌方半场决定，前后两层与敌人数量无关。
const inariBlaze = (() => {
  const { ink, wine } = pigment;
  const { draw, stroke, curl, surge, spark } = inariFire;
  // 阵沿横坐标、焰芯编号、横向比例、焰高、燃尽的先后。前四束压低，给受击和脚步留出空间。
  const crown = [
    [-84, 0, .72, 54, 1], [-55, 1, .86, 70, 5], [-4, 0, .96, 49, 3],
    [36, 1, .88, 71, 7], [80, 2, .81, 50, 4],
  ];
  const rim = [[-82, 0, .72, 39, 2], [-40, 1, .65, 24, 0], [21, 2, .65, 17, 1], [76, 2, .78, 39, 3]];
  const centers = [-54, 0, 56];
  const arc = stroke([-104, 39, -128, -70, 7, -135, 108, -48], 77, 87);
  const spiral = stroke([-98, 58, -138, -39, -29, -107, 82, -24], 75, 70);
  const base = stroke([-37, -7, -13, -7, 13, -5, 34, -8], 8, 9);
  const inner = stroke([-64, 60, -98, -25, -16, -64, 47, -18], 33, 42);
  const glint = stroke([-101, -35, -51, -123, 45, -109, 91, -32], 13, 15);
  const edge = stroke([-129, -12, -26, -6, 68, 25, 118, -39], 26, 30);

  /**
   * @param {CanvasRenderingContext2D} c 已对齐阵心并压到桥面透视的画布
   * @param {number} age 相对全体命中的秒数 @param {boolean} reduced 减动时固定旋纹
   * @returns {void} 地纹由三条弯曲笔锋围成。火根先灭，三段沿旋转方向追尖，露出桥面。
   */
  function wheel(c, age, reduced) {
    if (age >= .29) return;
    c.save();
    const heat = easePhase(age, -.25, -.08) * (1 - easePhase(age, .012, .14));
    c.globalAlpha *= heat;
    c.fillStyle = ink + '62';
    c.beginPath();
    c.arc(0, 0, 101, 0, fullTurn);
    c.fill();
    c.fillStyle = wine + '59';
    c.fill();
    c.restore();

    c.save();
    if (!reduced) {
      c.rotate(1.63 * easePhase(age, -.39, .22) + .93 * age);
      c.beginPath();
      for (let i = 0; i < 3; i++) {
        const t = age - i * .016;
        arc(c, easePhase(t, .022, .227), easePhase(t, -.445, -.21));
        spiral(c, easePhase(t, -.015, .203), easePhase(t, -.42, -.18));
        inner(c, easePhase(t, -.011, .154), easePhase(t, -.34, -.142));
        glint(c, easePhase(t, .05, .255), easePhase(t, -.29, -.1));
        c.rotate(fullTurn / 3);
      }
      c.clip();
    }
    draw(c, 'wheel', 0, 0, 232, 232, 0, reduced ? heat : 1);
    draw(c, 'wheel', 0, 0, 137, 137, reduced ? 0 : -.81 - age * 10, heat * .45);
    c.restore();
  }

  /**
   * @param {CanvasRenderingContext2D} c 已对齐阵心的画布
   * @param {number} age 命中时差 @param {number} depth 桥面透视比 @param {number} scale 焰高比例
   * @param {boolean} front 是否绘制前沿低焰 @param {boolean} reduced 减动时固定焰尖并省略火星
   * @returns {void} 沿椭圆布下九束焰尾，各自从火根烧向焰尖，余烬在火舌断开处继续升起
   */
  function plumes(c, age, depth, scale, front, reduced) {
    for (const [i, [x, shape, width, length, beat]] of (front ? rim : crown).entries()) {
      const y = (front ? 100 : -78) * depth * Math.sqrt(1 - (x / 108) ** 2);
      const height = length * scale;
      // 以命中时刻对齐最亮的焰芯，起势和消散各自错开。前沿先熄，阵后高焰多卷半拍。
      const life = 1.1 + beat * .129;
      const t = reduced ? .02 : age / (age < 0 ? 2.15 - i * .19 : life);
      if (t > -.12 && t < .21 && (!reduced || age > -.2)) {
        c.save();
        c.translate(x, y);
        const tilt = (front ? -1 : 1) * x * .0022;
        c.rotate(tilt + (reduced ? 0 : .091 * Math.sin(age * 13 + i * 2.3)));
        c.scale(width, height / (shape === 1 ? 62 : 42));
        c.translate(-centers[shape], 0);
        c.beginPath();
        curl(c, shape, t);
        c.save();
        c.translate(centers[shape], 0);
        base(c, easePhase(t, -.011, .094), easePhase(t, -.118, -.024));
        c.restore();
        c.clip();
        const light = reduced ? .84 * easePhase(age, -.2, -.04) * (1 - easePhase(age, .03, .17)) : .99;
        surge(c, light);
        c.restore();
      }
      if (reduced) continue;
      for (let j = 0; j < 4; j++) {
        const id = i * 4 + j;
        const birth = -.069 + j * .056 + beat * .011;
        const u = (age - birth) / (.165 + .038 * (id * 7 % 5));
        const dx = (id * 17 % 27) - 13;
        spark(c, u, id, x + dx, y - height * (.29 + j * .16), .17 * x + dx, (25 + id * 13 % 36) * scale);
      }
    }
  }

  /**
   * @param {CanvasRenderingContext2D} c 战场画布
   * @param {object} frame 含相对命中秒数、战场高度、预览和减动标记
   * @param {boolean} front 后景绘地纹和高焰，前景只保留脚下低焰与收尖的弧光
   * @returns {void} 同一场焰阵分前后绘制，敌人和逐人受击由战场单独处理
   */
  return function blaze(c, { age, h, preview, reduced }, front) {
    if (age <= -.39 || age >= (reduced ? .17 : .52)) return;
    const open = easePhase(age, -.39, -.1);
    const radius = reduced ? 1 : .64 + .36 * open;
    // 三路脚底相距战场高度的 11.1%。阵沿略过两侧脚底，给上方的狐灵和下方转盘留空。
    const depth = (preview ? 44 : h * .132) / 104;
    const scale = preview ? .84 : Math.min(.96, h / 520);
    c.save();
    c.translate(283, preview ? 265 : .812 * h);
    c.scale(radius, radius);
    c.globalAlpha *= open;
    if (!front) {
      c.save();
      c.scale(1, depth);
      wheel(c, age, reduced);
      c.restore();
    }
    plumes(c, age, depth, scale, front, reduced);
    if (front && age < .2) {
      c.translate(0, 99 * depth);
      c.scale(.91, 1.85 * depth);
      c.beginPath();
      edge(c, reduced ? 0 : easePhase(age, .004, .195), reduced ? 1 : easePhase(age, -.24, -.02));
      c.clip();
      draw(c, 'edge', 0, -13, 227, 39, -.017, reduced ? easePhase(age, -.29, -.12) * (1 - easePhase(age, .02, .14)) : 1);
    }
    c.restore();
  };
})();
