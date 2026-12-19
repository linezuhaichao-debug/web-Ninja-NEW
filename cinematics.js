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
// Weapon tip relative to the grip in each region of duel.png.
const bladeOffsets = { 0: [50, -5.5], 2: [34, 4], 3: [24, -5], 4: [38, 29] };
const bladeWindows = { attack: [0.2 / 0.66, 0.35 / 0.66], skill: [0.68, 1.18], awaken: [1.05, 1.52] };
// 赤影的烈火斩已改用普攻时钟，按命中点两侧的比例换算原技能的刀尖采样范围。
const flameWindow = [(0.29 * 0.68) / (0.66 * 0.93), (0.29 + (0.37 * 0.25) / 1.07) / 0.66];
const bladePaths = new Map();
function bladePath(id, clip) {
  const key = id + clip;
  if (bladePaths.has(key)) return bladePaths.get(key);
  const [dx, dy] = id === 0 && clip === 'awaken' ? [61, -11] : bladeOffsets[id];
  const [start, end] = id === 0 && clip === 'attack' ? flameWindow : bladeWindows[clip];
  const sample = createPuppet(id, null);
  const path = [];
  for (let i = 0; i <= 60; i++) {
    const { x, y, c, s } = sample(null, clip, start + ((end - start) * i) / 60).edge;
    const tx = x + c * dx - s * dy,
      ty = y + s * dx + c * dy;
    const last = path.at(-1);
    const distance = last ? last.distance + Math.hypot(tx - last.x, ty - last.y) : 0;
    path.push({ x: tx, y: ty, c, s, distance });
  }
  bladePaths.set(key, path);
  return path;
}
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
  // Sample the edge bone, not a generic arc. The ink stays behind the
  // descending tip and stops at the bottom even as the wrist pulls back.
  /**
   * @param {object} p 角色、手部世界坐标和普攻进度
   * @param {number} t 距命中的秒数 @param {boolean} reduced 减少动态效果
   * @param {object} target 本次普攻锁定的唯一目标
   * @returns {void} 烈火斩的刀锋跟随骨架，飞焰在结算帧交给受击特效。
   */
  function meleeSweep(p, t, reduced, target) {
    if (p.u.id === 0) {
      const v = t < 0 ? 1 + t / 0.29 : 1 + t / 0.37;
      c.save();
      c.globalAlpha *= easePhase(v, 0.12, 0.53) * (1 - easePhase(v, 1.04, 1.33));
      bladeInk(p, 'attack', easePhase(v, 1.12, 1.38), reduced);
      if (p.hand && target && v > 0.57 && v < 1) {
        const { x, y } = p.hand;
        const amount = reduced ? 1 : easePhase(v, 0.57, 1);
        const dx = target.x - x, dy = target.y - target.size * 51 - y;
        c.translate(x + dx * amount, y + dy * amount - 18 * Math.sin(Math.PI * amount));
        c.rotate(Math.atan2(dy - 18 * Math.PI * Math.cos(Math.PI * amount), dx));
        crescent(-25, 0, 30, 0.37, 0.81, inkPalette[0], 0.74);
      }
      c.restore();
      return;
    }
    if (t < -0.09 || t >= 0.145) return;
    bladeInk(p, 'attack', easePhase(t, 0.045, 0.145), reduced);
  }
  // The near sword in the panel is longer than the generic rig. Draw the
  // glint at its actual point of contact, then leave it there as the arm recoils.
  function inkSpark(t,reduced) {
    if(t>=.24) return;
    c.save();
    c.globalAlpha *= 1-easePhase(t,.07,.24);
    const radius=(reduced ? 38 : 72)*(1+.15*easePhase(t,0,.12));
    for(const [size,color] of [[1,pigment.gold],[.83,pigment.paper],[.66,'#fff']]){
      c.beginPath();
      for(let i=0;i<28;i++){
        const a=2*Math.PI*i/28-.14;
        const r=radius*size*(i%2 ? .14 : [.88,.24,.51,.26,.77,.28,1][(i/2)%7]);
        c.lineTo(r*Math.cos(a)*.62,r*Math.sin(a));
      }
      c.closePath();c.fillStyle=color;c.fill();
    }
    c.restore();
  }
  function bladeInk(p, clip, fade, reduced) {
    const id = p.u.id;
    const [begin, end] = id === 0 && clip === 'attack' ? flameWindow : bladeWindows[clip];
    if (p.t <= begin || fade >= 1) return;
    if (p.hand?.tx!=null) {
      const {x,y,tx,ty}=p.hand;
      c.save();
      c.translate(tx,ty);
      c.rotate(Math.atan2(ty-y,tx-x));
      c.globalAlpha*=(1-fade)*.92;
      const n=Math.hypot(tx-x,ty-y);
      shape([[2,0],[-n*.38,-3],[-n,0],[-n*.4,4]],pigment.gold);
      shape([[2,0],[-n*.4,-1],[-n,0],[-n*.38,2]],pigment.paper);
      c.restore();
      return;
    }
    const track = bladePath(id, clip);
    const finish = Math.round(clamp01((p.t - begin) / (end - begin)) * (track.length - 1));
    const start = Math.round(finish * fade);
    const span = track[finish].distance - track[start].distance;
    if (span < 15) return;
    const pal = inkPalette[styleFor[id]];
    const strength = Math.min(1, span / 78) * (1 - fade);
    const width =
      (id === 2 ? 22 : id === 3 ? 13 : 16) *
      (reduced ? 0.6 : 1) *
      strength *
      (clip === 'awaken' ? 1.65 : clip === 'skill' || id === 0 ? 1.35 : 1);
    c.save();
    c.translate(p.x, p.y);
    c.scale(p.size, p.size);
    c.globalAlpha *= (reduced ? 0.72 : 1) * (1 - fade) * Math.min(1, span / 25);
    for (let i = start; i <= finish; i++) {
      const q = track[i];
      q.taper = Math.sin((Math.PI * (q.distance - track[start].distance)) / span);
    }
    function brush(outer, inner, color) {
      c.beginPath();
      for (let i = start; i <= finish; i++) {
        const q = track[i],
          r = outer * q.taper;
        c.lineTo(q.x - r * q.c, q.y - r * q.s);
      }
      for (let i = finish; i >= start; i--) {
        const q = track[i],
          r = inner * q.taper;
        c.lineTo(q.x - r * q.c, q.y - r * q.s);
      }
      c.closePath();
      c.fillStyle = color;
      c.fill();
    }
    brush(-2 * strength, width + 2 * strength, pigment.ink);
    brush(0, width, pal[0]);
    brush(0, width * 0.58, pal[1]);
    brush(width * 0.08, width * 0.3, pigment.paper);
    if (!reduced && width > 8) brush(-6, -4.6, pal[1]);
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
      c.rotate(id === 3 ? 0.94 : id === 4 ? 0.56 : 0.78);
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
        c.rotate(id === 3 ? -1.88 : -Math.PI / 2);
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
  const { ink, paper, gold, red, jade, wine } = pigment;
  const flame = new Path2D(
    'M0 0 Q-21 -2 -15 -29 Q-10 -21 -8 -21 C-11 -37 4 -39 1 -60 Q18 -42 9 -26 L17 -34 Q24 -4 0 0Z',
  );
  function ignite(x, y, scale, lean, fox) {
    c.save();
    c.translate(x, y);
    c.rotate(lean);
    c.scale(scale, scale);
    c.lineWidth = 2;
    c.strokeStyle = wine;
    c.stroke(flame);
    for (const fill of fox ? [wine, red, paper] : [red, gold, paper]) {
      c.fillStyle = fill;
      c.fill(flame);
      c.scale(0.63, 0.68);
    }
    c.restore();
  }
  // One cause and one result per cast. Bursts are emitted by damage events,
  // never by a second scan for nearby enemies after the hit.
  function castHit(id, x, y, size, t, big, reduced) {
    const p = clamp01(t / (big ? 0.48 : 0.37));
    if (p >= 1) return;
    const pal = inkPalette[styleFor[id]];
    const r = Math.min(1.14, Math.max(0.78, size)) * (big ? 1.27 : 1);
    const k = reduced ? 1 : 0.46 + 0.54 * easePhase(p, 0, 0.24);
    c.save();
    c.globalAlpha *= 1 - easePhase(p, 0.42, 1);
    c.translate(x, y);
    c.scale(r, r);
    if (id === 0 || id === 8) {
      // Flame rises from the struck target after the cut.
      const fox = id === 8;
      const rise = reduced ? 0 : p * 17;
      ignite(-14, 28 - rise, 0.56 * k, fox ? -0.36 : 0.35, fox);
      ignite(13, 26 - rise, 0.65 * k, 0.48, fox);
      ignite(-3, 31 - rise, 1.02 * k, fox ? 0 : 0.42, fox);
    } else if (id === 1 || id === 3) {
      flower(0, 0, 29 * k, reduced ? 0 : p * 0.52, pal, id === 3);
    } else if (id === 2) {
      spires(0, (48 * size) / r, 42, k, pal, false);
    } else if (id === 9) {
      // The persistent ice is drawn by the fighter, at the feet.
      c.scale(k, k);
      for (let arm = 0; arm < 6; arm++) {
        c.rotate(fullTurn / 6);
        for (const [edge, width] of [
          [pigment.slate, 5],
          [paper, 2],
        ]) {
          line(
            [
              [0, 0],
              [0, -23],
            ],
            edge,
            width,
          );
          line(
            [
              [-7, -18],
              [0, -12],
              [7, -18],
            ],
            edge,
            width,
          );
        }
      }
    } else if (id === 4) {
      bolt(0, 25, 135 + 40 * k, reduced ? 0 : Math.min(t, 0.12), pal, 3.8);
    } else if (id === 5) {
      ring(0, 0, 40 * k, pal[1], 3);
      ring(0, 0, 34 * k, paper, 1.5);
      rays(0, 0, 64, k * 0.77, pal, 10);
    } else if (id === 7) {
      // 太鼓的回声沿着鼓面上的两道金边扩散。中心留出空间，让敌人的受击反应可见。
      const radius = (reduced ? 34 : 27 + 18 * p) * k;
      ring(0, 0, radius, wine, 7);
      ring(0, 0, radius, red, 5);
      ring(0, 0, radius - 2, gold, 2);
      ring(0, 0, radius * 0.68, paper, 1.8, -2.8, 1.2);
      rays(0, 0, radius * 1.55, 0.88, pal, 13);
      if (big) {
        for (let i = 0; i < 3; i++) {
          c.rotate(fullTurn / 3);
          ignite(0, -radius, 0.43 * k, 1.13, false);
        }
      }
    } else if (id === 11) {
      // 腕镰的寒光从两侧错开切入，保留带弧度的刃尖。
      c.scale(k, k);
      c.rotate(reduced ? 0.25 : p * 1.3);
      for (let i = 0; i < 2; i++) {
        c.rotate(Math.PI);
        for (const [fill, width] of [[ink, 18], [gold, 13], [paper, 6]]) {
          c.beginPath();
          c.moveTo(-41, 19);
          c.quadraticCurveTo(-14, -40 - width, 33, -27);
          c.quadraticCurveTo(-14, -40 + width, -41, 19);
          c.fillStyle = fill;
          c.fill();
        }
      }
    } else if (id === 10) {
      c.scale(k, 0.56 * k);
      ring(0, 0, 46, jade, 5, -2.8, 1.6);
      ring(0, 0, 37, paper, 2, 0.1, 3.7);
    }
    c.restore();
  }
  function recovery(p, t, reduced) {
    const progress = clamp01(t / 0.43);
    if (progress >= 1) return;
    c.save();
    c.translate(p.x, p.y - p.size * 55 - (reduced ? 0 : progress * 34));
    c.globalAlpha *= 1 - easePhase(progress, 0.46, 1);
    c.fillStyle = pigment.jade;
    c.strokeStyle = pigment.ink;
    c.lineWidth = 3;
    c.beginPath();
    c.rect(-4, -13, 8, 26);
    c.rect(-13, -4, 26, 8);
    c.stroke();
    c.fill();
    ring(0, 0, 18 + progress * 6, pigment.paper, 1.5, -2.2, 1.3);
    c.restore();
  }
  function ninjaMove(id, from, foes, allies, v, big, reduced) {
    if (id === 0 && !big) return emberCast(c, from, foes, v, reduced);
    const pal = inkPalette[styleFor[id]];
    const { x, y } = from.hand;
    const phase = reduced ? 0 : v;
    const q = easePhase(v, 0.57, 1);
    const reach = from.size * (big ? 100 : 74);
    c.save();
    c.globalAlpha *= easePhase(v, 0.12, 0.53) * (1 - easePhase(v, 1.04, 1.33));
    if (id === 3) flower(x, y, 17, phase, pal, true);
    if (id === 3 || id === 4)
      bladeInk(from, big ? 'awaken' : 'skill', easePhase(v, 1.12, 1.38), reduced);
    if (id === 1) flower(x, y, 21, phase, pal);
    if (id === 5) seal(x, y, (big ? 47 : 32) * from.size, phase, pal);
    if (id === 4) bolt(x, y, 28 + q * 62, phase, pal, 1.7);
    if (id === 2 && v > 0.8) {
      c.save();
      c.translate(from.x + 48 * from.size, from.y);
      c.scale(1, 0.23);
      ring(0, 0, reach * q, pigment.gold, 4);
      c.restore();
    }
    if (q > 0) {
      const amount = reduced ? 1 : q;
      if (id === 1)
        for (const p of allies) {
          const px = x + (p.x - x) * amount;
          const py = y + (p.y - 54 * p.size - y) * amount - Math.sin(amount * Math.PI) * 32;
          flower(px, py, 13, phase * 2, pal);
        }
      if (id !== 1 || big)
        for (const p of foes) {
          const tx = p.x,
            ty = p.y - p.size * 51;
          const ex = x + (tx - x) * amount,
            ey = y + (ty - y) * amount;
          if (id === 3 || id === 1)
            flower(ex, ey - Math.sin(amount * Math.PI) * 14, 16, phase, pal, id === 3);
          else if (id === 2 && v > 0.84) {
            const start = from.x + 43 * from.size;
            const crack = [
              [start, from.y],
              [(start + tx) / 2, from.y + (p.y - from.y) * 0.6],
              [start + (tx - start) * amount, from.y + (p.y - from.y) * amount],
            ];
            line(crack, pigment.ink, 6);
            line(crack, pigment.amber, 2);
          } else if (id === 4 && v > 0.78) bolt(tx, ty - 160 * (1 - amount), 60, phase, pal, 2);
          else if (id === 0 && v < 1) {
            c.save();
            c.translate(ex, ey - 18 * Math.sin(Math.PI * amount));
            c.rotate(Math.atan2(ty - y - 18 * Math.PI * Math.cos(Math.PI * amount), tx - x));
            crescent(-25, 0, big ? 39 : 30, 0.37, 0.81, pal, 0.74);
            c.restore();
          } else if (id === 5) {
            line(
              [
                [x, y],
                [ex, ey],
              ],
              pal[1],
              big ? 5 : 3,
            );
            line(
              [
                [x, y],
                [ex, ey],
              ],
              paper,
              1.5,
            );
          }
        }
    }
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
    inkSpark,
    meleeImpact,
    flower,
    bolt,
    spires,
    rays,
    castHit,
    rainHit: (p, t, reduced) => emberImpact(c, p, t, reduced),
    recovery,
    ninjaMove,
  };
}
