import { nightBoss } from '../Catalog';
import { living } from './Model';
import type { Fight, Unit, Basic } from './Model';
import { BANNER_DURATION, COMBO_WINDOW, DOWN_DURATION, FINAL_HIT_STOP, FINAL_SLOW_TIME, FINAL_WAVE,
  REINFORCEMENT_DELAY, RESULT_HOLD, WAVE_INTRO_DURATION, awakeningTiming, waves } from './BattleConfig';
import { draft, enterEnemy, sendReinforcements } from './Waves';
import { aimCast, battleTarget, spinStep, startSpin } from './Reels';
import { castImpact, healParty, hurt, impact } from './Damage';

/** @param {object} f 当前战斗 @returns {boolean} 是否由忍者专属镜头接管绘制和音效。 */
export function ninjaPlaying(f: Fight) {
  return !!f.awake && f.awake.cast.id < 6;
}
/** @param {object} f 当前战斗 @returns {boolean} 是否使用红莲一闪的独立命中拍 */
export function lotusPlaying(f: Fight) {
  return f.awake?.cast.id === 0;
}

/** @param {object} f 当前战斗 @param {number} elapsed 现实秒数，倍速不改变觉醒命中拍。@returns {void} */
export function advanceAwakening(f: Fight, elapsed: number) {
  if (f.banner) {
    f.banner.elapsed += elapsed;
    if (f.banner.elapsed < BANNER_DURATION) return;
    const { cast } = f.banner;
    elapsed = f.banner.elapsed - BANNER_DURATION;
    f.banner = null;
    if (cast.slot === 3) cast.u = living(f.units)[0];
    else cast.u.action = null;
    f.awake = { cast, elapsed: 0, landed: false };
    f.events.push({ type: 'awaken', id: cast.id, u: cast.u });
  }
  const a = f.awake;
  if (!a) return;
  const { hit, duration } = awakeningTiming(a.cast.id);
  a.elapsed += elapsed;
  if (!a.landed) {
    if (!a.cast.target?.hp) aimCast(f, a.cast);
    if (a.elapsed >= hit) {
      a.landed = true;
      castImpact(f, a.cast);
    }
  }
  // 每位角色的收势长度不同。容忍逐帧累加的浮点误差，避免多暂停一帧。
  if (a.elapsed >= duration - 1e-9) {
    f.awake = null;
    f.spin = null;
  }
}
/** @param u 单位。@param x 目标。@param speed 速度。@param dt 战斗秒数。@returns 无，移动不越过目标。 */
export function approach(u: Unit, x: number, speed: number, dt: number) {
  const dx = x - u.x;
  u.moving = Math.abs(dx) > 1;
  u.x += Math.sign(dx) * Math.min(Math.abs(dx), speed * dt);
}
/** @param f 本局。@param dt 战斗秒数。@returns 无。保持阵线与各行间距。 */
export function advanceLine(f: Fight, dt: number) {
  const allies = living(f.units),
    foes = living(f.enemies);
  if (!allies.length || !foes.length) return;
  // 保持阵线间距。前排倒下时队友依次前移，但每人的行号保持不变。
  const front = Math.max(146, Math.min(182, ...foes.map((e) => e.x - (e.boss ? 104 : 82))));
  allies.forEach((u, i) => {
    u.moving = false;
    if (!u.action) approach(u, front - [0, 45, 85][i], 128, dt);
  });
  const leadX = Math.max(...allies.map((u) => u.x));
  const lanes = [0, 0, 0];
  for (const e of foes) {
    e.moving = false;
    const contact = leadX + (e.boss ? 104 : 78) + (e.lane === 1 ? 0 : 19);
    const x = Math.min(364, Math.max(contact, lanes[e.lane]));
    if (f.time < (e.pushedUntil ?? 0)) approach(e, Math.min(366, e.pushedTo!), 148, dt);
    else if (!(e.broken > f.time || e.frozenUntil > f.time || e.action))
      approach(e, x, e.boss ? 67 : 94 + (e.slot % 3) * 7, dt);
    lanes[e.lane] = e.x + (e.boss ? 89 : 56);
  }
}
/** @param u 攻击者。@param target 目标。@returns 普攻表现类型。 */
export function basicForm(u: Unit, target: Unit): Basic {
  if (u.enemy) return 'close';
  if (u.id === 1 || u.id === 5) return 'fan';
  return Math.abs(target.x - u.x) > 132 ? 'distant' : 'close';
}
/** @param f 本局。@param dt 倍速下的步长。@param auto 自动转动。@param realDt 现实秒数。@returns 无，事件写入本局队列。 */
export function stepFight(f: Fight, dt: number, auto = false, realDt = dt) {
  if (f.phase === 'clear') return advanceOutro(f, realDt);
  if (f.phase === 'transition') {
    // Announce the wave before creating targets. Combat clocks stay frozen
    // even at 2x, so a queued strike cannot land underneath the banner.
    const intro = f.transition!;
    const elapsed = Math.min(WAVE_INTRO_DURATION, intro.elapsed + realDt);
    f.extraTime += elapsed - intro.elapsed;
    intro.elapsed = elapsed;
    if (elapsed >= WAVE_INTRO_DURATION) {
      f.transition = null;
      sendReinforcements(f);
      f.phase = 'battle';
    }
    return;
  }
  if (f.phase === 'fall') {
    f.extraTime = Math.min(f.fadeUntil!, f.extraTime + realDt);
    if (f.extraTime >= f.fadeUntil!) {
      f.enemies = living(f.enemies);
      draft(f);
    }
    return;
  }
  if (f.phase !== 'battle' || f.over) return;
  // 忍者和通灵兽共用时停。横幅期间照常交战，正式出招后只走演出时钟。
  if (f.awake) {
    advanceAwakening(f, realDt);
    // 收势后再处理清场、补位或结算，防止最后一击提前切走镜头。
    if (!f.awake) updateFront(f);
    return;
  }
  f.time += dt;
  const now = f.time;
  f.activeTime += dt;
  advanceLine(f, dt);
  if (now - f.lastHit > COMBO_WINDOW) f.combo = 0;
  advanceAwakening(f, realDt);
  if (f.awake) return;
  if (auto && !f.spin && f.chances) startSpin(f);
  spinStep(f);
  if (f.pending && f.activeTime < f.pending.impactAt) aimCast(f, f.pending);
  if (f.pending && f.activeTime >= f.pending.impactAt) {
    castImpact(f, f.pending);
    f.pending = null;
  }
  for (const q of f.queue.filter((q) => q.at <= now)) {
    const t = q.target?.hp ? q.target : battleTarget(f.enemies, q.u);
    if (t) for (const v of q.all ? living(f.enemies) : [t]) hurt(f, q.u, v, q.base, q.kind, 5, q.u.id, q.tome);
  }
  f.queue = f.queue.filter((q) => q.at > now);
  for (const u of [...f.units, ...f.enemies]) {
    if (!u.hp) continue;
    if (u.enemy && !f.units.some((v) => v.hp)) break;
    if (u.enemy && u.burn > now && u.tick !== undefined && u.source && u.tick <= now) {
      u.tick += 0.8;
      hurt(f, u.source, u, u.source.atk * 0.24, 'burn', 1);
      if (++f.burns % 3 === 0 && f.scrolls.includes('flare'))
        for (const v of living(f.enemies)) hurt(f, u.source, v, u.source.atk * 0.72, 'flame', 3);
    }
    const targets = living<Unit>(u.enemy ? f.units : f.enemies);
    if (!u.hp || !targets.length) continue;
    if (u.action) {
      const a = u.action;
      if (!a.done && !a.target?.hp) {
        a.target = battleTarget(targets, u)!;
        if (!a.ult) a.basic = basicForm(u, a.target);
      }
      if (now >= a.hit && !a.done) {
        a.done = true;
        a.hitOffset ??= f.extraTime;
        if (!a.ult) impact(f, u, a);
      }
      if (now >= a.end) u.action = null;
    } else if (now >= u.cd && (!u.enemy || now >= u.frozenUntil)) {
      const foe = u.enemy;
      const target = battleTarget(targets, u)!;
      // 敌人到达我方阵线即可向选中的后排突进。站位仍留在本侧，攻击距离不改变选敌优先级。
      const reach = foe ? (u.boss ? 117 : 114) : 232;
      const line = foe ? Math.max(...targets.map((v) => v.x)) : target.x;
      if (Math.abs(u.x - line) > reach) continue;
      const basic = basicForm(u, target);
      if (foe) u.attacks++;
      // 面具兵每次都只普攻，首领按各自的重击间隔释放技能。
      const all = foe && u.boss && u.attacks % (u.id === nightBoss ? 2 : 3) === 0;
      const delay = foe ? (all ? 1.18 : 0.78) : 0.29;
      u.action = { start: now, target, all, basic, hit: now + delay, end: now + delay + 0.37 };
      u.moving = false;
      u.cd =
        now +
        (foe
          ? !u.boss
            ? 3.9
            : f.enraged && u.wave === FINAL_WAVE
              ? 2.35
              : 3.05
          : (1.36 + u.slot * 0.08) * (f.scrolls.includes('rush') ? 0.8 : 1));
    }
  }
  updateFront(f);
}
/** @param f 本局。@param lost 是否全员阵亡。@returns 无。取消尚未命中的招式。 */
export function beginOutro(f: Fight, lost: boolean) {
  f.lost = lost;
  f.phase = 'clear';
  f.outro = { start: f.time, titleAt: f.time + DOWN_DURATION, elapsed: 0 };
  // 觉醒必定收势后才进入结算。清掉尚未出手的转盘和横幅。
  f.spin = f.awake = f.banner = f.pending = null;
  f.queue.length = 0;
  for (const u of [...f.units, ...f.enemies]) {
    u.moving = false;
    if (u.action && u.action.hit > f.time) u.action = null;
  }
}
/** @param f 本局。@param realDt 现实秒数。@returns 无。按收尾时钟完成结算。 */
export function advanceOutro(f: Fight, realDt: number) {
  const o = f.outro!;
  const before = f.time;
  o.elapsed += realDt;
  // Real seconds, independent of the 1×/2× switch. Ease out of the hit stop
  // into the fall, then return to normal speed for the result pose.
  const fall = o.elapsed - FINAL_HIT_STOP;
  if (fall < FINAL_SLOW_TIME) {
    const p = Math.max(0, fall / FINAL_SLOW_TIME);
    f.time = o.start + DOWN_DURATION * p * (0.6 + 0.4 * p);
  } else {
    f.time = o.titleAt + (fall - FINAL_SLOW_TIME);
    if (before < o.titleAt) f.events.push({ type: 'finish', at: o.titleAt + f.extraTime });
  }
  for (const u of [...f.units, ...f.enemies]) {
    if (u.action && f.time >= u.action.end) u.action = null;
  }
  if (f.time < o.titleAt + RESULT_HOLD) return;
  f.over = f.lost ? '败北' : '胜利';
  f.phase = 'end';
}
/** @param f 本局。@returns 无。清理倒地者，决定增援、换波或结束。 */
export function updateFront(f: Fight) {
  f.enemies = f.enemies.filter((e) => e.hp || f.sceneTime - e.dead! < DOWN_DURATION);
  const foes = living(f.enemies);
  const lost = !f.units.some((u) => u.hp);
  if (lost || (!foes.length && !f.incoming.length && f.wave === FINAL_WAVE)) {
    beginOutro(f, lost);
    return;
  }
  // Refill in single file after two losses (one for the opening pair).
  // A wipe brings the next soldier in immediately so attacks always have a target.
  if (f.incoming.length) {
    const limit = waves[f.wave - 1].limit;
    if (foes.length <= Math.max(1, limit - 2)) f.nextSpawn ??= f.time + REINFORCEMENT_DELAY;
    if (!foes.length || (f.nextSpawn != null && f.time >= f.nextSpawn)) enterEnemy(f, foes);
    return;
  }
  if (foes.length) return;
  f.cleared = f.wave;
  for (const u of f.units) {
    if (!u.hp) u.cd = f.time + 0.25;
    healParty(f, u.max * (u.hp ? 0.18 : 0.28), [u]);
  }
  f.phase = 'fall';
  // 已命中的演出会随倒地时钟继续播放。等留刃淡出再选秘卷，未命中的招式仍留给下一波。
  const remaining = f.spin?.index && !f.spin.triple && !f.pending ? f.spin.next - f.activeTime : 0;
  f.fadeUntil = f.extraTime + Math.max(DOWN_DURATION, remaining);
}
