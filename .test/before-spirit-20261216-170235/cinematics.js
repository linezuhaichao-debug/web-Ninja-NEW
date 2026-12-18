'use strict';
// All effect paths share the battlefield's 400-unit portrait coordinates.
const styleFor = [0, 1, 2, 3, 4, 5, null, 0, 6, 7, 8, 5];
const inkPalette = [
  ['red', 'gold'],
  ['jade', 'gold'],
  ['amber', 'gold'],
  ['night', 'violet'],
  ['slate', 'sky'],
  ['gold', 'amber'],
  ['wine', 'red'],
  ['sky', 'mist'],
  ['slate', 'jade'],
].map(([shade, light]) => [pigment[shade], pigment[light], pigment.paper]);
const fullTurn = Math.PI * 2;
const easePhase = (t, a, b) => {
  const v = clamp01((t - a) / (b - a));
  return v * v * (3 - 2 * v);
};
function inkEffects(c) {
  function oval(x, y, w, h, color) {
    c.beginPath();
    c.ellipse(x, y, w, h, 0, 0, fullTurn);
    c.fillStyle = color;
    c.fill();
  }
  function line(p, color, w) {
    c.beginPath();
    for (const [x, y] of p) c.lineTo(x, y);
    c.lineWidth = w;
    c.strokeStyle = color;
    c.stroke();
  }
  function shape(p, color) {
    c.beginPath();
    for (const [x, y] of p) c.lineTo(x, y);
    c.closePath();
    c.fillStyle = color;
    c.fill();
  }
  function glow(x, y, r, color, amount = 1) {
    if (r < 1) return;
    // A cut-paper halo keeps the centre clear for the caster.
    c.save();
    c.globalAlpha *= amount * 0.55;
    ring(x, y, r * 0.83, color, Math.min(8, r * 0.14), -2.65, 0.36);
    ring(x, y, r * 0.92, color, Math.min(3, r * 0.07), 0.55, 2.85);
    c.restore();
  }
  function ring(x, y, r, col, w, start = 0, end = fullTurn) {
    if (r <= 0) return;
    c.beginPath();
    c.arc(x, y, r, start, end);
    c.strokeStyle = col;
    c.lineWidth = w;
    c.stroke();
  }
  function seal(x, y, r, t, pal) {
    if (r <= 0) return;
    c.save();
    c.translate(x, y);
    c.rotate(t);
    ring(0, 0, r, pal[1], 1.25);
    ring(0, 0, r * 0.949, pal[1], 0.65);
    ring(0, 0, r * 0.815, pal[2], 1);
    for (let i = 0; i < 12; i++) {
      c.rotate(fullTurn / 12);
      line(
        [
          [0, -r * 0.95],
          [0, -r * 0.83],
        ],
        pal[1],
        1.5,
      );
      for (let k = 1; k < 5; k++) {
        c.save();
        c.rotate((k * fullTurn) / 60);
        line(
          [
            [0, -r * 0.94],
            [0, -r * 0.9],
          ],
          pal[1],
          0.9,
        );
        c.restore();
      }
      if (i % 2)
        shape(
          [
            [0, -r * 1.055],
            [r * 0.036, -r * 0.98],
            [0, -r * 0.84],
            [-r * 0.036, -r * 0.98],
          ],
          pal[2],
        );
      else ring(0, -r * 0.89, r * 0.042, pal[2], 1);
    }
    c.rotate(-t * 1.4);
    for (let i = 0; i < 3; i++) {
      c.rotate(fullTurn / 3);
      ring(0, 0, r * 0.766, pal[2], 2, 0.09, 1.7);
      c.beginPath();
      c.moveTo(0, -r * 0.61);
      c.quadraticCurveTo(r * 0.2, -r * 0.68, r * 0.48, -r * 0.46);
      c.quadraticCurveTo(r * 0.01, -r * 0.69, r * 0.065, -r * 0.49);
      c.fillStyle = pal[1];
      c.fill();
      oval(0, -r * 0.546, r * 0.083, r * 0.083, pal[1]);
      oval(0, -r * 0.546, r * 0.033, r * 0.033, pigment.wine);
    }
    c.restore();
  }
  function crescent(x, y, r, angle, stretch, pal, sweep = 1) {
    if (sweep <= 0 || r < 2) return;
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(1, stretch);
    const start = -2.5,
      end = start + 4.28 * sweep;
    for (let k = 0; k < 4; k++) {
      const pts = [],
        edge = [];
      for (let i = 0; i <= 42; i++) {
        const v = i / 42,
          a = start + v * (end - start),
          cs = Math.cos(a),
          sn = Math.sin(a);
        const rad = r * (1 - k * 0.035);
        const width =
          r *
          [0.36, 0.225, 0.085, 0.022][k] *
          Math.pow(Math.sin(v * Math.PI), 0.8) *
          (1 - 0.2 * Math.sin(23 * v));
        pts.push([cs * rad, sn * rad]);
        edge.unshift([cs * (rad - width), sn * (rad - width)]);
      }
      shape([...pts, ...edge], [pal[0] + '77', pal[0], pal[1], pigment.paper][k]);
    }
    ring(0, 0, r * 1.04, pal[1], 1.15, start + 0.2, end - 0.04);
    if (sweep > 0.4) ring(0, 0, r * 0.74, pal[2], 0.85, start + 0.33, end - 0.6);
    c.restore();
  }
  // The values are local offsets from the edge attachment, in atlas units.
  // Only the last 60 ms of the upswing leave ink. Use the rig sample so the
  // leading point holds for the same two frames as the contact pose.
  const edgeLength = [51, 0, 58, 44, 61, 0];
  function meleeSweep(p, t, reduced) {
    if (t < -0.06 || t >= 0.21) return;
    const id = p.u.id,
      heavy = id === 2,
      pal = inkPalette[styleFor[id]];
    const swing = easePhase(t, -0.06, 0);
    const fade = easePhase(t, 0.035, 0.21);
    const { x, y, c: cos, s: sin } = p.hand;
    const reach = edgeLength[id];
    const tx = (x - p.x) / p.size + reach * cos;
    const ty = (y - p.y) / p.size + reach * sin;
    const width = (heavy ? 32 : id === 3 ? 19 : 24) * swing * (1 - fade);
    c.save();
    c.translate(p.x, p.y);
    c.scale(p.size, p.size);
    c.globalAlpha *= (reduced ? 0.72 : 1) * (1 - fade) * Math.min(1, swing * 4);
    // A stack of tapered brush strokes. Pull in the tail as the hand recovers.
    const tail = -12 + 77 * fade;
    const lift = reduced ? 0 : easePhase(t, 0.033, 0.12);
    const follow = easePhase(t, -0.032, 0.015);
    const tipX = tx + 3 * swing + 11 * lift;
    const tipY = ty - 31 * follow - 41 * lift;
    const bendX = tipX + 6 * follow + 15 * lift;
    const bendY = 6 + 11 * swing - 42 * fade;
    function brush(outside, inside, col) {
      c.fillStyle = col;
      c.beginPath();
      c.moveTo(tail, -23 + 8 * fade);
      c.quadraticCurveTo(bendX - outside, bendY - outside, tipX, tipY);
      c.quadraticCurveTo(bendX - inside, bendY - inside, tail, -23 + 8 * fade);
      c.fill();
    }
    brush(-3, width + 3, pigment.ink);
    brush(0, width, pal[0]);
    brush(width * 0.04, width * 0.56, pal[1]);
    brush(width * 0.08, width * 0.3, pigment.paper);
    if (swing > 0.6 && !reduced) {
      c.translate(5, 4);
      brush(-4, -1, pal[1]);
      c.translate(-19, -11);
      brush(9, id === 3 ? 15 : 12, pal[1]);
    }
    c.restore();
  }
  // Impacts are anchored at the struck actor. No interpolation across lanes.
  function meleeImpact(id, size, t, distant, reduced) {
    if (t >= 0.31) return;
    const pal = inkPalette[styleFor[id]];
    const open = reduced ? 1 : easePhase(t, 0, 0.065);
    const close = easePhase(t, 0.07, 0.31);
    const scale = Math.min(1.12, Math.max(0.84, size));
    c.save();
    c.scale(scale, scale);
    if (id === 2) {
      // A blunt impact breaks into angular chips instead of a cut.
      const r = (distant ? 47 : 38) * (0.65 + 0.35 * open + 0.27 * close);
      for (let i = 0; i < 9; i++) {
        c.rotate(fullTurn / 9);
        const d = r * (i % 2 ? 0.73 : 1.08);
        c.beginPath();
        c.moveTo(d * (0.4 + 0.55 * close), 0);
        c.lineTo(d * 0.76, -4);
        c.lineTo(d, -7);
        c.lineTo(d * 0.83, 2);
        c.closePath();
        c.strokeStyle = pigment.ink;
        c.lineWidth = 2;
        c.stroke();
        c.fillStyle = pal[i % 3];
        c.fill();
      }
    } else {
      c.rotate(id === 3 ? -0.94 : id === 4 ? -0.45 : -0.71);
      const length = (distant ? 78 : 47) * (0.67 + 0.33 * open);
      const width = (distant ? 8 : 4) * (1 - close);
      // Open a dark seam edged with the wielder's colour and a white core.
      function slash(r, w, col) {
        c.beginPath();
        c.moveTo(-r, 0);
        c.lineTo(-r * 0.15, -w);
        c.lineTo(r, 0);
        c.lineTo(r * 0.21, w);
        c.closePath();
        c.fillStyle = col;
        c.fill();
      }
      slash(length, width * 1.4, pigment.ink);
      slash(length, width * 1.12, id === 0 ? pal[0] : pal[1]);
      if (distant) slash(length * 0.85, width * 0.68, pigment.ink);
      slash(length * 1.11, width * 0.28, pigment.paper);
      if (distant && !reduced) {
        c.save();
        for (let side = 0; side < 2; side++) {
          c.rotate(Math.PI);
          const gap = 9 + 12 * close;
          c.beginPath();
          c.moveTo(-length * 0.74, gap + 2);
          c.lineTo(9, gap - 2);
          c.lineTo(-2, gap + 1);
          c.lineTo(31, gap + 3);
          c.lineTo(-21, gap + 4);
          c.lineTo(-13, gap + 1);
          c.fillStyle = pal[1];
          c.fill();
        }
        c.restore();
      }
      if (t < 0.1) {
        c.rotate(id === 3 ? 1.88 : Math.PI / 2);
        const r = (id === 3 && distant ? 43 : 23) * (1 - t * 8);
        slash(r * 1.24, width * 0.97, pal[1]);
        slash(r, width * 0.58, pigment.paper);
      }
    }
    c.restore();
  }
  function flower(x, y, size, angle, pal, butterfly = false) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(size, size);
    if (butterfly) {
      for (let j = 0; j < 2; j++) {
        c.scale(-1, 1);
        c.beginPath();
        c.moveTo(0, 0);
        c.bezierCurveTo(0.28, -0.87, 0.95, -1.06, 1.15, -0.94);
        c.quadraticCurveTo(1.07, -0.24, 0.45, 0);
        c.quadraticCurveTo(1.02, 0.29, 0.47, 0.99);
        c.lineTo(0, 0.12);
        c.fillStyle = pal[0];
        c.fill();
        c.strokeStyle = pal[2];
        c.lineWidth = 0.056;
        c.stroke();
        oval(0.61, -0.43, 0.17, 0.13, pal[1]);
        oval(0.44, 0.38, 0.1, 0.16, pal[2]);
      }
    } else {
      for (let i = 0; i < 5; i++) {
        c.rotate(fullTurn / 5);
        c.beginPath();
        c.moveTo(0, 0);
        c.quadraticCurveTo(-0.64, -0.66, -0.12, -1.04);
        c.lineTo(0, -0.91);
        c.lineTo(0.12, -1.04);
        c.quadraticCurveTo(0.64, -0.66, 0, 0);
        c.fillStyle = pal[1];
        c.fill();
        line(
          [
            [0, 0],
            [0, -0.75],
          ],
          pal[0],
          0.042,
        );
      }
      oval(0, 0, 0.16, 0.16, pigment.paper);
    }
    c.restore();
  }
  function bolt(x, y, h, t, pal, width) {
    const points = [];
    for (let i = 0; i < 13; i++) {
      const k = i / 12,
        px =
          x +
          h *
            (Math.sin(i * 77 + Math.floor(t * 20)) * 0.077 + Math.sin(k * 14) * 0.063) *
            Math.sin(k * Math.PI);
      points.push([px, y - h * k]);
      if (i === 4 || i === 8) {
        const sign = i === 4 ? 1 : -1;
        line(
          [
            [px, y - h * k],
            [px + sign * h * 0.12, y - h * (k + 0.07)],
            [px + sign * h * 0.1, y - h * (k + 0.15)],
            [px + sign * h * 0.23, y - h * (k + 0.27)],
          ],
          pal[1],
          width * 0.32,
        );
      }
    }
    line(points, pal[0] + '66', width * 4.5);
    line(points, pal[1], width * 1.75);
    line(points, pigment.paper, width * 0.7);
  }
  function spires(x, y, r, amount, pal, ice) {
    c.save();
    c.translate(x, y);
    for (let j = -3; j <= 3; j++) {
      const dx = r * j * 0.28,
        h = r * (0.52 + 0.55 * Math.abs(Math.cos(j * 7.8))) * amount,
        w = r * 0.166;
      const top = [dx + dx * 0.28, -h];
      const left = [dx - w * 0.67, -h * 0.62];
      shape(
        [[dx - w, 0], left, top, [dx + w, -h * 0.59], [dx + w * 0.9, 0]],
        ice ? pigment.slate : pigment.wine,
      );
      shape([[dx - w, 0], left, top, [dx, -h * 0.35]], pal[0]);
      shape([left, top, [dx + w, -h * 0.59], [dx, -h * 0.48]], pal[1]);
      line([[dx - w, 0], left, top, [dx + w, -h * 0.59]], pal[2], 1.8);
    }
    c.restore();
  }
  function rays(x, y, r, t, pal, count) {
    for (let i = 0; i < count; i++) {
      const a = i * 2.4,
        dist = r * (0.5 + 0.5 * Math.sin(i * 34) ** 2),
        d = t * dist;
      const cs = Math.cos(a),
        sn = Math.sin(a);
      line(
        [
          [x + d * cs, y + d * sn],
          [x + (d + dist * 0.18) * cs, y + (d + dist * 0.18) * sn],
        ],
        pal[i % 3],
        i % 4 === 0 ? 2.8 : 1.1,
      );
    }
  }
  // Cast and impact animations. Each school has a distinct silhouette.
  function burst(id, x, y, r, t) {
    if (t < 0 || t >= 1) return;
    const k = styleFor[id],
      pal = inkPalette[k],
      p = 1 - (1 - t) ** 3;
    c.save();
    c.globalAlpha *= 1 - easePhase(t, 0.52, 1);
    glow(x, y, r * 0.84, pal[0], 0.62);
    if (k === 0 || k === 6) {
      for (let j = 0; j < 13; j++) {
        const v = j / 12 - 0.5,
          dx = x + r * v * 1.5,
          dy = y + r * (0.39 - 0.64 * v * v - 0.22 * t);
        const h = r * p * (0.45 + Math.sin(j * 16) ** 2 * 0.7);
        c.beginPath();
        c.moveTo(dx - r * 0.22, dy);
        c.bezierCurveTo(dx, dy - h * 0.5, dx - r * 0.33, dy - h * 0.54, dx + r * 0.23, dy - h * 1.5);
        c.quadraticCurveTo(dx, dy - h * 0.35, dx + r * 0.19, dy);
        c.fillStyle = pal[j % 2];
        c.fill();
      }
      crescent(x, y, r * (0.6 + p * 0.55), -0.6, 0.49, pal, p);
      if (k === 6)
        for (let i = 0; i < 5; i++)
          glow(x + Math.sin(i * 1.26 + t * 5) * r, y + Math.cos(i * 1.26 + t * 5) * r * 0.6, 18, pal[1]);
    } else if (k === 1 || k === 3) {
      for (let i = 0; i < 15; i++) {
        const a = i * 2.4 + t * 1.6,
          d = (0.4 + (i % 5) * 0.16) * r * p;
        flower(
          x + Math.cos(a) * d,
          y + Math.sin(a) * d * 0.7 - 25 * t,
          r * (0.05 + 0.054 * (i % 3)),
          a,
          pal,
          k === 3,
        );
      }
      if (k === 1) flower(x, y, r * 0.3 * p, t * 2, pal);
      else crescent(x, y, r * p, t * 3, 0.56, pal);
    } else if (k === 2 || k === 7) {
      spires(x, y + r * 0.47, r, p, pal, k === 7);
      c.save();
      c.translate(x, y + r * 0.46);
      c.scale(1, 0.23);
      ring(0, 0, r * p * 1.4, pal[2], 4);
      c.restore();
    } else if (k === 4) bolt(x, y + r * 0.4, r * 3.4, t, pal, 5.3);
    else {
      seal(x, y, r * p, t * 2, pal);
      for (let i = 0; i < 5; i++) crescent(x, y, r * (0.58 + i * 0.11), t * 2 + i * 0.54, 0.29, pal, p);
    }
    if (k !== 1) rays(x, y, r, t, pal, 15);
    c.restore();
  }
  return {
    oval,
    line,
    shape,
    glow,
    ring,
    seal,
    crescent,
    meleeSweep,
    meleeImpact,
    flower,
    bolt,
    spires,
    rays,
    burst,
  };
}

// The spirit portraits have weighted meshes. Sample them on the same clock as the move.
const spiritActors = new Map();
function drawSpirit(c, id, x, y, size, t) {
  if (!battleSheets[2].naturalWidth) return;
  if (!spiritActors.has(id)) {
    const canvas = document.createElement('canvas');
    spiritActors.set(id, { canvas, render: animateFigure(canvas, id, battleSheets[2]) });
  }
  const actor = spiritActors.get(id);
  actor.render(t * 1.7, (t * 1.27) % 0.88);
  c.save();
  c.filter = 'url(#print)';
  c.drawImage(actor.canvas, x - size * 0.625, y - size * 0.586, size * 1.25, size * 1.172);
  c.restore();
}

// The casting point comes from the rendered hand or summoned spirit.
// Each trail ends on a live fighter, with the last contact at AWAKEN_HIT.
function drawAwakening(c, fx, a, origin, targets, allies, reduced) {
  const { id } = a.cast;
  const pal = inkPalette[styleFor[id]],
    t = a.elapsed;
  const release = easePhase(t, 0.81, AWAKEN_HIT);
  const strength = easePhase(t, 0, 0.36) * (1 - easePhase(t, AWAKEN_HIT, 1.68));
  const { x, y, ground, base } = origin;
  c.save();
  c.globalAlpha *= strength;
  fx.glow(x, y, 18 + 12 * release, pal[1], 0.84);
  const time = reduced ? 0 : t;
  if (id === 1 || id === 3) fx.flower(x, y, 13, time * 2, pal, id === 3);
  else if (id === 5 || id === 11) fx.seal(x, y, 26, time, pal);
  else if (id === 4) fx.bolt(x, y, 43, time, pal, 2);
  else if (id === 2 || id === 9) {
    fx.crescent(x, y, 44, -2.4 + release * 3, 0.63, pal);
    c.save();
    c.translate(base + 25, ground);
    c.scale(1, 0.25);
    fx.ring(0, 0, 52 * release, pal[1], 3);
    c.restore();
  } else fx.crescent(x, y, 31, time * 5, 0.67, pal);
  if (t >= 0.81)
    for (const p of targets) {
      const tx = p.x,
        ty = p.y - p.size * 53;
      const dx = tx - x,
        dy = ty - y;
      const q = reduced ? 1 : release;
      c.save();
      if (id === 2 || id === 9) {
        const start = base + 25;
        const crack = [[start, ground]];
        for (let j = 1; j <= 7; j++) {
          const k = (j * q) / 7,
            width = Math.sin(Math.PI * k);
          const px = start + (tx - start) * k + Math.sin(j * 5 + p.u.lane) * width * 14;
          const py = ground + (p.y - ground) * k + Math.cos(j * 3 + p.u.lane) * width * 6;
          crack.push([px, py]);
          if (j === 3 || j === 5)
            fx.shape(
              [
                [px - 4, py + 2],
                [px + 11, py - 12],
                [px + 2, py],
              ],
              pal[0],
            );
        }
        fx.line(crack, pigment.ink, 5);
        fx.line(crack, pal[1], 2);
        const [px, py] = crack.at(-1);
        fx.spires(px, py, 23, release, pal, id === 9);
      } else if (id === 4) {
        c.translate(x, y);
        c.rotate(Math.atan2(dy, dx) + Math.PI / 2);
        fx.bolt(0, 0, Math.hypot(dx, dy) * q, time, pal, 3);
      } else if (id === 1 || id === 3 || id === 10) {
        for (let j = 0; j < 7; j++) {
          const a = Math.max(0, q - j * 0.108);
          const arc = Math.sin(a * Math.PI);
          fx.flower(x + dx * a + arc * 24, y + dy * a - arc * 29, 10 - j, time * 4 + j, pal, id === 3);
        }
      } else {
        const angle = Math.atan2(dy, dx);
        c.translate(x, y);
        c.rotate(angle);
        const length = Math.hypot(dx, dy) * q;
        // Tapered brush strokes open from the hand, then converge on contact.
        // Draw the outer and inner edges as two halves of one curved stroke.
        const width = Math.min(38, length * 0.42);
        const bend = dy > 0 ? -width : width;
        for (const offset of id === 7 ? [-14, 0, 14] : [0]) {
          for (const [w, color] of [
            [1, pal[0]],
            [0.56, pal[1]],
            [0.18, pal[2]],
          ]) {
            const tip = id === 7 ? offset * 0.75 : 0;
            const arc = bend + offset;
            const spread = width * w * (id === 7 ? 0.28 : 0.51);
            c.beginPath();
            c.moveTo(0, 0);
            c.quadraticCurveTo(length * 0.5, arc - spread, length, tip);
            c.quadraticCurveTo(length * 0.5, arc + spread, 0, 0);
            c.fillStyle = color;
            c.fill();
          }
        }
        if (id === 5) fx.seal(length, 0, 26, time, pal);
        else if (id === 11)
          fx.shape(
            [
              [length, 0],
              [length - 22, -15],
              [length - 13, 0],
              [length - 22, 15],
            ],
            pal[1],
          );
        else if (id !== 7) fx.crescent(length, 0, 28, -0.52, 0.94, pal, q * 0.62);
      }
      c.restore();
    }
  c.restore();
  if (t >= AWAKEN_HIT && (id === 1 || id === 10 || id === 5 || id === 2)) {
    for (const p of allies) {
      const q = (t - AWAKEN_HIT) / 0.64;
      c.save();
      c.globalAlpha *= 1 - clamp01(q);
      c.translate(p.x, p.y - 3);
      c.scale(1, 0.32);
      fx.seal(0, 0, 44 * p.size, time, pal);
      c.restore();
    }
  }
}
