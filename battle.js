'use strict';
const BASE_STAR_PERCENT = 20,
  LUCK_STAR_PERCENT = 30;
const COMBO_WINDOW = 2.5;
const BREAK_DURATION = 2.45;
function reelStarPercent(f) {
  return f.scrolls.includes('luck') ? LUCK_STAR_PERCENT : BASE_STAR_PERCENT;
}
// Only settle() can write permanent rewards.
const scrollBook = {
  fire: ['火', '余烬', '每次普攻点燃目标，持续造成伤害。'],
  bolt: ['雷', '引雷', '每 4 次普攻落雷，目标燃烧时只需 2 次。'],
  shade: ['影', '影分身', '忍者技能后分身追击，造成 120% 攻击伤害。'],
  flare: ['火', '火龙卷', '每 3 次灼烧引爆全场，未点燃时普攻也能点火。'],
  storm: ['雷', '万雷', '每 3 次落雷触发雷暴，每次忍者技能额外落雷。'],
  echo: ['影', '回响', '分身追击两次，未学分身时每 2 次忍者技能召唤分身。'],
  chain: ['影', '瞬身', '不同忍者在 3 秒内接力施放技能，追加双倍追击。'],
  crush: ['破', '碎甲', '削韧提高 70%，破防时额外增伤 40%。'],
  drain: ['血', '噬魂', '普攻每 8 连击，为生命比例最低者回复 12% 生命。'],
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
  star: ['禁', '百鬼夜行', '普攻每 7 连击召唤分身，追击全场。'],
};
// Combat reel positions are formation slots. Slot 3 is the pet, unlike the collection board.
const SLOT_STAR = 4,
  BANNER_DURATION = 1,
  SKILL_REVEAL = 0.68,
  AWAKEN_DURATION = 2,
  AWAKEN_HIT = 1.31,
  // 赤影的战场演出独立计时，延长停刀时同步顺延命中与收势。
  LOTUS_HIT = 1.41,
  LOTUS_DURATION = 2.5,
  SKILL_HIT = 0.38,
  SKILL_DURATION = 0.82,
  CHAKRA_MAX = 100,
  BASIC_GAIN = 12.5;
// 焰雨阵落掌后，火浪展开并退净用 0.40 秒，留刃 0.45 秒，淡出 0.20 秒，下一格再接招。
const emberTiming = { hit: 0.62, duration: 1.67 };
// 通灵兽从落定起计时，画外入场仍使用揭晓末段。收势完成后再让下一格出手。
const spiritTiming = { hit: 0.60, duration: 1.28 };
const defaultTiming = { hit: SKILL_HIT, duration: SKILL_DURATION };
/**
 * @param {number} id 出招的忍者或通灵兽编号
 * @returns {{hit:number,duration:number}} 单次技能的命中秒数和完整时长，转盘和战场共用。
 */
function skillTiming(id) {
  if (id >= 7 && id <= 11) return spiritTiming;
  return id === 0 ? emberTiming : defaultTiming;
}
// 横幅结束后冻结战场。伤害、治疗与收招都按觉醒演出的实秒触发。
const ninjaFinishes = [
  { hit: LOTUS_HIT, duration: LOTUS_DURATION },
  { hit: 2.30, duration: 3.40 }, // 雪樱，两道扇风合拢
  { hit: 1.80, duration: 3.00 }, // 岩藏，落锤后地裂抵达
  { hit: 2.10, duration: 3.00 }, // 夜蝶，交叉痕闭合
  { hit: 1.50, duration: 2.40 }, // 雷牙，俯冲贯穿
  { hit: 2.45, duration: 3.45 }, // 空山，三镜归一
];
const spiritFinishTiming = { hit: AWAKEN_HIT, duration: AWAKEN_DURATION };
/** @param {number} id 施法者编号 @returns {{hit:number,duration:number}} 从横幅结束起算的实秒。 */
function awakeningTiming(id) {
  return ninjaFinishes[id] ?? spiritFinishTiming;
}
const reelStops = [0.46, 0.72, 0.98];
const awakenNames = ['红莲一闪', '千樱乱舞', '山河崩', '幻蝶夜宴', '天雷绝闪', '万镜归一'];
const spiritFinish = ['祭鼓焚天', '九尾流火', '狛神裂冰', '仙瓢回春', '枫岚双镰'];
// 秘卷只决定追击来源或削韧倍率。弱点读实际攻击阶段和命中类型，沿用同一套破防结算。
const bossTraits = {
  6: {
    move: '崩山锤',
    hint: '举棒蓄力时削韧翻倍，破防可打断全体重击。',
    counters: ['crush'],
    open: (u, now) => u.action?.all && !u.action.done && now >= u.action.start && now < u.action.hit,
    force: (value) => value * 2,
    damage: 1,
    cue: '削韧翻倍',
  },
  [nightBoss]: {
    move: '月牙挑',
    hint: '全体上挑后现身 1.2 秒，受到的伤害提高 35%，分身或接力追击可直接破防。',
    counters: ['shade', 'echo', 'chain', 'star'],
    open: (u, now) => now < u.exposedUntil,
    force: (value, kind, u) => (kind === 'shadow' || kind === 'link' ? u.breakMax : value),
    damage: 1.35,
    cue: '现身 · 追击破防',
  },
};

/**
 * @param {object} u 战斗单位
 * @param {number} now 战斗秒数，觉醒时停期间不推进
 * @returns {boolean} 首领韧性未耗尽时免疫受击动作和击退，冰封仍独立结算。
 */
function hasBossArmor(u, now) {
  return !!u?.boss && u.hp > 0 && u.broken <= now;
}
/** @param {object} f 本局战斗 @returns {number} 破防期间后续命中的增伤百分比。 */
function breakBonus(f) {
  return f.scrolls.includes('crush') ? 90 : 50;
}
/**
 * @param {object} u 受击者，只有存活且未破防的首领才有弱点
 * @param {number} now 战斗秒数，暂停和选卷期间不推进
 * @returns {object|null} 当前可利用的弱点，供伤害和界面共用
 */
function bossOpening(u, now) {
  const trait = hasBossArmor(u, now) && bossTraits[u.id];
  return trait && trait.open(u, now) ? trait : null;
}
// Each formation shares a health pool. Only the last wave uses the stage boss.
const waves = [
  { name: '山道伏兵', count: 6, limit: 2, hp: 2300 },
  { name: '夜行众', count: 6, limit: 4, hp: 5300 },
  { name: '山门刀卫', count: 7, limit: 3, hp: 3400 },
  { name: '影卫队', count: 7, limit: 3, hp: 5400 },
  { name: '决战', count: 1, limit: 1, hp: 5400 },
];
const FINAL_WAVE = waves.length;
// 前三波各选一卷普通秘卷，进入首领战前才出现禁术。
const FORBIDDEN_WAVE = FINAL_WAVE - 1;
const WAVE_INTRO_DURATION = 1.1;
const REINFORCEMENT_DELAY = 0.25,
  ENTRY_INTERVAL = 0.55;
// The last down key is at 0.75 s. Keep the body visible through landing,
// then use the same fade endpoint for the renderer and the wave gate.
const DOWN_HOLD = 0.75,
  DOWN_DURATION = DOWN_HOLD + 0.2,
  FINAL_HIT_STOP = 0.06,
  FINAL_SLOW_TIME = 1.72,
  RESULT_HOLD = 0.9;
function waveHealth(index, wave) {
  return Math.round(waves[wave - 1].hp * 2.1 * [1, 1.24, 1.54, 1.88, 2.26, 2.75][index]);
}
function waveName(index, wave) {
  return wave === FINAL_WAVE ? names[stages[index].boss] : waves[wave - 1].name;
}
function waveStatus(f) {
  const wave = f.wave;
  const solo = wave === FINAL_WAVE;
  const boss = solo ? f.enemies.find((e) => e.wave === wave) : null;
  const max = boss?.max ?? waveHealth(f.index, wave);
  // Count reserves from the start so spawning never refills the bar.
  let hp = 0;
  for (const e of f.enemies) if (e.wave === wave) hp += e.hp;
  for (const e of f.incoming) if (e.wave === wave) hp += e.hp;
  return {
    wave,
    name: waveName(f.index, wave),
    solo,
    boss,
    hp,
    max,
    progress: Math.floor((100 * (max - hp)) / max),
  };
}
// 槽位决定转盘顺序，行号按战场从上到下编号。两者不能互换。
const teamLanes = [1, 2, 0];
const laneNames = ['上路', '中路', '下路'];

/**
 * @param {object[]} group 对方已进场的单位列表，可能含倒地者
 * @param {object|null} source 攻击者。通灵兽传 null，没有固定行，从我方一侧选敌。
 * @param {object} locked 仍符合优先规则时，保持前摇的落点，避免敌人移动导致弹道换行。
 * @returns {object|undefined} 同行优先，否则选人数最多的一行。并列时优先最近者，等距保留出场顺序。
 */
function battleTarget(group, source, locked) {
  const count = [0, 0, 0];
  for (const v of group) if (v.hp > 0) count[v.lane]++;
  const own = source?.lane;
  const most = Math.max(...count);
  let chosen, nearest = Infinity;
  for (const v of group) {
    if (v.hp <= 0 || (count[own] ? v.lane !== own : count[v.lane] !== most)) continue;
    if (v === locked) return v;
    const distance = Math.abs(v.x - (source?.x ?? 0));
    if (distance < nearest) {
      chosen = v;
      nearest = distance;
    }
  }
  return chosen;
}

/**
 * @param {object} f 战斗 @param {object} cast 当前技能或觉醒
 * @returns {object|undefined} 起手、前摇和结算共用的目标。通灵兽不借用代放者的站位。
 */
function aimCast(f, cast) {
  const pet = cast.slot === 3;
  const target = battleTarget(f.enemies, pet ? null : cast.u, cast.target);
  cast.target = target;
  if (!pet && cast.u.action?.ult && target) cast.u.action.target = target;
  if (f.spin) f.spin.lane = target?.lane;
  return target;
}

function startFight(s, index, rng = Math.random) {
  const f = {
    index,
    rng,
    wave: 0,
    time: 0,
    // Wave endings spend screen time without using cooldowns, buffs or RNG.
    extraTime: 0,
    get sceneTime() {
      return this.time + this.extraTime;
    },
    phase: 'battle',
    transition: null,
    over: '',
    outro: null,
    events: [],
    queue: [],
    units: s.team.map((id, slot) => ({
      ...stats(s, id),
      slot,
      lane: teamLanes[slot],
      action: null,
      x: [83, 39, 23][slot],
      cd: 0.65 + slot * 0.39,
    })),
    enemies: [],
    incoming: [],
    cleared: 0,
    options: [],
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
    awake: null,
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
    guardSince: 0,
    buff: 0,
  };
  sendReinforcements(f);
  return f;
}
// Only enemies that have entered the field can be struck, even by an all-target move.
function sendReinforcements(f) {
  const w = ++f.wave,
    { count, limit } = waves[w - 1],
    boss = w === FINAL_WAVE,
    hp = waveHealth(f.index, w),
    stage = stages[f.index];
  f.waveAwoke = false;
  f.combo = 0;
  f.waveStart = f.time;
  f.nextSpawn = null;
  for (let slot = 0; slot < count; slot++) {
    const max = Math.floor(hp / count) + (slot < hp % count ? 1 : 0);
    const e = {
      slot,
      wave: w,
      boss,
      enemy: true,
      id: boss ? stage.boss : 12,
      hp: max,
      max,
      breakMax: boss ? 175 + w * 18 : 105,
      poise: 0,
      broken: 0,
      burn: 0,
      weakUntil: 0,
      frozenUntil: 0,
      action: null,
      attacks: 0,
    };
    f.incoming.push(e);
  }
  const opening = w === 1 ? limit : 1;
  for (let i = 0; i < opening; i++) enterEnemy(f, living(f.enemies));
}
function enterEnemy(f, foes) {
  const e = f.incoming.shift();
  if (e.boss || f.time === 0) {
    e.x = 321 + e.slot * 50;
    e.lane = e.boss ? 1 : e.slot * 2;
  } else {
    e.x = 374;
    // Fill vacant lanes first, even if the same lane keeps taking casualties.
    const counts = [0, 0, 0];
    for (const foe of foes) counts[foe.lane]++;
    const fewest = Math.min(...counts);
    e.lane = [1, 0, 2].find((lane) => counts[lane] === fewest);
  }
  e.spawn = f.time;
  e.cd = f.time + 1.85 + (e.slot % 3) * 0.29;
  f.enemies.push(e);
  f.nextSpawn = foes.length + 1 < waves[f.wave - 1].limit ? f.time + ENTRY_INTERVAL : null;
}
function draft(f) {
  if (f.options.length || f.scrolls.length >= Math.min(FINAL_WAVE - 1, f.cleared)) return;
  const forbidden = f.scrolls.length + 1 === FORBIDDEN_WAVE;
  const pool = Object.keys(scrollBook).filter(
    (k) => !f.scrolls.includes(k) && (scrollBook[k][0] === '禁') === forbidden,
  );
  f.options = Array.from({ length: 3 }, () => pool.splice(Math.floor(f.rng() * pool.length), 1)[0]);
  f.phase = 'draft';
}
function chooseScroll(f, id) {
  if (f.phase !== 'draft' || !f.options.includes(id)) return false;
  f.scrolls.push(id);
  f.options = [];
  f.phase = 'transition';
  f.transition = { wave: f.wave + 1, elapsed: 0 };
  return true;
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
  // 保留结算时的星数与保底结果，翻牌或切入觉醒后无需从画面反推。
  if (f.scrolls.length) f.events.push({ type: 'reels', result: r });
}
function spinStep(f) {
  const r = f.spin,
    now = f.activeTime;
  if (!r || f.banner || f.awake) return;
  if (f.result !== r && now >= r.start + reelStops[2]) settleReels(f, r);
  if (now < r.next) return;
  if (r.index === (r.triple ? 1 : 3)) {
    f.spin = null;
    return;
  }
  const slot = r.icons[r.index],
    id = slotId(f, slot);
  r.slot = r.index++;
  const { hit, duration } = skillTiming(id);
  r.next = now + duration;
  const pair = !r.triple && r.icons.filter((i) => i === slot).length === 2;
  const double = pair && f.scrolls.includes('double');
  const power =
    (double ? 1.35 : 1) *
    (r.trio ? 1.5 : 1) *
    (r.finale && r.slot === 2 ? 1.8 : 1);
  const u = slot === 3 ? living(f.units)[0] : f.units[slot];
  const title = slotSkill(id);
  const cast = { slot, id, u, power, super: r.triple, impactAt: now + hit };
  const target = aimCast(f, cast);
  if (r.triple) {
    // The reel announces the cast. Everyone keeps fighting during the reveal.
    f.banner = { cast, elapsed: 0 };
    return;
  }
  if (double) f.events.push({ type: 'tome', key: 'double' });
  if (r.finale && r.slot === 2) f.events.push({ type: 'tome', key: 'finale' });
  f.events.push({ type: slot === 3 ? 'summon' : 'cast', id, title, u, target, cast, at: f.time });
  if (slot !== 3 && u.hp) {
    u.action = { start: f.time, target, ult: true, hit: f.time + hit, end: f.time + duration };
    u.cd = Math.max(u.cd, f.time + duration + 0.05);
  }
  // Keep the cast separate from melee. A fallen ally still answers its portrait as a spirit.
  f.pending = cast;
}
/**
 * @param {object} f 战斗 @param {number} seconds 持续秒数
 * @param {object[]} targets 本次实际命中的敌人。后续增援不继承冰封。
 * @returns {void} 只打断受冰封者的蓄力，重复施放不会缩短已有控制时间。
 */
function freezeEnemies(f, seconds, targets = living(f.enemies)) {
  for (const e of targets) {
    e.frozenUntil = Math.max(e.frozenUntil, f.time + seconds);
    e.action = null;
    e.cd = e.frozenUntil + 0.1;
  }
}

/**
 * @param {number} id 出招者编号。
 * @param {boolean} big 是否为觉醒技。
 * @param {object} [target] 命中前的目标。图鉴省略时，雷牙按未触发斩杀增伤计算。
 * @returns {number} 单个目标的伤害倍率，不含秘卷与临时增益。
 */
function skillFactor(id, big, target) {
  if (id === 1 || id === 10) return big ? 1 : 0;
  const scale = big ? 2 : 1;
  if (id === 0) return scale * 2;
  if (id === 3) return scale * 1.4;
  if (id === 4) return scale * (target && target.hp <= target.max / 2 ? 2.8 : 1.8);
  return scale;
}

/**
 * @param {object} f 当前战斗 @param {object} cast 已到命中帧的技能或觉醒
 * @returns {void} 同一批在场目标共用伤害、控制和演出。治疗与队伍增益独立结算。
 */
function castImpact(f, cast) {
  cast.hitOffset = f.extraTime;
  const { slot, id, u, super: big } = cast;
  const pet = slot === 3;
  const healer = id === 1 || id === 10;
  const has = (k) => f.scrolls.includes(k);
  if (!big && !pet && u.action?.ult) u.action.hitOffset = f.extraTime;
  const t = aimCast(f, cast);
  const targets = living(f.enemies).filter((v) => big || (!healer && v.lane === t?.lane));
  cast.targets = targets;
  const power = pet ? f.value * (has('pact') ? 1.5 : 1) : u.atk;
  const amp = big ? (has('nova') ? 1.4 : 1) : cast.power ?? 1;
  f.casts++;
  if (big) f.awakenings++;
  if (healer) {
    // 保留原治疗量。治疗觉醒的攻击独立按 1 倍自身攻击或通灵兽威力计算。
    healParty(f, power * (pet ? 1 : 1.25) * amp * (big ? 3.4 : 1));
  }
  if (id === 2) {
    // 起阵与受击沿用同一演出时钟，换波时只推进画面，减伤到期仍按战斗时间判定。
    f.guardSince = f.sceneTime;
    f.guard = f.time + (big ? 5 : 3);
  }
  if (id === 3)
    for (const v of targets) v.weakUntil = Math.max(v.weakUntil, f.time + (big ? 6 : 4));
  if (id === 5) f.buff = f.time + (big ? 6 : 4);
  if (id === 9) freezeEnemies(f, big ? 4.5 : 3, targets);
  if (id === 11) gainChakra(f, big ? 55 : 35);
  if (pet && has('pact')) gainChakra(f, 15);

  const kind = big ? 'awakening' : pet ? 'pet' : 'ult';
  const force = big ? 92 : pet ? 22 : 28;
  const base = power * amp;
  for (const v of targets) {
    hurt(f, u, v, base * skillFactor(id, big, v), kind, force, id);
    // 本次觉醒也可能刚好打空韧性，须在扣血、削韧后再决定击退。
    if (big && v.hp && !hasBossArmor(v, f.time)) {
      v.slam = f.sceneTime;
      v.pushedUntil = v.boss ? Math.min(v.broken, f.time + 0.26) : f.time + 0.26;
      v.pushedTo = v.x + (v.boss ? 15 : 36);
    }
  }
  if (big || pet) return;
  f.ninjaCasts = (f.ninjaCasts || 0) + 1;
  if (f.lastCaster !== u && f.time - f.lastCast <= 3)
    f.queue.push({ at: f.time + 0.22, u, target: t, base: u.atk * (has('chain') ? 2 : 1), kind: 'link' });
  f.lastCast = f.time;
  f.lastCaster = u;
  if (has('shade') || (has('echo') && f.ninjaCasts % 2 === 0)) {
    for (let i = 0; i < (has('echo') ? 2 : 1); i++) {
      const tome = !i && has('shade') ? 'shade' : 'echo';
      f.queue.push({ at: f.time + 0.28 + i * 0.24, u, target: t, base: u.atk * 1.2, kind: 'shadow', tome });
    }
  }
  if (has('storm') && t) lightning(f, u, t, 'storm');
  if (has('sun'))
    for (const v of living(f.enemies)) {
      kindle(f, u, v);
      hurt(f, u, v, u.atk, 'flame', 8, u.id, 'sun');
    }
  if (has('moon')) {
    const gain = 10;
    gainChakra(f, gain);
    f.events.push({ type: 'tome', key: 'moon', u, gain });
  }
}
const living = (group) => group.filter((u) => u.hp > 0);
/**
 * @param {object} f 当前战斗 @param {number} n 每人基础治疗量
 * @param {object[]} group 受疗单位 @param {string} [tome] 治疗来源
 * @returns {void} 只为实际恢复的生命派发跳字和秘卷反馈。
 */
function healParty(f, n, group = living(f.units), tome) {
  for (const u of group) {
    const amount = Math.min(u.max - u.hp, Math.ceil(n));
    if (amount > 0) {
      u.hp += amount;
      f.events.push({ type: 'heal', u, amount, tome });
    }
  }
}
/**
 * @param {object} f 本局战斗 @param {object} u 攻击者 @param {object} target 命中目标
 * @param {number} base 基础伤害 @param {string} kind 命中类型
 * @param {number} force 基础削韧值 @param {number} school 实际出招者编号
 * @param {string} [tome] 同种伤害的不同秘卷来源，仅用于演出，不改变弱点和连击判定。
 * @returns {void} 按命中前的状态计算伤害，按本次削韧后的状态决定是否触发受击动作。
 */
function hurt(f, u, target, base, kind, force = 8, school = u.id, tome) {
  if (!target.hp) return;
  const opening = bossOpening(target, f.time);
  const has = (k) => f.scrolls.includes(k),
    enemy = u.enemy;
  const crit = !enemy && f.rng() < 0.1 + (has('crit') ? 0.25 : 0);
  let factor = enemy
    ? (f.guard > f.time ? 0.35 : 1) * (has('guard') ? 0.78 : 1)
    : (f.buff > f.time ? 1.35 : 1) *
      (target.weakUntil > f.time ? 1.45 : 1) *
      (target.broken > f.time ? 1 + breakBonus(f) / 100 : 1) *
      (crit ? (has('crit') ? 2 : 1.6) : 1);
  const amount = Math.min(target.hp, Math.max(1, Math.round(base * factor * (opening?.damage ?? 1))));
  target.hp -= amount;
  if (!target.hp) {
    target.dead = f.sceneTime;
    target.action = null;
  }
  // A reel skill may replace the basic action before the next paint.
  const basic = kind === 'cut' ? u.action.basic : undefined;
  f.events.push({ type: 'hit', u, target, amount, kind, crit, school, basic, tome });
  if (!enemy && target.hp && target.broken <= f.time) {
    target.poise += (opening ? opening.force(force, kind, target) : force) * (has('crush') ? 1.7 : 1);
    if (target.poise >= target.breakMax) {
      target.broken = f.time + BREAK_DURATION;
      target.poise = 0;
      target.action = null;
      target.cd = target.broken + 0.3;
      f.events.push({ type: 'break', target });
    }
  }
  if (!hasBossArmor(target, f.time)) target.hurt = f.sceneTime;
  if (!enemy) {
    f.total += amount;
    if (target.wave === FINAL_WAVE && target.hp <= target.max * 0.5) f.enraged = true;
  }
}
/**
 * 全队共用普攻连击。仅在普攻实际命中时结算一次，秘卷的多目标追击不能再触发秘卷。
 * @param {object} f 战斗状态，计时随战斗暂停。
 * @param {object} u 出手的忍者。
 * @param {object} target 本次命中的敌人。
 * @returns {void}
 */
function countBasicHit(f, u, target) {
  f.combo = f.time - f.lastHit > COMBO_WINDOW ? 1 : f.combo + 1;
  f.record = Math.max(f.record, f.combo);
  f.lastHit = f.time;
  if (f.combo % 8 === 0 && f.scrolls.includes('drain')) {
    const low = living(f.units).sort((a, b) => a.hp / a.max - b.hp / b.max)[0];
    healParty(f, low.max * 0.12, [low], 'drain');
  }
  if (f.combo % 7 === 0 && f.scrolls.includes('star'))
    f.queue.push({ at: f.time + 0.22, u, target, kind: 'shadow', base: u.atk, all: true, tome: 'star' });
}
/**
 * @param {object} f 战斗 @param {object} u 攻击者 @param {object} target 单体落雷目标
 * @param {string} tome 本次落雷来自引雷或万雷 @returns {void} 两种来源共用雷暴计数。
 */
function lightning(f, u, target, tome = 'bolt') {
  hurt(f, u, target, u.atk * 0.85, 'bolt', 8, u.id, tome);
  if (++f.bolts % 3 === 0 && f.scrolls.includes('storm'))
    for (const t of living(f.enemies)) hurt(f, u, t, u.atk * 1.6, 'storm');
}
function kindle(f, u, t) {
  if (t.burn <= f.time) t.tick = f.time + 0.65;
  t.burn = f.time + 3;
  t.source = u;
}
function impact(f, u, a) {
  const t = a.target?.hp ? a.target : battleTarget(u.enemy ? f.units : f.enemies, u),
    has = (k) => f.scrolls.includes(k);
  if (!t) return;
  a.target = t;
  if (u.enemy) {
    // 只在上挑实际命中后开放真身，冰封或破防打断的前摇不会留下空窗口。
    if (u.boss && u.id === nightBoss && a.all) u.exposedUntil = a.hit + 1.2;
    const dmg = stages[f.index].atk * (0.65 + 0.35 * (u.wave / FINAL_WAVE)) * (u.boss ? 1 : 0.42) * (a.all ? 0.7 : 1);
    for (const target of a.all ? living(f.units) : [t]) hurt(f, u, target, dmg, 'enemy');
    return;
  }
  hurt(f, u, t, u.atk, 'cut');
  countBasicHit(f, u, t);
  gainChakra(f, BASIC_GAIN + (has('focus') ? 4 : 0));
  if (has('fire') || has('flare')) kindle(f, u, t);
  if (has('bolt') && ++f.strikes % (t.burn > f.time ? 2 : 4) === 0) lightning(f, u, t);
}
/** @param {object} f 当前战斗 @returns {boolean} 是否由忍者专属镜头接管绘制和音效。 */
function ninjaPlaying(f) {
  return f.awake?.cast.id < 6;
}
/** @param {object} f 当前战斗 @returns {boolean} 是否使用红莲一闪的独立命中拍 */
function lotusPlaying(f) {
  return f.awake?.cast.id === 0;
}

/** @param {object} f 当前战斗 @param {number} elapsed 现实秒数，倍速不改变觉醒命中拍。@returns {void} */
function advanceAwakening(f, elapsed) {
  if (f.banner) {
    f.banner.elapsed += elapsed;
    if (f.banner.elapsed < BANNER_DURATION) return;
    const { cast } = f.banner;
    elapsed = f.banner.elapsed - BANNER_DURATION;
    f.banner = null;
    if (cast.slot === 3) cast.u = living(f.units)[0];
    else cast.u.action = null;
    f.awake = { cast, elapsed: 0, landed: false };
    f.events.push({ type: 'awaken', id: cast.id, u: cast.u });
  }
  const a = f.awake;
  if (!a) return;
  const { hit, duration } = awakeningTiming(a.cast.id);
  a.elapsed += elapsed;
  if (!a.landed) {
    if (!a.cast.target?.hp) aimCast(f, a.cast);
    if (a.elapsed >= hit) {
      a.landed = true;
      castImpact(f, a.cast);
    }
  }
  // 每位角色的收势长度不同。容忍逐帧累加的浮点误差，避免多暂停一帧。
  if (a.elapsed >= duration - 1e-9) {
    f.awake = null;
    f.spin = null;
  }
}
function approach(u, x, speed, dt) {
  const dx = x - u.x;
  u.moving = Math.abs(dx) > 1;
  u.x += Math.sign(dx) * Math.min(Math.abs(dx), speed * dt);
}
function advanceLine(f, dt) {
  const allies = living(f.units),
    foes = living(f.enemies);
  if (!allies.length || !foes.length) return;
  // 保持阵线间距。前排倒下时队友依次前移，但每人的行号保持不变。
  const front = Math.max(146, Math.min(182, ...foes.map((e) => e.x - (e.boss ? 104 : 82))));
  allies.forEach((u, i) => {
    u.moving = false;
    if (!u.action) approach(u, front - [0, 45, 85][i], 128, dt);
  });
  const leadX = Math.max(...allies.map((u) => u.x));
  const lanes = [0, 0, 0];
  for (const e of foes) {
    e.moving = false;
    const contact = leadX + (e.boss ? 104 : 78) + (e.lane === 1 ? 0 : 19);
    const x = Math.min(364, Math.max(contact, lanes[e.lane]));
    if (f.time < e.pushedUntil) approach(e, Math.min(366, e.pushedTo), 148, dt);
    else if (!(e.broken > f.time || e.frozenUntil > f.time || e.action))
      approach(e, x, e.boss ? 67 : 94 + (e.slot % 3) * 7, dt);
    lanes[e.lane] = e.x + (e.boss ? 89 : 56);
  }
}
function basicForm(u, target) {
  if (u.enemy) return 'close';
  if (u.id === 1 || u.id === 5) return 'fan';
  return Math.abs(target.x - u.x) > 132 ? 'distant' : 'close';
}
function stepFight(f, dt, auto = false, realDt = dt) {
  if (f.phase === 'clear') return advanceOutro(f, realDt);
  if (f.phase === 'transition') {
    // Announce the wave before creating targets. Combat clocks stay frozen
    // even at 2x, so a queued strike cannot land underneath the banner.
    const intro = f.transition;
    const elapsed = Math.min(WAVE_INTRO_DURATION, intro.elapsed + realDt);
    f.extraTime += elapsed - intro.elapsed;
    intro.elapsed = elapsed;
    if (elapsed >= WAVE_INTRO_DURATION) {
      f.transition = null;
      sendReinforcements(f);
      f.phase = 'battle';
    }
    return;
  }
  if (f.phase === 'fall') {
    f.extraTime = Math.min(f.fadeUntil, f.extraTime + realDt);
    if (f.extraTime >= f.fadeUntil) {
      f.enemies = living(f.enemies);
      draft(f);
    }
    return;
  }
  if (f.phase !== 'battle' || f.over) return;
  // 忍者和通灵兽共用时停。横幅期间照常交战，正式出招后只走演出时钟。
  if (f.awake) {
    advanceAwakening(f, realDt);
    // 收势后再处理清场、补位或结算，防止最后一击提前切走镜头。
    if (!f.awake) updateFront(f);
    return;
  }
  f.time += dt;
  const now = f.time;
  f.activeTime += dt;
  advanceLine(f, dt);
  if (now - f.lastHit > COMBO_WINDOW) f.combo = 0;
  advanceAwakening(f, realDt);
  if (f.awake) return;
  if (auto && !f.spin && f.chances) startSpin(f);
  spinStep(f);
  if (f.pending && f.activeTime < f.pending.impactAt) aimCast(f, f.pending);
  if (f.pending && f.activeTime >= f.pending.impactAt) {
    castImpact(f, f.pending);
    f.pending = null;
  }
  for (const q of f.queue.filter((q) => q.at <= now)) {
    const t = q.target?.hp ? q.target : battleTarget(f.enemies, q.u);
    if (t) for (const v of q.all ? living(f.enemies) : [t]) hurt(f, q.u, v, q.base, q.kind, 5, q.u.id, q.tome);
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
      if (!a.done && !a.target?.hp) {
        a.target = battleTarget(targets, u);
        if (!a.ult) a.basic = basicForm(u, a.target);
      }
      if (now >= a.hit && !a.done) {
        a.done = true;
        a.hitOffset ??= f.extraTime;
        if (!a.ult) impact(f, u, a);
      }
      if (now >= a.end) u.action = null;
    } else if (now >= u.cd && (!u.enemy || now >= u.frozenUntil)) {
      const foe = u.enemy;
      const target = battleTarget(targets, u);
      // 敌人到达我方阵线即可向选中的后排突进。站位仍留在本侧，攻击距离不改变选敌优先级。
      const reach = foe ? (u.boss ? 117 : 114) : 232;
      const line = foe ? Math.max(...targets.map((v) => v.x)) : target.x;
      if (Math.abs(u.x - line) > reach) continue;
      const basic = basicForm(u, target);
      if (foe) u.attacks++;
      // 面具兵每次都只普攻，首领按各自的重击间隔释放技能。
      const all = foe && u.boss && u.attacks % (u.id === nightBoss ? 2 : 3) === 0;
      const delay = foe ? (all ? 1.18 : 0.78) : 0.29;
      u.action = { start: now, target, all, basic, hit: now + delay, end: now + delay + 0.37 };
      u.moving = false;
      u.cd =
        now +
        (foe
          ? !u.boss
            ? 3.9
            : f.enraged && u.wave === FINAL_WAVE
              ? 2.35
              : 3.05
          : (1.36 + u.slot * 0.08) * (f.scrolls.includes('rush') ? 0.8 : 1));
    }
  }
  updateFront(f);
}
function beginOutro(f, lost) {
  f.lost = lost;
  f.phase = 'clear';
  f.outro = { start: f.time, titleAt: f.time + DOWN_DURATION, elapsed: 0 };
  // 觉醒必定收势后才进入结算。清掉尚未出手的转盘和横幅。
  f.spin = f.awake = f.banner = f.pending = null;
  f.queue.length = 0;
  for (const u of [...f.units, ...f.enemies]) {
    u.moving = false;
    if (u.action && u.action.hit > f.time) u.action = null;
  }
}
function advanceOutro(f, realDt) {
  const o = f.outro;
  const before = f.time;
  o.elapsed += realDt;
  // Real seconds, independent of the 1×/2× switch. Ease out of the hit stop
  // into the fall, then return to normal speed for the result pose.
  const fall = o.elapsed - FINAL_HIT_STOP;
  if (fall < FINAL_SLOW_TIME) {
    const p = Math.max(0, fall / FINAL_SLOW_TIME);
    f.time = o.start + DOWN_DURATION * p * (0.6 + 0.4 * p);
  } else {
    f.time = o.titleAt + (fall - FINAL_SLOW_TIME);
    if (before < o.titleAt) f.events.push({ type: 'finish', at: o.titleAt + f.extraTime });
  }
  for (const u of [...f.units, ...f.enemies]) {
    if (u.action && f.time >= u.action.end) u.action = null;
  }
  if (f.time < o.titleAt + RESULT_HOLD) return;
  f.over = f.lost ? '败北' : '胜利';
  f.phase = 'end';
}
function updateFront(f) {
  f.enemies = f.enemies.filter((e) => e.hp || f.sceneTime - e.dead < DOWN_DURATION);
  const foes = living(f.enemies);
  const lost = !f.units.some((u) => u.hp);
  if (lost || (!foes.length && !f.incoming.length && f.wave === FINAL_WAVE)) {
    beginOutro(f, lost);
    return;
  }
  // Refill in single file after two losses (one for the opening pair).
  // A wipe brings the next soldier in immediately so attacks always have a target.
  if (f.incoming.length) {
    const limit = waves[f.wave - 1].limit;
    if (foes.length <= Math.max(1, limit - 2)) f.nextSpawn ??= f.time + REINFORCEMENT_DELAY;
    if (!foes.length || (f.nextSpawn !== null && f.time >= f.nextSpawn)) enterEnemy(f, foes);
    return;
  }
  if (foes.length) return;
  f.cleared = f.wave;
  for (const u of f.units) {
    if (!u.hp) u.cd = f.time + 0.25;
    healParty(f, u.max * (u.hp ? 0.18 : 0.28), [u]);
  }
  f.phase = 'fall';
  // 已命中的演出会随倒地时钟继续播放。等留刃淡出再选秘卷，未命中的招式仍留给下一波。
  const remaining = f.spin?.index && !f.spin.triple && !f.pending ? f.spin.next - f.activeTime : 0;
  f.fadeUntil = f.extraTime + Math.max(DOWN_DURATION, remaining);
}
