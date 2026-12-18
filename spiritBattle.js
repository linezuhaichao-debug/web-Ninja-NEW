'use strict';
// 前摇和落点由战场决定，鼓槌、狐尾、葫芦和双镰直接采样导出的同一套骨架。
const spiritAtlas = new Image();
spiritAtlas.src = 'assets/beasts.png';
const beasts = new Map([7, 8, 9, 10, 11].map((id) => [id, createPuppet(id, spiritAtlas)]));
/**
 * @param {CanvasRenderingContext2D} c 战场或动作册的画布
 * @param {object} fx 共用的墨线、冰刺和色块绘制方法
 * @param {boolean} reduced 减少动态时在落点直接显形
 * @returns {Function} 以脚下坐标、体型和目标列表绘制本次出招的独立弹道
 */
function spiritTrails(c, fx, reduced) {
  const { ink, paper, red, wine, jade, gold, sky, slate } = pigment;
  const foxFire = new Path2D('M-37 2 Q-21 5 -13 -5 L-23 -11 Q8 -16 11 -4 Q18 11 -7 11 L-3 7 Q-21 14 -37 2Z');
  const drop = new Path2D('M0 -17 Q-13 -2 -5 5 Q0 10 5 4 Q10 -1 0 -17Z');
  function mark(path, fill, edge) {
    c.fillStyle = fill;
    c.fill(path);
    c.lineWidth = 1.75;
    c.strokeStyle = edge;
    c.stroke(path);
  }
  function attack(id, p, x, y, scale, q) {
    const tx = p.x,
      ty = p.y - p.size * 53;
    if (id === 8) {
      // Foxfire leaves the open tail fan and curls down into the enemy rank.
      const sx = x - 25 * scale,
        sy = y - 68 * scale,
        arc = (42 + 17 * p.u.lane) * scale;
      const bx = sx + (tx - sx) * q,
        by = sy + (ty - sy) * q - arc * Math.sin(q * Math.PI);
      c.save();
      c.translate(bx, by);
      c.rotate(Math.atan2(ty - sy - arc * Math.PI * Math.cos(q * Math.PI), tx - sx));
      c.scale(scale, scale);
      mark(foxFire, wine, ink);
      fx.shape(
        [
          [-22, 4],
          [-6, -4],
          [-11, -8],
          [4, -7],
          [10, 2],
          [3, 8],
        ],
        red,
      );
      fx.oval(2, 1, 6, 4, paper);
      c.restore();
      return;
    }
    if (id === 9) {
      const ax = x + 46 * scale,
        ay = y - 3;
      const ex = ax + (tx - ax) * q,
        ey = ay + (p.y - ay) * q;
      const track = [
        [ax, ay],
        [(ax + ex) / 2 - 6, (ay + ey) / 2 + 6],
        [ex, ey],
      ];
      fx.line(track, slate, 5);
      fx.line(track, sky, 2);
      fx.spires(ex, ey, 20 * scale, q, inkPalette[7], true);
      return;
    }
    const ax = x + (id === 7 ? 28 : 26) * scale;
    const ay = y - 41 * scale;
    c.save();
    c.translate(ax, ay);
    c.rotate(Math.atan2(ty - ay, tx - ax));
    const length = Math.hypot(tx - ax, ty - ay) * q;
    c.translate(length, 0);
    if (id === 11) {
      // 镰鼬的两道弧光与腕刃同形。
      const crescent = new Path2D('M-25 -22Q20 -7 -17 24Q2 -6 -25 -22Z');
      mark(crescent, gold, ink);
      c.translate(-8, 2);
      c.scale(0.78, 0.78);
      mark(crescent, paper, ink);
    } else if (id === 7) {
      // 两圈由鼓面推出的火纹。
      for (const d of [0, 12]) {
        c.beginPath();
        c.ellipse(-d, 0, 9, 12 + 9 * q, -0.12, -1.99, 1.99);
        c.lineWidth = 5;
        c.strokeStyle = wine;
        c.stroke();
        c.lineWidth = 2.75;
        c.strokeStyle = d ? red : gold;
        c.stroke();
      }
    }
    c.restore();
  }
  function rain(x, y, p, q, scale) {
    const sx = x + 35 * scale,
      sy = y - 62 * scale;
    const bx = sx + (p.x - sx) * q,
      by = sy + (p.y - 69 * p.size - sy) * q - Math.sin(q * Math.PI) * 32;
    c.save();
    c.translate(bx, by);
    mark(drop, jade, ink);
    fx.oval(-2, 1, 1.7, 3, paper);
    c.restore();
  }
  return (id, big, v, x, y, unit, foes, allies) => {
    if (v < 0.59 || v >= 1.12) return;
    c.save();
    c.globalAlpha *= 1 - easePhase(v, 1, 1.12);
    const q = reduced ? 1 : easePhase(v, 0.59, 1);
    if (id === 10) for (const p of allies) rain(x, y, p, q, unit);
    else if (!big) for (const p of foes) attack(id, p, x, y, unit, q);
    c.restore();
  };
}
/**
 * @param {CanvasRenderingContext2D} c 战场画布
 * @param {object} fx 共用战斗特效
 * @param {boolean} reduced 是否降低移动幅度
 * @returns {Function} 按战斗秒数和锁定目标采样骨架、特效和弹道
 */
function spiritPainter(c, fx, reduced) {
  const landings = new WeakMap();
  const trails = spiritTrails(c, fx, reduced);
  const { ink } = pigment;
  return function drawCast(cast, t, h, foes, allies, focus) {
    const { id, super: big } = cast;
    const hit = big ? AWAKEN_HIT : SKILL_HIT,
      end = big ? AWAKEN_DURATION : SKILL_DURATION;
    const v = t < hit ? t / hit : 1 + (t - hit) / (end - hit);
    if (v <= 0 || v >= 2 || !spiritAtlas.naturalWidth) return;
    const unit = Math.min(1, h / 485) * (big ? 1.06 : 0.9);
    const startX = [154, 185, 168, 169, 144][id - 7];
    const perch = Math.max(h * 0.565, 118 + unit * 137);
    const launch = id === 11 ? 0.67 : 0.5;
    if (!landings.has(cast) && focus?.u && v >= launch)
      landings.set(cast, { x: focus.u.x, lane: focus.u.lane });
    const target = landings.get(cast) || focus?.u;
    const ground = h * (0.675 + (target?.lane ?? 1) * 0.126);
    const advance = easePhase(v, launch, 1.03),
      exit = easePhase(v, 1.24, 1.94);
    let x = startX,
      y = perch,
      floor = perch;
    if (!reduced && big && id !== 7) {
      const near = Math.min(275, (target?.x ?? 270) - [46, 73, 48, 62, 40][id - 7] * unit);
      x += (near - x) * advance;
      floor += (ground - perch) * advance * (id === 8 ? 0.25 : id === 10 ? 0.4 : 1);
      // 跃起高度来自骨架。此处只负责追踪敌人。太鼓固定在召唤点，狸单独起跳。
      y =
        floor -
        unit * ([0, 6, 8, 10, 4][id - 7] * Math.sin(Math.PI * advance) + (id === 8 ? 28 * advance : 0));
      if (id === 11) x += exit * 180;
    }
    c.save();
    c.globalAlpha *= easePhase(v, 0, 0.14) * (1 - easePhase(v, 1.52, 1.92));
    fx.oval(x, floor + 2, unit * 42, unit * 4, ink + '8a');
    c.save();
    c.translate(x, y);
    c.scale(unit, unit);

    // 减少动态时，关节沿原轨道围绕命中姿势小幅运动，时钟不跳帧。
    const clip = big ? 'awaken' : 'skill';
    beasts.get(id)(c, clip, t, reduced ? { clip, t: hit, weight: 0.76 } : undefined);
    c.restore();
    if (!big || id === 10) trails(id, big, v, x, y, unit, foes, allies);
    c.restore();
  };
}
