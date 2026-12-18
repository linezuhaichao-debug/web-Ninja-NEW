'use strict';
const battleAtlas = new Image();
battleAtlas.src = 'assets/combat.png';
const battleSheets = Object.values(portraitSheets).map((src) => {
  const img = new Image();
  img.src = src;
  return img;
});
const puppets = new Map(combatIds.map((id) => [id, createPuppet(id, battleAtlas)]));
const tint = (id) => combatTints[combatIds.indexOf(id)] || '#ffda83';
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
    freeze = 0,
    shake = 0,
    zoom = 0,
    lastSound = -1;
  function resize() {
    const r = canvas.getBoundingClientRect();
    height = (400 * r.height) / r.width;
    scale = Math.min(3, (r.width * devicePixelRatio) / 400);
    canvas.width = Math.round(400 * scale);
    canvas.height = Math.round(height * scale);
  }
  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  const tau = Math.PI * 2;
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
    ctx.strokeStyle = '#130912e8';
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
    const n = f.enemies.length,
      boss = u.enemy && n === 1;
    const lane = u.enemy ? (boss ? 1 : n === 2 ? u.slot * 2 : u.slot) : [1, 2, 0][u.slot];
    return {
      u,
      x: u.enemy ? (boss ? 303 : [314, 262, 329][lane]) : [69, 127, 78][lane],
      y: height * (0.675 + 0.126 * lane),
      size: (boss ? 1.65 : u.enemy ? 0.92 : 1.03) * (0.93 + lane * 0.07) * Math.min(1.09, height / 585),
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
    if (!u.hp) {
      clip = 'down';
      t = death;
      x -= side * Math.min(31, death * 97);
      y -= Math.sin(Math.min(1, death / 0.49) * Math.PI) * 26;
    } else if (broken) {
      clip = 'break';
      t = 2.45 - (u.broken - now);
      y -= Math.sin(Math.min(1, t / 0.61) * Math.PI) * 35;
    } else if (a) {
      const dest = spot(a.target),
        until = a.hit - now,
        dt = now - a.start;
      travel = until > 0 ? clamp01((0.26 - until) / 0.18) : clamp01(1 - (-until - 0.105) / 0.258);
      travel = travel * travel * (3 - 2 * travel);
      const melee = u.id !== 1 || !a.ult;
      if (melee) {
        const lane = u.enemy ? u.slot - 1 : [0, 1, -1][u.slot];
        const reach = dest.boss ? 93 : p.boss ? 108 : 74;
        const other = a.target.action;
        const passing = other && other.target === u && Math.abs(other.hit - now) < 0.225;
        const tx = passing ? (p.x + dest.x - side * reach) / 2 : dest.x - side * reach;
        x += (tx - p.x) * travel;
        y +=
          ((passing ? (dest.y + p.y) / 2 : dest.y) + lane * (dest.boss ? 32 : 14) - p.y) * travel -
          Math.sin(travel * Math.PI) * (a.ult ? 44 : 12);
      }
      clip = a.ult ? 'skill' : 'attack';
      t = Math.max(0, dt - (a.hit - a.start) + (a.ult ? 0.36 : 0.29));
      if (until > 0.3) {
        clip = 'attack';
        t = (0.12 * dt) / (a.hit - a.start - 0.3);
      }
      if (until < -0.21) {
        clip = 'run';
        t = -until * 1.8;
      }
    } else if (hurt < 0.25) {
      clip = 'hurt';
      t = hurt;
    } else if (f.phase === 'clear' && !f.lost) {
      clip = 'win';
      t = 1 + now - f.next;
    } else if (now - f.waveStart < 0.48) {
      clip = 'run';
      t = now - f.waveStart;
      x -= side * 135 * (1 - t / 0.48) ** 2;
    }
    if (hurt < 0.19 && !reduced) x -= side * Math.sin((hurt / 0.19) * Math.PI) * 10;
    return { ...p, x, y, clip, t, side, hurt, travel, opacity: u.hp ? 1 : clamp01(1.1 - death) };
  }
  function puppet(id, x, y, sz, sy, clip, t, opacity) {
    if (!battleAtlas.naturalWidth) return;
    ctx.save();
    ctx.globalAlpha *= opacity;
    ctx.translate(x, y);
    ctx.scale(sz, sy);
    puppets.get(id)(ctx, clip, t);
    ctx.restore();
  }
  function fighter(p) {
    const { x, y, size, side, clip, t, u, opacity } = p;
    if (opacity <= 0) return;
    ctx.save();
    ctx.globalAlpha = opacity;
    ellipse(x, y + 1, 37 * size, 7 * size, '#080610aa');
    const a = u.action;
    if (u.enemy && a && !a.done) {
      const r = clamp01((f.time - a.start) / (a.hit - a.start));
      ellipse(x, y, 44 * size, 10 * size, '#ec240c45');
      ctx.beginPath();
      ctx.ellipse(x, y, 44 * size, 10 * size, 0, 0, tau * r);
      ctx.strokeStyle = '#ff4821';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    if (!u.enemy && isAwake(f) && u.hp) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(size, size);
      const fire = ctx.createLinearGradient(0, -110, 0, 0);
      fire.addColorStop(0, '#ffd45100');
      fire.addColorStop(1, '#ff9d2388');
      ellipse(0, -48, 42, 55, fire);
      for (let i = 0; i < 9; i++) {
        const theta = (i * tau) / 9 + (reduced ? 0 : f.time * 3);
        const rise = (i * 0.333 + (reduced ? 0 : f.time * 1.8)) % 1;
        const px = Math.cos(theta) * 38;
        ellipse(px, -rise * 110, 1.6, 5, '#ffe891');
      }
      ctx.beginPath();
      ctx.ellipse(0, 0, 45, 9, 0, 0, tau);
      ctx.strokeStyle = '#ffe087';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }
    if (!u.enemy && f.guard > f.time) {
      ellipse(x, y - 49 * size, 43 * size, 60 * size, '#ffdb5944');
      ctx.strokeStyle = '#ffd780';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    if (p.travel > 0.1 && !reduced) {
      for (let i = 2; i >= 1; i--) puppet(u.id, x - i * side * 19, y, size * side, size, clip, t, 0.23 / i);
    }
    puppet(u.id, x, y, size * side, size, clip, t, 1);
    if (u.enemy && u.hp) {
      const yy = y - 119 * size;
      if (!p.boss) {
        ctx.fillStyle = '#160e17';
        ctx.fillRect(x - 20, yy, 40, 5);
        ctx.fillStyle = '#ff6147';
        ctx.fillRect(x - 19, yy + 1, (38 * u.hp) / u.max, 3);
      }
      if (u.broken > f.time || f.freeze > f.time)
        label(u.broken > f.time ? '破防' : '冰封', x, yy - 11, 17, '#ffe4a2');
      if (u.burn > f.time)
        for (let i = 0; i < 10; i++) {
          const r = (f.time * 1.8 + i * 0.13) % 1;
          ellipse(
            x + Math.sin(i * 26 + r) * 23,
            y - r * 50,
            3 * (1 - r),
            6 * (1 - r),
            i % 2 ? '#ff481ac9' : '#ffc22fb3',
          );
        }
    }
    ctx.restore();
  }
  function banner(e, t) {
    const y = Math.max(151, height * 0.345),
      pet = e.type === 'summon';
    ctx.save();
    ctx.globalAlpha = clamp01(t * 12) * clamp01((0.7 - t) * 6);
    ctx.translate(reduced ? 0 : Math.min(0, (t - 0.13) * 1500), y);
    ctx.rotate(-0.042);
    if (height < 465) ctx.scale(1, 0.8);
    const grd = ctx.createLinearGradient(0, 0, 400, 0);
    grd.addColorStop(0, '#06050d');
    grd.addColorStop(0.68, e.super ? '#d54c08' : e.enhanced ? '#ae410e' : pet ? '#95360d' : tint(e.id));
    grd.addColorStop(1, '#17071100');
    ctx.fillStyle = grd;
    ctx.fillRect(-10, -43, 420, 86);
    ctx.beginPath();
    ctx.rect(0, -43, 400, 86);
    ctx.clip();
    const sheet = battleSheets[pet ? 2 : e.id < 3 ? 0 : 1],
      index = pet ? (e.id === 7 ? 4 : e.id - 8) : e.id % 3;
    if (sheet.naturalWidth)
      ctx.drawImage(
        sheet,
        (index % 3) * 512,
        Math.floor(index / 3) * 512 + (pet ? 12 : 32),
        500,
        260,
        -10,
        -65,
        245,
        128,
      );
    for (let i = 0; i < 12; i++)
      stroke(
        [
          [0, i * 8 - 43],
          [42 + ((i * 47) % 80), i * 8 - 42],
        ],
        '#fff5bd99',
        0.8,
      );
    label(e.super ? '三连觉醒' : e.enhanced ? '觉醒技' : pet ? '通 灵' : '忍 术', 287, -19, 17, '#ffdf85');
    label(e.title, 287, 13, e.super ? 34 : 32, '#fff5cf');
    ctx.restore();
    if (pet && sheet.naturalWidth) {
      ctx.save();
      ctx.globalAlpha = clamp01(t * 6) * clamp01((0.7 - t) * 6);
      const x = reduced ? 100 : t * 490 - 89;
      ctx.drawImage(
        sheet,
        (index % 3) * 512,
        Math.floor(index / 3) * 512,
        512,
        512,
        x - 95,
        height * 0.77 - 176,
        210,
        210,
      );
      ctx.restore();
    }
  }
  function effect(e) {
    const t = f.time - e.at;
    if (e.type === 'cast' || e.type === 'summon') {
      banner(e, t);
      return;
    }
    if (e.type === 'wave' || e.type === 'finish') {
      ctx.save();
      ctx.globalAlpha = clamp01((1 - t) * 3);
      const y = Math.max(144, height * 0.35);
      const grd = ctx.createLinearGradient(0, 0, 400, 0);
      grd.addColorStop(0, '#19081100');
      grd.addColorStop(0.5, '#130916ef');
      grd.addColorStop(1, '#19081100');
      ctx.fillStyle = grd;
      ctx.fillRect(0, y - 27, 400, 54);
      label(e.title || (f.lost ? '败 北' : f.wave === 10 ? '斩 决' : '击 破'), 200, y, 32, '#ffda87');
      ctx.restore();
      return;
    }
    const { x, y, size } = e.pos,
      cy = y - size * 55;
    if (e.callout && t < 0.58) {
      ctx.save();
      ctx.globalAlpha = clamp01((0.58 - t) * 5);
      label('连 携', 327, height * 0.46 - t * 22, 26, '#ffe184');
      ctx.restore();
    }
    const bolt = ['bolt', 'storm'].includes(e.kind) || (e.kind === 'ult' && e.u.id === 4);
    const strong = e.crit || ['link', 'ult', 'pet', 'storm', 'shadow', 'flame', 'awakening'].includes(e.kind);
    const color = ['radiant', 'awakening'].includes(e.kind)
      ? '#ffbe30'
      : bolt
        ? '#70e3ff'
        : ['flame', 'burn'].includes(e.kind)
          ? '#ff6b24'
          : e.kind === 'pet'
            ? '#ffd452'
            : tint(e.u?.id);
    ctx.save();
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
          '#ffd784',
          2,
        );
      }
    } else if (e.type === 'hit' && t < 0.36) {
      if (['shadow', 'link'].includes(e.kind))
        puppet(e.u.id, x - 100, y - 18 - (e.u.slot % 3) * 15, 1, 1, 'attack', 0.23 + t, 0.66 - t * 1.65);
      ctx.globalAlpha = 1 - t / 0.36;
      ctx.globalCompositeOperation = 'lighter';
      if (bolt) {
        const pts = [[x + 11, cy]];
        for (let j = 1; j <= 12; j++) pts.push([x + Math.sin(j * 47 + t * 39) * 20, cy - j * 25]);
        stroke(pts, '#226aff', 8);
        stroke(pts, '#deffff', 2.5);
      }
      ctx.translate(x, cy);
      ctx.rotate(e.angle);
      if (e.kind === 'awakening' || e.kind === 'radiant') {
        const count = e.kind === 'awakening' ? 10 : 2;
        for (let j = 0; j < count; j++) {
          ctx.rotate(tau / count + 0.32);
          const d = (e.kind === 'awakening' ? 86 : 33) + t * 135;
          stroke(
            [
              [0, 0],
              [d, -5],
              [d * 1.4, -19],
            ],
            '#ffad37',
            3.4,
          );
        }
      }
      const r = (strong ? 105 : 65) * Math.min(1, 0.45 + t * 11);
      if (e.kind === 'flame' || (e.kind === 'ult' && e.u.id === 0)) {
        for (let i = 0; i < 17; i++) {
          const k = ((i * 23) % 17) / 17,
            dx = (k - 0.5) * 146,
            dy = Math.sin(3 * k + 12 * t) * 14 - 96 * t;
          ctx.fillStyle = i % 2 ? '#ff501e' : '#ec2817';
          ctx.beginPath();
          ctx.moveTo(dx - 14, dy + 25);
          ctx.quadraticCurveTo(dx - 8, dy - 28, dx + 30, dy - 55 - k * 50);
          ctx.quadraticCurveTo(dx, dy - 7, dx + 15, dy + 12);
          ctx.fill();
        }
      }
      if (e.kind !== 'burn') {
        ctx.beginPath();
        ctx.moveTo(-r, 20);
        ctx.quadraticCurveTo(0, -29, r, -12);
        ctx.quadraticCurveTo(4, -8, -r, 20);
        ctx.fillStyle = color;
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-r, 20);
        ctx.quadraticCurveTo(0, -20, r, -12);
        ctx.strokeStyle = '#fff2b8';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      for (let j = 0; j < (strong ? 23 : 9); j++) {
        ctx.rotate(2.4);
        const d = (10 + t * 220) * (0.42 + (j % 5) * 0.21);
        ellipse(d, 0, 6 * (1 - t / 0.36), 1.5, j % 2 ? color : '#ffd873');
      }
    }
    ctx.restore();
    if (e.amount && t < 0.62) {
      ctx.save();
      ctx.globalAlpha = clamp01((0.62 - t) * 5);
      const heal = e.type === 'heal',
        bad = e.u.enemy;
      const sz = (strong ? 26 : 17) * (1 + 0.33 * Math.max(0, 1 - t * 7));
      label(
        (heal ? '+' : bad ? '−' : '') + e.amount,
        Math.max(31, Math.min(365, x + e.offset)),
        cy - 29 - 64 * Math.sqrt(t),
        sz,
        heal ? '#8dffac' : bad ? '#ff7062' : strong ? '#ffda52' : '#fff5dc',
        'Georgia,serif',
      );
      ctx.restore();
    }
  }
  function handle() {
    for (const e of f.events) {
      if (e.type === 'wave') fx = [];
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
        if (heavy || f.time - lastSound > 0.12) {
          battleSound(heavy, e.type === 'break' || e.crit);
          lastSound = f.time;
        }
        if (!reduced && e.kind !== 'burn') {
          freeze = Math.max(freeze, heavy ? 0.066 : e.crit ? 0.033 : 0.014);
          shake = Math.max(shake, heavy ? 6 : e.crit ? 3 : 1);
        }
      }
      if (e.type === 'cast' || e.type === 'summon') {
        fx = fx.filter((v) => v.type !== 'wave');
        zoom = reduced ? 0 : e.super ? 0.105 : 0.045;
        sound(e.super ? 1 : 3);
      }

      if (e.type === 'finish' && !reduced) {
        zoom = 0.08;
        freeze = 0.105;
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
    freeze = Math.max(0, freeze - dt);
    if (!reduced)
      for (let j = 0; j < 16; j++) {
        const x = ((j * 171 + f.time * (19 + j)) % 440) - 20,
          y = height * (0.22 + ((j * 0.323 + 0.066 * f.time) % 0.75));
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(j + f.time * 2);
        ellipse(0, 0, 4, 1.65, j % 3 ? '#ce341b' : '#ffa849');
        ctx.restore();
      }
    const actors = [...f.units, ...f.enemies].map(actor).sort((a, b) => a.y - b.y);
    for (const p of actors) fighter(p);
    fx = fx.filter((e) => f.time - e.at < 1);
    for (const e of fx) effect(e);
    ctx.restore();
  }
  return { draw, frozen: () => freeze > 0, stop: () => observer.disconnect() };
}
