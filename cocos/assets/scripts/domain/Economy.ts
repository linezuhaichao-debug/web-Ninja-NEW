import { stages } from './Catalog';
import type { Progress, Balance } from './Progress';

export const RUBY_REWARD = 1000;
export const dailyGrant = [2000, 100, 5] as const;

export const ticketPrice = 100;

/** @param {object} s 当前存档。@returns {number} 余额可购买且库存可精确记录的最大张数。 */
export function ticketLimit(s: Progress) {
  return Math.min(Math.floor(s.rubies / ticketPrice), Number.MAX_SAFE_INTEGER - s.tickets);
}

/**
 * @param {object} s 当前存档。@param {number} count 想兑换的抽卡券张数。
 * @returns {number|null} 实付红玉。无效数量不报价，避免按其他数量扣款。
 */
export function ticketCost(s: Progress, count: number) {
  return Number.isSafeInteger(count) && count > 0 && count <= ticketLimit(s) ? count * ticketPrice : null;
}

/**
 * @param {object} s 当前存档。@param {number} count 玩家确认的张数。
 * @returns {boolean} 成交前按最新余额复核。成功时一次性扣红玉并发券，失败时不改存档。
 */
export function exchangeTickets(s: Progress, count: number) {
  const cost = ticketCost(s, count);
  if (cost === null) return false;
  s.rubies -= cost;
  s.tickets += count;
  return true;
}

export const tasks: [string, string, (save: Progress) => number, number, number][] = [
  ['初试身手', '累计转动 10 次', (s) => s.count, 10, 5],
  ['集结同伴', '收集 5 名忍者', (s) => Object.keys(s.roster).length, 5, 6],
  ['初入山门', '通关第三关', (s) => s.cleared, 3, 8],
  ['夜行百里', '累计获胜 10 次', (s) => s.wins, 10, 10],
  ['决战天守', '通关全部关卡', (s) => s.cleared, 6, 20],
];
/** @param {object} s 存档。@param {number} index 从零开始的关卡序号。@returns {object} 每胜发放三种养成资源，首通额外发放抽卡券。 */
export function stageRewards(s: Progress, index: number): Balance {
  const first = s.cleared === index;
  return {
    tickets: first ? 6 : 0,
    rubies: 0,
    stones: 3 + index,
    scrolls: 3 + index,
    gold: 600 + 200 * index,
  };
}
/**
 * @param s 存档副本。@param f 已结束战报，同一战报只支付一次。
 * @returns 本次实际发放的奖励，非胜利或已支付时无结果。
 */
export function settle(s: Progress, f: { index: number; over: string; paid?: boolean }) {
  if (f.over !== '胜利' || f.paid) return;
  f.paid = true;
  const reward = stageRewards(s, f.index);
  const first = s.cleared === f.index;
  if (first) s.cleared++;
  for (const key of Object.keys(reward) as (keyof Balance)[]) s[key] += reward[key];
  s.wins++;
  return { first, ...reward };
}

/** @param s 存档副本。@param date 设备本地日期 YYYY-MM-DD。@returns 同一天只有首次领取成功。 */
export function daily(s: Progress, date: string): boolean {
  if (s.daily === date) return false;
  s.daily = date;
  s.gold += dailyGrant[0];
  s.rubies += dailyGrant[1];
  s.tickets += dailyGrant[2];
  return true;
}

/** @param s 进度。@param id 任务下标。@returns 是否已达目标且未领取。 */
export function ready(s: Progress, id: number): boolean {
  const task = tasks[id];
  return !!task && !s.tasks.includes(id) && task[2](s) >= task[3];
}

/** @param s 存档副本。@param id 累计任务编号。@returns 成功后加入已领列表和券库存。 */
export function claimTask(s: Progress, id: number): boolean {
  if (!ready(s, id)) return false;
  s.tasks.push(id);
  s.tickets += tasks[id][4];
  return true;
}

/** @param s 存档。@param index 关卡下标。@returns 可复刷已通关关卡或挑战下一关。 */
export function unlocked(s: Progress, index: number): boolean {
  return Number.isInteger(index) && index >= 0 && index < stages.length && index <= s.cleared;
}
