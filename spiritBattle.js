'use strict';
// 前摇和落点由战场决定，翅、尾、爪和龙身直接采样导出的同一套骨架。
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
  function attack(id, p, x, y, scale, q, big) {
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
    const ax = x + (id === 7 ? 51 : id === 10 ? 58 : 26) * scale;
    const ay = y + (id === 7 ? -41 : id === 10 ? -54 : -41) * scale;
    c.save();
    c.translate(ax, ay);
    c.rotate(Math.atan2(ty - ay, tx - ax));
    const length = Math.hypot(tx - ax, ty - ay) * q;
    c.translate(length, 0);
    if (id === 11) {
      fx.shape(
        [
          [-34, 0],
          [-10, -7],
          [6, 0],
          [-6, 7],
        ],
        gold,
      );
      fx.shape(
        [
          [-28, 0],
          [6, 0],
          [-6, 4],
        ],
        paper,
      );
    } else {
      const tiger = id === 7;
      const len = Math.min(big ? 77 : 52, length);
      for (let i = 0; i < (tiger ? 3 : 1); i++) {
        const offset = tiger ? (i - 1) * 8 : 0;
        c.beginPath();
        c.moveTo(0, offset);
        c.quadraticCurveTo(-0.5 * len, offset - 12, -len, offset - 2);
        c.quadraticCurveTo(-len * 0.32, offset, 0, offset + 4);
        c.fillStyle = tiger ? red : jade;
        c.fill();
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
    if (id !== 10 || big) for (const p of foes) attack(id, p, x, y, unit, q, big);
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
    const tiger = id === 7,
      bird = id === 11;
    const unit = Math.min(1, h / 485) * (big ? 1.03 : 0.88);
    const startX = tiger ? 158 : bird ? 175 : id === 8 ? 183 : 196;
    // Allow a taller rear silhouette without crossing the enemy warning.
    const perch = Math.max(h * 0.565, 132 + unit * 132);
    let x = startX,
      y = perch;
    const launch = bird ? 0.57 : 0.37;
    const travel = easePhase(v, launch, 1.045),
      exit = easePhase(v, 1.1, 1.95);
    const aim = focus?.u;
    if ((tiger || bird) && !landings.has(cast) && aim && v >= launch)
      landings.set(cast, { x: aim.x, lane: aim.lane });
    const target = landings.get(cast) || aim;
    if (!reduced) {
      if (big && (tiger || bird)) {
        const tx = Math.min(326, (target?.x ?? 270) - (bird ? 48 : 41) * unit);
        const ground = h * (0.675 + (target?.lane ?? 1) * 0.126);
        const u = clamp01((v - launch) / (1.045 - launch));
        x += (tx - startX) * travel;
        if (tiger) {
          // Ballistic arc, then a planted landing and shoulder compression.
          y += (ground - perch) * travel - 4 * u * (1 - u) * 38 * unit;
        } else {
          const high = perch - unit * 8;
          y = high + (ground - 8 * unit - high) * travel - 106 * unit * exit;
          x += exit * 134 - (19 - 14 * easePhase(v, 0, 0.62)) * (1 - travel);
        }
      } else if (id === 10) {
        y += unit * (8 * Math.cos(4 * v) - 7 * Math.sin(3 * v));
        x += unit * (13 * Math.sin(v * 3) - 10 + 32 * exit);
      } else if (id === 8) {
        y -= 15 * unit * (1 - easePhase(v, 0, 0.12));
      }
    }
    c.save();
    c.globalAlpha *= easePhase(v, 0, 0.14) * (1 - easePhase(v, 1.52, 1.92));
    if (!bird && id !== 10) {
      const floor =
        big && tiger && !reduced ? perch + (h * (0.675 + (target?.lane ?? 1) * 0.126) - perch) * travel : y;
      fx.oval(x, floor + 2, unit * 47, unit * 5, ink + '9a');
    }
    c.save();
    c.translate(x, y);
    c.scale(unit, unit);
    if (big) signatureArt(c, id, v, reduced);
    const sample = reduced ? (v < 1 ? hit * 0.58 : hit) : t;
    beasts.get(id)(c, big ? 'awaken' : 'skill', sample);
    c.restore();
    trails(id, big, v, x, y, unit, foes, allies);
    c.restore();
  };
}
