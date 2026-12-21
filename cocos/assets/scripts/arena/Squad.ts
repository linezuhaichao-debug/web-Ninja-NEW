import { Node, sp, tween, Tween, Vec3 } from 'cc';
import { Rigs } from './ArenaAssets';
import { node } from './Controls';

export type Move = 'attack' | 'awaken' | 'skill';
const names = { attack: '赤影 · 普攻', awaken: '红莲一闪', skill: '稻荷狐 · 狐火' };

/**
 * @param parent 演出层。@param data Creator 原生 Spine 数据。@param name 节点名。
 * @param x 脚底横坐标。@param y 脚底纵坐标。@param size 相对原始像素缩放。@returns 原生实时骨架。
 */
export function actor(parent: Node, data: sp.SkeletonData, name: string, x: number, y: number, size: number): sp.Skeleton {
    const root = node(parent, name, x, y);
    root.setScale(size, size, 1);
    const skeleton = root.addComponent(sp.Skeleton);
    skeleton.premultipliedAlpha = false;
    skeleton.skeletonData = data;
    return skeleton;
}

/** M1 仅验证播放和事件，不把动画回调接到战斗数值或结算。 */
export class Squad {
    private readonly red: sp.Skeleton;
    private readonly fox: sp.Skeleton;
    private readonly enemy: sp.Skeleton;
    private readonly sign: sp.Skeleton;
    private readonly home: Vec3;
    private current?: Move;
    private queue: Move[] = [];
    private hits = 0;
    private total = 0;
    private disposed = false;

    /**
     * @param layer 以木桥第一块木板为原点的角色层。
     * @param rigs 命中同一图集的骨架表。@param notify 更新动作名称与命中次数。
     */
    constructor(layer: Node, private readonly rigs: Rigs,
        private readonly notify: (name: string, hits: number, total: number) => void) {
        const create = (key: string, x: number, y: number, scale: number) =>
            actor(layer, rigs.get(key)!, key, x, y, scale);
        this.sign = create('signs', -57, 111, 1.08);
        this.sign.node.active = false;
        create('combat-2', -66, -30, 0.95).setAnimation(0, 'idle', true);
        create('combat-1', -130, -93, 0.94).setAnimation(0, 'idle', true);
        this.enemy = create('combat-12', 119, -103, 1.08);
        this.enemy.node.setScale(-1.08, 1.08, 1);
        this.enemy.setAnimation(0, 'idle', true);
        this.fox = create('combat-8', -91, -190, 0.88);
        this.restFox();
        this.red = create('combat-0', -22, -142, 1.08);
        this.home = this.red.node.position.clone();
        this.red.setAnimation(0, 'idle', true);
    }

    /** @returns 退场前能否换队形或发起下一项。 */
    get busy(): boolean { return !!this.current; }

    /** 狐火只有 skill 轨道，停留在现身帧，避免待机循环触发 hit。@returns 无。 */
    private restFox(): void {
        this.fox.paused = false;
        this.fox.setAnimation(0, 'skill', false);
        this.fox.updateAnimation(0.32);
        this.fox.paused = true;
    }

    /** @param move 不传时按普攻、觉醒、狐火顺序各播放一次。@returns 无，连点不打断当前轨道。 */
    play(move?: Move): void {
        if (this.busy || this.disposed) return;
        this.queue = move ? [move] : ['attack', 'awaken', 'skill'];
        this.total = 0;
        this.next();
    }

    /** 每次演出绑定独立的 TrackEntry。@returns 无，完成之后才切换骨架。 */
    private next(): void {
        this.current = this.queue.shift();
        const move = this.current;
        if (!move) return;
        this.hits = 0;
        const target = move === 'skill' ? this.fox : this.red;
        target.paused = false;
        if (move === 'awaken') {
            this.red.skeletonData = this.rigs.get('awaken-0')!;
            this.sign.node.active = true;
            this.sign.setAnimation(0, 'awaken-0', false);
        }
        if (move !== 'skill') {
            tween(this.red.node).to(move === 'attack' ? 0.21 : 0.95,
                new Vec3(move === 'attack' ? 38 : 19, -108, 0), { easing: 'quadOut' }).start();
        }
        this.notify(names[move], 0, this.total);
        const entry = target.setAnimation(0, move, false);
        if (!entry) throw new Error('缺少演出轨道 ' + move);
        target.setTrackEventListener(entry, (_track: sp.spine.TrackEntry, event: sp.spine.Event | number) => {
            if (typeof event === 'number' || event.data.name !== 'hit' || this.disposed || this.current !== move) return;
            this.notify(names[move], ++this.hits, ++this.total);
            this.enemy.setAnimation(0, 'hurt', false);
            this.enemy.addAnimation(0, 'idle', true);
        });
        // 在 WASM 回调栈退出后再换骨架，避免释放仍在派发事件的轨道。
        target.setTrackCompleteListener(entry, () => {
            Promise.resolve().then(() => this.finish(move));
        });
    }

    /** @param move 刚完成的动作。@returns 无。收势结束后恢复站位和常态数据。 */
    private finish(move: Move): void {
        if (this.disposed || this.current !== move) return;
        if (move === 'skill') this.restFox();
        else {
            Tween.stopAllByTarget(this.red.node);
            if (move === 'awaken') {
                this.sign.node.active = false;
                this.red.skeletonData = this.rigs.get('combat-0')!;
            }
            this.red.node.setPosition(this.home);
            this.red.setAnimation(0, 'idle', true);
        }
        this.notify(names[move] + ' · 完成', this.hits, this.total);
        this.next();
    }

    /** @returns 无。返回主页时停止位移和后续连播。 */
    dispose(): void {
        this.disposed = true;
        Tween.stopAllByTarget(this.red.node);
        this.queue.length = 0;
    }
}
