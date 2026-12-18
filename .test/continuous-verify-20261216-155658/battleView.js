'use strict';
const battleAtlas = new Image();
battleAtlas.src = 'assets/combat.png';
const battleSheets = [null, null, new Image()];
battleSheets[2].src = portraitSheets.spirits;
const puppets = new Map(combatIds.map((id) => [id, createPuppet(id, battleAtlas)]));
const tint = (id) => combatTints[combatIds.indexOf(id)] || pigment.gold;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
let combatNoise;
function battleSound(heavy, ring) {
  if (!audio || !s.sound) return;
  const t = audio.currentTime;
  if (!combatNoise) {
    combatNoise = audio.createBuffer(1, Math.ceil(audio.sampleRate * 0.32), audio.sampleRate);
    const data = combatNoise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  const duration = heavy ? 0.27 : 0.135;
  function play(node, out, vol, d) {
    const gain = audio.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + d);
    out.connect(gain).connect(audio.destination);
    node.start(t);
    node.stop(t + d);
  }
  const noise = audio.createBufferSource(),
    filter = audio.createBiquadFilter();
  noise.buffer = combatNoise;
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(heavy ? 1700 : 4900, t);
  filter.frequency.exponentialRampToValueAtTime(340, t + duration);
  noise.connect(filter);
  play(noise, filter, heavy ? 0.44 : 0.22, duration);
  for (const n of ring ? [1850, 2750, 3400, 110] : [heavy ? 147 : 260]) {
    const o = audio.createOscillator();
    o.frequency.setValueAtTime(n, t);
    o.frequency.exponentialRampToValueAtTime(n > 1000 ? n * 0.98 : 48, t + duration);
    play(o, o, n > 1000 ? 0.028 : heavy ? 0.19 : 0.09, ring ? 0.4 : duration);
  }
}
function battlePainter(canvas, f) {
  const ctx = canvas.getContext('2d'),
    reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let height = 650,
    scale = 1,
    fx = [],
    shake = 0,
    zoom = 0,
    lastSound = -1;
  function resize() {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    height = (400 * r.height) / r.width;
    scale = Math.min(3, (r.width * devicePixelRatio) / 400);
    if (canvas.width === Math.round(400 * scale) && canvas.height === Math.round(height * scale)) return;
    canvas.width = Math.round(400 * scale);
    canvas.height = Math.round(height * scale);
  }
  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  const tau = Math.PI * 2;
  const vfx = inkEffects(ctx);
  function ellipse(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, 0, 0, tau);
    ctx.fill();
  }
  function label(str, x, y, size, color, font = 'Brush, KaiTi, serif') {
    ctx.font = 'bold ' + size + 'px ' + font;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 3.4;
    ctx.strokeStyle = pigment.ink + 'e8';
    ctx.strokeText(str, x, y);
    ctx.fillStyle = color;
    ctx.fillText(str, x, y);
  }
  function stroke(points, color, w) {
    ctx.beginPath();
    for (const [x, y] of points) ctx.lineTo(x, y);
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.stroke();
  }
  function spot(u) {
    const { boss, lane } = u;
    return {
      u,
      x: u.x,
      y: height * (0.675 + 0.126 * lane),
      size:
        (boss ? 1.44 : u.enemy ? 0.76 : u.id === 2 ? 1.01 : 0.94) *
        (0.94 + lane * 0.05) *
        Math.min(1, height / 500),
      boss,
    };
  }
  function actor(u) {
    const p = spot(u),
      a = u.action,
      side = u.enemy ? -1 : 1,
      now = f.time,
      hurt = now - u.hurt,
      broken = u.broken > now,
      death = now - u.dead;
    let x = p.x,
      y = p.y,
      clip = 'idle',
      t = now + u.slot * 0.58,
      travel = 0;
    const awake = f.awake?.cast.u === u && f.awake.cast.slot !== 3;
    if (awake) {
      const { cast, elapsed } = f.awake;
      const dest = spot(cast.target);
      clip = 'awaken';
      t = elapsed >= AWAKEN_HIT && elapsed < AWAKEN_HIT + 2 / 60 ? AWAKEN_HIT : elapsed;
      const close = ![1, 5].includes(u.id);
      const dash = easePhase(t, u.id === 4 ? 0.98 : 0.48, u.id === 4 ? 1.27 : 0.83);
      travel = dash - easePhase(t, 1.51, 1.98);
      if (!reduced) {
        const reach = [62, 0, 78, 43, 55, 0][u.id];
        x += travel * (close ? dest.x - p.x - reach : 20);
        if (close) y += travel * (dest.y - p.y);
        const lift = easePhase(t, 0.32, 0.78) - easePhase(t, 0.92, 1.31);
        y -= Math.min([17, 34, 79, 51, 83, 28][u.id], height * 0.155) * lift;
      }
    } else if (!u.hp) {
      clip = 'down';
      t = death;
      x -= side * Math.min(31, death * 97);
      y -= Math.sin(Math.min(1, death / 0.49) * Math.PI) * 26;
    } else if (broken) {
      clip = 'break';
      t = 2.45 - (u.broken - now);
      y -= Math.sin(Math.min(1, t / 0.61) * Math.PI) * 35;
    } else if (a?.ult) {
      const dest = spot(a.target),
        dt = now - a.start;
      const leap = easePhase(dt, 0.07, 0.29) - easePhase(dt, 0.33, 0.51);
      travel = easePhase(dt, 0.13, 0.37) - easePhase(dt, 0.53, 0.81);
      const forward = dest.x - p.x;
      if (!reduced)
        switch (u.id) {
          case 0:
            x += (forward - 62) * travel;
            y += (dest.y - p.y) * travel - 15 * leap;
            break;
          case 1:
            x += 21 * travel;
            y -= 38 * leap;
            break;
          case 2:
            x += (forward - 81) * travel;
            y += (dest.y - p.y) * travel - 90 * (easePhase(dt, 0.04, 0.23) - easePhase(dt, 0.24, 0.38));
            break;
          case 3:
            x += (forward + 18) * travel;
            y += (dest.y - p.y - 15) * travel - 51 * leap;
            break;
          case 4:
            x += (forward - 49) * (easePhase(dt, 0.27, 0.38) - easePhase(dt, 0.49, 0.8));
            y += (dest.y - p.y) * travel - 61 * leap;
            break;
          case 5:
            x += 32 * travel;
            y -= 24 * leap;
            break;
        }
      clip = 'skill';
      t = (dt * 2) / SKILL_DURATION;
    } else if (a) {
      const dest = spot(a.target),
        until = a.hit - now,
        dt = now - a.start;
      travel = until > 0 ? clamp01((0.26 - until) / 0.18) : clamp01(1 - (-until - 0.105) / 0.258);
      travel = travel * travel * (3 - 2 * travel);
      if (a.basic === 'close' && !reduced) {
        const reach = (dest.boss || p.boss ? 88 : u.enemy ? 65 : 80) * Math.min(1, height / 490);
        const step = Math.max(0, side * (dest.x - p.x) - reach);
        x += side * Math.min(58, step) * travel;
        const laneShift = !u.enemy && dest.y > p.y ? 1 : 0.72;
        y += (dest.y - p.y) * travel * laneShift - Math.sin(travel * Math.PI) * 6;
      }
      clip = 'attack';
      t = Math.max(0, dt - (a.hit - a.start) + 0.29);
      if (until > 0.3) {
        clip = 'attack';
        t = (0.12 * dt) / (a.hit - a.start - 0.3);
      }
    } else if (hurt < 0.25) {
      clip = 'hurt';
      t = hurt;
    } else if (f.phase === 'clear' && !f.lost) {
      clip = 'win';
      t = 1 + now - f.next;
    } else if (u.moving && !reduced) {
      clip = 'run';
      t = now + u.slot * 0.12;
    }
    if (u.enemy && u.hp && now - u.slam < 0.34 && !reduced) {
      const bounce = Math.sin((Math.PI * (now - u.slam)) / 0.34);
      y -= bounce * 18;
    }
    if (hurt < 0.19 && !reduced) x -= side * Math.sin((hurt / 0.19) * Math.PI) * 10;
    if (clip === 'attack') {
      // Two frames on contact at 60 Hz. Only pin the rig sample.
      if (t >= 0.29 && t < 0.29 + 2 / 60) t = 0.29;
      t /= 0.66;
    }
    return {
      ...p,
      x,
      y,
      clip,
      t,
      side,
      hurt,
      travel,
      opacity: u.hp ? 1 : awake ? 0.72 : clamp01(1.1 - death),
    };
  }
  function puppet(id, x, y, sz, sy, clip, t, opacity) {
    if (!battleAtlas.naturalWidth) return;
    ctx.save();
    ctx.globalAlpha *= opacity;
    ctx.translate(x, y);
    ctx.scale(sz, sy);
    const { edge } = puppets.get(id)(ctx, clip, t);
    ctx.restore();
    return { x: x + edge.x * sz, y: y + edge.y * sy, c: edge.c, s: edge.s };
  }
  function fighter(p) {
    const { x, y, size, side, clip, t, u, opacity } = p;
    if (opacity <= 0) return;
    ctx.save();
    ctx.globalAlpha = opacity;
    ellipse(x, y + 1, 37 * size, 7 * size, pigment.ink + 'aa');
    const a = u.action;
    if (u.enemy && a && !a.done) {
      const r = clamp01((f.time - a.start) / (a.hit - a.start));
      ellipse(x, y, 44 * size, 10 * size, pigment.red + '45');
      ctx.beginPath();
      ctx.ellipse(x, y, 44 * size, 10 * size, 0, 0, tau * r);
      ctx.strokeStyle = pigment.ink;
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.strokeStyle = pigment.red;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    if (!u.enemy && f.guard > f.time) {
      ellipse(x, y - 49 * size, 43 * size, 60 * size, pigment.gold + '44');
      ctx.strokeStyle = pigment.gold;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    if (clip === 'skill' || clip === 'awaken') {
      const pal = inkPalette[styleFor[u.id]];
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1, 0.31);
      ctx.globalAlpha *= Math.sin(clamp01(t / 2) * Math.PI);
      vfx.seal(0, 0, size * (clip === 'awaken' ? 85 : 55), reduced ? 0 : t, pal);
      ctx.restore();
      vfx.glow(x, y - 55 * size, 63, pal[0], 0.32);
    }
    if ((clip === 'skill' || clip === 'awaken') && p.travel > 0.1 && !reduced) {
      for (let i = 2; i >= 1; i--) puppet(u.id, x - i * side * 19, y, size * side, size, clip, t, 0.23 / i);
    }
    p.hand = puppet(u.id, x, y, size * side, size, clip, t, 1) || { x, y: y - 50 * size };
    if (clip === 'attack' && a.basic === 'fan' && !a.done) {
      const q = easePhase(f.time, a.hit - 0.19, a.hit);
      const target = spot(a.target);
      if (q > 0) {
        const px = p.hand.x + (target.x - p.hand.x) * q;
        const py = p.hand.y + (target.y - 52 * target.size - p.hand.y) * q;
        vfx.shape(
          [
            [px - 23, py + 2],
            [px, py - 5],
            [px + 9, py],
            [px, py + 4],
          ],
          tint(u.id),
        );
        vfx.line(
          [
            [px - 15, py + 1],
            [px + 6, py],
          ],
          pigment.paper,
          1.6,
        );
      }
    }
    if (u.enemy && u.hp) {
      const yy = y - 119 * size;
      if (!p.boss) {
        ctx.fillStyle = pigment.ink;
        ctx.fillRect(x - 20, yy, 40, 5);
        ctx.fillStyle = pigment.red;
        ctx.fillRect(x - 19, yy + 1, (38 * u.hp) / u.max, 3);
      }
      if (u.broken > f.time || f.freeze > f.time)
        label(u.broken > f.time ? '破防' : '冰封', x, yy - 11, 17, pigment.paper);
      if (u.burn > f.time)
        for (let i = 0; i < 10; i++) {
          const r = (f.time * 1.8 + i * 0.13) % 1;
          ellipse(
            x + Math.sin(i * 26 + r) * 23,
            y - r * 50,
            3 * (1 - r),
            6 * (1 - r),
            i % 2 ? pigment.red + 'c9' : pigment.gold + 'b3',
          );
        }
    }
    ctx.restore();
  }
  function showMove(e, t) {
    if (t > SKILL_DURATION) return;
    const { id, u } = e,
      k = styleFor[id],
      pal = inkPalette[k],
      a = actor(u);
    const q = clamp01(t / SKILL_DURATION),
      hit = (t - SKILL_HIT) / 0.43;
    const pet = e.type === 'summon';
    ctx.save();
    if (pet) {
      const x = 69 + easePhase(t, 0, 0.44) * 126 + easePhase(t, 0.45, 0.83) * 225;
      const y = height * 0.72 - Math.sin(q * Math.PI) * 46;
      ctx.globalAlpha *= easePhase(t, 0, 0.11) * (1 - easePhase(t, 0.55, 0.82));
      vfx.glow(x, y, 89, pal[0], 0.71);
      drawSpirit(ctx, id, x, y, 152, t);
    } else {
      if (!u.hp) puppet(id, a.x, a.y - 0.08 * height, a.size, a.size, 'skill', q * 2, 0.61);
      const x = a.x,
        y = a.y - a.size * 58;
      if (t < 0.52) {
        const p = easePhase(t, 0.04, 0.38);
        ctx.save();
        ctx.globalAlpha *= 1 - easePhase(t, 0.39, 0.52);
        if (id === 0 || id === 3) vfx.crescent(x, y, 109 * a.size, t * 6 - 2, 0.51, pal, p);
        if (id === 4) vfx.bolt(x, y, 135, t, pal, 2.2);
        if (id === 1 || id === 5) vfx.seal(x, y, 68 * p, t * 3, pal);
        if (id === 2) vfx.crescent(x, y + 9, 73, 0.7, 1, pal, p);
        ctx.restore();
      }
    }
    if (hit >= 0) {
      e.points ??= (
        id === 1 || id === 10
          ? living(f.units)
          : f.enemies.filter((v) => v.hp || v.dead >= e.at + SKILL_HIT - 0.05)
      ).map(actor);
      for (const target of e.points) {
        const { x, y, size } = id === 1 || id === 10 ? actor(target.u) : target;
        const radius = Math.min(81, (e.points.length > 2 ? 45 : 59) * size);
        vfx.burst(id, x, y - size * 51, reduced ? radius * 0.75 : radius, hit);
      }
    }
    ctx.restore();
  }
  function effect(e) {
    const t = f.time - e.at;
    if (e.type === 'cast' || e.type === 'summon') {
      showMove(e, t);
      return;
    }
    if (e.type === 'finish') {
      ctx.save();
      ctx.globalAlpha = clamp01((1 - t) * 3);
      const y = Math.max(144, height * 0.35);
      vfx.shape(
        [
          [60, y - 21],
          [357, y - 26],
          [330, y - 9],
          [350, y - 10],
          [321, y + 24],
          [51, y + 21],
          [76, y + 5],
          [47, y + 6],
        ],
        pigment.ink,
      );
      label(f.lost ? '败 北' : '斩 决', 200, y, 32, pigment.gold);
      ctx.restore();
      return;
    }
    const { x, y, size } = e.pos,
      cy = y - size * 55;
    if (e.callout && t < 0.58) {
      ctx.save();
      ctx.globalAlpha = clamp01((0.58 - t) * 5);
      label('连 携', 327, height * 0.46 - t * 22, 26, pigment.gold);
      ctx.restore();
    }
    const bolt = ['bolt', 'storm'].includes(e.kind);
    const strong = e.crit || ['link', 'ult', 'pet', 'storm', 'shadow', 'flame', 'awakening'].includes(e.kind);
    const color =
      e.kind === 'awakening'
        ? pigment.gold
        : bolt
          ? pigment.sky
          : ['flame', 'burn'].includes(e.kind)
            ? pigment.red
            : e.kind === 'pet'
              ? pigment.gold
              : tint(e.u?.id);
    ctx.save();
    if (e.kind === 'awakening' && t < 0.5)
      vfx.burst(e.school, x, cy, reduced ? 36 : Math.min(77, 63 * size), t * 2);
    if (e.type === 'break') {
      ctx.globalAlpha = clamp01(1 - t);
      ctx.translate(x, y);
      ctx.scale(1, 0.35);
      for (let j = 0; j < 10; j++) {
        ctx.rotate(0.628);
        stroke(
          [
            [0, 0],
            [33, 12],
            [48, 2],
            [90, 13],
          ],
          pigment.gold,
          2,
        );
      }
    } else if (e.type === 'hit' && t < 0.36) {
      if (['shadow', 'link'].includes(e.kind))
        puppet(e.u.id, x - 100, y - 18 - (e.u.slot % 3) * 15, 1, 1, 'attack', 0.23 + t, 0.66 - t * 1.65);
      ctx.globalAlpha = 1 - t / 0.36;
      if (t < 0.1) {
        ctx.save();
        ctx.translate(x, cy);
        ctx.rotate(e.angle);
        const k = (strong ? 0.8 : 0.55) * Math.min(1, size);
        ctx.scale(k, k);
        const impact = [
          [-48, 16],
          [-17, -2],
          [-22, -25],
          [-4, -13],
          [9, -42],
          [11, -12],
          [48, -19],
          [18, 1],
          [26, 23],
          [6, 11],
          [-9, 38],
          [-12, 10],
        ];
        vfx.shape(impact, pigment.ink);
        ctx.scale(0.75, 0.75);
        vfx.shape(impact, pigment.paper);
        ctx.restore();
      }
      if (bolt) {
        const pts = [[x + 11, cy]];
        for (let j = 1; j <= 12; j++) pts.push([x + Math.sin(j * 47 + t * 39) * 20, cy - j * 25]);
        stroke(pts, pigment.slate, 8);
        stroke(pts, pigment.paper, 2.5);
      }
      ctx.translate(x, cy);
      const melee = e.basic === 'close' || e.basic === 'distant';
      if (melee) vfx.meleeImpact(e.school, size, t, e.basic === 'distant', reduced);
      ctx.rotate(e.angle);
      const r = (e.kind === 'cut' || e.kind === 'enemy' ? 31 : strong ? 72 : 49) * Math.min(1, 0.45 + t * 11);
      if (e.kind === 'flame') {
        for (let i = 0; i < 17; i++) {
          const k = ((i * 23) % 17) / 17,
            dx = (k - 0.5) * 146,
            dy = Math.sin(3 * k + 12 * t) * 14 - 96 * t;
          ctx.fillStyle = i % 2 ? pigment.red : pigment.wine;
          ctx.beginPath();
          ctx.moveTo(dx - 14, dy + 25);
          ctx.quadraticCurveTo(dx - 8, dy - 28, dx + 30, dy - 55 - k * 50);
          ctx.quadraticCurveTo(dx, dy - 7, dx + 15, dy + 12);
          ctx.fill();
        }
      }
      if (!melee && !['burn', 'ult', 'pet'].includes(e.kind)) {
        ctx.beginPath();
        ctx.moveTo(-r, 20);
        ctx.quadraticCurveTo(0, -29, r, -12);
        ctx.quadraticCurveTo(4, -8, -r, 20);
        ctx.fillStyle = color;
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-r, 20);
        ctx.quadraticCurveTo(0, -20, r, -12);
        ctx.strokeStyle = pigment.paper;
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      for (let j = 0; j < (strong ? 8 : 4); j++) {
        ctx.rotate(2.4);
        const d = (10 + t * 220) * (0.42 + (j % 5) * 0.21);
        ellipse(d, 0, 6 * (1 - t / 0.36), 1.5, j % 2 ? color : pigment.gold);
      }
    }
    ctx.restore();
    if (e.amount && t < 0.62) {
      ctx.save();
      ctx.globalAlpha = clamp01((0.62 - t) * 5);
      const heal = e.type === 'heal',
        bad = e.u.enemy;
      const sz = (strong ? 21 : 16) * (1 + 0.2 * Math.max(0, 1 - t * 7));
      label(
        (heal ? '+' : bad ? '−' : '') + e.amount,
        Math.max(31, Math.min(365, x + e.offset)),
        cy - 29 - 64 * Math.sqrt(t),
        sz,
        heal ? pigment.jade : bad ? pigment.amber : strong ? pigment.gold : pigment.paper,
        'Georgia,serif',
      );
      ctx.restore();
    }
  }
  function handle() {
    for (const e of f.events) {
      if (e.type === 'awaken') {
        battleSound(true, true);
        continue;
      }
      e.at = f.time;
      if (e.target || e.type === 'heal') {
        e.pos = actor(e.target || e.u);
        e.angle = (Math.random() - 0.5) * 2.7;
        e.offset = ((fx.length * 37) % 86) - 43;
      }
      if (e.type === 'hit' && e.kind === 'link') {
        const last = fx.find((x) => x.callout && e.at - x.at < 0.56);
        if (!last) e.callout = true;
      }
      if (e.type === 'hit' || e.type === 'break') {
        const heavy = e.type === 'break' || ['ult', 'pet', 'storm', 'awakening'].includes(e.kind);
        if ((heavy && f.time > lastSound) || f.time - lastSound > 0.12) {
          battleSound(heavy, e.type === 'break' || e.crit);
          lastSound = f.time;
        }
        if (!reduced && e.kind !== 'burn') {
          shake = Math.max(shake, heavy ? 6 : e.crit ? 3 : 1);
        }
      }
      if (e.type === 'cast' || e.type === 'summon') {
        zoom = reduced ? 0 : 0.034;
        battleSound(false, e.id === 4 || e.id === 1);
      }

      if (e.type === 'hit' && e.kind === 'awakening' && !reduced) {
        shake = 5;
        zoom = 0.04;
      }
      if (e.type === 'finish' && !reduced) {
        zoom = 0.08;
      }
      fx.push(e);
    }
    f.events.length = 0;
  }
  function draw(dt) {
    handle();
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, 400, height);
    ctx.lineJoin = 'round';
    ctx.save();
    ctx.translate(
      (Math.random() - 0.5) * shake - 200 * zoom,
      (Math.random() - 0.5) * shake - height * 0.72 * zoom,
    );
    ctx.scale(1 + zoom, 1 + zoom);
    shake = Math.max(0, shake - dt * 32);
    zoom = Math.max(0, zoom - dt * 0.15);
    if (!reduced)
      for (let j = 0; j < 16; j++) {
        const x = ((j * 171 + f.time * (19 + j)) % 440) - 20,
          y = height * (0.22 + ((j * 0.323 + 0.066 * f.time) % 0.75));
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(j + f.time * 2);
        ellipse(0, 0, 4, 1.65, j % 3 ? pigment.red : pigment.amber);
        ctx.restore();
      }
    const actors = [...f.units, ...f.enemies].map(actor).sort((a, b) => a.y - b.y);
    const awake = f.awake;
    const caster = awake && actors.find((p) => p.u === awake.cast.u);
    for (const p of actors) if (p !== caster) fighter(p);
    if (caster) fighter(caster);
    // Keep the cutting edge visible even when the target occupies a nearer lane.
    for (const p of actors) {
      if (p.clip !== 'attack' || p.u.enemy || p.u.action.basic === 'fan' || p.hand?.c === undefined) continue;
      vfx.meleeSweep(p, f.time - p.u.action.hit, reduced);
    }
    if (caster) {
      let origin = caster.hand || { x: caster.x, y: caster.y - 44 };
      if (awake.cast.slot === 3) {
        const t = awake.elapsed;
        const q = reduced ? 0 : easePhase(t, 0.22, 1.18) - easePhase(t, 1.44, 2);
        const x = Math.min(206, caster.x + 60 * q),
          y = caster.y - 72 - 42 * q;
        ctx.save();
        ctx.globalAlpha = easePhase(t, 0, 0.23) - easePhase(t, 1.57, 2);
        drawSpirit(ctx, awake.cast.id, x, y, 116, t);
        ctx.restore();
        origin = { x: x + 27, y };
      }
      drawAwakening(
        ctx,
        vfx,
        awake,
        { ...origin, ground: caster.y, base: caster.x },
        actors.filter((p) => p.u.enemy && p.u.hp),
        actors.filter((p) => !p.u.enemy && p.u.hp),
        reduced,
      );
    }
    fx = fx.filter((e) => f.time - e.at < 1);
    for (const e of fx) if (!e.amount) effect(e);
    for (const e of fx) if (e.amount) effect(e);
    ctx.restore();
  }
  return { draw, stop: () => observer.disconnect() };
}
