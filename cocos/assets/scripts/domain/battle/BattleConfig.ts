import { names, nightBoss, stages } from '../Catalog';
import type { Enemy, Fight, Unit, Hit } from './Model';

export const BASE_STAR_PERCENT = 20,
  LUCK_STAR_PERCENT = 30;
export const COMBO_WINDOW = 2.5;
export const BREAK_DURATION = 2.45;
/** @param f 本局。@returns 当前单格万能星百分比。 */
export function reelStarPercent(f: Fight) {
  return f.scrolls.includes('luck') ? LUCK_STAR_PERCENT : BASE_STAR_PERCENT;
}
// Only settle() can write permanent rewards.
export const scrollBook: Record<string, [string, string, string]> = {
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
export const SLOT_STAR = 4,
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
export const emberTiming = { hit: 0.62, duration: 1.67 };
// 通灵兽从落定起计时，画外入场仍使用揭晓末段。收势完成后再让下一格出手。
export const spiritTiming = { hit: 0.60, duration: 1.28 };
export const defaultTiming = { hit: SKILL_HIT, duration: SKILL_DURATION };
/**
 * @param {number} id 出招的忍者或通灵兽编号
 * @returns {{hit:number,duration:number}} 单次技能的命中秒数和完整时长，转盘和战场共用。
 */
export function skillTiming(id: number) {
  if (id >= 7 && id <= 11) return spiritTiming;
  return id === 0 ? emberTiming : defaultTiming;
}
// 横幅结束后冻结战场。伤害、治疗与收招都按觉醒演出的实秒触发。
export const ninjaFinishes = [
  { hit: LOTUS_HIT, duration: LOTUS_DURATION },
  { hit: 2.30, duration: 3.40 }, // 雪樱，两道扇风合拢
  { hit: 1.80, duration: 3.00 }, // 岩藏，落锤后地裂抵达
  { hit: 2.10, duration: 3.00 }, // 夜蝶，交叉痕闭合
  { hit: 1.50, duration: 2.40 }, // 雷牙，俯冲贯穿
  { hit: 2.45, duration: 3.45 }, // 空山，三镜归一
];
export const spiritFinishTiming = { hit: AWAKEN_HIT, duration: AWAKEN_DURATION };
/** @param {number} id 施法者编号 @returns {{hit:number,duration:number}} 从横幅结束起算的实秒。 */
export function awakeningTiming(id: number) {
  return ninjaFinishes[id] ?? spiritFinishTiming;
}
export const reelStops = [0.46, 0.72, 0.98];
export const awakenNames = ['红莲一闪', '千樱乱舞', '山河崩', '幻蝶夜宴', '天雷绝闪', '万镜归一'];
export const spiritFinish = ['祭鼓焚天', '九尾流火', '狛神裂冰', '仙瓢回春', '枫岚双镰'];
// 秘卷只决定追击来源或削韧倍率。弱点读实际攻击阶段和命中类型，沿用同一套破防结算。
interface Trait {
  move: string; hint: string; counters: string[]; damage: number; cue: string;
  open(u: Enemy, now: number): boolean;
  force(value: number, kind: Hit, u: Enemy): number;
}
export const bossTraits: Record<number, Trait> = {
  6: {
    move: '崩山锤',
    hint: '举棒蓄力时削韧翻倍，破防可打断全体重击。',
    counters: ['crush'],
    open: (u, now) => !!u.action?.all && !u.action.done && now >= u.action.start && now < u.action.hit,
    force: (value) => value * 2,
    damage: 1,
    cue: '削韧翻倍',
  },
  [nightBoss]: {
    move: '月牙挑',
    hint: '全体上挑后现身 1.2 秒，受到的伤害提高 35%，分身或接力追击可直接破防。',
    counters: ['shade', 'echo', 'chain', 'star'],
    open: (u, now) => now < (u.exposedUntil ?? 0),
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
export function hasBossArmor(u: Unit, now: number) {
  return !!u?.boss && u.hp > 0 && u.broken <= now;
}
/** @param {object} f 本局战斗 @returns {number} 破防期间后续命中的增伤百分比。 */
export function breakBonus(f: Fight) {
  return f.scrolls.includes('crush') ? 90 : 50;
}
/**
 * @param {object} u 受击者，只有存活且未破防的首领才有弱点
 * @param {number} now 战斗秒数，暂停和选卷期间不推进
 * @returns {object|null} 当前可利用的弱点，供伤害和界面共用
 */
export function bossOpening(u: Unit, now: number) {
  if (!u.enemy || !hasBossArmor(u, now)) return null;
  const trait = bossTraits[u.id];
  return trait && trait.open(u, now) ? trait : null;
}
// Each formation shares a health pool. Only the last wave uses the stage boss.
export const waves = [
  { name: '山道伏兵', count: 6, limit: 2, hp: 2300 },
  { name: '夜行众', count: 6, limit: 4, hp: 5300 },
  { name: '山门刀卫', count: 7, limit: 3, hp: 3400 },
  { name: '影卫队', count: 7, limit: 3, hp: 5400 },
  { name: '决战', count: 1, limit: 1, hp: 5400 },
];
export const FINAL_WAVE = waves.length;
// 前三波各选一卷普通秘卷，进入首领战前才出现禁术。
export const FORBIDDEN_WAVE = FINAL_WAVE - 1;
export const WAVE_INTRO_DURATION = 1.1;
export const REINFORCEMENT_DELAY = 0.25,
  ENTRY_INTERVAL = 0.55;
// The last down key is at 0.75 s. Keep the body visible through landing,
// then use the same fade endpoint for the renderer and the wave gate.
export const DOWN_HOLD = 0.75,
  DOWN_DURATION = DOWN_HOLD + 0.2,
  FINAL_HIT_STOP = 0.06,
  FINAL_SLOW_TIME = 1.72,
  RESULT_HOLD = 0.9;
/** @param index 关卡序号。@param wave 从 1 开始的波次。@returns 全波总生命。 */
export function waveHealth(index: number, wave: number) {
  return Math.round(waves[wave - 1].hp * 2.1 * [1, 1.24, 1.54, 1.88, 2.26, 2.75][index]);
}
/** @param index 关卡序号。@param wave 当前波。@returns 首领名或本波名称。 */
export function waveName(index: number, wave: number) {
  return wave === FINAL_WAVE ? names[stages[index].boss] : waves[wave - 1].name;
}
/** @param f 本局。@returns 含后备敌人的波次血量及清场进度。 */
export function waveStatus(f: Fight) {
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
export const teamLanes = [1, 2, 0];
export const laneNames = ['上路', '中路', '下路'];
