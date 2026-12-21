import type { Gear, Progress } from './Progress';
import { gear, heroes, ids, maxGearLevel, maxGearStars, maxCharacterStars, names, petInfo, quality, stoneId } from './Catalog';

export interface Quote {
  title: string; full: boolean; missing: string; material: string; cost: number; have: number;
  gold?: number; candidates?: number[];
  apply(material?: number): boolean;
}

/**
 * @param s 当前存档副本。@param id 忍者、通灵兽编号或忍具实例键。@param star 选择升星或进阶。
 * @returns 当前材料、铜钱、上限和可提交一次的报价。提交时仍需检查材料数量和等级。
 */
export function improvement(s: Progress, id: number, star = false): Quote {
  if (id >= 12) return star ? gearStarUp(s, id) : gearUpgrade(s, id);
  if (id < 6) {
    const h = s.roster[id];
    if (star) return quote(s, id, h, 'star', h, 'shards', h.star, 500 * h.star, maxCharacterStars);
    return quote(s, id, h, 'lv', s, 'scrolls', Math.ceil(h.lv / 3), 100 * h.lv, 20);
  }
  const p = s.pets[id];
  return quote(s, id, p, 'rank', p, 'shards', Math.ceil(p.rank / 2), 300 * p.rank, maxCharacterStars);
}

/**
 * @param s 存档。@param id 图鉴编号。@param obj 培养对象。@param key 升级字段。
 * @param source 库存。@param stock 材料字段。@param cost 需求数量。@param gold 铜钱消耗。@param max 上限。
 * @returns 不提前扣费的报价，保留原版材料优先的不足提示。
 */
function quote<K extends 'lv' | 'star' | 'rank', S extends 'scrolls' | 'shards'>(
  s: Progress, id: number, obj: Record<K, number>, key: K, source: Record<S, number>, stock: S,
  cost: number, gold: number, max: number,
): Quote {
  const level = obj[key];
  const full = level >= max;
  const material = stock === 'scrolls' ? '修行卷轴' : names[id] + '碎片';
  const missing = full ? '已满级' : source[stock] < cost ? material + '不足' : s.gold < gold ? '铜钱不足' : '';
  return {
    title: key === 'lv' ? '升级' : '进阶', full, missing, material, cost, have: source[stock], gold,
    apply() {
      if (missing || obj[key] !== level || source[stock] < cost || s.gold < gold) return false;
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
export function gearValue(s: Progress, id: number, steps = 0) {
  const { kind, lv, star } = s.equips[id];
  return gear[kind - 12][2] * (lv + star - 1 + steps);
}

/**
 * @param {object} s 存档。@param {number} id 强化目标实例键。
 * @returns {object} 强化报价，apply 在扣费前复核目标、等级和两种库存，旧报价不可重复提交。
 */
export function gearUpgrade(s: Progress, id: number): Quote {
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
export function gearStarUp(s: Progress, id: number): Quote {
  const target = s.equips[id];
  const { star, kind } = target;
  const full = star >= maxGearStars;
  const eligible = (copy: Gear) => copy && copy !== target && copy.owner === null && copy.kind === kind;
  const candidates = full ? [] : Object.keys(s.equips)
    .map(Number)
    .filter((key) => eligible(s.equips[key]))
    .sort((a, b) => s.equips[a].star - s.equips[b].star || s.equips[a].lv - s.equips[b].lv);
  const missing = full ? '已满星' : !candidates.length ? '没有闲置的同名忍具' : '';
  return {
    title: '升星', full, missing, candidates, material: '闲置同名忍具', have: candidates.length, cost: 1,
    apply(key) {
      if (key == null || missing || s.equips[id] !== target || target.star !== star ||
          !candidates.includes(key) || !eligible(s.equips[key])) return false;
      delete s.equips[key];
      target.star++;
      return true;
    },
  };
}
// Derive reminders from the same costs and limits used by the actions.
// A spare can make more than one worn copy eligible until it is consumed.
/** @param s 进度。@returns 与报价共用同一规则的角色、装备与空槽提示。 */
export function growthHints(s: Progress) {
  const level = new Set<number>(),
    star = new Set<number>(),
    pets = new Set<number>();
  const gear = new Set<number>(),
    owners = new Set<number>();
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
export const gearSlots = [
  { name: '武器', type: '武器', stat: '攻击' },
  { name: '装备', type: '护具', stat: '生命' },
];
/** @param s 存档。@param slot 武器 0 或护具 1。@returns 对应槽位的所有实例键。 */
export function slotItems(s: Progress, slot: number) {
  return Object.keys(s.equips)
    .map(Number)
    .filter((key) => gear[s.equips[key].kind - 12][1] === gearSlots[slot]?.type);
}
/** @param s 存档。@param hero 英雄编号。@param slot 装备槽。@returns 已穿戴的实例键。 */
export function equippedItem(s: Progress, hero: number, slot: number) {
  return slotItems(s, slot).find((id) => s.equips[id].owner === hero);
}
// Sort inventory copies by their catalog tier, never by the copy's numeric ID.
/** @param s 存档。@param hero 英雄编号。@param slot 装备槽。@returns 含当前穿戴、可转移及闲置的列表。 */
export function slotCandidates(s: Progress, hero: number, slot: number) {
  return gearGroups(s, slotItems(s, slot), hero);
}
/** @param s 存档。@param keys 实例键集合。@param hero 当前英雄。@returns 按品质、星级、强化和实例键排序的货架。 */
export function gearGroups(s: Progress, keys = Object.keys(s.equips).map(Number), hero: number | null = null) {
  const equipped: number[] = [],
    idle: number[] = [];
  let current;
  for (const id of keys) {
    const { owner } = s.equips[id];
    if (owner == null) idle.push(id);
    else if (owner === hero) current = id;
    else equipped.push(id);
  }
  const byTier = (a: number, b: number) => {
    const left = s.equips[a],
      right = s.equips[b];
    return quality[right.kind]! - quality[left.kind]! || right.star - left.star || right.lv - left.lv || a - b;
  };
  equipped.sort(byTier);
  idle.sort(byTier);
  if (current != null) equipped.unshift(current);
  return { current, equipped, idle };
}
/** @param s 存档。@param hero 英雄编号。@param slot 装备槽。@param item 目标实例或空。@returns 是否完成替换、转移或卸下。 */
export function setEquipment(s: Progress, hero: number, slot: number, item: number | null) {
  if (!s.roster[hero] || !gearSlots[slot]) return false;
  if (item !== null && !slotItems(s, slot).includes(item)) return false;
  const previous = equippedItem(s, hero, slot);
  if (previous != null) s.equips[previous].owner = null;
  if (item !== null) s.equips[item].owner = hero;
  return true;
}
/** @param s 存档。@param id 通灵兽编号。@returns 进阶后的威力。 */
export const petValue = (s: Progress, id: number) => Math.round(petInfo(id)[3] * (1 + 0.35 * (s.pets[id].rank - 1)));
/** @param s 存档。@param id 忍者编号。@returns 含装备与养成的战斗初值。 */
export function stats(s: Progress, id: number) {
  const h = s.roster[id],
    scale = 1 + 0.105 * (h.lv - 1) + 0.28 * (h.star - 1);
  const bonus = (slot: number) => {
    const item = equippedItem(s, id, slot);
    return item == null ? 0 : gearValue(s, item);
  };
  const atk = Math.round(heroes[id][4] * scale) + bonus(0),
    hp = Math.round(heroes[id][5] * scale) + bonus(1);
  return { id, atk, hp, max: hp };
}
/** @param s 存档。@returns 当前三忍一兽的总战力。 */
export function power(s: Progress) {
  return s.team.reduce(
    (sum, id) => {
      const u = stats(s, id);
      return sum + u.atk * 5 + u.hp;
    },
    petValue(s, s.pet) * 2,
  );
}

/** @param s 存档。@param slot 编队槽 0 至 2，3 为兽。@param id 已获得的角色编号。@returns 换位或换人是否成功。 */
export function deploy(s: Progress, slot: number, id: number): boolean {
  if (slot === 3) {
    if (!s.pets[id]) return false;
    s.pet = id;
    return true;
  }
  if (!s.roster[id] || !Number.isInteger(slot) || slot < 0 || slot > 2) return false;
  const other = s.team.indexOf(id);
  if (other >= 0) s.team[other] = s.team[slot];
  s.team[slot] = id;
  return true;
}
