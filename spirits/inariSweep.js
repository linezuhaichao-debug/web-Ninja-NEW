'use strict';
// 狐火共用一个行中心和命中时钟。后景卷焰、脚前弧光都不依赖敌人数。
const inariSweep = (() => {
  const { draw, stroke, spark, curl, surge } = inariFire;

  // 依次沿三束焰芯取火。每组为冒出时的坐标和横向冲量，后几颗接住正在烧断的细焰。
  const tips = [
    [-71, -20, -18], [-29, -9, 7], [32, -5, 14], [-7, -46, 19], [72, -16, 21],
    [-46, -29, 9], [11, -49, -12], [58, -27, -9], [-78, -28, -10], [20, -52, 15],
    [-11, -34, -14], [77, -19, 12], [-63, -34, 10], [41, -48, 15], [66, -27, -7],
    [-12, -46, -7], [83, -24, 15], [8, -48, 17],
  ];

  /**
   * @param {CanvasRenderingContext2D} c 战场画布，原点移至行中心
   * @param {number} age 相对命中秒数
   * @param {boolean} rear 身后余烬从焰冠热流中分离，身前碎火由弧光挑起
   * @returns {void} 横向冲量逐渐衰减，余热使火星继续上升。按绝对时间采样，回拨可复现。
   */
  function embers(c, age, rear) {
    for (let i = 0; i < (rear ? tips.length : 10); i++) {
      const x = rear ? tips[i][0] : (i * 71 % 171) - 85;
      const birth = rear ? -.041 + i * .008 : -.12 + .00078 * (x + 85) + (i % 2) * .027;
      const t = (age - birth) / (.128 + .019 * (i % 5));
      if (t <= 0 || t >= 1) continue;
      const y = rear ? tips[i][1] : -4;
      const vx = rear ? tips[i][2] : 23;
      const lift = (rear ? 29 : 17) + i * 13 % 21;
      spark(c, t, i, x, y, vx, lift);
    }
  }

  const root = stroke([-124, -17, -39, 3, 54, 1, 118, -15], 24, 26);
  const blade = stroke([-133, -9, -32, -6, 71, 24, 119, -39], 22, 31);
  const crest = stroke([-97, -15, -46, -42, -26, -6, 67, -6], 21, 27);

  /**
   * @param {number} age 相对普通技命中的实际秒数
   * @returns {number} 单行卷焰与弧光共用的图集动画时间，命中仍对齐零点
   * 点火后由慢转快，伸爪定势的 0.10 秒内保留亮芯，再让火舌收尖。逐人受击仍在原时钟上闪现。
   */
  function fireTime(age) {
    if (age < 0) return age * 2 / 3;
    return age < .10 ? age * .35 : .035 + (age - .10) * .65;
  }

  /**
   * @param {CanvasRenderingContext2D} c 战斗角色绘制之前的画布
   * @param {object} frame 含命中时差、所选行脚底和显示比例
   * @returns {void} 顺着爪击方向依次点燃。断开脚下火根后，余焰沿各自的卷曲方向收尽。
   */
  function behind(c, { age: elapsed, rowY, h, preview, reduced }) {
    const age = fireTime(elapsed);
    if (rowY == null || age <= -.12 || age >= .31) return;
    c.save();
    c.translate(283, rowY);
    c.scale(1, preview ? 1 : Math.min(1, h / 480));
    if (age < .21) {
      c.save();
      if (!reduced) {
        c.beginPath();
        root(c, easePhase(age, -.003, .115), easePhase(age, -.12, -.032));
        for (let i = 0; i < 3; i++) curl(c, i, age);
        c.clip();
      }
      const alpha = reduced ? .75 * easePhase(age, -.12, 0) * (1 - easePhase(age, .024, .114)) : .98;
      surge(c, alpha);
      c.restore();
    }
    if (!reduced) embers(c, age, true);
    c.restore();
  }

  /**
   * @param {CanvasRenderingContext2D} c 插在目标行与近景之间的画布
   * @param {object} frame 目标行脚底高度、显示比例与命中时差
   * @returns {void} 弧光沿脚边扫过，焰脊先断，刃尾顺着亮芯追上刃尖
   */
  function row(c, { age: elapsed, rowY, h, preview, reduced }) {
    const age = fireTime(elapsed);
    if (rowY == null || age <= -.21 || age >= .23) return;
    const head = easePhase(age, -.21, -.006);
    c.save();
    c.translate(286, rowY);
    c.scale(1, preview ? 1 : Math.min(1, h / 480));
    if (age < .146) {
      c.save();
      if (!reduced) {
        c.beginPath();
        blade(c, easePhase(age, -.004, .146), head);
        crest(c, easePhase(age, -.021, .083), easePhase(age, -.119, -.026));
        c.clip();
      }
      const alpha = reduced ? easePhase(age, -.21, -.101) * (1 - easePhase(age, .016, .098)) : 1;
      draw(c, 'edge', 0, -13, 227, 39, -.017, alpha);
      c.restore();
    }
    if (!reduced) {
      const thrust = easePhase(age, -.19, -.054) * (1 - easePhase(age, -.052, 0));
      draw(c, 'cut', -97 + 188 * head, -3 - 15 * head ** 4, 32, 19, .18, thrust);
      embers(c, age, false);
    }
    c.restore();
  }

  /**
   * @param {CanvasRenderingContext2D} c 落点处已压缩到地面透视的画布
   * @param {number} t 技能秒数 @param {boolean} reduced 是否固定朝向
   * @returns {void} 三尾旋纹随抬爪加速，收势时减速
   */
  function seal(c, t, reduced) {
    const angle = reduced ? 0 : t * .6 + 1.36 * easePhase(t, .16, .86);
    // 椭圆透视只压缩纵轴。避免高阶滤波按短轴同时糊掉横向的笔锋。
    c.imageSmoothingQuality = 'low';
    draw(c, 'wheel', 0, 0, 125, 125, angle, .94);
  }
  return { behind, row, seal };
})();
