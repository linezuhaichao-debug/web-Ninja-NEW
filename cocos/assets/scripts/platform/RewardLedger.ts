import { RUBY_REWARD } from '../domain/Economy';
import type { SaveStore } from './SaveStore';

/** 与其他货币操作共用同一份进度，观看流水和红玉余额在同一份快照提交。 */
export class RewardLedger {
  /** @param store 当前会话的进度存储。 */
  constructor(private readonly store: SaveStore) {}

  /** @returns 已入账的最近观看编号及余额。读取失败交给钱包提示。 */
  read() {
    const { progress, lastAd } = this.store.read();
    return { rubies: progress.rubies, last: lastAd };
  }

  /** @returns 写入试验成功后分配下一笔编号，未完播不增加余额。 */
  prepare(): number {
    const { progress, lastAd, revision } = this.store.read();
    if (!Number.isSafeInteger(progress.rubies + RUBY_REWARD) || !Number.isSafeInteger(lastAd + 1)) {
      throw new Error('已达余额上限');
    }
    if (!this.store.update(revision, () => true)) throw new Error('进度已更新');
    return lastAd + 1;
  }

  /** @param id 完播回调的观看编号。@returns 原子落账后的余额，重复提交同一笔不再发奖。 */
  credit(id: number): number {
    const { progress, lastAd, revision } = this.store.read();
    if (id === lastAd) return progress.rubies;
    if (id !== lastAd + 1 || !this.store.update(revision, snapshot => {
      snapshot.progress.rubies += RUBY_REWARD;
      snapshot.lastAd = id;
      return true;
    })) throw new Error('观看记录过期');
    return progress.rubies + RUBY_REWARD;
  }
}
