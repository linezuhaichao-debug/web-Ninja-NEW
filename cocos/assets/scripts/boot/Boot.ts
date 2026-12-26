import { _decorator, Component, game, Game, Label, Node, resources, UITransform, view } from 'cc';
import { refreshLabel } from '../arena/Controls';
import { readDeployment } from '../platform/Deployment';
import { GameRoot } from '../views/GameRoot';
import { Artwork } from '../views/Artwork';
import { isOffline } from '../platform/WeChat';
import { BootView } from './BootView';
import { loadFrame, loadHome } from './StartupAssets';

/** 微信和 Web 共用的引导。加载召集页素材后开放五个游戏入口。 */
@_decorator.ccclass('NinjaBoot')
export class Boot extends Component {
    private screen!: BootView;
    private attempt = 0;
    private loading = false;
    private stage = '';
    private interrupted = false;
    private play?: GameRoot;
    private labelScale = 0;
    private refreshPending = false;

    /** @param dt 自上帧以来的秒数。@returns 无。 */
    protected update(dt: number): void { this.play?.tick(dt); }
    private opening!: Node;

    /** 初始化一次常驻场景的监听。@returns 无。 */
    protected start(): void {
        this.opening = new Node('Opening');
        this.opening.layer = this.node.layer;
        this.opening.addComponent(UITransform);
        this.opening.parent = this.node;
        this.screen = new BootView(this.opening, () => this.begin());
        // 初次绘制已使用当前倍率，首个同尺寸事件无需再次生成字图。
        this.labelScale = view.getScaleX();
        game.on(Game.EVENT_HIDE, this.hide, this);
        game.on(Game.EVENT_SHOW, this.resume, this);
        view.on('canvas-resize', this.resize, this);
        this.begin();
    }

    /** @returns 无。隐藏期间未完成的请求不得覆盖恢复后的状态。 */
    private hide(): void {
        this.play?.hide(true);
        this.interrupted = this.interrupted || this.loading;
        this.invalidate();
    }


    /** @returns 无。仅重启未完成的一轮，已完成时不重复加载。 */
    private resume(): void {
        this.play?.hide(false);
        this.resize();
        if (this.interrupted) {
            this.interrupted = false;
            this.begin();
        }
    }

    /** @returns 无。安全区立即布局，同一帧内的多次倍率变化只安排一次文字刷新。 */
    private resize(): void {
        this.screen.layout();
        if (this.refreshPending || view.getScaleX() === this.labelScale) return;
        this.refreshPending = true;
        this.scheduleOnce(this.refreshLabels);
    }

    /** @returns 无。Creator 3.8.8 按横向倍率生成 Label 纹理，已有文字需按最终倍率重绘。 */
    private refreshLabels(): void {
        this.refreshPending = false;
        const scale = view.getScaleX();
        if (scale === this.labelScale) return;
        this.labelScale = scale;
        for (const label of this.node.getComponentsInChildren(Label)) {
            if (label.enabledInHierarchy && label.string) refreshLabel(label);
        }
    }

    /** @returns 无。失效旧回调并撤销前台计时。 */
    private invalidate(): void {
        this.attempt++;
        this.loading = false;
        this.unschedule(this.timeout);
    }

    /** @param text 当前阶段。@param ratio 已完成进度。@returns 无。每个有实际进展的阶段单独计算等待时间。 */
    private advance(text: string, ratio: number): void {
        this.stage = text;
        this.unschedule(this.timeout);
        this.scheduleOnce(this.timeout, 20);
        this.screen.show(text, ratio);
    }

    /** @returns 无。给平台未返回回调的请求提供可恢复入口。 */
    private timeout(): void {
        console.warn('启动等待超时', this.stage);
        this.invalidate();
        this.screen.show('加载超时，请重试', 0, true);
    }

    /** @returns 请求结束后解除重试锁。按实际完成步骤更新进度，不使用模拟倒计时。 */
    private async begin(): Promise<void> {
        if (this.loading) return;
        this.loading = true;
        const id = ++this.attempt;
        this.advance('正在加载启动资源', 0);
        try {
            const local = await Promise.all(['logo', 'track', 'progress'].map(key => loadFrame(resources, key)));
            if (id !== this.attempt) return;
            this.screen.setLocal(local);
            this.advance('正在检查网络', 0.35);
            const offline = await isOffline();
            if (id !== this.attempt) return;
            if (offline) {
                this.screen.show('网络已断开，请联网后重试', 0, true);
                return;
            }
            this.advance('正在加载首页资源', 0.5);
            const home = await loadHome();
            if (id !== this.attempt) return;
            this.advance('正在准备画面', 0.7);
            const frames = await Promise.all(['background', 'palm'].map(key => loadFrame(home, key)));
            if (id !== this.attempt) return;
            this.screen.setHome(frames);
            const config = await readDeployment();
            if (id !== this.attempt) return;
            const art = new Artwork();
            this.advance('正在载入 88%', 0.88);
            await art.load(frames[0]);
            if (id !== this.attempt) return;
            this.play = new GameRoot(this.node, art, config);
            this.screen.show('正在载入 100%', 1);
            this.play.navigate(2);
            this.opening.active = false;
        } catch (error) {
            if (id !== this.attempt) return;
            console.warn('启动资源加载失败', this.stage, error);
            this.screen.show('资源加载失败，请重试', 0, true);
        } finally {
            if (id === this.attempt) this.invalidate();
        }
    }

    /** @returns 无。离开场景时不保留生命周期监听。 */
    protected onDestroy(): void {
        this.invalidate();
        this.play?.dispose();
        game.off(Game.EVENT_HIDE, this.hide, this);
        game.off(Game.EVENT_SHOW, this.resume, this);
        view.off('canvas-resize', this.resize, this);
        this.unschedule(this.refreshLabels);
    }
}
