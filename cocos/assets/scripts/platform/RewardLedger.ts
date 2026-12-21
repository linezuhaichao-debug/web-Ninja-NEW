/** M1 仅验证钱包，避免改写 M2 要接管的正式 v2 存档。 */
export const WALLET_KEY = 'ninjaWars.m1.wallet';
export const RUBY_REWARD = 1000;

export interface WalletStore {
    getItem(key: string): string | null;
    setItem(key: string, value: string): void;
}

interface Snapshot { rubies: number; last: number }

/** 本地单写入者。最近的观看编号和红玉余额作为同一个值持久化。 */
export class RewardLedger {
    /** @param store 微信或浏览器的同步存储适配器。 */
    constructor(private readonly store: WalletStore) {}

    /** @returns 最新快照。坏档抛错，避免用新档覆盖已有余额。 */
    read(): Snapshot {
        const raw = this.store.getItem(WALLET_KEY);
        if (raw == null || raw === '') return { rubies: 680, last: 0 };
        const data: Snapshot = JSON.parse(raw);
        if (![data.rubies, data.last].every(n => Number.isSafeInteger(n) && n >= 0)) {
            throw new Error('红玉记录异常');
        }
        return data;
    }

    /** @param value 完整快照。@returns 写盘后回读的余额，不成功时由调用方保留待发笔次。 */
    private save(value: Snapshot): number {
        this.store.setItem(WALLET_KEY, JSON.stringify(value));
        const current = this.read();
        if (current.rubies !== value.rubies || current.last !== value.last) throw new Error('红玉写入失败');
        return current.rubies;
    }

    /** @returns 先检查当前存档可写，再分配下一个单调编号。失败时不能开始播放。 */
    prepare(): number {
        const value = this.read();
        if (!Number.isSafeInteger(value.rubies + RUBY_REWARD) || !Number.isSafeInteger(value.last + 1)) {
            throw new Error('已达余额上限');
        }
        this.save(value);
        return value.last + 1;
    }

    /** @param id 收到完整观看回调的编号。@returns 最新余额，多次提交同一笔无额外收益。 */
    credit(id: number): number {
        const value = this.read();
        if (value.last === id) return value.rubies;
        if (value.last + 1 !== id) throw new Error('观看编号过期');
        return this.save({ rubies: value.rubies + RUBY_REWARD, last: id });
    }
}
