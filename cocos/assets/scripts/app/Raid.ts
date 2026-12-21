import type { Fight } from '../domain/battle/Model';
import { stepFight } from '../domain/battle/Battle';
import { chooseScroll } from '../domain/battle/Waves';
import { startSpin } from '../domain/battle/Reels';
import { settle } from '../domain/Economy';
import type { SaveStore } from '../platform/SaveStore';

/** 一局仅驻留内存。撤退与进程结束都不写入局内资源。 */
export class Raid {
  paused = false;
  auto = false;
  speed: 1 | 2 = 1;
  private stopped = false;
  private last?: number;
  private readonly revision: number;

  /** @param fight 由进度快照派生的战场。@param store 胜利时使用的存档。@param revision 开战时的进度版本。 */
  constructor(readonly fight: Fight, private readonly store: SaveStore, revision: number) {
    this.revision = revision;
  }

  /** @param value 是否暂停。@returns 无。恢复时丢弃后台停留时间。 */
  pause(value: boolean): void { this.paused = value; this.last = undefined; }

  /** @returns 无。废弃当前局，之后不能继续转动或领奖。 */
  retreat(): void { this.stopped = true; }

  /** @returns 能否消耗本局一次转动。 */
  spin(): boolean { return !this.stopped && !this.paused && startSpin(this.fight); }

  /** @param key 当前三选一卷名键。@returns 是否成功进入下一波。 */
  choose(key: string): boolean { return !this.stopped && !this.paused && chooseScroll(this.fight, key); }

  /** @param now 自增毫秒数。@returns 无。沿用 Web 帧长上限和分片顺序，选卷与结束中断余下步进。 */
  frame(now: number): void {
    const f = this.fight;
    const dt = this.last == null ? 0 : Math.min(0.09, (now - this.last) / 1000);
    this.last = now;
    if (this.stopped || this.paused || f.over || f.phase === 'draft') return;
    let seconds = dt * this.speed;
    while (seconds > 0) {
      const slice = Math.min(1 / 60, seconds);
      stepFight(f, slice, this.auto, slice / this.speed);
      seconds -= slice;
      if (this.fight.phase === 'draft' || f.over) break;
    }
  }

  /** @returns 成功入账后的实际奖励。先在副本上结算，失败时战报仍可重试。 */
  claim() {
    const f = this.fight;
    if (this.stopped || f.paid || f.over !== '胜利') return false;
    const reward = this.store.update(this.revision, snap =>
      settle(snap.progress, { index: f.index, over: f.over }) || false);
    if (reward) f.paid = true;
    return reward;
  }
}
