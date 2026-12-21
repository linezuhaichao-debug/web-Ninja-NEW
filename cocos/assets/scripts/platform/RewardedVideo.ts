import { RewardLedger } from './RewardLedger';

type Load = (data?: { useFallbackSharePage?: boolean }) => void;
type Close = (data?: { isEnded?: boolean }) => void;
type Failure = (error?: { errCode?: number }) => void;
interface Video {
    load(): Promise<void>;
    show(): Promise<void>;
    onLoad(fn: Load): void;
    onClose(fn: Close): void;
    onError(fn: Failure): void;
    offLoad(fn: Load): void;
    offClose(fn: Close): void;
    offError(fn: Failure): void;
}

interface WeChatAds {
    createRewardedVideoAd(options: { adUnitId: string; disableFallbackSharePage: true }): Video;
}
declare const wx: WeChatAds | undefined;

type Phase = 'disabled' | 'loading' | 'ready' | 'playing' | 'retry' | 'unavailable' | 'pending' | 'blocked';

/** 仅在有微信广告位的环境创建真实组件。测试使用构造注入，发布包没有模拟播放入口。 */
export class RewardedVideo {
    private ad?: Video;
    private state: Phase = 'disabled';
    private generation = 0;
    private pending = 0;
    private fallback = false;
    private mayRetry = false;
    private timer?: ReturnType<typeof setTimeout>;
    private message = '激励视频暂不可用';

    /**
     * @param ledger 钱包落账服务。
     * @param refresh 通知当前页面刷新状态。
     * @param unit 公众平台激励视频广告位。
     * @param api 默认取真实微信接口，允许独立测试注入回调。
     */
    constructor(private readonly ledger: RewardLedger, private readonly refresh: () => void, unit: string,
        api: WeChatAds | undefined = typeof wx === 'undefined' ? undefined : wx) {
        if (!api?.createRewardedVideoAd || !/^adunit-[a-zA-Z0-9]+$/.test(unit)) return;
        try {
            const ad = api.createRewardedVideoAd({ adUnitId: unit, disableFallbackSharePage: true });
            this.ad = ad;
            ad.onLoad(this.onLoad);
            ad.onError(this.onError);
            ad.onClose(this.onClose);
            this.preload();
        } catch {
            this.dispose();
        }
    }

    /** @returns 钱包可显示的状态。退出广告或中途关闭不改变余额。 */
    snapshot(): { phase: Phase; message: string; rubies: number | null } {
        let rubies: number | null = null;
        try { rubies = this.ledger.read().rubies; } catch { /* 坏档仍允许进入演武场。 */ }
        return { phase: this.state, message: this.message, rubies };
    }

    /** @param phase 当前阶段。@param message 钱包提示。@returns 无。 */
    private update(phase: Phase, message: string): void {
        clearTimeout(this.timer);
        this.state = phase;
        this.message = message;
        this.refresh();
    }

    /** @param message 上一笔的结果。@returns 无。加载超时仅影响广告入口。 */
    private preload(message = '正在加载激励视频'): void {
        if (!this.ad) return;
        const id = ++this.generation;
        this.fallback = false;
        this.update('loading', message);
        this.timer = setTimeout(() => this.unavailable(id), 12000);
        this.requestLoad(id, false);
    }

    /** @param id 当前请求标记。@param retry 是否属于刚才点击产生的唯一重试。@returns 无。 */
    private async requestLoad(id: number, retry: boolean): Promise<void> {
        try {
            await this.ad!.load();
            if (id !== this.generation || this.fallback) return;
            if (retry && this.state === 'retry') this.show(id, false);
            else if (!retry && this.state === 'loading') {
                this.update('ready', this.message === '正在加载激励视频' ? '看完激励视频可得 1,000 红玉' : this.message);
            }
        } catch { this.unavailable(id); }
    }

    /** @param id 过期的 Promise 或计时器不得取消新的播放。@returns 无。 */
    private unavailable(id: number): void {
        if (id !== this.generation || !this.ad || this.state === 'pending') return;
        ++this.generation;
        this.pending = 0;
        this.update('unavailable', '暂无广告，请稍后重试');
    }

    private readonly onLoad: Load = data => {
        if (!data?.useFallbackSharePage) return;
        this.fallback = true;
        this.unavailable(this.generation);
    };

    private readonly onError: Failure = () => this.unavailable(this.generation);

    private readonly onClose: Close = data => {
        if (this.state !== 'playing' || !this.pending || this.fallback) return;
        ++this.generation;
        if (data?.isEnded === true) this.settle();
        else {
            this.pending = 0;
            this.preload('未完整观看，未领取奖励');
        }
    };

    /** @returns 无。只重试已确认的这一笔，不要求重新观看。 */
    private settle(): void {
        try {
            this.ledger.credit(this.pending);
        } catch {
            this.update('pending', '保存失败，请腾出空间后重试入账');
            return;
        }
        this.pending = 0;
        this.preload('已领取 1,000 红玉');
    }

    /** @returns 无。仅接受主动点按。加载、播放和重试期间的连点无效。 */
    activate(): void {
        if (this.state === 'pending') return this.settle();
        if (this.state === 'unavailable') return this.preload();
        if (this.state !== 'ready' && this.state !== 'blocked') return;
        try {
            this.pending = this.ledger.prepare();
        } catch {
            this.update('blocked', '存储不可写，请检查剩余空间');
            return;
        }
        this.mayRetry = true;
        this.show(++this.generation, true);
    }

    /** @param id 当前观看请求。@param retry 是否仍可重试。@returns 无，展示成功不代表发奖。 */
    private async show(id: number, retry: boolean): Promise<void> {
        this.update('playing', '正在播放激励视频');
        this.timer = setTimeout(() => this.unavailable(id), 12000);
        try {
            await this.ad!.show();
            // 仅看展示请求是否卡住，不限制视频时长，更不根据计时发奖。
            if (this.generation === id && this.state === 'playing') clearTimeout(this.timer);
        }
        catch {
            if (this.generation !== id) return;
            if (!retry || !this.mayRetry) return this.unavailable(id);
            this.update('retry', '重新加载视频');
            this.timer = setTimeout(() => this.unavailable(id), 12000);
            this.requestLoad(id, true);
        }
    }

    /** @returns 无。离开钱包或切后台时取消未展示的重试，视频本身触发的隐藏不等于关闭。 */
    leave(): void {
        this.mayRetry = false;
        if (this.state === 'retry') this.unavailable(this.generation);
    }

    /** @returns 无。释放监听，不销毁微信全局共享实例。 */
    dispose(): void {
        ++this.generation;
        clearTimeout(this.timer);
        this.ad?.offLoad?.(this.onLoad);
        this.ad?.offError?.(this.onError);
        this.ad?.offClose?.(this.onClose);
        this.ad = undefined;
        this.state = 'disabled';
    }
}
