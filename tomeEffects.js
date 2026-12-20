'use strict';

/**
 * @param {CanvasRenderingContext2D} c 逻辑宽 400 的战场 @param {object} f 当前战斗
 * @param {boolean} reduced 减动模式 @param {Function} puppet 分身骨架画笔
 * @param {Function} swingTime 普攻时间映射 @param {Function} label 战场文字画笔
 * @returns {object} 本场独立的触发记录、前后景画笔和持续燃烧效果。只读结算事件。
 */
function createTomeEffects(c, f, reduced, puppet, swingTime, label) {
  const { paper, ink, night, gold, amber, red, sky, slate, violet, jade } = pigment;
  const { glint, ring, draw } = contractArt;
  const marks = new Map();
  const has = (key) => f.scrolls.includes(key);
  /** @param {string} key 已生效的秘卷编号 @returns {void} 多人同时命中只亮一次卷印。 */
  function mark(key) {
    if (has(key)) marks.set(key, f.sceneTime);
  }
  /**
   * @param {object} e 未被画笔消费的结算事件
   * @returns {void} 追击按命中时刻点亮，转盘加成按停转结果或具体出招格点亮。
   */
  function observe(e) {
    if (e.type === 'reels') {
      const r = e.result;
      if (r.guaranteed) mark('fortune');
      if (r.raw.includes(SLOT_STAR)) mark('luck');
      if (r.starGain) mark('starlight');
      if (r.refund) mark('rebound');
      if (r.trio) mark('trio');
      if (r.triple) {
        mark('nova');
        if (r.icons[0] === 3) mark('pact');
      }
      return;
    }
    if (e.type === 'summon') mark('pact');
    if (e.type === 'break') mark('crush');
    if (e.kind === 'cut') {
      mark('rush');
      mark('focus');
      mark('fire');
    }
    if (e.kind === 'enemy') mark('guard');
    if (e.kind === 'link') mark('chain');
    if (e.kind === 'storm') mark('storm');
    if (e.kind === 'flame' && !e.tome) mark('flare');
    if (e.crit) mark('crit');
    const key = e.tome || e.key;
    if (!key) return;
    if (forbiddenArt.signs[key] && marks.get(key) !== f.sceneTime) {
      e.crest = key;
      forbiddenStage.sound(key);
    }
    mark(key);
  }

  /**
   * @param {number} x,y 角色脚底 @param {number} size 当前身高倍率
   * @returns {void} 左右两枚短焰标记燃烧，火屑顺势向上飘离，留出脚底预警圈。
   */
  function burning(x, y, size) {
    const t = reduced ? .12 : f.sceneTime;
    for (const side of [-1, 1]) {
      const h = 32 + 6 * Math.sin(t * 12 + side);
      emberRain.draw(c, 'jet', x + 19 * side * size, y - (h / 2 + 6) * size, side * 18 * size,
        h * size, side * .28, .93);
      if (reduced) continue;
      for (let j = 0; j < 3; j++) {
        const q = (t * 1.47 + j / 3 + side * .12 + 1) % 1;
        glint(c, x + side * (18 + 11 * Math.sin(j + 4 * q)) * size, y - (24 + 55 * q) * size,
          (1 - q) * 5 * size, j ? gold : red, -.75);
      }
    }
  }

  const lightningEdge = new Path2D('M0 4L24 -57L9 -50L47 -110L28 -103L70 -171L9 -91L24 -93L-10 -32L6 -39Z');
  const lightningCore = new Path2D('M0 0L17 -51L0 -40L35 -102L17 -95L69 -170L25 -99L40 -105L5 -45L20 -53Z');
  /**
   * @param {boolean} storm 万雷的群体落雷 @param {number} t 命中后秒数
   * @returns {void} 雷道由有棱角的宽刃、纸白内芯和两股分叉组成，沿落点向上收短。
   */
  function thunder(storm, t) {
    const color = storm ? violet : gold;
    const reach = (storm ? 1.16 : .94) * (1 - easePhase(t, .09, .31));
    if (reach > 0) {
      c.save();
      c.scale(storm ? -1 : 1, reach);
      c.lineJoin = 'miter';
      c.miterLimit = 3;
      c.strokeStyle = ink;
      c.lineWidth = 4;
      c.stroke(lightningEdge);
      c.fillStyle = color;
      c.fill(lightningEdge);
      c.fillStyle = paper;
      c.fill(lightningCore);
      for (const side of [-1, 1]) {
        const x = side > 0 ? 10 : 28, y = side > 0 ? -43 : -96;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + side * 28, y - 21);
        c.lineTo(x + side * 23, y - 11);
        c.lineTo(x + side * 52, y - 36);
        for (const [tone, w] of [[ink, 5], [color, 3.6], [paper, 1.4]]) {
          c.lineWidth = w;
          c.strokeStyle = tone;
          c.stroke();
        }
      }
      c.restore();
    }
    glint(c, 0, 0, 33 * (1 - easePhase(t, .05, .19)), color, -.3);
    glint(c, 0, 0, 27 * (1 - easePhase(t, .06, .14)), color, .5);
    if (!reduced) burst(t, color, 8);
  }

  /**
   * @param {number} t 局部秒数 @param {string} color 元素色 @param {number} count 碎片数
   * @returns {void} 有初速、阻力和下坠的切面碎片。采样不消耗游戏随机数。
   */
  function burst(t, color, count) {
    const spread = 1 - Math.exp(-11 * t);
    for (let i = 0; i < count; i++) {
      const a = i * 2.4 - .43, r = 8 + (26 + 10 * (i % 4)) * spread;
      const s = (1 - easePhase(t, .08, .35)) * (i % 3 + 2);
      c.save();
      c.translate(Math.cos(a) * r, Math.sin(a) * r * .76 + t * t * 215);
      c.rotate(a + t * 5);
      c.scale(s, s);
      c.beginPath();
      c.moveTo(-2, 0);
      c.lineTo(1, -1);
      c.lineTo(2, .1);
      c.lineTo(.2, .75);
      c.closePath();
      c.fillStyle = color;
      c.strokeStyle = ink;
      c.lineWidth = .5;
      c.stroke();
      c.fill();
      c.fillStyle = paper;
      c.beginPath();
      c.moveTo(-2, 0);
      c.lineTo(1, -1);
      c.lineTo(.35, -.1);
      c.fill();
      c.restore();
    }
  }

  /**
   * @param {object} e 追击事件 @param {number} t 命中后秒数
   * @returns {void} 分身从斩线末端穿出。回响反向收刀，百鬼夜行叠交叉双刃。
   */
  function shadow(e, t) {
    const link = e.kind === 'link', ghost = e.tome === 'star';
    const color = link ? sky : violet;
    const p = 1 - (1 - clamp01(t / .31)) ** 3;
    if (!reduced && (!ghost || e.crest)) {
      const x = -113 + 46 * p;
      lotusInk.draw(c, 'brush', x - 20, 10, 142, 49, -.17, .85);
      puppet(e.u.id, x, 44, .94, .94, 'attack', swingTime(.29 + t), .91);
    }
    const cut = (dir) => {
      const points = [[-123, dir * 29], [16, dir * 39], [64, dir * -78]];
      const head = .78 + .22 * p, tail = .02 + .46 * p;
      for (const [tone, width] of [[night, 21], [color, 16], [paper, 7]])
        clanStroke(c, points, tail, head, width * (1 - .52 * p), tone);
      clanStroke(c, [[-108, dir * 41], [6, dir * 52], [72, dir * -62]], tail + .09, head, 3, color);
    };
    // 鬼面所在的主目标交给禁术的两道长斩，其他敌人只保留各自的命中线。
    if (!e.crest) cut(e.tome === 'echo' ? -1 : 1);
    glint(c, 0, 0, 31 * (1 - easePhase(t, .04, .17)), color, .21);
    if (!reduced) burst(t, color, ghost ? 8 : 4);
  }

  const shieldEdge = new Path2D('M0 -29L22 -19L19 5Q15 20 0 31Q-15 20 -19 5L-22 -19Z');
  const shieldLight = new Path2D('M0 -29L0 31Q-15 20 -19 5L-22 -19Z');
  const shieldFacet = new Path2D('M0 -20L13 -13L9 4L0 18L4 -9Z M-15 -13L0 -20L-6 -11L-10 4Z');
  /**
   * @param {number} t 受击后秒数 @returns {void} 盾面斜挡在身前，保留人物与受伤读数。
   */
  function shield(t) {
    c.translate(23 + 7 * easePhase(t, 0, .11), 5);
    c.rotate(.16);
    c.strokeStyle = ink;
    c.lineWidth = 5;
    c.stroke(shieldEdge);
    c.fillStyle = slate;
    c.fill(shieldEdge);
    c.fillStyle = sky;
    c.fill(shieldLight);
    c.fillStyle = night;
    c.fill(shieldFacet);
    c.strokeStyle = paper;
    c.lineWidth = 2;
    c.stroke(shieldEdge);
    c.scale(.72, .72);
    c.stroke(shieldEdge);
    glint(c, -15, -25, 24, sky, -.37);
    if (!reduced) burst(t, sky, 5);
  }

  /**
   * @param {object} e 战斗事件 @param {number} age 战斗秒数 @param {boolean} back 角色后景层
   * @returns {void} 只画已结算的点，火龙卷、雷暴、追击都不重新选敌。
   */
  function paint(e, age, back) {
    if (age < 0 || age >= forbiddenStage.duration) return;
    if (e.crest && !f.transition) forbiddenArt.draw(c, e, age, back, reduced, label, f);
    if (back || age >= .36 || !e.pos) return;
    const { x, y, size } = e.pos;
    const s = Math.min(1.12, Math.max(.8, size));
    const t = reduced ? .065 : age;
    c.save();
    c.globalAlpha *= 1 - easePhase(age, reduced ? .21 : .13, .36);
    c.translate(x, y - 55 * size);
    c.scale(s, s);
    if (e.kind === 'bolt' || e.kind === 'storm') thunder(e.kind === 'storm', t);
    if (e.kind === 'link' || e.kind === 'shadow') shadow(e, t);
    if (e.kind === 'flame' && e.tome !== 'sun') {
      const r = 47 + easePhase(t, 0, .27) * 29;
      emberRain.draw(c, 'ring', 0, 3, r * 2, r * 2, -t * 7);
      emberRain.draw(c, 'blast', 0, 25, 130, 68, 0, .93);
    }
    if (e.kind === 'burn') {
      draw(c, 'flame', 0, 13 - 54 * t, 59, 53, -.33);
      glint(c, 0, 19 - 54 * t, 14, gold);
    }
    if (e.kind === 'enemy' && has('guard')) {
      if (f.guard > f.time) glint(c, 45, 0, 28, sky, -.35);
      else shield(t);
    }
    if (e.type === 'break' && has('crush')) {
      if (!reduced) burst(t, amber, 11);
      glint(c, 0, 0, 34 * (1 - easePhase(t, .04, .19)), gold, -.6);
      lotusEdge.draw(c, 'flash', 27, -12, 146, 68, -.42, 1 - easePhase(t, 0, .25));
    }
    if (e.tome === 'drain') {
      c.translate(0, 9 - 58 * t);
      ring(c, 31, -t * 5, jade, 9);
      ring(c, 28, t * 4, paper, 3);
      glint(c, 0, 0, 26, jade);
    }
    if (e.crit && has('crit')) glint(c, -8, -7, 40, red, -.55);
    c.restore();
  }
  return { marks, observe, burning, paint };
}
