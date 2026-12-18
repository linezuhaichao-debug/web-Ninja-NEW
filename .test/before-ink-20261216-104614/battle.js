'use strict';
const BASE_STAR_PERCENT = 20,
  LUCK_STAR_PERCENT = 30;
function reelStarPercent(f) {
  return f.scrolls.includes('luck') ? LUCK_STAR_PERCENT : BASE_STAR_PERCENT;
}
// All clocks use simulation seconds. Only settle() can write permanent rewards.
const scrollBook = {
  fire: ['火', '余烬', '每次普攻点燃目标，持续造成伤害。'],
  bolt: ['雷', '引雷', '每 4 次普攻落雷，目标燃烧时只需 2 次。'],
  shade: ['影', '影分身', '忍者技能后分身追击，造成 120% 攻击伤害。'],
  flare: ['火', '火龙卷', '每 3 次灼烧引爆全场，未点燃时普攻也能点火。'],
  storm: ['雷', '万雷', '每 3 次落雷触发雷暴，每次忍者技能额外落雷。'],
  echo: ['影', '回响', '分身追击两次，未学分身时每 2 次忍者技能召唤分身。'],
  chain: ['影', '瞬身', '不同忍者在 3 秒内接力施放技能，追加双倍追击。'],
  crush: ['破', '碎甲', '削韧提高 70%，破防时额外增伤 40%。'],
  drain: ['血', '噬魂', '每 8 连击为生命比例最低者回复 12% 生命。'],
  focus: ['气', '聚气', '每次普攻额外获得 4 点公共查克拉。'],
  crit: ['破', '心眼', '暴击率提高 25%，暴击伤害增至 200%。'],
  pact: ['灵', '兽契', '摇中通灵兽时威力提高 50%，返还 15 点查克拉。'],
  guard: ['御', '铁壁', '全队受到的伤害降低 22%。'],
  rush: ['风', '疾风', '普攻间隔缩短 20%。'],
  nova: ['气', '破晓', '觉醒技伤害和治疗提高 40%。'],
  luck: ['转', '星引', `每格万能星概率从 ${BASE_STAR_PERCENT}% 提升至 ${LUCK_STAR_PERCENT}%。`],
  starlight: ['转', '追星', '每摇到一颗万能星，获得 25 点查克拉。'],
  trio: ['转', '三才', '三个头像各不相同时，三招的伤害和治疗提高 50%。'],
  finale: ['转', '压轴', '非三连时，最右格技能的伤害和治疗提高 80%。'],
  rebound: ['转', '回轮', '每波首次三连，返还 1 次转动。'],
  fortune: ['转', '转运', '连续 3 次未出三连，下一转必定三连。跨波累计。'],
  double: ['影', '双生', '双连时，重复头像的两次技能威力提高 35%。'],
  sun: ['禁', '红莲天火', '每次忍者技能召唤火雨，攻击全场并点燃。'],
  moon: ['禁', '镜花水月', '每次释放忍者技能，恢复 10 点公共查克拉。'],
  star: ['禁', '百鬼夜行', '每 7 连击召唤分身，追击全场。'],
};
// Combat reel positions are formation slots. Slot 3 is the pet, unlike the collection board.
const SLOT_STAR = 4,
  BANNER_DURATION = 1,
  SKILL_REVEAL = 0.68,
  SOLO_DURATION = 2,
  SKILL_HIT = 0.38,
  SKILL_DURATION = 0.82,
  CHAKRA_MAX = 100,
  BASIC_GAIN = 12.5;
const reelStops = [0.46, 0.72, 0.98];
const awakenNames = ['红莲一闪', '千樱乱舞', '山河崩', '幻蝶夜宴', '天雷绝闪', '万镜归一'];
const spiritFinish = ['炎虎焚世', '九尾流火', '霜天狼啸', '苍岚回春', '金羽裂空'];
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
function startFight(s, index, rng = Math.random) {
  const f = {
    index,
    rng,
    wave: 0,
    time: 0,
    phase: '',
    over: '',
    events: [],
    queue: [],
    units: s.team.map((id, slot) => ({ ...stats(s, id), slot, action: null })),
    pet: s.pet,
    value: petValue(s, s.pet),
    chakra: 0,
    spins: 0,
    misses: 0,
    chances: 0,
    spin: null,
    result: null,
    awakenings: 0,
    banner: null,
    solo: null,
    activeTime: 0,
    combo: 0,
    record: 0,
    total: 0,
    casts: 0,
    scrolls: [],
    lastHit: -10,
    lastCast: -10,
    strikes: 0,
    bolts: 0,
    burns: 0,
    guard: 0,
    buff: 0,
    weak: 0,
    freeze: 0,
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
  f.waveAwoke = false;
  f.combo = 0;
  f.lastCast = -10;
  f.waveStart = f.time;
  f.queue = [];
  f.enraged = false;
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
  if (!f.spin?.index) f.events.push({ type: 'wave', title: w === 10 ? names[stage.boss] : waveName[w - 1] });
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
function gainChakra(f, amount) {
  f.chakra += amount;
  while (f.chakra >= CHAKRA_MAX) {
    f.chances++;
    f.fullUntil = f.activeTime + 0.51;
    f.chakra -= CHAKRA_MAX;
  }
}
function slotId(f, slot) {
  return slot === 3 ? f.pet : f.units[slot].id;
}
function slotSkill(id) {
  return id < 6 ? heroes[id][2] : petInfo(id)[1];
}
function finisher(id) {
  return id < 6 ? awakenNames[id] : spiritFinish[id - 7];
}
function resolveIcons(raw) {
  // A star copies the first non-star. With two equal portraits that always makes a triple.
  const copy = raw.find((k) => k !== SLOT_STAR) ?? 0;
  const icons = raw.map((k) => (k === SLOT_STAR ? copy : k));
  const triple = icons.every((k) => k === icons[0]);
  return { raw, icons, triple };
}
function startSpin(f) {
  if (f.phase !== 'battle' || f.chances < 1 || f.spin) return false;
  f.chances--;
  f.spins++;
  const star = reelStarPercent(f) / 100;
  const raw = Array.from({ length: 3 }, () => {
    const r = f.rng();
    return r < star ? SLOT_STAR : Math.min(3, Math.floor(((r - star) * 4) / (1 - star)));
  });
  // Keep all naturally rolled stars, including their chakra payout.
  const guaranteed = f.scrolls.includes('fortune') && f.misses >= 3;
  if (guaranteed) {
    const first = raw.find((k) => k !== SLOT_STAR);
    for (let i = 0; i < raw.length; i++) if (raw[i] !== SLOT_STAR) raw[i] = first;
  }
  const result = resolveIcons(raw);
  f.spin = {
    ...result,
    guaranteed,
    start: f.activeTime,
    index: 0,
    next: f.activeTime + reelStops[2] + (result.triple ? 0 : SKILL_REVEAL),
    slot: -1,
  };
  return true;
}
function settleReels(f, r) {
  f.result = r;
  if (f.scrolls.includes('fortune')) f.misses = r.triple ? 0 : f.misses + 1;
  r.starGain = f.scrolls.includes('starlight') ? 25 * r.raw.filter((v) => v === SLOT_STAR).length : 0;
  if (r.starGain) gainChakra(f, r.starGain);
  r.refund = r.triple && !f.waveAwoke && f.scrolls.includes('rebound');
  if (r.refund) f.chances++;
  if (r.triple) f.waveAwoke = true;
  r.trio = f.scrolls.includes('trio') && new Set(r.icons).size === 3;
  r.finale = !r.triple && f.scrolls.includes('finale');
}
function spinStep(f) {
  const r = f.spin,
    now = f.activeTime;
  if (!r) return;
  if (f.result !== r && now >= r.start + reelStops[2]) settleReels(f, r);
  if (now < r.next) return;
  if (r.index === (r.triple ? 1 : 3)) {
    f.spin = null;
    return;
  }
  const slot = r.icons[r.index],
    id = slotId(f, slot);
  r.slot = r.index++;
  r.next = now + SKILL_DURATION;
  const pair = !r.triple && r.icons.filter((i) => i === slot).length === 2;
  const power =
    (pair && f.scrolls.includes('double') ? 1.35 : 1) *
    (r.trio ? 1.5 : 1) *
    (r.finale && r.slot === 2 ? 1.8 : 1);
  const u = slot === 3 ? living(f.units)[0] : f.units[slot];
  const target = living(f.enemies)[0];
  const title = slotSkill(id);
  const cast = { slot, id, u, power, target, super: r.triple, impactAt: now + SKILL_HIT };
  if (r.triple) {
    // Freeze on the winning row. Only the reel banner and then the solo use real time.
    f.banner = { cast, elapsed: 0 };
    return;
  }
  f.events.push({ type: slot === 3 ? 'summon' : 'cast', id, title, u, target });
  if (slot !== 3 && u.hp) {
    u.action = { start: f.time, target, ult: true, hit: f.time + SKILL_HIT, end: f.time + SKILL_DURATION };
    u.cd = Math.max(u.cd, f.time + SKILL_DURATION + 0.05);
  }
  // Keep the cast separate from melee. A fallen ally still answers its portrait as a spirit.
  f.pending = cast;
}
function freezeEnemies(f, seconds) {
  f.freeze = f.time + seconds;
  for (const e of f.enemies) {
    e.action = null;
    e.cd = f.freeze + 0.1;
  }
}
function castImpact(f, cast) {
  const { slot, id, u, super: big } = cast;
  const has = (k) => f.scrolls.includes(k);
  const t = cast.target.hp ? cast.target : living(f.enemies)[0];
  const amp = big ? 3.4 * (has('nova') ? 1.4 : 1) : cast.power,
    atk = u.atk * amp;
  f.casts++;
  if (big) {
    f.awakenings++;
    // One combined impact per target, including the signature effect of the matching portrait.
    const party = f.units.reduce((sum, v) => sum + v.atk, 0);
    const bonus = slot === 3 ? f.value * (has('pact') ? 1.5 : 1) : u.atk * [2, 0, 1, 1.4, 2.8, 1][id];
    for (const v of living(f.enemies)) hurt(f, u, v, (party * 2.7 + bonus) * amp, 'awakening', 92, id);
    if (id === 1 || id === 10)
      healParty(f, (id === 1 ? u.atk * 1.25 : f.value * (has('pact') ? 1.5 : 1)) * amp);
    if (id === 2) f.guard = f.time + 5;
    if (id === 3) f.weak = f.time + 6;
    if (id === 5) f.buff = f.time + 6;
    if (id === 9) freezeEnemies(f, 4.5);
    if (id === 11) gainChakra(f, 55);
    if (slot === 3 && has('pact')) gainChakra(f, 15);
    return;
  }
  if (slot === 3) {
    const value = f.value * amp * (has('pact') ? 1.5 : 1);
    if (has('pact')) gainChakra(f, 15);
    if (id === 9) freezeEnemies(f, 3);
    if (id === 11) gainChakra(f, 35);
    if (id === 10) healParty(f, value);
    else for (const v of living(f.enemies)) hurt(f, u, v, value, 'pet', 22);
    return;
  }
  f.ninjaCasts = (f.ninjaCasts || 0) + 1;
  if (id === 1) healParty(f, atk * 1.25);
  if (id === 2) f.guard = f.time + 3;
  if (id === 3) f.weak = f.time + 4;
  if (id === 5) f.buff = f.time + 4;
  if (id !== 1)
    for (const v of living(f.enemies))
      hurt(f, u, v, atk * [2, 0, 1, 1.4, v.hp <= v.max / 2 ? 2.8 : 1.8, 1][id], 'ult', 28);
  if (f.lastCaster !== u && f.time - f.lastCast <= 3)
    f.queue.push({ at: f.time + 0.22, u, target: t, base: u.atk * (has('chain') ? 2 : 1), kind: 'link' });
  f.lastCast = f.time;
  f.lastCaster = u;
  if (has('shade') || (has('echo') && f.ninjaCasts % 2 === 0)) {
    for (let i = 0; i < (has('echo') ? 2 : 1); i++)
      f.queue.push({ at: f.time + 0.28 + i * 0.24, u, target: t, base: u.atk * 1.2, kind: 'shadow' });
  }
  if (has('storm')) lightning(f, u, t);
  if (has('sun'))
    for (const v of living(f.enemies)) {
      kindle(f, u, v);
      hurt(f, u, v, u.atk, 'flame');
    }
  if (has('moon')) gainChakra(f, 10);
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
function hurt(f, u, target, base, kind, force = 8, school = u.id) {
  if (!target.hp) return;
  const has = (k) => f.scrolls.includes(k),
    enemy = u.enemy;
  const crit = !enemy && f.rng() < 0.1 + (has('crit') ? 0.25 : 0);
  let factor = enemy
    ? (f.guard > f.time ? 0.35 : 1) * (has('guard') ? 0.78 : 1)
    : (f.buff > f.time ? 1.35 : 1) *
      (f.weak > f.time ? 1.45 : 1) *
      (target.broken > f.time ? (has('crush') ? 1.9 : 1.5) : 1) *
      (crit ? (has('crit') ? 2 : 1.6) : 1);
  const amount = Math.min(target.hp, Math.max(1, Math.round(base * factor)));
  target.hp -= amount;
  target.hurt = f.time;
  if (!target.hp) {
    target.dead = f.time;
    target.action = null;
  }
  f.events.push({ type: 'hit', u, target, amount, kind, crit, school });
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
    }
  }
  if (f.wave === 10 && target.hp <= target.max * 0.5) f.enraged = true;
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
  hurt(f, u, t, u.atk, 'cut');
  gainChakra(f, BASIC_GAIN + (has('focus') ? 4 : 0));
  if (has('fire') || has('flare')) kindle(f, u, t);
  if (has('bolt') && ++f.strikes % (t.burn > f.time ? 2 : 4) === 0) lightning(f, u, t);
}
function stepFight(f, dt, auto = false) {
  if (f.over || !['battle', 'clear'].includes(f.phase)) return;
  if (f.banner) {
    f.banner.elapsed += dt;
    if (f.banner.elapsed >= BANNER_DURATION) {
      f.solo = { cast: f.banner.cast, elapsed: 0 };
      f.banner = null;
    }
    return;
  }
  if (f.solo) {
    f.solo.elapsed += dt;
    if (f.solo.elapsed >= SOLO_DURATION) {
      const cast = f.solo.cast;
      f.solo = null;
      f.spin = null;
      castImpact(f, cast);
      finishWave(f);
    }
    return;
  }
  f.time += dt;
  const now = f.time;
  if (f.phase === 'clear') {
    if (now < f.next) return;
    if (f.wave === 10 || f.lost) {
      f.over = f.lost ? '败北' : '胜利';
      f.phase = 'end';
    } else draft(f);
    return;
  }
  f.activeTime += dt;
  if (now - f.lastHit > 2.5) f.combo = 0;
  if (auto && !f.spin && f.chances) startSpin(f);
  spinStep(f);
  if (f.banner) return;
  if (f.pending && f.activeTime >= f.pending.impactAt) {
    castImpact(f, f.pending);
    f.pending = null;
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
        if (!a.ult) impact(f, u, a);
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
            : f.enraged
              ? 2.35
              : 3.05
          : (1.36 + u.slot * 0.08) * (f.scrolls.includes('rush') ? 0.8 : 1));
    }
  }
  finishWave(f);
}
function finishWave(f) {
  if (!living(f.enemies).length || !living(f.units).length) {
    f.lost = !living(f.units).length;
    f.phase = 'clear';
    f.next = f.time + 1;
    f.events.push({ type: 'finish' });
  }
}
