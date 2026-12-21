import { stages } from '../Catalog';
import { stats, petValue } from '../Growth';
import type { Progress, Random } from '../Progress';
import { living } from './Model';
import type { Fight, Reserve, Enemy } from './Model';
import { ENTRY_INTERVAL, FINAL_WAVE, FORBIDDEN_WAVE, scrollBook, teamLanes, waveHealth, waves } from './BattleConfig';

/** @param s 存档。@param index 关卡序号。@param rng 本局随机源。@returns 从编队属性派生的独立战场。 */
export function startFight(s: Progress, index: number, rng: Random) {
  const f: Fight = {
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
/** @param f 战场。@returns 无。生成下一波，保留转运次数并重置每波回轮。 */
export function sendReinforcements(f: Fight) {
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
    const e: Reserve = {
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
/** @param f 战场。@param foes 存活敌人。@returns 无。按空行优先入场一人。 */
export function enterEnemy(f: Fight, foes: Enemy[]) {
  const e = f.incoming.shift() as Enemy;
  if (e.boss || f.time === 0) {
    e.x = 321 + e.slot * 50;
    e.lane = e.boss ? 1 : e.slot * 2;
  } else {
    e.x = 374;
    // Fill vacant lanes first, even if the same lane keeps taking casualties.
    const counts = [0, 0, 0];
    for (const foe of foes) counts[foe.lane]++;
    const fewest = Math.min(...counts);
    e.lane = [1, 0, 2].find((lane) => counts[lane] === fewest)!;
  }
  e.spawn = f.time;
  e.cd = f.time + 1.85 + (e.slot % 3) * 0.29;
  f.enemies.push(e);
  f.nextSpawn = foes.length + 1 < waves[f.wave - 1].limit ? f.time + ENTRY_INTERVAL : null;
}
/** @param f 战场。@returns 无。前三次抽秘卷，第四次选禁术。 */
export function draft(f: Fight) {
  if (f.options.length || f.scrolls.length >= Math.min(FINAL_WAVE - 1, f.cleared)) return;
  const forbidden = f.scrolls.length + 1 === FORBIDDEN_WAVE;
  const pool = Object.keys(scrollBook).filter(
    (k) => !f.scrolls.includes(k) && (scrollBook[k][0] === '禁') === forbidden,
  );
  f.options = Array.from({ length: 3 }, () => pool.splice(Math.floor(f.rng() * pool.length), 1)[0]);
  f.phase = 'draft';
}
/** @param f 战场。@param id 候选卷编号。@returns 成功后进入下一波横幅，重复输入无效。 */
export function chooseScroll(f: Fight, id: string) {
  if (f.phase !== 'draft' || !f.options.includes(id)) return false;
  f.scrolls.push(id);
  f.options = [];
  f.phase = 'transition';
  f.transition = { wave: f.wave + 1, elapsed: 0 };
  return true;
}
