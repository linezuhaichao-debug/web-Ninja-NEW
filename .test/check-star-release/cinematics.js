'use strict';
// All effect paths are in 400-unit portrait coordinates. The same drawing
// primitives are used at battlefield scale and at full screen for triples.
const styleFor = [0, 1, 2, 3, 4, 5, null, 0, 6, 7, 8, 5];
const inkPalette = [
  ['#ff3c1c', '#ffae36', '#ffefd0'],
  ['#ea5595', '#ffb1d1', '#b0fff2'],
  ['#d87821', '#ffc744', '#fff1ac'],
  ['#9c41ff', '#db94ff', '#ffd7fa'],
  ['#2852ff', '#5adfff', '#edfaff'],
  ['#f39522', '#ffdd80', '#fff5da'],
  ['#f43227', '#ff934d', '#fff8ed'],
  ['#117abb', '#58f0ff', '#d5fffd'],
  ['#03ac94', '#72ffcf', '#edfff5'],
];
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
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(0.44, color + '66');
    g.addColorStop(1, color + '00');
    c.save();
    c.globalAlpha *= amount;
    c.globalCompositeOperation = 'lighter';
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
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
      oval(0, -r * 0.546, r * 0.033, r * 0.033, '#2c1422');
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
      shape([...pts, ...edge], [pal[0] + '77', pal[0], pal[1], '#fffbe7'][k]);
    }
    ring(0, 0, r * 1.04, pal[1], 1.15, start + 0.2, end - 0.04);
    if (sweep > 0.4) ring(0, 0, r * 0.74, pal[2], 0.85, start + 0.33, end - 0.6);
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
      oval(0, 0, 0.16, 0.16, '#fff7bf');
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
    line(points, '#ffffff', width * 0.7);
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
      shape([[dx - w, 0], left, top, [dx + w, -h * 0.59], [dx + w * 0.9, 0]], ice ? '#316daa' : '#44242c');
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
        const fill = c.createLinearGradient(dx, dy - h, dx, dy + 2);
        fill.addColorStop(0, pal[j % 2] + 'da');
        fill.addColorStop(0.73, pal[j % 2] + 'a2');
        fill.addColorStop(1, pal[0] + '00');
        c.fillStyle = fill;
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
  return { oval, line, shape, glow, ring, seal, crescent, flower, bolt, spires, rays, burst };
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
  c.drawImage(actor.canvas, x - size * 0.625, y - size * 0.586, size * 1.25, size * 1.172);
}

function soloPainter(canvas) {
  const c = canvas.getContext('2d'),
    fx = inkEffects(c),
    reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let height,
    previous = -1,
    current = null;
  function backdrop(t, pal) {
    const cy = height * 0.429;
    const base = c.createLinearGradient(0, 0, 0, height);
    base.addColorStop(0, '#060716');
    base.addColorStop(0.38, '#171128');
    base.addColorStop(0.67, pal[0]);
    base.addColorStop(1, '#080711');
    c.fillStyle = base;
    c.fillRect(0, 0, 400, height);
    fx.glow(200, cy, 280, pal[0], 0.92);
    // A fixed moon, distant ridgelines and wind-cut clouds frame the moving caster.
    const moon = c.createLinearGradient(0, cy - 144, 0, cy + 145);
    moon.addColorStop(0, '#fff5d1');
    moon.addColorStop(0.62, pal[1]);
    moon.addColorStop(1, pal[0]);
    fx.oval(200, cy, 144, 144, moon);
    c.save();
    c.globalAlpha *= 0.24;
    for (let j = 0; j < 27; j++) {
      const dx = Math.sin(j * 47) * 117,
        dy = Math.cos(j * 18) * 127;
      if (dx * dx + dy * dy < 118 ** 2) fx.oval(200 + dx, cy + dy, 4 + (j % 5) * 4, 3 + (j % 4) * 5, pal[0]);
    }
    c.restore();
    for (let row = 0; row < 3; row++) {
      const pts = [[0, height]];
      for (let x = 0; x <= 400; x += 4) {
        const y =
          height * (0.565 + row * 0.049) -
          Math.abs(x - 200) * 0.32 +
          Math.sin(x * 0.04 + row * 3) * 16 +
          Math.sin(x * 1.25 + row) * 4;
        pts.push([x, y]);
      }
      fx.shape([...pts, [400, height]], ['#2b17338c', '#1c12299e', '#0e0d1d'][row]);
    }
    for (let j = 0; j < 12; j++) {
      const x = j % 2 ? 0 : 400,
        y = cy - 153 + ((j * 89) % 326),
        d = (j % 2 ? 1 : -1) * (42 + j * 9);
      fx.shape(
        [
          [x, y - 6],
          [x + d * 0.33, y - 3],
          [x + d * 0.28, y],
          [x + d, y + 5],
          [x, y + 7],
        ],
        '#140f27a1',
      );
    }
    const ground = height * 0.721;
    c.save();
    c.translate(200, ground);
    c.scale(1, 0.24);
    for (let j = 0; j < 3; j++)
      fx.ring(0, 0, 92 + j * 39 + ((reduced ? 0 : t * 39) % 39), pal[1] + '7a', 1.8);
    fx.seal(0, 0, 150, reduced ? 0 : t * 0.4, pal);
    c.restore();
    // Inked corners
    for (let j = 0; j < 19; j++) {
      const x = j % 2 ? 0 : 400,
        dir = x ? -1 : 1,
        w = (j * 37) % 188;
      fx.shape(
        [
          [x, height],
          [x, height - 50 - w * 0.53],
          [x + dir * w, height - 40 - w * 0.72],
          [x + dir * w * 0.55, height],
        ],
        '#05040b',
      );
      fx.shape(
        [
          [x, 0],
          [x, w * 0.79],
          [x + dir * w, w * 0.13],
          [x + dir * w * 0.55, 0],
        ],
        '#060510',
      );
    }
    c.save();
    c.globalAlpha *= 0.72;
    fx.seal(200, cy, 177, (reduced ? 0 : t) * 0.48, pal);
    c.restore();
  }
  function motif(id, t, x, y, pal, front) {
    const k = styleFor[id],
      s = easePhase(t, 0.1, 0.61),
      p = easePhase(t, 1.15, 1.37),
      r = (128 + s * 40) * (1 + p * 0.32);
    const v = reduced ? 0.5 : t;
    c.save();
    if (!front) {
      if (k === 0 || k === 6) {
        for (let j = 0; j < (k === 6 ? 9 : 5); j++) {
          const a = (j * fullTurn) / (k === 6 ? 9 : 5) + v * 2;
          fx.crescent(x, y, r * (0.51 + 0.08 * (j % 5)), a, 0.52, pal, s);
          fx.glow(x + Math.cos(a) * 149, y + Math.sin(a) * 118, 25, pal[0]);
        }
      } else if (k === 1 || k === 3) {
        for (let j = 0; j < 34; j++) {
          const a = j * 2.4 + v * 1.76,
            d = r * (0.4 + (j % 6) * 0.16);
          fx.flower(x + Math.cos(a) * d, y + Math.sin(a) * d * 1.46, 5 + (j % 5) * 4, a + 0.7, pal, k === 3);
        }
      } else if (k === 8) {
        for (let j = 0; j < 7; j++) {
          const a = (j * fullTurn) / 7 + v;
          fx.crescent(x, y, r * (0.76 + j * 0.065), a, 0.44, pal, s);
          fx.glow(x + Math.cos(a) * 176, y + Math.sin(a) * 148, 24, pal[1]);
        }
      } else if (k === 4) {
        for (let j = -2; j <= 2; j++) fx.bolt(x + j * 78, y + 107, 390 + (j % 2) * 60, v + j, pal, 3.2);
      } else if (k === 2 || k === 7) {
        fx.spires(200, y + 140, 232, 0.55 + s * 0.39 + p * 0.24, pal, k === 7);
        for (let j = 0; j < 22; j++) {
          const dx = Math.cos(j * 3.53) * (68 + (j % 4) * 35),
            dy = y + 94 - ((j * 71 + v * 128) % 355),
            w = 6 + (j % 5) * 4;
          fx.shape(
            [
              [200 + dx, dy - w],
              [200 + dx + w, dy],
              [200 + dx + 4, dy + w],
              [200 + dx - w, dy + w * 0.42],
            ],
            pal[j % 2],
          );
          fx.shape(
            [
              [200 + dx, dy - w],
              [200 + dx + w, dy],
              [200 + dx + 2, dy + w * 0.8],
            ],
            pal[2],
          );
        }
      } else {
        for (let j = 0; j < 9; j++) {
          const a = (j * fullTurn) / 9 + v,
            dx = x + Math.cos(a) * r,
            dy = y + Math.sin(a) * r * 1.22;
          c.save();
          c.translate(dx, dy);
          c.rotate(a);
          c.scale(0.54, 1);
          fx.oval(0, 0, 45, 45, '#ffe2a986');
          fx.seal(0, 0, 45, v, pal);
          c.restore();
        }
      }
    } else {
      for (let j = 0; j < 43; j++) {
        const phase = (v * 0.52 + j * 0.152) % 1,
          px = (j * 89 + Math.sin(j + v * 2) * 32 + 400) % 400,
          py = height * (1 - phase);
        if (Math.abs(px - x) < 88 && Math.abs(py - y) < 135) continue;
        if (k === 1 || k === 3) fx.flower(px, py, 3 + (j % 4) * 2, v + j, pal, k === 3);
        else
          fx.line(
            [
              [px, py],
              [px + 7, py - 4 - (j % 11)],
            ],
            pal[j % 3],
            1 + (j % 3),
          );
      }
      for (const [at, direction] of [
        [0.68, 1],
        [1.18, -1],
      ]) {
        const q = clamp01((t - at) / 0.56);
        if (q <= 0 || q >= 1) continue;
        c.save();
        c.globalAlpha *= 1 - easePhase(q, 0.38, 1);
        if (id === 7) {
          for (let j = -1; j <= 1; j++)
            fx.crescent(186, y + j * 39, 254, -0.85, 0.21, pal, easePhase(q, 0.03, 0.42));
        } else if (k === 0 || k === 6 || k === 3 || k === 5 || k === 8) {
          fx.crescent(200, y + 61, 205 + q * 61, direction * 0.56, 0.35, pal, easePhase(q, 0, 0.41));
          fx.crescent(200, y + 61, 188 + q * 58, direction * 0.56, 0.31, pal, easePhase(q, 0.08, 0.51));
        } else if (k === 4) {
          fx.bolt(300, y + 104, height * 0.63, v, pal, 8);
          fx.crescent(205, y + 82, 221, -0.31, 0.22, pal, easePhase(q, 0, 0.45));
        } else if (k === 1) {
          for (let i = 0; i < 10; i++) {
            const a = (i * fullTurn) / 10 + v;
            fx.flower(x + Math.cos(a) * q * 325, y + Math.sin(a) * q * 325, 24 * q + 8, a, pal);
          }
        } else {
          fx.burst(id, 200, y + 125, 113, q);
        }
        c.restore();
      }
      if (t > 1.3) {
        const progress = clamp01((t - 1.3) / 0.55);
        c.save();
        c.globalAlpha *= 1 - progress;
        fx.rays(200, y, 359, progress + 0.19, pal, 65);
        if (!reduced) fx.glow(212, y + 56, 199, pal[2], 0.77 * (1 - easePhase(progress, 0, 0.24)));
        c.restore();
      }
    }
    c.restore();
  }
  return function render(solo) {
    if (!solo) {
      if (current) {
        canvas.hidden = true;
        current = null;
        previous = -1;
      }
      return;
    }
    const t = solo.elapsed,
      id = solo.cast.id,
      k = styleFor[id],
      pal = inkPalette[k];
    if (solo !== current) {
      current = solo;
      canvas.hidden = false;
      previous = -1;
      const rect = canvas.getBoundingClientRect(),
        ratio = Math.min(3, (devicePixelRatio * rect.width) / 400);
      height = (400 * rect.height) / rect.width;
      canvas.width = Math.round(400 * ratio);
      canvas.height = Math.round(height * ratio);
      c.setTransform(ratio, 0, 0, ratio, 0, 0);
      c.lineJoin = 'round';
      c.lineCap = 'round';
    }
    if (previous < 0) battleSound(true, true);
    if (previous < 0.69 && t >= 0.69) battleSound(false, true);
    if (previous < 1.31 && t >= 1.31) battleSound(true, false);
    previous = t;
    const center = height * 0.48,
      phase = easePhase(t, 0, 0.22),
      end = easePhase(t, 1.8, 2);
    canvas.style.opacity = String((0.15 + 0.85 * phase) * (1 - end * 0.95));
    c.clearRect(0, 0, 400, height);
    backdrop(t, pal);
    motif(id, t, 200, center, pal, false);
    const snap = easePhase(t, 1.14, 1.31) - easePhase(t, 1.46, 1.89);
    const soar = easePhase(t, 0.3, 0.7) - easePhase(t, 0.94, 1.3);
    const amount = reduced ? 0.12 : 1;
    const dx =
      [
        -50 + 95 * easePhase(t, 0.63, 0.83) - 45 * easePhase(t, 0.88, 1.11),
        -8,
        -25,
        -65 * Math.sin(t * 7),
        -36 + 82 * snap,
        0,
      ][id] || 0;
    const lift = ([23, 51, 107, 65, 97, 43][id] ?? 32) * soar;
    const x = 181 + amount * dx * 0.67,
      y = center + 140 - lift * amount;
    const size = 2.25 + amount * (0.3 * phase + 0.27 * snap - 0.32 * soar);
    fx.glow(x, y - 119, 142, pal[1], 0.43);
    if (id < 6 && battleAtlas.naturalWidth) {
      c.save();
      c.translate(x, y);
      c.scale(size, size);
      puppets.get(id)(c, 'awaken', t);
      c.restore();
    } else if (id >= 7) {
      const swoop = amount * (easePhase(t, 0.23, 0.76) - easePhase(t, 1.05, 1.38));
      drawSpirit(
        c,
        id,
        x + 16 - 32 * swoop + 25 * snap,
        y - 125 - swoop * (id === 11 ? 74 : 33),
        297 + snap * 59,
        t,
      );
    }
    motif(id, t, 200, center, pal, true);
  };
}
