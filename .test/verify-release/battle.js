'use strict';
// All clocks use simulation seconds. Only settle() can write permanent rewards.
const scrollBook = {
  fire: ['火', '余烬', '每次普攻点燃目标，持续造成伤害。'],
  bolt: ['雷', '引雷', '每 4 次普攻落雷，目标燃烧时只需 2 次。'],
  shade: ['影', '影分身', '奥义后分身追击，造成 120% 攻击伤害。'],
  flare: ['火', '火龙卷', '每 3 次灼烧引爆全场，未点燃时普攻也能点火。'],
  storm: ['雷', '万雷', '每 3 次落雷触发雷暴，每次奥义额外落雷。'],
  echo: ['影', '回响', '分身追击两次，未学分身时每 2 次奥义召唤分身。'],
  chain: ['影', '瞬身', '不同忍者在 3 秒内接力奥义，追加双倍追击。'],
  crush: ['破', '碎甲', '削韧提高 70%，破防时额外增伤 40%。'],
  drain: ['血', '噬魂', '每 8 连击为生命比例最低者回复 12% 生命。'],
  focus: ['气', '聚气', '普攻击中额外获得 10 点查克拉。'],
  crit: ['破', '心眼', '暴击率提高 25%，暴击伤害增至 200%。'],
  pact: ['灵', '兽契', '通灵蓄力加快 60%，通灵威力提高 50%。'],
  guard: ['御', '铁壁', '全队受到的伤害降低 22%。'],
  rush: ['风', '疾风', '普攻间隔缩短 20%。'],
  sun: ['禁', '红莲天火', '每次奥义召唤火雨，攻击全场并点燃。'],
  moon: ['禁', '镜花水月', '每次释放奥义，全队恢复 15 点查克拉。'],
  star: ['禁', '百鬼夜行', '每 7 连击召唤分身，追击全场。'],
};
const starters = ['fire', 'bolt', 'shade'];
const seals = [
  ['焰', '伤害 +12%'],
  ['雷', '暴击率 +10%'],
  ['灵', '通灵威力 +35%'],
];
const waveHP = [950, 1230, 1880, 1650, 2050, 3300, 2700, 3100, 4000, 7200];
const waveCount = [2, 3, 1, 3, 2, 1, 3, 3, 2, 1];
const waveName = [
  '山道伏兵',
  '夜行众',
  '鬼面先锋',
  '黑羽众',
  '双生鬼',
  '山门守将',
  '百鬼众',
  '影卫众',
  '双生鬼王',
];
function waveHealth(index, wave) {
  return Math.round(waveHP[wave - 1] * 2.1 * [1, 1.24, 1.54, 1.88, 2.26, 2.75][index]);
}
function startFight(s, index, first = 'fire', rng = Math.random) {
  const f = {
    index,
    rng,
    wave: 0,
    time: 0,
    phase: '',
    over: '',
    events: [],
    queue: [],
    units: s.team.map((id, slot) => ({ ...stats(s, id), slot, attacks: 0, energy: 40, action: null })),
    pet: s.pet,
    value: petValue(s, s.pet),
    charge: 30,
    combo: 0,
    record: 0,
    total: 0,
    casts: 0,
    blessings: [0, 0, 0],
    scrolls: [first],
    lastHit: -10,
    lastCast: -10,
    strikes: 0,
    bolts: 0,
    burns: 0,
    guard: 0,
    buff: 0,
    weak: 0,
    freeze: 0,
    lock: 0,
  };
  beginWave(f);
  return f;
}
function beginWave(f) {
  const w = ++f.wave,
    count = waveCount[w - 1],
    hp = waveHealth(f.index, w),
    stage = stages[f.index];
  f.phase = 'battle';
  f.combo = 0;
  f.lastCast = -10;
  f.waveStart = f.time;
  f.queue = [];
  f.enemies = Array.from({ length: count }, (_, slot) => {
    const max = Math.floor(hp / count) + (slot < hp % count ? 1 : 0);
    return {
      slot,
      enemy: true,
      id: count > 1 ? (w === 5 || w === 9 ? 6 : 12) : w === 10 ? stage.boss : w === 6 ? nightBoss : 6,
      hp: max,
      max,
      cd: f.time + 1.85 + slot * 0.84,
      breakMax: count > 1 ? 105 : 175 + w * 9,
      poise: 0,
      broken: 0,
      burn: 0,
      action: null,
      attacks: 0,
    };
  });
  f.units.forEach((u, i) => {
    u.action = null;
    u.cd = f.time + 0.65 + i * 0.39;
    if (w > 1) u.hp = Math.min(u.max, u.hp + Math.ceil(u.max * (u.hp ? 0.18 : 0.28)));
  });
  f.events.push({ type: 'wave', title: w === 10 ? names[stage.boss] : waveName[w - 1] });
}
function draft(f) {
  f.phase = 'draft';
  const pool = Object.keys(scrollBook).filter(
    (k) => !f.scrolls.includes(k) && (scrollBook[k][0] === '禁') === (f.wave === 6),
  );
  f.options = [];
  while (f.options.length < 3) f.options.push(pool.splice(Math.floor(f.rng() * pool.length), 1)[0]);
}
function chooseScroll(f, id) {
  if (f.phase !== 'draft' || !f.options.includes(id)) return;
  f.scrolls.push(id);
  beginWave(f);
}
function spinSeals(f) {
  if (f.phase !== 'wheel' || !f.rolls) return;
  f.rolls--;
  f.board = f.board.map((v, i) => (f.locked.has(i) ? v : weighted([31, 31, 31, 7], f.rng)));
  f.lines = [];
  for (const path of lines) {
    const kind = matchLine(f.board, path);
    if (kind >= 0) f.lines.push({ path, kind: kind === WILD ? 0 : kind });
  }
}
function takeSeals(f) {
  if (f.phase !== 'wheel' || f.rolls === 2) return;
  for (const line of f.lines) f.blessings[line.kind]++;
  if (!f.lines.length) f.units.forEach((u) => (u.energy = 100));
  if (f.lines.length >= 3) f.charge = 100;
  draft(f);
}
const living = (group) => group.filter((u) => u.hp > 0);
function healParty(f, n, group = living(f.units)) {
  for (const u of group) {
    const amount = Math.min(u.max - u.hp, Math.ceil(n));
    if (amount > 0) {
      u.hp += amount;
      f.events.push({ type: 'heal', u, amount });
    }
  }
}
function hurt(f, u, target, base, kind, force = 8) {
  if (!target.hp) return;
  const has = (k) => f.scrolls.includes(k),
    enemy = u.enemy;
  const crit = !enemy && f.rng() < 0.1 + (has('crit') ? 0.25 : 0) + f.blessings[1] * 0.1;
  let factor = enemy
    ? (f.guard > f.time ? 0.35 : 1) * (has('guard') ? 0.78 : 1)
    : (f.buff > f.time ? 1.35 : 1) *
      (f.weak > f.time ? 1.45 : 1) *
      (1 + 0.12 * f.blessings[0]) *
      (target.broken > f.time ? (has('crush') ? 1.9 : 1.5) : 1) *
      (crit ? (has('crit') ? 2 : 1.6) : 1);
  const amount = Math.min(target.hp, Math.max(1, Math.round(base * factor)));
  target.hp -= amount;
  target.hurt = f.time;
  if (!target.hp) {
    target.dead = f.time;
    target.action = null;
  }
  f.events.push({ type: 'hit', u, target, amount, kind, crit });
  if (enemy) return;
  f.total += amount;
  f.combo = f.time - f.lastHit > 2.5 ? 1 : f.combo + 1;
  f.record = Math.max(f.record, f.combo);
  f.lastHit = f.time;
  if (target.hp && target.broken <= f.time) {
    target.poise += force * (has('crush') ? 1.7 : 1);
    if (target.poise >= target.breakMax) {
      target.broken = f.time + 2.45;
      target.poise = 0;
      target.action = null;
      target.cd = target.broken + 0.3;
      f.events.push({ type: 'break', target });
      living(f.units).forEach((ally, i) =>
        f.queue.push({ at: f.time + 0.18 + i * 0.15, u: ally, target, kind: 'link', base: ally.atk * 0.85 }),
      );
    }
  }
  if (f.wave === 10 && target.hp && target.hp <= target.max * 0.5 && !f.awake) {
    f.awake = true;
    f.events.push({ type: 'awakening', title: '三忍觉醒' });
    f.charge = 100;
    living(f.units).forEach((ally, i) => {
      ally.energy = 100;
      f.queue.push({ at: f.time + 0.4 + i * 0.2, u: ally, target, kind: 'link', base: ally.atk * 3 });
    });
  }
  if (f.combo % 8 === 0 && has('drain')) {
    const low = living(f.units).sort((a, b) => a.hp / a.max - b.hp / b.max)[0];
    healParty(f, low.max * 0.12, [low]);
  }
  if (f.combo % 7 === 0 && has('star'))
    f.queue.push({ at: f.time + 0.22, u, target, kind: 'shadow', base: u.atk, all: true });
}
function lightning(f, u, target) {
  hurt(f, u, target, u.atk * 0.85, 'bolt');
  if (++f.bolts % 3 === 0 && f.scrolls.includes('storm'))
    for (const t of living(f.enemies)) hurt(f, u, t, u.atk * 1.6, 'storm');
}
function kindle(f, u, t) {
  if (t.burn <= f.time) t.tick = f.time + 0.65;
  t.burn = f.time + 3;
  t.source = u;
}
const techniques = [
  '飞火 · 追加一次火斩',
  '落樱 · 治疗生命比例最低的队友',
  '崩山 · 额外削韧',
  '毒影 · 追击全体',
  '雷光 · 追加落雷',
  '归元 · 全队回复查克拉',
];
function technique(f, u, t) {
  switch (u.id) {
    case 0:
      f.queue.push({ at: f.time + 0.12, u, target: t, kind: 'flame', base: u.atk * 0.58 });
      break;
    case 1: {
      const low = living(f.units).sort((a, b) => a.hp / a.max - b.hp / b.max)[0];
      healParty(f, u.atk * 0.45, [low]);
      break;
    }
    case 2:
      hurt(f, u, t, u.atk * 0.25, 'crush', 18);
      break;
    case 3:
      f.queue.push({ at: f.time + 0.2, u, target: t, kind: 'shadow', base: u.atk * 0.45, all: true });
      break;
    case 4:
      lightning(f, u, t);
      break;
    case 5:
      for (const ally of living(f.units)) ally.energy = Math.min(100, ally.energy + 9);
      break;
  }
}
function impact(f, u, a) {
  const t = a.target.hp ? a.target : living(u.enemy ? f.units : f.enemies)[0],
    has = (k) => f.scrolls.includes(k);
  if (!t) return;
  a.target = t;
  if (u.enemy) {
    const dmg =
      stages[f.index].atk * (0.65 + f.wave * 0.035) * (f.enemies.length > 1 ? 0.45 : 1) * (a.all ? 0.7 : 1);
    for (const target of a.all ? living(f.units) : [t]) hurt(f, u, target, dmg, 'enemy');
    return;
  }
  if (!a.ult) {
    hurt(f, u, t, u.atk, 'cut');
    if (++u.attacks % 4 === 0) technique(f, u, t);
    u.energy = Math.min(100, u.energy + 21 + (has('focus') ? 10 : 0));
    f.charge = Math.min(100, f.charge + 5 * (has('pact') ? 1.6 : 1));
    if (has('fire') || has('flare')) kindle(f, u, t);
    if (has('bolt') && ++f.strikes % (t.burn > f.time ? 2 : 4) === 0) lightning(f, u, t);
    return;
  }
  f.casts++;
  if (u.id === 1) healParty(f, u.atk * 1.25);
  if (u.id === 2) f.guard = f.time + 3;
  if (u.id === 3) f.weak = f.time + 4;
  if (u.id === 5) f.buff = f.time + 4;
  if (u.id !== 1)
    for (const v of living(f.enemies)) {
      hurt(f, u, v, u.atk * [2, 0, 1, 1.4, v.hp <= v.max / 2 ? 2.8 : 1.8, 1][u.id], 'ult', 28);
    }
  if (f.lastCaster !== u && f.time - f.lastCast <= 3) {
    f.queue.push({ at: f.time + 0.22, u, target: t, base: u.atk * (has('chain') ? 2 : 1), kind: 'link' });
  }
  f.lastCast = f.time;
  f.lastCaster = u;
  if (has('shade') || (has('echo') && f.casts % 2 === 0)) {
    for (let i = 0; i < (has('echo') ? 2 : 1); i++)
      f.queue.push({ at: f.time + 0.28 + i * 0.24, u, target: t, base: u.atk * 1.2, kind: 'shadow' });
  }
  if (has('storm')) lightning(f, u, t);
  if (has('sun'))
    for (const v of living(f.enemies)) {
      kindle(f, u, v);
      hurt(f, u, v, u.atk, 'flame');
    }
  if (has('moon')) for (const ally of living(f.units)) ally.energy = Math.min(100, ally.energy + 15);
}
function release(f, i) {
  if (f.phase !== 'battle' || f.time < f.lock || !f.units.some((v) => v.hp)) return false;
  const u = f.units[i],
    target = living(f.enemies)[0];
  if (!target) return false;
  if (i === 3) {
    if (f.charge < 100) return false;
    f.charge = 0;
    const power = f.value * (1 + f.blessings[2] * 0.35) * (f.scrolls.includes('pact') ? 1.5 : 1);
    f.events.push({ type: 'summon', id: f.pet });
    if (f.pet === 9) {
      f.freeze = f.time + 3;
      for (const e of f.enemies) {
        e.action = null;
        e.cd = f.freeze + 0.1;
      }
    }
    if (f.pet === 11) for (const ally of f.units) ally.energy = Math.min(100, ally.energy + 35);
    if (f.pet === 10) healParty(f, power);
    else
      f.queue.push({ at: f.time + 0.36, u: living(f.units)[0], target, base: power, kind: 'pet', all: true });
  } else {
    if (!u?.hp || u.energy < 100 || u.action?.ult) return false;
    u.energy = 0;
    u.action = { start: f.time, target, ult: true, hit: f.time + 0.36, end: f.time + 0.81 };
    u.cd = f.time + 1;
    f.events.push({ type: 'cast', id: u.id });
  }
  f.lock = f.time + 0.72;
  return true;
}
function stepFight(f, dt, auto = false) {
  if (f.over || !['battle', 'clear'].includes(f.phase)) return;
  f.time += dt;
  const now = f.time;
  if (f.phase === 'clear') {
    if (now < f.next) return;
    if (f.wave === 10 || f.lost) {
      f.over = f.lost ? '败北' : '胜利';
      f.phase = 'end';
    } else if (f.wave % 3 === 0) {
      f.phase = 'wheel';
      f.rolls = 2;
      f.locked = new Set();
      f.board = Array(9).fill(0);
      spinSeals(f);
    } else draft(f);
    return;
  }
  if (now - f.lastHit > 2.5) f.combo = 0;
  if (auto && now >= f.lock) {
    for (const i of [3, 0, 1, 2]) {
      if (f.units[i]?.id === 1 && !living(f.units).some((u) => u.hp < u.max * 0.9)) continue;
      if (release(f, i)) break;
    }
  }
  for (const q of f.queue.filter((q) => q.at <= now)) {
    const t = q.target.hp ? q.target : living(f.enemies)[0];
    if (t) for (const v of q.all ? living(f.enemies) : [t]) hurt(f, q.u, v, q.base, q.kind, 5);
  }
  f.queue = f.queue.filter((q) => q.at > now);
  for (const u of [...f.units, ...f.enemies]) {
    if (!u.hp) continue;
    if (u.enemy && !f.units.some((v) => v.hp)) break;
    if (u.enemy && u.burn > now && u.tick <= now) {
      u.tick += 0.8;
      hurt(f, u.source, u, u.source.atk * 0.24, 'burn', 1);
      if (++f.burns % 3 === 0 && f.scrolls.includes('flare'))
        for (const v of living(f.enemies)) hurt(f, u.source, v, u.source.atk * 0.72, 'flame', 3);
    }
    const targets = living(u.enemy ? f.units : f.enemies);
    if (!u.hp || !targets.length) continue;
    if (u.action) {
      const a = u.action;
      if (now >= a.hit && !a.done) {
        a.done = true;
        impact(f, u, a);
      }
      if (now >= a.end) u.action = null;
    } else if (now >= u.cd && (!u.enemy || now >= f.freeze)) {
      const foe = u.enemy,
        all = foe && ++u.attacks % (u.id === nightBoss ? 2 : 3) === 0;
      const lane = [1, 2, 0][u.slot];
      const target = foe
        ? targets[0]
        : targets.find((v) => lane === (f.enemies.length === 2 ? v.slot * 2 : v.slot)) || targets[0];
      const delay = foe ? (all ? 1.18 : 0.78) : 0.29;
      u.action = { start: now, target, all, hit: now + delay, end: now + delay + 0.37 };
      u.cd =
        now +
        (foe
          ? f.enemies.length > 1
            ? 3.9
            : f.awake
              ? 2.35
              : 3.05
          : (1.36 + u.slot * 0.08) * (f.scrolls.includes('rush') ? 0.8 : 1));
    }
  }
  if (!living(f.enemies).length || !living(f.units).length) {
    f.lost = !living(f.units).length;
    f.phase = 'clear';
    f.next = now + 1;
    f.events.push({ type: 'finish' });
  }
}
