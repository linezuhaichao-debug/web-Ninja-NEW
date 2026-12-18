'use strict';
const heroes = [
  ['赤影', '强攻', '烈火斩', '造成 200% 攻击伤害', 43, 168],
  ['雪樱', '治疗', '樱吹雪', '为全队恢复 125% 攻击的生命', 29, 166],
  ['岩藏', '守护', '不动阵', '造成普通伤害，本回合全队减伤 65%', 26, 265],
  ['夜蝶', '奇袭', '蝶毒', '造成 140% 伤害，敌人两回合内受到的伤害提高 45%', 36, 174],
  ['雷牙', '爆发', '落雷', '造成 180% 伤害，敌人半血以下时改为 280%', 46, 143],
  ['空山', '辅助', '明镜', '造成普通伤害，全队两回合内攻击提高 35%', 31, 195],
];
const pets = [
  ['炎虎', '焚天啸', '烈焰冲击敌人，造成高额伤害', 180],
  ['白焰', '狐火', '对敌人造成伤害', 105],
  ['霜狼', '冰封', '造成伤害并抵消本回合的反击', 48],
  ['青岚', '灵雨', '恢复全队生命', 64],
  ['金羽', '破空', '造成伤害并使全队额外获得 1 点查克拉', 82],
];
const gear = [
  ['风魔手里剑', '武器', 9],
  ['赤胴甲', '护具', 45],
  ['翠竹扇', '武器', 12],
  ['鸣雷刀', '武器', 16],
  ['幽月双镰', '武器', 21],
  ['天焰凤枪', '武器', 28],
  ['青枫披风', '护具', 60],
  ['霜华兜', '护具', 80],
  ['鬼面护腕', '护具', 105],
  ['金凰战甲', '护具', 140],
];
// Keep the original inventory keys and pet IDs 8–11. Bosses aren't saved.
const petInfo = (id) => pets[id - 7];
const scrollId = 12 + gear.length;
const nightBoss = scrollId + 1;
const ids = [
  [0, 1, 2, 3, 4, 5],
  [8, 9, 10, 11, 7],
  [12, 13, 14, 18, 15, 19, 16, 20, 17, 21],
];
const names = [
  ...heroes.map((h) => h[0]),
  '赤鬼',
  ...pets.map((p) => p[0]),
  ...gear.map((g) => g[0]),
  '修行卷轴',
  '夜叉',
];
const chapter = ['月下山道', '枫林古寺', '迷雾渡口', '赤焰山门', '幽影回廊', '天守之巅'];
const stages = chapter.map((name, i) => ({
  name,
  hp: [460, 780, 1150, 1620, 2110, 2860][i],
  atk: [45, 62, 86, 112, 138, 168][i],
  boss: i % 2 ? nightBoss : 6,
}));
const newHero = () => ({ lv: 1, star: 1, shards: 0 });
const newPet = () => ({ rank: 1, shards: 0 });
// Catalog IDs select artwork and stats. Each physical copy has its own inventory key.
function addGear(s, kind) {
  const key = s.nextGear++;
  s.equips[key] = { kind, lv: 1, owner: null };
  return key;
}
function initial() {
  return {
    gold: 12800,
    rubies: 680,
    tickets: 30,
    scrolls: 12,
    count: 0,
    history: [],
    wins: 0,
    cleared: 0,
    daily: '',
    sound: true,
    roster: { 0: newHero(), 1: newHero(), 2: newHero() },
    pets: { 8: newPet() },
    nextGear: 16,
    equips: {
      12: { kind: 12, lv: 1, owner: 0 },
      13: { kind: 13, lv: 1, owner: 2 },
      14: { kind: 14, lv: 1, owner: null },
      15: { kind: 18, lv: 1, owner: null },
    },
    team: [2, 0, 1],
    pet: 8,
    tasks: [],
  };
}
// Each winning line determines one category, including a line of three wilds.
const WILD = 3;
const symbolOdds = [32, 32, 32, 4];
const qualityNames = ['白', '绿', '蓝', '紫', '橙'];
const qualityOdds = [54, 24, 12, 8, 2];
// Tier by catalog ID, never by the key of an inventory copy.
const quality = [
  0,
  1,
  0,
  2,
  3,
  4, // heroes
  null,
  4,
  0,
  1,
  2,
  3, // boss, tiger and original pets
  0,
  0,
  1,
  2,
  3,
  4,
  1,
  2,
  3,
  4, // gear
];
const itemOdds = ids.map((pool) =>
  pool.map((id) => {
    const tier = quality[id];
    return qualityOdds[tier] / pool.filter((other) => quality[other] === tier).length;
  }),
);
const lines = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];
function weighted(weights, rng) {
  let r = rng() * 100;
  for (let i = 0; i < weights.length; i++) {
    r -= weights[i];
    if (r < 0) return i;
  }
  return weights.length - 1;
}
function matchLine(board, line) {
  let match = WILD;
  for (const index of line) {
    const cell = board[index];
    if (cell === WILD) continue;
    if (match !== WILD && match !== cell) return -1;
    match = cell;
  }
  return match;
}
const multipliers = [1, 2, 5, 10];
function award(s, group, id) {
  if (group === 2) return { id, copy: addGear(s, id) };
  const target = group === 0 ? s.roster : s.pets;
  const first = !target[id];
  if (first) target[id] = group === 0 ? newHero() : newPet();
  else target[id].shards++;
  return { id, first };
}
function draw(s, multiple, rng = Math.random) {
  if (!multipliers.includes(multiple) || s.tickets < multiple) return;
  s.tickets -= multiple;
  const board = Array.from({ length: 9 }, () => weighted(symbolOdds, rng));
  const rewards = [];
  lines.forEach((cells, line) => {
    const match = matchLine(board, cells);
    if (match === -1) return;
    const group = match === WILD ? Math.floor(rng() * 3) : match;
    const picks = Array.from({ length: multiple }, () => {
      const id = ids[group][weighted(itemOdds[group], rng)];
      return award(s, group, id);
    });
    rewards.push({ line, group, picks });
  });
  const result = { board, rewards, multiple, num: ++s.count };
  s.history = [result, ...s.history].slice(0, 60);
  return result;
}

// Lines overlap, so multiplying independent miss rates would be incorrect.
let oddsCache;
function wheelOdds() {
  if (oddsCache) return oddsCache;
  const board = Array(9);
  let miss = 0;
  function visit(index, p) {
    if (index === 9) {
      if (lines.every((line) => matchLine(board, line) === -1)) miss += p;
      return;
    }
    for (let i = 0; i < 4; i++) {
      board[index] = i;
      visit(index + 1, (p * symbolOdds[i]) / 100);
    }
  }
  visit(0, 1);
  const wild = symbolOdds[WILD] / 100;
  const perLine = ids.map((_, i) => (symbolOdds[i] / 100 + wild) ** 3 - (wild ** 3 * 2) / 3);
  return (oddsCache = { hit: 1 - miss, perLine });
}

function improvement(s, id, star = false) {
  if (id >= 12) return gearUpgrade(s, id);
  let obj, key, cost, stock, material, gold, max, title, source;
  if (id < 6) {
    obj = s.roster[id];
    key = star ? 'star' : 'lv';
    max = star ? 5 : 20;
    cost = star ? obj.star : Math.ceil(obj.lv / 3);
    source = star ? obj : s;
    stock = star ? 'shards' : 'scrolls';
    material = star ? names[id] + '碎片' : '修行卷轴';
    gold = star ? 500 * obj.star : 100 * obj.lv;
    title = star ? '进阶' : '升级';
  } else {
    obj = source = s.pets[id];
    key = 'rank';
    max = 8;
    stock = 'shards';
    material = names[id] + '碎片';
    cost = Math.ceil(obj.rank / 2);
    gold = 300 * obj.rank;
    title = '进阶';
  }
  const full = obj[key] >= max;
  const missing = full
    ? '已满级'
    : source[stock] < cost
      ? material + '不足'
      : s.gold < gold
        ? '铜钱不足'
        : '';
  return {
    title,
    full,
    missing,
    material,
    cost,
    have: source[stock],
    gold,
    apply() {
      if (missing) return false;
      source[stock] -= cost;
      s.gold -= gold;
      obj[key]++;
      return true;
    },
  };
}
const gearValue = (s, id) => gear[s.equips[id].kind - 12][2] * s.equips[id].lv;
function gearUpgrade(s, id) {
  const target = s.equips[id];
  const full = target.lv >= 12;
  const gold = 200 * target.lv;
  const candidates = Object.keys(s.equips)
    .map(Number)
    .filter((key) => {
      const copy = s.equips[key];
      return key !== id && copy.owner === null && copy.kind === target.kind;
    })
    .sort((a, b) => s.equips[a].lv - s.equips[b].lv);
  const missing = full
    ? '已满级'
    : !candidates.length
      ? '没有闲置的同名忍具'
      : s.gold < gold
        ? '铜钱不足'
        : '';
  return {
    title: '强化',
    full,
    gold,
    missing,
    candidates,
    material: '闲置同名忍具',
    have: candidates.length,
    cost: 1,
    apply(key) {
      const copy = s.equips[key];
      if (
        missing ||
        !candidates.includes(key) ||
        !copy ||
        copy.owner !== null ||
        copy.kind !== target.kind ||
        target === copy ||
        s.equips[id] !== target ||
        s.gold < gold ||
        target.lv * 200 !== gold
      )
        return false;
      delete s.equips[key];
      s.gold -= gold;
      target.lv++;
      return true;
    },
  };
}
// Derive reminders from the same costs and limits used by the actions.
// A spare can make more than one worn copy eligible until it is consumed.
function growthHints(s) {
  const level = new Set(),
    star = new Set(),
    pets = new Set();
  const gear = new Set(),
    owners = new Set();
  // An idle copy can fill any matching vacancy, but transfers do not count.
  const fillable = gearSlots.map((_, slot) => {
    const wearers = new Set(slotItems(s, slot).map((key) => s.equips[key].owner));
    return new Set(wearers.has(null) ? ids[0].filter((id) => s.roster[id] && !wearers.has(id)) : []);
  });
  for (const id of ids[0]) {
    if (!s.roster[id]) continue;
    if (!improvement(s, id).missing) level.add(id);
    if (!improvement(s, id, true).missing) star.add(id);
  }
  for (const id of ids[1]) {
    if (s.pets[id] && !improvement(s, id).missing) pets.add(id);
  }
  for (const [key, item] of Object.entries(s.equips)) {
    if (item.owner == null || gearUpgrade(s, Number(key)).missing) continue;
    gear.add(Number(key));
    owners.add(item.owner);
  }
  const heroes = new Set([...level, ...star, ...owners]);
  for (const slot of fillable) {
    for (const id of slot) heroes.add(id);
  }
  return { level, star, pets, gear, owners, fillable, heroes };
}
// An item's owner is the single source of truth for both slots and battle stats.
const gearSlots = [
  { name: '武器', type: '武器', stat: '攻击' },
  { name: '装备', type: '护具', stat: '生命' },
];
function slotItems(s, slot) {
  return Object.keys(s.equips)
    .map(Number)
    .filter((key) => gear[s.equips[key].kind - 12][1] === gearSlots[slot]?.type);
}
function equippedItem(s, hero, slot) {
  return slotItems(s, slot).find((id) => s.equips[id].owner === hero);
}
// Sort inventory copies by their catalog tier, never by the copy's numeric ID.
function slotCandidates(s, hero, slot) {
  return gearGroups(s, slotItems(s, slot), hero);
}
function gearGroups(s, keys = Object.keys(s.equips).map(Number), hero = null) {
  const equipped = [],
    idle = [];
  let current;
  for (const id of keys) {
    const { owner } = s.equips[id];
    if (owner == null) idle.push(id);
    else if (owner === hero) current = id;
    else equipped.push(id);
  }
  const byTier = (a, b) => {
    const left = s.equips[a],
      right = s.equips[b];
    return quality[right.kind] - quality[left.kind] || right.lv - left.lv || a - b;
  };
  equipped.sort(byTier);
  idle.sort(byTier);
  if (current != null) equipped.unshift(current);
  return { current, equipped, idle };
}
function setEquipment(s, hero, slot, item) {
  if (!s.roster[hero] || !gearSlots[slot]) return false;
  if (item !== null && !slotItems(s, slot).includes(item)) return false;
  const previous = equippedItem(s, hero, slot);
  if (previous != null) s.equips[previous].owner = null;
  if (item !== null) s.equips[item].owner = hero;
  return true;
}
const petValue = (s, id) => Math.round(petInfo(id)[3] * (1 + 0.35 * (s.pets[id].rank - 1)));
function stats(s, id) {
  const h = s.roster[id],
    scale = 1 + 0.105 * (h.lv - 1) + 0.28 * (h.star - 1);
  const bonus = (slot) => {
    const item = equippedItem(s, id, slot);
    return item == null ? 0 : gearValue(s, item);
  };
  const atk = Math.round(heroes[id][4] * scale) + bonus(0),
    hp = Math.round(heroes[id][5] * scale) + bonus(1);
  return { id, atk, hp, max: hp };
}
function power(s) {
  return s.team.reduce(
    (sum, id) => {
      const u = stats(s, id);
      return sum + u.atk * 5 + u.hp;
    },
    petValue(s, s.pet) * 2,
  );
}
const tasks = [
  ['初试身手', '累计转动 10 次', (s) => s.count, 10, 5],
  ['集结同伴', '收集 5 名忍者', (s) => Object.keys(s.roster).length, 5, 6],
  ['初入山门', '通关第三关', (s) => s.cleared, 3, 8],
  ['夜行百里', '累计获胜 10 次', (s) => s.wins, 10, 10],
  ['决战天守', '通关全部关卡', (s) => s.cleared, 6, 20],
];
function startFight(s, i) {
  return {
    index: i,
    enemy: { ...stages[i], max: stages[i].hp },
    units: s.team.map((id) => ({ ...stats(s, id), energy: 1 })),
    round: 1,
    charge: 1,
    weak: 0,
    buff: 0,
    pet: s.pet,
    value: petValue(s, s.pet),
    over: '',
    log: ['集结完毕，准备迎战'],
  };
}
// A round resolves support skills first, then attacks and the enemy response.
function turn(f, skills, summon) {
  if (f.over) return;
  const boss = f.enemy,
    live = f.units.filter((u) => u.hp > 0),
    log = [];
  const hit = (n) => {
    boss.hp = Math.max(0, boss.hp - n);
  };
  const heal = (n) => live.forEach((u) => (u.hp = Math.min(u.max, u.hp + n)));
  const active = (id) => live.some((u) => u.id === id && u.energy >= 2 && skills.includes(id));
  let freeze = false,
    bonus = 0;
  if (f.charge >= 3 && summon) {
    f.charge = 0;
    if (f.pet === 10) heal(f.value);
    else hit(f.value);
    freeze = f.pet === 9;
    bonus = +(f.pet === 11);
    log.push(names[f.pet] + '·' + petInfo(f.pet)[1] + ' ' + f.value);
  }
  if (active(5)) f.buff = 2;
  if (active(3)) f.weak = 2;
  const guard = active(2),
    before = boss.hp;
  for (const u of live) {
    const use = active(u.id),
      atk = Math.round(u.atk * (f.buff ? 1.35 : 1));
    let scale = 1;
    if (use) {
      u.energy -= 2;
      scale = [2, 0, 1, 1.4, boss.hp <= boss.max / 2 ? 2.8 : 1.8, 1][u.id];
      if (u.id === 1) heal(Math.round(atk * 1.25));
      log.push(heroes[u.id][2]);
    }
    hit(Math.round(atk * scale * (f.weak ? 1.45 : 1)));
    u.energy = Math.min(3, u.energy + 1 + bonus);
  }
  log.push('合击 −' + (before - boss.hp));
  if (!boss.hp) f.over = '胜利';
  else if (!freeze) {
    const aoe = f.round % 3 === 0;
    const damage = Math.round(boss.atk * (guard ? 0.35 : 1) * (aoe ? 0.8 : 1));
    for (const u of aoe ? live : [live[0]]) u.hp = Math.max(0, u.hp - damage);
    log.push((aoe ? '全队' : '前排') + ' −' + damage);
    if (!live.some((u) => u.hp)) f.over = '败北';
  } else log.push('敌人被冻结');
  f.log = log;
  f.weak = Math.max(0, f.weak - 1);
  f.buff = Math.max(0, f.buff - 1);
  f.charge = Math.min(3, f.charge + 1);
  if (!f.over) f.round++;
}
function stageRewards(s, index) {
  const first = s.cleared === index;
  return {
    tickets: first ? 6 : 1,
    scrolls: 3 + index,
    gold: 600 + 200 * index,
    rubies: first ? 100 : 0,
  };
}
function settle(s, f) {
  if (f.over !== '胜利' || f.paid) return;
  f.paid = true;
  const reward = stageRewards(s, f.index);
  const first = s.cleared === f.index;
  if (first) s.cleared++;
  for (const key in reward) s[key] += reward[key];
  s.wins++;
  return { first, ...reward };
}
