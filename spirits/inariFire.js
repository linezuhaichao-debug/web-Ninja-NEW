'use strict';
// 稻荷狐两招共用一份手绘图集、卷焰笔锋和余烬轨迹。每层只指定位置、尺寸和局部时间。
const inariFire = (() => {
  const { gold, amber, paper, red } = pigment;
  const { image, draw } = awakeningSheet('assets/inari-foxfire.webp', {
    surge: [0, 0, 1254, 472],
    edge: [22, 477, 1222, 293],
    wheel: [47, 773, 516, 473],
    cut: [604, 775, 605, 461],
  });
  const cinder = new Path2D('M0 0 Q-3 -7 6 -13 Q3 -10 4 -7 L6 -8 Q5 -3 0 0Z');
  const core = new Path2D('M1 -1 Q1 -6 3.8 -9 Q2.8 -6 3.8 -5 Q3 -2 1 -1Z');

  /**
   * @param {CanvasRenderingContext2D} c 局部画布
   * @param {number} t 从脱离焰芯到燃尽的进度 @param {number} i 火星序号
   * @param {number} x 出生点横坐标 @param {number} y 出生点纵坐标
   * @param {number} vx 横向冲量 @param {number} lift 上升高度
   * @returns {void} 横向速度衰减，金白焰芯随余热收细
   */
  function spark(c, t, i, x, y, vx, lift) {
    if (t <= 0 || t >= 1) return;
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

  /**
   * @param {CanvasRenderingContext2D} c 待追加的裁切路径
   * @param {number} index 从左到右的三束焰芯，分别含一至两条较晚熄灭的细焰
   * @param {number} age 以单行狐火为基准的局部秒数
   * @returns {void} 生长与燃尽共用同一条焰芯曲线，觉醒可以独立安排每一束的时钟
   */
  function curl(c, index, age) {
    if (index === 0) {
      left(c, easePhase(age, .001, .152), easePhase(age, -.12, -.011));
      leftWisp(c, easePhase(age, .038, .181), easePhase(age, -.11, -.021));
    } else if (index === 1) {
      middle(c, easePhase(age, .021, .199), easePhase(age, -.102, .009));
      highWisp(c, easePhase(age, .047, .21), easePhase(age, -.087, .018));
      lowWisp(c, easePhase(age, .028, .164), easePhase(age, -.095, .014));
    } else {
      right(c, easePhase(age, .033, .19), easePhase(age, -.095, .009));
      rightWisp(c, easePhase(age, .051, .206), easePhase(age, -.079, .015));
    }
  }

  /**
   * @param {CanvasRenderingContext2D} c 已裁出单束或多束火舌的局部画布
   * @param {number} alpha 整层亮度
   * @returns {void} 焰芯与图集保持同一原点和比例
   */
  function surge(c, alpha = .98) {
    draw(c, 'surge', 0, -30, 211, 65, 0, alpha);
  }

  /**
   * @param {CanvasRenderingContext2D} c 战场画布
   * @param {number} x 胸口横坐标 @param {number} y 胸口纵坐标
   * @param {number} size 敌人画面比例 @param {number} age 受击后秒数
   * @param {boolean} reduced 减动时去掉位移，只让亮芯熄灭
   * @param {boolean} big 觉醒时稍微加长斜向亮芯
   * @returns {void} 每次结算只沿受击位置闪出一枚斜向火花
   */
  function hit(c, x, y, size, age, reduced, big = false) {
    if (age < 0 || age >= .18) return;
    const t = easePhase(age, 0, .18);
    const shift = reduced ? 0 : 8 * t;
    const d = Math.max(.6, Math.min(1.1, size)) * (reduced ? 53 : 62);
    draw(c, 'cut', x + shift, y - shift * .77, d * (big ? 1.24 : 1), d * .76, -.08, 1 - t);
  }

  return { image, draw, stroke, spark, curl, surge, hit };
})();
