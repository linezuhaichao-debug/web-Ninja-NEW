import { director, Director, Node } from 'cc';
import { Deployment } from '../platform/Deployment';
import { RewardLedger } from '../platform/RewardLedger';
import { RewardedVideo } from '../platform/RewardedVideo';
import { ArenaAssets } from './ArenaAssets';
import { ArenaView } from './ArenaView';
import { SaveStore } from '../platform/SaveStore';
import { localDay, localStoragePort } from '../platform/LocalProgress';
import { GameSession } from '../app/GameSession';
import { Wallet } from '../views/Wallet';
import { action, label, night, node, plate } from './Controls';

/** 资源和广告实例的生命周期分离。反复进出战场时钱包不重复注册微信回调。 */
export class Rehearsal {
    private readonly video: RewardedVideo;
    private field?: ArenaView;
    private layer?: Node;
    private wallet?: Wallet;
    private readonly session = new GameSession(new SaveStore(localStoragePort()), Math.random, localDay);
    private resources?: ArenaAssets;
    private loading = false;


    /**
     * @param canvas 已完成启动的画布。
     * @param config 本轮构建的服务配置。@param home 返回启动画面。
     */
    constructor(private readonly canvas: Node, private readonly config: Deployment, private readonly home: () => void) {
        this.video = new RewardedVideo(new RewardLedger(this.session.store), () => this.refresh(), config.adUnitId);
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
        this.wallet = new Wallet(this.layer, this.session, this.video, () => {
            this.wallet = undefined;
            this.refresh();
        });
    }

    /** @returns 无。刷新广告状态与红玉余额。 */
    private refresh(): void {
        this.field?.balance(this.video.snapshot().rubies);
        this.wallet?.refresh();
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
