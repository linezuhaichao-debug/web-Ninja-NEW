import { Color, director, Director, Label, Node, sys, view } from 'cc';
import { Deployment } from '../platform/Deployment';
import { RewardLedger } from '../platform/RewardLedger';
import { RewardedVideo } from '../platform/RewardedVideo';
import { ArenaAssets } from './ArenaAssets';
import { ArenaView } from './ArenaView';
import { action, gold, label, night, node, plate } from './Controls';

/** 资源和广告实例的生命周期分离。反复进出战场时钱包不重复注册微信回调。 */
export class Rehearsal {
    private readonly video: RewardedVideo;
    private field?: ArenaView;
    private layer?: Node;
    private wallet?: Node;
    private resources?: ArenaAssets;
    private loading = false;
    private warning?: Label;
    private balance?: Label;
    private watch?: Label;

    /**
     * @param canvas 已完成启动的画布。
     * @param config 本轮构建的服务配置。@param home 返回启动画面。
     */
    constructor(private readonly canvas: Node, private readonly config: Deployment, private readonly home: () => void) {
        this.video = new RewardedVideo(new RewardLedger(sys.localStorage), () => this.refresh(), config.adUnitId);
    }

    /** @returns 无。启动屏触摸穿透或加载中连点不能创建第二个演出层。 */
    open(): void {
        if (this.layer) return;
        this.resources = new ArenaAssets();
        this.layer = node(this.canvas, 'Rehearsal');
        this.enter(this.config.bridgeUrl);
    }

    /** @param url 远程地址，空值直接进入本地分包路径。@returns 完成或显示可重试提示。 */
    private async enter(url: string): Promise<void> {
        if (this.loading || !this.layer || !this.resources) return;
        this.loading = true;
        const resources = this.resources;
        const root = this.layer;
        const panel = plate(root, 'Loading', 330, 212, 0, night, 18);
        const text = label(panel, 'Phase', url ? '正在下载战场' : '正在加载桥面', 41, 19);
        try {
            const bridge = await resources.background(url);
            if (root !== this.layer) return;
            text.string = '正在召集小队';
            const rigs = await resources.skeletons('arena');
            if (root !== this.layer) return;
            const scene = node(root, 'Arena');
            this.field = new ArenaView(scene, bridge, rigs, {
                back: () => this.close(), wallet: () => this.openWallet(),
                gallery: () => resources.skeletons('gallery'),
            });
            this.refresh();
            panel.destroy();
        } catch (err) {
            if (root !== this.layer) return;
            console.warn('演武场资源未就绪', err);
            root.getChildByName('Arena')?.destroy();
            text.string = '加载失败，请检查网络';
            const retry = (source: string) => {
                panel.destroy();
                this.enter(source);
            };
            action(panel, 'Retry', '重新加载', 75, -18, 134, () => retry(url), true);
            action(panel, 'Leave', '返回', -75, -18, 134, () => this.close());
            if (url) action(panel, 'Local', '使用本地分包', 0, -74, 222, () => retry(''));
        } finally {
            this.loading = false;
            if (root !== this.layer) resources.release();
        }
    }

    /** @returns 无。透明遮罩吞掉下层触摸，只有明确点按才能展示视频。 */
    private openWallet(): void {
        if (this.wallet || !this.layer) return;
        const { width, height } = view.getVisibleSize();
        this.wallet = plate(this.layer, 'WalletDialog', width, height, 0, new Color(16, 19, 40, 192));
        this.wallet.on(Node.EventType.TOUCH_START, () => {});
        const sheet = plate(this.wallet, 'Sheet', 346, 302, 0, night, 18);
        label(sheet, 'Title', '红玉钱包', 110, 22);
        this.balance = label(sheet, 'Balance', '', 63, 24, gold);
        this.warning = label(sheet, 'Notice', '', 14, 16);
        this.watch = action(sheet, 'Watch', '看广告', 0, -43, 254, () => this.video.activate(), true);
        action(sheet, 'Dismiss', '返回演武场', 0, -106, 210, () => {
            this.video.leave();
            this.wallet?.destroy();
            this.wallet = undefined;
            this.watch = this.balance = this.warning = undefined;
        });
        this.refresh();
    }

    /** @returns 无。未开通广告、无库存及写盘失败分别展示，不模拟发奖。 */
    private refresh(): void {
        if (!this.field) return;
        const { phase, message, rubies } = this.video.snapshot();
        this.field.balance(rubies);
        if (!this.balance || !this.warning || !this.watch) return;
        this.balance.string = rubies === null ? '存档不可用' : rubies.toLocaleString('en-US') + ' 红玉';
        this.warning.string = message;
        this.watch.node.parent!.active = ['ready', 'pending', 'blocked', 'unavailable'].indexOf(phase) >= 0;
        this.watch.string = phase === 'pending' ? '重新入账' : phase === 'unavailable' ? '重新加载广告' :
            phase === 'blocked' ? '重新检查存储' : '看广告得 1,000 红玉';
    }

    /** @returns 无。切后台撤销尚未显示的重试。 */
    hide(): void { this.video.leave(); }

    /** @returns 无。销毁节点的帧结束后再释放共享图集。 */
    private close(): void {
        const previous = this.resources;
        this.field?.dispose();
        this.layer?.destroy();
        this.field = this.layer = this.resources = undefined;
        director.once(Director.EVENT_AFTER_DRAW, () => {
            if (!this.loading) previous?.release();
            this.home();
        });
    }

    /** @returns 无。场景销毁后，晚到的网络与广告回调不能重建页面。 */
    dispose(): void {
        this.video.dispose();
        this.field?.dispose();
        this.layer = undefined;
        if (!this.loading) this.resources?.release();
    }
}
