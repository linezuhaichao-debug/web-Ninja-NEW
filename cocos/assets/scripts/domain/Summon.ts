import { addGear, newHero, newPet } from './Progress';
import type { Progress, PickResult, LineResult, Random } from './Progress';
import { WILD, ids, itemOdds, symbolOdds } from './Catalog';

export const lines = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];
/** @param weights 合计为 100 的权重。@param rng [0,1) 随机源。@returns 按原区间边界选中的位置。 */
function weighted(weights: number[], rng: Random) {
  let r = rng() * 100;
  for (let i = 0; i < weights.length; i++) {
    r -= weights[i];
    if (r < 0) return i;
  }
  return weights.length - 1;
}
/** @param board 九个符号。@param line 三个格子下标。@returns 未中为 -1，全星为 3，其余为类别。 */
export function matchLine(board: number[], line: number[]) {
  let match = WILD;
  for (const index of line) {
    const cell = board[index];
    if (cell === WILD) continue;
    if (match !== WILD && match !== cell) return -1;
    match = cell;
  }
  return match;
}
export const multipliers = [1, 2, 5, 10];
/** @param s 可写副本。@param group 抽取类别。@param id 图鉴编号。@returns 首次解锁、碎片或新增忍具键。 */
function award(s: Progress, group: number, id: number): PickResult {
  if (group === 2) return { id, copy: addGear(s, id) };
  const target = group === 0 ? s.roster : s.pets;
  const first = !target[id];
  if (first) target[id] = group === 0 ? newHero() : newPet();
  else target[id].shards++;
  return { id, first };
}
/**
 * @param s 本次操作的存档副本。@param multiple 一盘扣券数，每条命中线独立抽取同样的次数。
 * @param rng 本次抽取的随机源。@returns 落盘结果，券不足或无效倍率时不扣券也不消耗随机数。
 */
export function draw(s: Progress, multiple: number, rng: Random) {
  if (!multipliers.includes(multiple) || s.tickets < multiple) return;
  s.tickets -= multiple;
  const board = Array.from({ length: 9 }, () => weighted(symbolOdds, rng));
  const rewards: LineResult[] = [];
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
let oddsCache: { hit: number; perLine: number[] } | undefined;
/** @returns 逐盘穷举的至少一线命中率和每条线的分类概率，避免把交叉线当作独立事件。 */
export function wheelOdds() {
  if (oddsCache) return oddsCache;
  const board: number[] = Array(9);
  let miss = 0;
  function visit(index: number, p: number) {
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
