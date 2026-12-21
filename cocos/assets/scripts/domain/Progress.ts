/** 永久数据与 Web ninjaWars.v2 一致。战场状态、广告流水号、存储版本都不混入进度。 */
export type Random = () => number;
export interface Hero { lv: number; star: number; shards: number }
export interface Pet { rank: number; shards: number }
export interface Gear { kind: number; lv: number; star: number; owner: number | null }
export type PickResult = { id: number; first: boolean } | { id: number; copy: number };
export interface LineResult { line: number; group: number; picks: PickResult[] }
export interface DrawResult { board: number[]; rewards: LineResult[]; multiple: number; num: number }
export interface Balance { gold: number; rubies: number; tickets: number; scrolls: number; stones: number }
export interface Progress extends Balance {
  count: number;
  history: DrawResult[];
  wins: number;
  cleared: number;
  daily: string;
  sound: boolean;
  roster: Record<number, Hero>;
  pets: Record<number, Pet>;
  nextGear: number;
  /** 键是独立实例编号。穿戴者只存英雄编号，不存队伍位置。 */
  equips: Record<number, Gear>;
  team: number[];
  pet: number;
  tasks: number[];
}

/** @returns 一星、一级的初始忍者。 */
export const newHero = () => ({ lv: 1, star: 1, shards: 0 });
/** @returns 一阶的初始通灵兽。 */
export const newPet = () => ({ rank: 1, shards: 0 });

/** @param {number} kind 忍具图鉴编号。@param {number|null} owner 穿戴者。@returns {object} 独立养成的一件忍具。 */
export const newGear = (kind: number, owner: number | null = null): Gear => ({ kind, lv: 1, star: 1, owner });

/**
 * 旧版星星仅标识品质，没有养成记录。以一星起步保留原强化等级、实际属性及穿戴关系。
 * @param {object} stored 本地 v2 存档。@returns {object} 补齐缺失字段后的原存档。
 */
export function restoreGear(stored: Progress) {
  stored.stones ??= 0;
  for (const item of Object.values(stored.equips)) item.star ??= 1;
  return stored;
}

/** @param {object} s 存档。@param {number} kind 忍具图鉴编号。@returns {number} 新入库的实例键。 */
export function addGear(s: Progress, kind: number) {
  const key = s.nextGear++;
  s.equips[key] = newGear(kind);
  return key;
}
/** @returns 独立新档，初始队伍顺序为岩藏、赤影、雪樱。 */
export function initial(): Progress {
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
