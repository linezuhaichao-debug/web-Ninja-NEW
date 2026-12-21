import { heroes, petInfo } from '../Catalog';
import { living } from './Model';
import type { Unit, Fight, Cast, Spin } from './Model';
import { CHAKRA_MAX, SLOT_STAR, SKILL_REVEAL, reelStarPercent, reelStops, skillTiming,
  awakenNames, spiritFinish } from './BattleConfig';

/**
 * @param {object[]} group 对方已进场的单位列表，可能含倒地者
 * @param {object|null} source 攻击者。通灵兽传 null，没有固定行，从我方一侧选敌。
 * @param {object} locked 仍符合优先规则时，保持前摇的落点，避免敌人移动导致弹道换行。
 * @returns {object|undefined} 同行优先，否则选人数最多的一行。并列时优先最近者，等距保留出场顺序。
 */
export function battleTarget<T extends Unit>(group: T[], source: Unit | null, locked?: T) {
  const count = [0, 0, 0];
  for (const v of group) if (v.hp > 0) count[v.lane]++;
  const own = source?.lane;
  const most = Math.max(...count);
  let chosen: T | undefined, nearest = Infinity;
  for (const v of group) {
    if (v.hp <= 0 || (own !== undefined && count[own] ? v.lane !== own : count[v.lane] !== most)) continue;
    if (v === locked) return v;
    const distance = Math.abs(v.x - (source?.x ?? 0));
    if (distance < nearest) {
      chosen = v;
      nearest = distance;
    }
  }
  return chosen;
}

/**
 * @param {object} f 战斗 @param {object} cast 当前技能或觉醒
 * @returns {object|undefined} 起手、前摇和结算共用的目标。通灵兽不借用代放者的站位。
 */
export function aimCast(f: Fight, cast: Cast) {
  const pet = cast.slot === 3;
  const target = battleTarget(f.enemies, pet ? null : cast.u, cast.target);
  cast.target = target;
  if (!pet && cast.u.action?.ult && target) cast.u.action.target = target;
  if (f.spin) f.spin.lane = target?.lane;
  return target;
}

/** @param f 本局。@param amount 增量。@returns 无。满 100 换一次转动并保留余量。 */
export function gainChakra(f: Fight, amount: number) {
  f.chakra += amount;
  while (f.chakra >= CHAKRA_MAX) {
    f.chances++;
    f.fullUntil = f.activeTime + 0.51;
    f.chakra -= CHAKRA_MAX;
  }
}
/** @param f 本局。@param slot 编队槽。@returns 出招者编号。 */
export function slotId(f: Fight, slot: number) {
  return slot === 3 ? f.pet : f.units[slot].id;
}
/** @param id 角色编号。@returns 技能名称。 */
export function slotSkill(id: number) {
  return id < 6 ? heroes[id][2] : petInfo(id)[1];
}
/** @param id 角色编号。@returns 觉醒名称。 */
export function finisher(id: number) {
  return id < 6 ? awakenNames[id] : spiritFinish[id - 7];
}
/** @param raw 三个原始槽位。@returns 万能星替代后的头像和三连判定。 */
export function resolveIcons(raw: number[]) {
  // A star copies the first non-star. With two equal portraits that always makes a triple.
  const copy = raw.find((k) => k !== SLOT_STAR) ?? 0;
  const icons = raw.map((k) => (k === SLOT_STAR ? copy : k));
  const triple = icons.every((k) => k === icons[0]);
  return { raw, icons, triple };
}
/** @param f 本局。@returns 成功消耗一次战斗转动才抽三格，与召集券无关。 */
export function startSpin(f: Fight) {
  if (f.phase !== 'battle' || f.chances < 1 || f.spin) return false;
  f.chances--;
  f.spins++;
  const star = reelStarPercent(f) / 100;
  const raw = Array.from({ length: 3 }, () => {
    const r = f.rng();
    return r < star ? SLOT_STAR : Math.min(3, Math.floor(((r - star) * 4) / (1 - star)));
  });
  // Keep all naturally rolled stars, including their chakra payout.
  const guaranteed = f.scrolls.includes('fortune') && f.misses >= 3;
  if (guaranteed) {
    const first = raw.find((k) => k !== SLOT_STAR);
    for (let i = 0; i < raw.length; i++) if (raw[i] !== SLOT_STAR) raw[i] = first!;
  }
  const result = resolveIcons(raw);
  f.spin = {
    ...result,
    guaranteed,
    start: f.activeTime,
    index: 0,
    next: f.activeTime + reelStops[2] + (result.triple ? 0 : SKILL_REVEAL),
    slot: -1,
  };
  return true;
}
/** @param f 本局。@param r 已停轮结果。@returns 无。记录返还、转运、追星和倍率。 */
export function settleReels(f: Fight, r: Spin) {
  f.result = r;
  if (f.scrolls.includes('fortune')) f.misses = r.triple ? 0 : f.misses + 1;
  r.starGain = f.scrolls.includes('starlight') ? 25 * r.raw.filter((v) => v === SLOT_STAR).length : 0;
  if (r.starGain) gainChakra(f, r.starGain);
  r.refund = r.triple && !f.waveAwoke && f.scrolls.includes('rebound');
  if (r.refund) f.chances++;
  if (r.triple) f.waveAwoke = true;
  r.trio = f.scrolls.includes('trio') && new Set(r.icons).size === 3;
  r.finale = !r.triple && f.scrolls.includes('finale');
  // 保留结算时的星数与保底结果，翻牌或切入觉醒后无需从画面反推。
  if (f.scrolls.length) f.events.push({ type: 'reels', result: r });
}
/** @param f 本局。@returns 无。按战斗时钟依次停格、揭晓、起招。 */
export function spinStep(f: Fight) {
  const r = f.spin,
    now = f.activeTime;
  if (!r || f.banner || f.awake) return;
  if (f.result !== r && now >= r.start + reelStops[2]) settleReels(f, r);
  if (now < r.next) return;
  if (r.index === (r.triple ? 1 : 3)) {
    f.spin = null;
    return;
  }
  const slot = r.icons[r.index],
    id = slotId(f, slot);
  r.slot = r.index++;
  const { hit, duration } = skillTiming(id);
  r.next = now + duration;
  const pair = !r.triple && r.icons.filter((i) => i === slot).length === 2;
  const double = pair && f.scrolls.includes('double');
  const power =
    (double ? 1.35 : 1) *
    (r.trio ? 1.5 : 1) *
    (r.finale && r.slot === 2 ? 1.8 : 1);
  const u = slot === 3 ? living(f.units)[0] : f.units[slot];
  const title = slotSkill(id);
  const cast: Cast = { slot, id, u, power, super: r.triple, impactAt: now + hit };
  const target = aimCast(f, cast);
  if (r.triple) {
    // The reel announces the cast. Everyone keeps fighting during the reveal.
    f.banner = { cast, elapsed: 0 };
    return;
  }
  if (double) f.events.push({ type: 'tome', key: 'double' });
  if (r.finale && r.slot === 2) f.events.push({ type: 'tome', key: 'finale' });
  f.events.push({ type: slot === 3 ? 'summon' : 'cast', id, title, u, target, cast, at: f.time });
  if (slot !== 3 && u.hp) {
    u.action = { start: f.time, target, ult: true, hit: f.time + hit, end: f.time + duration };
    u.cd = Math.max(u.cd, f.time + duration + 0.05);
  }
  // Keep the cast separate from melee. A fallen ally still answers its portrait as a spirit.
  f.pending = cast;
}
