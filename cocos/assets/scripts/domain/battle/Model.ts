import type { Random } from '../Progress';

/** 单位只在单场战斗内存在。同一序号在队伍、敌方、战场行和转盘有不同含义。 */
interface Actor {
  id: number; slot: number; lane: number; hp: number; max: number; cd: number; x: number;
  action: Action | null; moving?: boolean; dead?: number; hurt?: number;
}
export interface Ninja extends Actor { enemy?: false; boss?: false; atk: number }
export interface Enemy extends Actor {
  enemy: true; boss: boolean; wave: number; spawn: number; attacks: number;
  breakMax: number; poise: number; broken: number; burn: number; weakUntil: number; frozenUntil: number;
  exposedUntil?: number; pushedUntil?: number; pushedTo?: number; slam?: number; tick?: number; source?: Ninja;
}
export type Reserve = Omit<Enemy, 'lane' | 'cd' | 'x' | 'spawn'>;
export type Unit = Ninja | Enemy;
export type Basic = 'close' | 'distant' | 'fan';
export interface Action {
  start: number; hit: number; end: number; hitOffset?: number;
  target?: Unit; basic?: Basic; all?: boolean; ult?: boolean; done?: boolean;
}
export interface Cast {
  slot: number; id: number; u: Ninja; power: number; super: boolean; impactAt: number;
  target?: Enemy; targets?: Enemy[]; hitOffset?: number;
}
export interface Spin {
  raw: number[]; icons: number[]; triple: boolean; guaranteed: boolean;
  start: number; next: number; index: number; slot: number; lane?: number;
  starGain?: number; refund?: boolean; trio?: boolean; finale?: boolean;
}
export type Hit = 'cut' | 'ult' | 'pet' | 'awakening' | 'enemy' | 'link' | 'shadow' | 'burn' | 'flame' | 'bolt' | 'storm';
export type BattleEvent =
  | { type: 'cast' | 'summon'; id: number; title: string; u: Ninja; target?: Enemy; cast: Cast; at: number }
  | { type: 'hit'; u: Unit; target: Unit; amount: number; kind: Hit; crit: boolean; school: number; basic?: Basic; tome?: string }
  | { type: 'heal'; u: Ninja; amount: number; tome?: string }
  | { type: 'tome'; key: string; u?: Ninja; gain?: number }
  | { type: 'reels'; result: Spin }
  | { type: 'break'; target: Enemy }
  | { type: 'awaken'; id: number; u: Ninja }
  | { type: 'finish'; at: number };
interface FollowUp {
  at: number; u: Ninja; target?: Enemy; base: number; kind: 'link' | 'shadow'; all?: boolean; tome?: string;
}
interface CutIn { cast: Cast; elapsed: number }

/** 战斗时间 time、额外演出时间 extraTime 和现实秒数分开推进。禁止把临时战斗对象写入存档。 */
export interface Fight {
  index: number; rng: Random; wave: number; time: number; extraTime: number; readonly sceneTime: number;
  phase: 'battle' | 'transition' | 'fall' | 'draft' | 'clear' | 'end';
  transition: { wave: number; elapsed: number } | null;
  over: '' | '胜利' | '败北'; lost?: boolean; paid?: boolean;
  outro: { start: number; titleAt: number; elapsed: number } | null;
  events: BattleEvent[]; queue: FollowUp[]; units: Ninja[]; enemies: Enemy[]; incoming: Reserve[];
  cleared: number; options: string[]; pet: number; value: number;
  chakra: number; spins: number; misses: number; chances: number; spin: Spin | null; result: Spin | null;
  awakenings: number; banner: CutIn | null; awake: (CutIn & { landed: boolean }) | null; pending?: Cast | null;
  activeTime: number; combo: number; record: number; total: number; casts: number;
  scrolls: string[]; lastHit: number; lastCast: number; strikes: number; bolts: number; burns: number;
  guard: number; guardSince: number; buff: number; waveAwoke?: boolean; waveStart?: number;
  nextSpawn?: number | null; fullUntil?: number; ninjaCasts?: number; lastCaster?: Ninja;
  enraged?: boolean; fadeUntil?: number;
}

/** @param group 已入场单位。@returns 尚有生命的单位，保留原始顺序和对象引用。 */
export function living<T extends Unit>(group: T[]): T[] {
  return group.filter(u => u.hp > 0);
}
