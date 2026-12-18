'use strict';
// Production drawings from design/spirit-concept.png, packed by export-spirits.cjs.
// Each key has a pivot picked on its actual pose. The feet are planted in
// ground poses; the raptor's origin follows the shoulder, not the wingtips.
const spiritAtlas = new Image();
spiritAtlas.src = 'assets/spirit-actions.png';
const spiritKeys = {
  7: {
    times: [0, 0.11, 0.25, 0.39, 0.47, 0.55, 0.64, 0.77, 0.93, 1.02, 1.15, 1.42],
    x: [195, 199, 218, 199, 193, 193, 200, 201, 185, 197, 201, 197],
    y: [309, 307, 305, 306, 310, 295, 284, 273, 279, 304, 301, 310],
  },
  8: {
    times: [0, 0.1, 0.17, 0.28, 0.41, 0.51, 0.62, 0.74, 0.91, 1, 1.15, 1.48],
    x: [151, 152, 158, 159, 161, 163, 164, 178, 183, 161, 147, 144],
    y: [269, 283, 284, 283, 295, 298, 303, 305, 314, 302, 300, 301],
  },
  9: {
    times: [0, 0.11, 0.18, 0.29, 0.41, 0.51, 0.62, 0.72, 0.89, 0.99, 1.1, 1.4],
    x: [190, 194, 193, 192, 189, 191, 195, 196, 197, 193, 194, 193],
    y: [283, 283, 282, 283, 294, 294, 294, 294, 299, 289, 289, 289],
  },
  10: {
    times: [0, 0.11, 0.2, 0.3, 0.4, 0.52, 0.64, 0.78, 0.9, 0.99, 1.23, 1.54],
    x: [182, 181, 182, 182, 178, 181, 175, 176, 177, 181, 179, 191],
    y: [290, 296, 298, 299, 317, 317, 315, 315, 319, 317, 306, 294],
  },
  11: {
    times: [0, 0.1, 0.2, 0.32, 0.43, 0.51, 0.6, 0.78, 0.95, 1.16, 1.36, 1.6],
    x: [251, 249, 244, 240, 237, 239, 225, 236, 235, 234, 233, 231],
    y: [220, 221, 218, 218, 173, 143, 144, 174, 177, 197, 151, 171],
  },
};
function spiritPainter(c, fx, reduced) {
  const landings = new WeakMap();
  const wingbeat = [0, 1, 2, 3, 2, 1, 0, 4, 5, 6];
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
    const ay = y + (id === 7 ? -41 : id === 10 ? -54 : 20) * scale;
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
  return function drawCast(cast, t, h, foes, allies, focus) {
    const { id, super: big } = cast;
    const hit = big ? AWAKEN_HIT : SKILL_HIT,
      end = big ? AWAKEN_DURATION : SKILL_DURATION;
    const v = t < hit ? t / hit : 1 + (t - hit) / (end - hit);
    if (v <= 0 || v >= 2 || !spiritAtlas.naturalWidth) return;
    const tiger = id === 7,
      bird = id === 11;
    const unit = Math.min(1, h / 485) * (big ? 1.03 : 0.88);
    const key = spiritKeys[id];
    let frame = 0;
    while (frame < 11 && v >= key.times[frame + 1]) frame++;
    if (big && bird && v < 0.78) frame = wingbeat[Math.floor((v / 0.78) * wingbeat.length)];
    if (reduced) frame = v < 1 ? 7 : 9;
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
      if (tiger || bird) {
        const tx = Math.min(326, (target?.x ?? 270) - (bird ? 48 : 41) * unit);
        const ground = h * (0.675 + (target?.lane ?? 1) * 0.126);
        const u = clamp01((v - launch) / (1.045 - launch));
        x += (tx - startX) * travel;
        if (tiger) {
          // Ballistic arc, then a planted landing and shoulder compression.
          y += (ground - perch) * travel - 4 * u * (1 - u) * 38 * unit;
        } else {
          const high = perch - unit * (20 + 17 * easePhase(v, 0.29, 0.62));
          y = high + (ground - 67 * unit - high) * travel - 106 * unit * exit;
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
    const s = unit * 0.405;
    const sx = (frame % 6) * 400,
      sy = ((id - 7) * 2 + Math.floor(frame / 6)) * 348;
    const dx = x - key.x[frame] * s,
      dy = y - key.y[frame] * s;
    if (!bird && id !== 10) {
      const floor =
        tiger && !reduced ? perch + (h * (0.675 + (target?.lane ?? 1) * 0.126) - perch) * travel : y;
      fx.oval(x, floor + 2, unit * 47, unit * 5, ink + '9a');
    }
    c.drawImage(spiritAtlas, sx, sy, 400, 348, dx, dy, s * 400, s * 348);
    if (v >= 0.59 && v < 1.12) {
      c.globalAlpha *= 1 - easePhase(v, 1, 1.12);
      const q = reduced ? 1 : easePhase(v, 0.59, 1);
      if (id === 10) for (const p of allies) rain(x, y, p, q, unit);
      if (id !== 10 || big) for (const p of foes) attack(id, p, x, y, unit, q, big);
    }
    c.restore();
  };
}
