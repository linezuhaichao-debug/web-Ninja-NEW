'use strict';
const heroes = [
  ['赤影', '强攻', '焰雨阵', '火焰苦无攻击一行敌人，造成攻击力 200% 的伤害。', 43, 168],
  ['雪樱', '治疗', '樱吹雪', '为全队每人恢复相当于雪樱攻击力 125% 的生命。', 29, 166],
  ['岩藏', '守护', '不动阵', '对一行敌人造成攻击力 100% 的伤害。全队减伤 65%，持续 3 秒。', 26, 265],
  ['夜蝶', '奇袭', '蝶毒', '使一行敌人受到的伤害提高 45%，持续 4 秒，并对其造成攻击力 140% 的伤害。', 36, 174],
  ['雷牙', '爆发', '落雷', '对一行敌人造成攻击力 180% 的伤害。目标生命不高于一半时提高至 280%。', 46, 143],
  ['空山', '辅助', '明镜', '全队攻击提高 35%，持续 4 秒，并对一行敌人造成攻击力 100% 的伤害。', 31, 195],
];
const pets = [
  ['太鼓狸', '火鼓', '敲响太鼓，火浪对一行敌人造成威力 100% 的伤害。', 180],
  ['稻荷狐', '狐火', '摇响金铃，狐火对一行敌人造成威力 100% 的伤害。', 105],
  ['雪狛', '冰封', '对一行敌人造成威力 100% 的伤害，并冰封 3 秒。', 48],
  ['蛙仙', '灵雨', '唤来药雨，为全队每人恢复相当于蛙仙威力 100% 的生命。', 64],
  ['镰鼬', '风切', '双镰对一行敌人造成威力 100% 的伤害，获得 35 点查克拉。', 82],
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
const stoneId = nightBoss + 1;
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
  '强化石',
];
const chapter = ['月下山道', '枫林古寺', '迷雾渡口', '赤焰山门', '幽影回廊', '天守之巅'];
const stages = chapter.map((name, i) => ({
  name,

  atk: [42, 60, 78, 96, 114, 126][i],
  boss: i % 2 ? nightBoss : 6,
}));
// 忍者星级与通灵兽阶级共用上限，保留存档原有的 star 和 rank 字段。
const maxCharacterStars = 8;
const newHero = () => ({ lv: 1, star: 1, shards: 0 });
const newPet = () => ({ rank: 1, shards: 0 });
const maxGearStars = 5;
const maxGearLevel = 12;

/** @param {number} kind 忍具图鉴编号。@param {number|null} owner 穿戴者。@returns {object} 独立养成的一件忍具。 */
const newGear = (kind, owner = null) => ({ kind, lv: 1, star: 1, owner });

/**
 * 旧版星星仅标识品质，没有养成记录。以一星起步保留原强化等级、实际属性及穿戴关系。
 * @param {object} stored 本地 v2 存档。@returns {object} 补齐缺失字段后的原存档。
 */
function restoreGear(stored) {
  stored.stones ??= 0;
  for (const item of Object.values(stored.equips)) item.star ??= 1;
  return stored;
}

/** @param {object} s 存档。@param {number} kind 忍具图鉴编号。@returns {number} 新入库的实例键。 */
function addGear(s, kind) {
  const key = s.nextGear++;
  s.equips[key] = newGear(kind);
  return key;
}
function initial() {
  return {
    gold: 12800,
    rubies: 680,
    tickets: 30,
    scrolls: 12,
    stones: 0,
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
      12: newGear(12, 0),
      13: newGear(13, 2),
      14: newGear(14),
      15: newGear(18),
    },
    team: [2, 0, 1],
    pet: 8,
    tasks: [],
  };
}
const ticketPrice = 100;

/** @param {object} s 当前存档。@returns {number} 余额可购买且库存可精确记录的最大张数。 */
function ticketLimit(s) {
  return Math.min(Math.floor(s.rubies / ticketPrice), Number.MAX_SAFE_INTEGER - s.tickets);
}

/**
 * @param {object} s 当前存档。@param {number} count 想兑换的抽卡券张数。
 * @returns {number|null} 实付红玉。无效数量不报价，避免按其他数量扣款。
 */
function ticketCost(s, count) {
  return Number.isSafeInteger(count) && count > 0 && count <= ticketLimit(s) ? count * ticketPrice : null;
}

/**
 * @param {object} s 当前存档。@param {number} count 玩家确认的张数。
 * @returns {boolean} 成交前按最新余额复核。成功时一次性扣红玉并发券，失败时不改存档。
 */
function exchangeTickets(s, count) {
  const cost = ticketCost(s, count);
  if (cost === null) return false;
  s.rubies -= cost;
  s.tickets += count;
  return true;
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
  3, // boss and five contracts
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
  if (id >= 12) return star ? gearStarUp(s, id) : gearUpgrade(s, id);
  let obj, key, cost, stock, material, gold, max, title, source;
  if (id < 6) {
    obj = s.roster[id];
    key = star ? 'star' : 'lv';
    max = star ? maxCharacterStars : 20;
    cost = star ? obj.star : Math.ceil(obj.lv / 3);
    source = star ? obj : s;
    stock = star ? 'shards' : 'scrolls';
    material = star ? names[id] + '碎片' : '修行卷轴';
    gold = star ? 500 * obj.star : 100 * obj.lv;
    title = star ? '进阶' : '升级';
  } else {
    obj = source = s.pets[id];
    key = 'rank';
    max = maxCharacterStars;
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
/**
 * 每次强化、升星都增加一份基础属性。初始一星 +1 只计一份。
 * @param {object} s 存档。@param {number} id 实例键。@param {number} [steps] 预览再提升几次。
 * @returns {number} 武器攻击或护具生命加成。
 */
function gearValue(s, id, steps = 0) {
  const { kind, lv, star } = s.equips[id];
  return gear[kind - 12][2] * (lv + star - 1 + steps);
}

/**
 * @param {object} s 存档。@param {number} id 强化目标实例键。
 * @returns {object} 强化报价，apply 在扣费前复核目标、等级和两种库存，旧报价不可重复提交。
 */
function gearUpgrade(s, id) {
  const target = s.equips[id];
  const cost = target.lv;
  const gold = 200 * cost;
  const full = cost >= maxGearLevel;
  const missing = full ? '已满级' : s.stones < cost ? '强化石不足' : s.gold < gold ? '铜钱不足' : '';
  return {
    title: '强化', full, gold, missing, material: names[stoneId], have: s.stones, cost,
    apply() {
      if (missing || s.equips[id] !== target || target.lv !== cost || s.stones < cost || s.gold < gold) return false;
      s.stones -= cost;
      s.gold -= gold;
      target.lv++;
      return true;
    },
  };
}

/**
 * @param {object} s 存档。@param {number} id 升星目标实例键。
 * @returns {object} 只列闲置同名副本，低星低强化优先。apply(key) 仅销毁确认选中的一件。
 */
function gearStarUp(s, id) {
  const target = s.equips[id];
  const { star, kind } = target;
  const full = star >= maxGearStars;
  const eligible = (copy) => copy && copy !== target && copy.owner === null && copy.kind === kind;
  const candidates = full ? [] : Object.keys(s.equips)
    .map(Number)
    .filter((key) => eligible(s.equips[key]))
    .sort((a, b) => s.equips[a].star - s.equips[b].star || s.equips[a].lv - s.equips[b].lv);
  const missing = full ? '已满星' : !candidates.length ? '没有闲置的同名忍具' : '';
  return {
    title: '升星', full, missing, candidates, material: '闲置同名忍具', have: candidates.length, cost: 1,
    apply(key) {
      if (missing || s.equips[id] !== target || target.star !== star ||
          !candidates.includes(key) || !eligible(s.equips[key])) return false;
      delete s.equips[key];
      target.star++;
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
    if (item.owner == null || (gearUpgrade(s, Number(key)).missing && gearStarUp(s, Number(key)).missing)) continue;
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
    return quality[right.kind] - quality[left.kind] || right.star - left.star || right.lv - left.lv || a - b;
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
/** @param {object} s 存档。@param {number} index 从零开始的关卡序号。@returns {object} 每胜发放三种养成资源，首通额外发放抽卡券。 */
function stageRewards(s, index) {
  const first = s.cleared === index;
  return {
    tickets: first ? 6 : 0,
    rubies: 0,
    stones: 3 + index,
    scrolls: 3 + index,
    gold: 600 + 200 * index,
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
