import { gear, ids, maxCharacterStars, maxGearLevel, maxGearStars, stages } from '../domain/Catalog';
import { tasks } from '../domain/Economy';
import { lines, matchLine, multipliers } from '../domain/Summon';
import { restoreGear } from '../domain/Progress';
import type { Progress, DrawResult } from '../domain/Progress';

/** @param valid 校验条件。@returns 无。坏档必须停止读写或回到另一份有效快照。 */
function check(valid: unknown): asserts valid {
  if (!valid) throw new Error('进度字段或关联关系异常');
}

/** @param n 数值。@param min 下限。@param max 上限。@returns 是否为范围内的安全整数。 */
function int(n: number, min = 0, max = Number.MAX_SAFE_INTEGER): boolean {
  return Number.isSafeInteger(n) && n >= min && n <= max;
}

/** @param table JSON 字典。@returns 拒绝负数、小数和同一编号的不同字符串写法。 */
function keys(table: object): number[] {
  check(table && typeof table === 'object' && !Array.isArray(table));
  return Object.keys(table).map(k => {
    check(int(+k) && String(+k) === k);
    return +k;
  });
}

/**
 * @param item 召集记录。@param s 永久进度。@param i 新到旧的顺序。
 * @returns 无。历史忍具可能已用于升星，只验证它确实发放过，不要求它仍在库存里。
 */
function history(item: DrawResult, s: Progress, i: number): void {
  const { num, board, multiple, rewards } = item;
  check(num === s.count - i && num > 0 && multipliers.includes(multiple));
  check(Array.isArray(board) && board.length === 9 && board.every(v => int(v, 0, 3)));
  check(Array.isArray(rewards));
  let next = 0;
  lines.forEach((cells, line) => {
    const match = matchLine(board, cells);
    if (match === -1) return;
    const r = rewards[next++];
    check(r && r.line === line && int(r.group, 0, 2) && (match === 3 || match === r.group));
    check(Array.isArray(r.picks) && r.picks.length === multiple);
    for (const p of r.picks) {
      check(ids[r.group].includes(p.id));
      if (r.group === 2) {
        check('copy' in p && int(p.copy, 12, s.nextGear - 1));
        check(!s.equips[p.copy] || s.equips[p.copy].kind === p.id);
      } else {
        check('first' in p && typeof p.first === 'boolean' && (r.group ? s.pets[p.id] : s.roster[p.id]));
      }
    }
  });
  check(next === rewards.length);
}

/**
 * @param value 从 JSON 解出的独立数据。@param legacy 仅旧档允许补全强化石和忍具星级。
 * @returns 通过库存、队伍、历史和装备唯一性校验的进度，禁止用新档默默覆盖坏档。
 */
export function validate(value: unknown, legacy = false): Progress {
  const s = value as Progress;
  check(s && typeof s === 'object');
  if (legacy) restoreGear(s);
  check([s.gold, s.rubies, s.tickets, s.stones, s.scrolls, s.count, s.wins].every(n => int(n)));
  check(int(s.cleared, 0, stages.length) && typeof s.sound === 'boolean');
  check(typeof s.daily === 'string' && (!s.daily || /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(s.daily)));
  for (const id of keys(s.roster)) {
    const h = s.roster[id];
    check(ids[0].includes(id) && int(h.lv, 1, 20) && int(h.star, 1, maxCharacterStars) && int(h.shards));
  }
  for (const id of keys(s.pets)) {
    const p = s.pets[id];
    check(ids[1].includes(id) && int(p.rank, 1, maxCharacterStars) && int(p.shards));
  }
  check(Array.isArray(s.team) && s.team.length === 3 && new Set(s.team).size === 3);
  check(s.team.every(id => int(id) && s.roster[id]) && int(s.pet) && s.pets[s.pet]);
  check(int(s.nextGear, 12));
  const used = new Set<string>();
  for (const key of keys(s.equips)) {
    const { kind, star, lv, owner } = s.equips[key];
    check(int(key, 12, s.nextGear - 1) && ids[2].includes(kind));
    check(int(lv, 1, maxGearLevel) && int(star, 1, maxGearStars));
    if (owner === null) continue;
    const slot = owner + '-' + gear[kind - 12][1];
    check(int(owner) && s.roster[owner] && !used.has(slot));
    used.add(slot);
  }
  check(Array.isArray(s.tasks) && new Set(s.tasks).size === s.tasks.length);
  check(s.tasks.every(id => int(id, 0, tasks.length - 1)));
  check(Array.isArray(s.history) && s.history.length <= 60);
  s.history.forEach((entry, i) => history(entry, s, i));
  return s;
}
