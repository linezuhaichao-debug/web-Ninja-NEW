'use strict';
// 狐火共用一个行中心和命中时钟。后景卷焰、脚前弧光都不依赖敌人数。
const inariSweep = (() => {
  const { gold, amber, paper } = pigment;
  const { image, draw } = awakeningSheet('assets/inari-foxfire.webp', {
    surge: [0, 0, 1254, 472],
    edge: [22, 477, 1222, 293],
    wheel: [47, 773, 516, 473],
    cut: [604, 775, 605, 461],
  });
  const cinder = new Path2D('M-1 0 Q1 -6 8 -8 Q4 -2 -1 0Z');
  const sparks = [gold, amber, paper];

  /**
   * @param {CanvasRenderingContext2D} c 战场画布，原点移至行中心
   * @param {number} age 相对命中秒数
   * @param {boolean} rear 身后余烬升得高，身前碎火沿挥爪方向飞散
   * @returns {void} 以离散出生时间和抛物线重建火星，暂停和回拨不会多生成粒子
   */
  function embers(c, age, rear) {
    const count = rear ? 18 : 9;
    for (let i = 0; i < count; i++) {
      const birth = (rear ? -.073 : -.115) + (i * 7 % 13) * .009;
      const t = (age - birth) / (.18 + .035 * (i % 5));
      if (t <= 0 || t >= 1) continue;
      const x = (i * 71 % 171) - 85;
      const vx = rear ? .34 * x + 7 : 27;
      const vy = (rear ? 78 : 22) + i * 13 % 44;
      const s = (.54 + .18 * (i % 4)) * (1 - t * t);
      c.save();
      c.translate(x + vx * t, -6 - vy * t + 36 * t * t);
      c.rotate(Math.atan2(72 * t - vy, vx) + Math.PI / 4);
      c.scale(s, s);
      c.globalAlpha *= 1 - easePhase(t, .6, 1);
      c.fillStyle = sparks[i % 3];
      c.fill(cinder);
      c.restore();
    }
  }

  /**
   * @param {CanvasRenderingContext2D} c 战斗角色绘制之前的画布
   * @param {object} f 含命中时差、所选行脚底和显示比例
   * @returns {void} 火根钉在同一行。三股卷焰先后探出，在命中时一起翻起，随后从根部散开。
   */
  function behind(c, { age, rowY, h, preview, reduced }) {
    if (rowY == null || age <= -.12 || age >= .31) return;
    const rise = easePhase(age, -.12, 0);
    const fade = easePhase(age, .044, .29);
    const climb = reduced ? 0 : 34 * (1 - rise) - 21 * fade;
    c.save();
    c.translate(283, rowY);
    c.scale(1, preview ? 1 : Math.min(1, h / 480));
    c.save();
    if (!reduced) {
      // 自下而上点燃，随后火根向上游离，保留三尾原稿的卷曲比例。
      const base = 3 - fade * 40;
      const top = -92 * rise;
      c.beginPath();
      c.moveTo(-116, base);
      c.lineTo(-116, top * .81);
      c.quadraticCurveTo(-55, top * .74, 0, top * 1.25);
      c.quadraticCurveTo(49, top * .58, 116, top * .78);
      c.lineTo(116, base);
      c.quadraticCurveTo(33, base + 24 * fade, -116, base);
      c.clip();
    }
    draw(c, 'surge', 0, -30 + climb, 211, 65, 0, rise * (1 - fade) * (reduced ? .75 : .98));
    c.restore();
    if (!reduced) embers(c, age, true);
    c.restore();
  }

  /**
   * @param {CanvasRenderingContext2D} c 插在目标行与近景之间的画布
   * @param {object} f 目标行脚底高度、显示比例与命中时差
   * @returns {void} 露出贴地刀光，前锋与后缘分开计时，掠过时不拉伸原画
   */
  function row(c, { age, rowY, h, preview, reduced }) {
    if (rowY == null || age <= -.21 || age >= .28) return;
    const head = reduced ? 1 : easePhase(age, -.21, -.006);
    const tail = reduced ? 0 : easePhase(age, .035, .244);
    const glow = easePhase(age, -.21, -.101) * (1 - easePhase(age, .07, .25));
    c.save();
    c.translate(286, rowY);
    c.scale(1, preview ? 1 : Math.min(1, h / 480));
    c.save();
    if (!reduced) {
      const x = head * 272 - 134, end = tail * 266 - 140;
      c.beginPath();
      c.moveTo(end - 28, -66);
      c.bezierCurveTo(end + 11, -28, end - 17, 5, end + 11, 14);
      c.lineTo(x - 13, 14);
      // 弧刃向右挑起，尖端比火舌先露出，避免扫到中途留下平直的截面。
      c.lineTo(x + 8, -13);
      c.quadraticCurveTo(x - 9, -3, x - 38, -6);
      c.lineTo(x - 6, -27);
      c.quadraticCurveTo(x - 31, -20, x - 41, -66);
      c.closePath();
      c.clip();
    }
    draw(c, 'edge', 12 * (head - 1 + tail), -13 - 11 * tail, 227, 39, -.017, glow);
    c.restore();
    if (!reduced) {
      const thrust = easePhase(age, -.19, -.054) * (1 - easePhase(age, -.052, 0));
      // 掠过脚边的亮点在焰尾完全升起前熄灭，给逐人受击让出最亮处。
      draw(c, 'cut', -97 + 188 * head, -3 - 15 * head ** 4, 32, 19, .18, thrust);
      embers(c, age, false);
    }
    c.restore();
  }

  /**
   * @param {CanvasRenderingContext2D} c 战场画布
   * @param {number} x 胸口横坐标 @param {number} y 胸口纵坐标
   * @param {number} size 敌人画面比例 @param {number} age 受击后秒数
   * @param {boolean} reduced 减动时去掉位移，只让亮芯熄灭
   * @returns {void} 每次结算只沿受击位置闪出一枚斜向火花
   */
  function hit(c, x, y, size, age, reduced) {
    if (age < 0 || age >= .18) return;
    const t = easePhase(age, 0, .18);
    const shift = reduced ? 0 : 8 * t;
    const d = Math.max(.6, Math.min(1.1, size)) * (reduced ? 53 : 62);
    draw(c, 'cut', x + shift, y - shift * .77, d, d * .76, -.08, 1 - t);
  }

  /**
   * @param {CanvasRenderingContext2D} c 落点处已压缩到地面透视的画布
   * @param {number} t 技能秒数 @param {boolean} reduced 是否固定朝向
   * @returns {void} 三尾旋纹随抬爪加速，收势时减速
   */
  function seal(c, t, reduced) {
    const angle = reduced ? 0 : t * .95 + 1.36 * easePhase(t, .09, .53);
    // 椭圆透视只压缩纵轴。避免高阶滤波按短轴同时糊掉横向的笔锋。
    c.imageSmoothingQuality = 'low';
    draw(c, 'wheel', 0, 0, 125, 125, angle, .94);
  }
  return { image, behind, row, hit, seal };
})();
