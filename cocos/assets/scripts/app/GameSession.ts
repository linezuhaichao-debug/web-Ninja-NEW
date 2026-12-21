import type { Random } from '../domain/Progress';
import { improvement, deploy, setEquipment } from '../domain/Growth';
import { draw } from '../domain/Summon';
import { daily, claimTask, exchangeTickets, unlocked } from '../domain/Economy';
import { startFight } from '../domain/battle/Waves';
import { Raid } from './Raid';
import type { SaveStore } from '../platform/SaveStore';

export type Order =
  | { type: 'exchange'; count: number }
  | { type: 'daily' } | { type: 'sound' }
  | { type: 'task'; id: number }
  | { type: 'draw'; multiple: number }
  | { type: 'deploy'; slot: number; id: number }
  | { type: 'equip'; hero: number; slot: number; item: number | null }
  | { type: 'grow'; id: number; star: boolean; material?: number };

/** 页面只提交命令和看到的版本号。统一限制战斗中改档、重复点击、无效编号和半笔交易。 */
export class GameSession {
  private active?: Raid;
  /** @param store 永久存储。@param random [0,1) 随机源。@param date 本地日期提供者。 */
  constructor(readonly store: SaveStore, private readonly random: Random, readonly date: () => string) {}

  /** @returns 最新可读进度，调用者只持有副本。 */
  read() { return this.store.read(); }

  /** @param revision 操作界面展示的快照版本。@param order 一次确认。@returns 成功、召集结果或拒绝。 */
  submit(revision: number, order: Order) {
    if (this.active) return false;
    return this.store.update(revision, ({ progress: s }) => {
      switch (order.type) {
        case 'daily': return daily(s, this.date());
        case 'task': return claimTask(s, order.id);
        case 'exchange': return exchangeTickets(s, order.count);
        case 'sound': s.sound = !s.sound; return true;
        case 'draw': return draw(s, order.multiple, this.random) || false;
        case 'deploy': return deploy(s, order.slot, order.id);
        case 'equip': return setEquipment(s, order.hero, order.slot, order.item);
        case 'grow': {
          const { id, star, material } = order;
          if (!Number.isSafeInteger(id) || !(s.roster[id] || s.pets[id] || s.equips[id])) return false;
          return improvement(s, id, star).apply(material);
        }
      }
    });
  }

  /** @param index 关卡序号。@returns 已解锁时新建一局，其余拒绝。 */
  start(index: number): Raid | undefined {
    const { progress, revision } = this.read();
    if (this.active || !unlocked(progress, index)) return;
    return this.active = new Raid(startFight(progress, index, this.random), this.store, revision);
  }

  /** @returns 无。返回主页、再战或撤退时释放本局引用。 */
  leave(): void { this.active?.retreat(); this.active = undefined; }
}
