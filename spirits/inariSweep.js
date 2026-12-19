'use strict';
// 狐火共用一个行中心和命中时钟。后景卷焰、脚前弧光都不依赖敌人数。
const inariSweep = (() => {
  const { gold, amber, paper, red } = pigment;
  const { image, draw } = awakeningSheet('assets/inari-foxfire.webp', {
    surge: [0, 0, 1254, 472],
    edge: [22, 477, 1222, 293],
    wheel: [47, 773, 516, 473],
    cut: [604, 775, 605, 461],
  });
  const cinder = new Path2D('M0 0 Q-3 -7 6 -13 Q3 -10 4 -7 L6 -8 Q5 -3 0 0Z');
  const core = new Path2D('M1 -1 Q1 -6 3.8 -9 Q2.8 -6 3.8 -5 Q3 -2 1 -1Z');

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
      const s = (.44 + .14 * (i % 4)) * easePhase(t, 0, .14) * (1 - easePhase(t, .26, 1));
      c.save();
      c.translate(x + vx * t * (2 - t), y - lift * t);
      c.rotate(Math.atan2(vx * 2 * (1 - t), lift) - .4 + .29 * Math.sin(i + 5 * t));
      c.scale(i % 2 ? s : -.65 * s, s);
      c.fillStyle = t < .45 ? amber : red;
      c.fill(cinder);
      c.fillStyle = t < .46 ? paper : gold;
      c.fill(core);
      c.restore();
    }
  }

  /**
   * 用原画里的焰芯定义卷曲方向，两侧笔锋随可见长度变细。局部曲线用端点及切线求出，
   * 只画两条三次贝塞尔，不在中途横切图集，也不需要逐像素读回画布。
   * @param {number[]} spine 起点、两个控制点和终点，相对目标行脚底
   * @param {number} base 根部笔宽 @param {number} tip 尖端笔宽
   * @returns {Function} 在现有路径中追加一笔，沿曲线从生长过渡至消散
   */
  function stroke(spine, base, tip) {
    const [x0, y0, x1, y1, x2, y2, x3, y3] = spine;
    /** @param {number} u 焰芯进度 @returns {number[]} 当前坐标和切向量的三分之一 */
    function at(u) {
      const v = 1 - u;
      return [
        v ** 3 * x0 + 3 * u * v * (v * x1 + u * x2) + u ** 3 * x3,
        v ** 3 * y0 + 3 * u * v * (v * y1 + u * y2) + u ** 3 * y3,
        v * v * (x1 - x0) + 2 * v * u * (x2 - x1) + u * u * (x3 - x2),
        v * v * (y1 - y0) + 2 * v * u * (y2 - y1) + u * u * (y3 - y2),
      ];
    }
    /**
     * @param {CanvasRenderingContext2D} c 追加到同一行的裁切路径
     * @param {number} tail 火根消退进度 @param {number} head 焰尖生长进度
     * @returns {void} 首尾相接时，这一笔已经燃尽
     */
    return (c, tail, head) => {
      const d = head - tail;
      if (d <= 0) return;
      const [x, y, dx, dy] = at(tail);
      const [u, v, du, dv] = at(head);
      const a = x + dx * d, b = y + dy * d;
      const p = u - du * d, q = v - dv * d;
      // 两边的控制点都垂直于局部流向，根部烧断后尖角也会随回卷转向。
      const [, , dx1, dy1] = at(tail + .29 * d);
      const [, , dx2, dy2] = at(tail + .71 * d);
      const w = d * d * (1 - .84 * easePhase(tail, 0, .58));
      const r1 = base / Math.hypot(dx1, dy1), r2 = tip / Math.hypot(dx2, dy2);
      const ax = dy1 * r1, ay = -dx1 * r1, bx = dy2 * r2, by = -dx2 * r2;
      c.moveTo(x, y);
      c.bezierCurveTo(a + ax * w, b + ay * w, p + bx * w, q + by * w, u, v);
      c.bezierCurveTo(p - bx * w, q - by * w, a - ax * w, b - ay * w, x, y);
      c.closePath();
    };
  }

  // 手工沿三束焰芯和前景亮刃排笔。火根贴地，左右两束朝内回卷，主焰向右上挑。
  const left = stroke([-21, 2, -107, -3, -75, -59, -41, -21], 45, 30);
  const middle = stroke([6, 4, -53, -56, 19, -70, 49, -30], 52, 38);
  const right = stroke([18, 1, 108, -11, 78, -52, 44, -10], 37, 32);
  // 细焰比主体迟断，留下斜向的分叉，避免收尾时整束缩成一块。
  const leftWisp = stroke([-14, 0, -107, -3, -98, -45, -53, -40], 13, 7);
  const highWisp = stroke([-3, 7, -59, -56, 22, -84, 50, -35], 15, 10);
  const lowWisp = stroke([19, 1, -32, -43, 7, -55, 43, -45], 12, 5);
  const rightWisp = stroke([21, 2, 96, -7, 113, -47, 53, -36], 13, 8);
  const root = stroke([-124, -17, -39, 3, 54, 1, 118, -15], 24, 26);
  const blade = stroke([-133, -9, -32, -6, 71, 24, 119, -39], 22, 31);
  const crest = stroke([-97, -15, -46, -42, -26, -6, 67, -6], 21, 27);

  /**
   * @param {CanvasRenderingContext2D} c 战斗角色绘制之前的画布
   * @param {object} frame 含命中时差、所选行脚底和显示比例
   * @returns {void} 顺着爪击方向依次点燃。断开脚下火根后，余焰沿各自的卷曲方向收尽。
   */
  function behind(c, { age, rowY, h, preview, reduced }) {
    if (rowY == null || age <= -.12 || age >= .31) return;
    c.save();
    c.translate(283, rowY);
    c.scale(1, preview ? 1 : Math.min(1, h / 480));
    if (age < .21) {
      c.save();
      if (!reduced) {
        c.beginPath();
        root(c, easePhase(age, -.003, .115), easePhase(age, -.12, -.032));
        left(c, easePhase(age, .001, .152), easePhase(age, -.12, -.011));
        middle(c, easePhase(age, .021, .199), easePhase(age, -.102, .009));
        right(c, easePhase(age, .033, .19), easePhase(age, -.095, .009));
        leftWisp(c, easePhase(age, .038, .181), easePhase(age, -.11, -.021));
        highWisp(c, easePhase(age, .047, .21), easePhase(age, -.087, .018));
        lowWisp(c, easePhase(age, .028, .164), easePhase(age, -.095, .014));
        rightWisp(c, easePhase(age, .051, .206), easePhase(age, -.079, .015));
        c.clip();
      }
      const alpha = reduced ? .75 * easePhase(age, -.12, 0) * (1 - easePhase(age, .024, .114)) : .98;
      draw(c, 'surge', 0, -30, 211, 65, 0, alpha);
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
  function row(c, { age, rowY, h, preview, reduced }) {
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
