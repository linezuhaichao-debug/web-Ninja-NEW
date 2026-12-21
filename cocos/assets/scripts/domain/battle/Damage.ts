import { nightBoss, stages } from '../Catalog';
import type { Fight, Unit, Action, Enemy, Ninja, Hit, Cast } from './Model';
import { living } from './Model';
import { aimCast, battleTarget, gainChakra } from './Reels';
import { BASIC_GAIN, BREAK_DURATION, COMBO_WINDOW, FINAL_WAVE, bossOpening, hasBossArmor, breakBonus } from './BattleConfig';

/**
 * @param {object} f 战斗 @param {number} seconds 持续秒数
 * @param {object[]} targets 本次实际命中的敌人。后续增援不继承冰封。
 * @returns {void} 只打断受冰封者的蓄力，重复施放不会缩短已有控制时间。
 */
export function freezeEnemies(f: Fight, seconds: number, targets = living(f.enemies)) {
  for (const e of targets) {
    e.frozenUntil = Math.max(e.frozenUntil, f.time + seconds);
    e.action = null;
    e.cd = e.frozenUntil + 0.1;
  }
}

/**
 * @param {number} id 出招者编号。
 * @param {boolean} big 是否为觉醒技。
 * @param {object} [target] 命中前的目标。图鉴省略时，雷牙按未触发斩杀增伤计算。
 * @returns {number} 单个目标的伤害倍率，不含秘卷与临时增益。
 */
export function skillFactor(id: number, big: boolean, target?: Unit) {
  if (id === 1 || id === 10) return big ? 1 : 0;
  const scale = big ? 2 : 1;
  if (id === 0) return scale * 2;
  if (id === 3) return scale * 1.4;
  if (id === 4) return scale * (target && target.hp <= target.max / 2 ? 2.8 : 1.8);
  return scale;
}

/**
 * @param {object} f 当前战斗 @param {object} cast 已到命中帧的技能或觉醒
 * @returns {void} 同一批在场目标共用伤害、控制和演出。治疗与队伍增益独立结算。
 */
export function castImpact(f: Fight, cast: Cast) {
  cast.hitOffset = f.extraTime;
  const { slot, id, u, super: big } = cast;
  const pet = slot === 3;
  const healer = id === 1 || id === 10;
  const has = (k: string) => f.scrolls.includes(k);
  if (!big && !pet && u.action?.ult) u.action.hitOffset = f.extraTime;
  const t = aimCast(f, cast);
  const targets = living(f.enemies).filter((v) => big || (!healer && v.lane === t?.lane));
  cast.targets = targets;
  const power = pet ? f.value * (has('pact') ? 1.5 : 1) : u.atk;
  const amp = big ? (has('nova') ? 1.4 : 1) : cast.power ?? 1;
  f.casts++;
  if (big) f.awakenings++;
  if (healer) {
    // 保留原治疗量。治疗觉醒的攻击独立按 1 倍自身攻击或通灵兽威力计算。
    healParty(f, power * (pet ? 1 : 1.25) * amp * (big ? 3.4 : 1));
  }
  if (id === 2) {
    // 起阵与受击沿用同一演出时钟，换波时只推进画面，减伤到期仍按战斗时间判定。
    f.guardSince = f.sceneTime;
    f.guard = f.time + (big ? 5 : 3);
  }
  if (id === 3)
    for (const v of targets) v.weakUntil = Math.max(v.weakUntil, f.time + (big ? 6 : 4));
  if (id === 5) f.buff = f.time + (big ? 6 : 4);
  if (id === 9) freezeEnemies(f, big ? 4.5 : 3, targets);
  if (id === 11) gainChakra(f, big ? 55 : 35);
  if (pet && has('pact')) gainChakra(f, 15);

  const kind = big ? 'awakening' : pet ? 'pet' : 'ult';
  const force = big ? 92 : pet ? 22 : 28;
  const base = power * amp;
  for (const v of targets) {
    hurt(f, u, v, base * skillFactor(id, big, v), kind, force, id);
    // 本次觉醒也可能刚好打空韧性，须在扣血、削韧后再决定击退。
    if (big && v.hp && !hasBossArmor(v, f.time)) {
      v.slam = f.sceneTime;
      v.pushedUntil = v.boss ? Math.min(v.broken, f.time + 0.26) : f.time + 0.26;
      v.pushedTo = v.x + (v.boss ? 15 : 36);
    }
  }
  if (big || pet) return;
  f.ninjaCasts = (f.ninjaCasts || 0) + 1;
  if (f.lastCaster !== u && f.time - f.lastCast <= 3)
    f.queue.push({ at: f.time + 0.22, u, target: t, base: u.atk * (has('chain') ? 2 : 1), kind: 'link' });
  f.lastCast = f.time;
  f.lastCaster = u;
  if (has('shade') || (has('echo') && f.ninjaCasts % 2 === 0)) {
    for (let i = 0; i < (has('echo') ? 2 : 1); i++) {
      const tome = !i && has('shade') ? 'shade' : 'echo';
      f.queue.push({ at: f.time + 0.28 + i * 0.24, u, target: t, base: u.atk * 1.2, kind: 'shadow', tome });
    }
  }
  if (has('storm') && t) lightning(f, u, t, 'storm');
  if (has('sun'))
    for (const v of living(f.enemies)) {
      kindle(f, u, v);
      hurt(f, u, v, u.atk, 'flame', 8, u.id, 'sun');
    }
  if (has('moon')) {
    const gain = 10;
    gainChakra(f, gain);
    f.events.push({ type: 'tome', key: 'moon', u, gain });
  }
}
/**
 * @param {object} f 当前战斗 @param {number} n 每人基础治疗量
 * @param {object[]} group 受疗单位 @param {string} [tome] 治疗来源
 * @returns {void} 只为实际恢复的生命派发跳字和秘卷反馈。
 */
export function healParty(f: Fight, n: number, group = living(f.units), tome?: string) {
  for (const u of group) {
    const amount = Math.min(u.max - u.hp, Math.ceil(n));
    if (amount > 0) {
      u.hp += amount;
      f.events.push({ type: 'heal', u, amount, tome });
    }
  }
}
/**
 * @param {object} f 本局战斗 @param {object} u 攻击者 @param {object} target 命中目标
 * @param {number} base 基础伤害 @param {string} kind 命中类型
 * @param {number} force 基础削韧值 @param {number} school 实际出招者编号
 * @param {string} [tome] 同种伤害的不同秘卷来源，仅用于演出，不改变弱点和连击判定。
 * @returns {void} 按命中前的状态计算伤害，按本次削韧后的状态决定是否触发受击动作。
 */
export function hurt(f: Fight, u: Unit, target: Unit, base: number, kind: Hit, force = 8, school = u.id, tome?: string) {
  if (!target.hp) return;
  const opening = bossOpening(target, f.time);
  const has = (k: string) => f.scrolls.includes(k),
    enemy = u.enemy;
  const crit = !enemy && f.rng() < 0.1 + (has('crit') ? 0.25 : 0);
  let factor = enemy
    ? (f.guard > f.time ? 0.35 : 1) * (has('guard') ? 0.78 : 1)
    : (f.buff > f.time ? 1.35 : 1) *
      (target.enemy && target.weakUntil > f.time ? 1.45 : 1) *
      (target.enemy && target.broken > f.time ? 1 + breakBonus(f) / 100 : 1) *
      (crit ? (has('crit') ? 2 : 1.6) : 1);
  const amount = Math.min(target.hp, Math.max(1, Math.round(base * factor * (opening?.damage ?? 1))));
  target.hp -= amount;
  if (!target.hp) {
    target.dead = f.sceneTime;
    target.action = null;
  }
  // A reel skill may replace the basic action before the next paint.
  const basic = kind === 'cut' ? u.action?.basic : undefined;
  f.events.push({ type: 'hit', u, target, amount, kind, crit, school, basic, tome });
  if (!enemy && target.enemy && target.hp && target.broken <= f.time) {
    target.poise += (opening ? opening.force(force, kind, target) : force) * (has('crush') ? 1.7 : 1);
    if (target.poise >= target.breakMax) {
      target.broken = f.time + BREAK_DURATION;
      target.poise = 0;
      target.action = null;
      target.cd = target.broken + 0.3;
      f.events.push({ type: 'break', target });
    }
  }
  if (!hasBossArmor(target, f.time)) target.hurt = f.sceneTime;
  if (!enemy) {
    f.total += amount;
    if (target.enemy && target.wave === FINAL_WAVE && target.hp <= target.max * 0.5) f.enraged = true;
  }
}
/**
 * 全队共用普攻连击。仅在普攻实际命中时结算一次，秘卷的多目标追击不能再触发秘卷。
 * @param {object} f 战斗状态，计时随战斗暂停。
 * @param {object} u 出手的忍者。
 * @param {object} target 本次命中的敌人。
 * @returns {void}
 */
export function countBasicHit(f: Fight, u: Ninja, target: Enemy) {
  f.combo = f.time - f.lastHit > COMBO_WINDOW ? 1 : f.combo + 1;
  f.record = Math.max(f.record, f.combo);
  f.lastHit = f.time;
  if (f.combo % 8 === 0 && f.scrolls.includes('drain')) {
    const low = living(f.units).sort((a, b) => a.hp / a.max - b.hp / b.max)[0];
    healParty(f, low.max * 0.12, [low], 'drain');
  }
  if (f.combo % 7 === 0 && f.scrolls.includes('star'))
    f.queue.push({ at: f.time + 0.22, u, target, kind: 'shadow', base: u.atk, all: true, tome: 'star' });
}
/**
 * @param {object} f 战斗 @param {object} u 攻击者 @param {object} target 单体落雷目标
 * @param {string} tome 本次落雷来自引雷或万雷 @returns {void} 两种来源共用雷暴计数。
 */
export function lightning(f: Fight, u: Ninja, target: Enemy, tome = 'bolt') {
  hurt(f, u, target, u.atk * 0.85, 'bolt', 8, u.id, tome);
  if (++f.bolts % 3 === 0 && f.scrolls.includes('storm'))
    for (const t of living(f.enemies)) hurt(f, u, t, u.atk * 1.6, 'storm');
}
/** @param f 本局。@param u 来源。@param t 敌人。@returns 无。刷新燃烧，不重置已有跳伤间隔。 */
export function kindle(f: Fight, u: Ninja, t: Enemy) {
  if (t.burn <= f.time) t.tick = f.time + 0.65;
  t.burn = f.time + 3;
  t.source = u;
}
/** @param f 本局。@param u 攻击者。@param a 前摇中的攻击。@returns 无。结算普攻和相关秘卷。 */
export function impact(f: Fight, u: Unit, a: Action) {
  const t = a.target?.hp ? a.target : battleTarget<Unit>(u.enemy ? f.units : f.enemies, u),
    has = (k: string) => f.scrolls.includes(k);
  if (!t) return;
  a.target = t;
  if (u.enemy) {
    // 只在上挑实际命中后开放真身，冰封或破防打断的前摇不会留下空窗口。
    if (u.boss && u.id === nightBoss && a.all) u.exposedUntil = a.hit + 1.2;
    const dmg = stages[f.index].atk * (0.65 + 0.35 * (u.wave / FINAL_WAVE)) * (u.boss ? 1 : 0.42) * (a.all ? 0.7 : 1);
    for (const target of a.all ? living(f.units) : [t]) hurt(f, u, target, dmg, 'enemy');
    return;
  }
  if (!t.enemy) return;
  hurt(f, u, t, u.atk, 'cut');
  countBasicHit(f, u, t);
  gainChakra(f, BASIC_GAIN + (has('focus') ? 4 : 0));
  if (has('fire') || has('flare')) kindle(f, u, t);
  if (has('bolt') && ++f.strikes % (t.burn > f.time ? 2 : 4) === 0) lightning(f, u, t);
}
