import { _decorator, Component, game, Game, Node, resources, UITransform, view } from 'cc';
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
    private interrupted = false;
    private play?: GameRoot;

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
        this.node.on(Node.EventType.TOUCH_END, this.open, this);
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

    /** @returns 无。加载完成前，以及离开演武场的同一帧，不接收新的进入操作。 */
    private open(): void {
        if (!this.opening.active || !this.play || this.loading) return;
        this.opening.active = false;
        this.play.navigate(2);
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

    /** @returns 无。响应视口和安全区变化。 */
    private resize(): void {
        this.screen.layout();
    }

    /** @returns 无。失效旧回调并撤销前台计时。 */
    private invalidate(): void {
        this.attempt++;
        this.loading = false;
        this.unschedule(this.timeout);
    }

    /** @returns 无。给平台未返回回调的请求提供可恢复入口。 */
    private timeout(): void {
        this.invalidate();
        this.screen.show('加载超时，请检查网络', 0, true);
    }

    /** @returns 请求结束后解除重试锁。按实际完成步骤更新进度，不使用模拟倒计时。 */
    private async begin(): Promise<void> {
        if (this.loading) return;
        this.loading = true;
        const id = ++this.attempt;
        this.scheduleOnce(this.timeout, 20);
        this.screen.show('正在加载启动资源', 0);
        try {
            const local = await Promise.all(['logo', 'track', 'progress'].map(key => loadFrame(resources, key)));
            if (id !== this.attempt) return;
            this.screen.setLocal(local);
            this.screen.show('正在检查网络', 0.35);
            const offline = await isOffline();
            if (id !== this.attempt) return;
            if (offline) {
                this.screen.show('网络已断开，请联网后重试', 0, true);
                return;
            }
            this.screen.show('正在加载首页资源', 0.5);
            const home = await loadHome();
            if (id !== this.attempt) return;
            this.screen.show('正在准备画面', 0.7);
            const frames = await Promise.all(['background', 'palm'].map(key => loadFrame(home, key)));
            if (id !== this.attempt) return;
            this.screen.setHome(frames);
            const config = await readDeployment();
            if (id !== this.attempt) return;
            const art = new Artwork();
            this.screen.show('正在准备召集转盘', 0.88);
            await art.load(frames[0]);
            if (id !== this.attempt) return;
            this.play = new GameRoot(this.node, art, config);
            this.screen.show('小队已就绪 · 轻触进入游戏', 1);
        } catch (error) {
            if (id !== this.attempt) return;
            console.warn('启动资源加载失败', error);
            this.screen.show('资源加载失败，请重试', 0, true);
        } finally {
            if (id === this.attempt) this.invalidate();
        }
    }

    /** @returns 无。离开场景时不保留生命周期监听。 */
    protected onDestroy(): void {
        this.invalidate();
        this.node.off(Node.EventType.TOUCH_END, this.open, this);
        this.play?.dispose();
        game.off(Game.EVENT_HIDE, this.hide, this);
        game.off(Game.EVENT_SHOW, this.resume, this);
        view.off('canvas-resize', this.resize, this);
    }
}
