import { Color, Label, Node, sp, Sprite, SpriteFrame, UITransform, view } from 'cc';
import { safeInsets } from '../platform/WeChat';
import { action, ink, jade, label, node, plate } from './Controls';
import { Rigs } from './ArenaAssets';
import { actor, Squad } from './Squad';

interface Navigation {
    back(): void;
    wallet(): void;
    gallery(): Promise<Rigs>;
}

const titles = ['赤影', '雪樱', '岩藏'];

/** 演武场的演出与立绘两页共用一张桥面。所有位置按 390 宽逻辑坐标计算。 */
export class ArenaView {
    private readonly team: Node;
    private readonly squad: Squad;
    private readonly tabs: Label[];
    private readonly status: Label;
    private readonly hits: Label;
    private readonly mode: Label;
    private readonly main: Label;
    private readonly money: Label;
    private gallery?: Rigs;
    private portrait?: sp.Skeleton;
    private selected = 0;
    private switching = false;

    /**
     * @param root 当前试演容器。@param bridge 本地或远程背景。@param rigs 当前角色骨架。
     * @param nav 导航回调和按需加载的立绘资源。
     */
    constructor(private readonly root: Node, bridge: SpriteFrame, rigs: Rigs, private readonly nav: Navigation) {
        const { width, height } = view.getVisibleSize();
        const { top, bottom } = safeInsets();
        const topY = height / 2 - top - 36;
        const bottomY = bottom - height / 2;
        const horizon = bottomY + 390;
        const field = node(root, 'Bridge', 0, horizon + height * 0.116);
        const image = field.addComponent(Sprite);
        image.sizeMode = Sprite.SizeMode.CUSTOM;
        image.trim = false;
        image.spriteFrame = bridge;
        field.getComponent(UITransform)!.setContentSize(width, height);
        this.team = node(root, 'Squad', 0, horizon);
        const bar = plate(root, 'Navbar', width, top + 74, height / 2 - (top + 74) / 2, new Color(16, 19, 40, 205));
        action(bar, 'Back', '‹ 返回', -141, topY - bar.position.y, 86, () => {
            if (!this.switching) nav.back();
        });
        label(bar, 'Page', '演武场', topY - bar.position.y, 22);
        this.money = action(bar, 'Wallet', '红玉', 129, topY - bar.position.y, 112, () => nav.wallet());
        plate(root, 'Console', width, 186 + bottom, bottomY + 93 - bottom / 2, ink);
        this.status = label(root, 'Status', '岩藏 · 赤影 · 雪樱 · 稻荷狐', bottomY + 161, 16);
        this.status.node.setPosition(-62, bottomY + 161);
        this.hits = label(root, 'Hits', '命中 0 次', bottomY + 161, 16, jade);
        this.hits.node.setPosition(129, bottomY + 161);
        this.squad = new Squad(this.team, rigs, (name, hits, total) => {
            this.status.string = name + (hits ? '  ×' + hits : '');
            this.hits.string = '命中 ' + total + ' 次';
        });
        this.tabs = ['普攻', '红莲一闪', '狐火'].map((text, i) =>
            action(root, 'Action' + i, text, (i - 1) * 122, bottomY + 108, 114, () => {
                if (this.switching) return;
                if (this.team.active) this.squad.play((['attack', 'awaken', 'skill'] as const)[i]);
                else this.showHero(i);
            }));
        this.mode = action(root, 'Mode', '忍者立绘', -100, bottomY + 42, 158, () => this.changeMode());
        this.main = action(root, 'Play', '连续演示', 84, bottomY + 42, 190, () => {
            if (this.switching) return;
            if (this.team.active) this.squad.play();
            else this.showHero(this.selected, true);
        }, true);
    }

    /** @param rubies 当前余额，坏档显示不可用。@returns 无。 */
    balance(rubies: number | null): void {
        this.money.string = rubies === null ? '红玉钱包' : '红玉 ' + (rubies < 10000 ? rubies : Math.floor(rubies / 10000) + '万') + ' ›';
    }

    /** @returns 无。立绘只在第一次切页时下载，失败后可重新点按。 */
    private async changeMode(): Promise<void> {
        if (this.switching || this.squad.busy) return;
        if (!this.team.active) {
            this.portrait!.node.active = false;
            this.team.active = true;
            this.mode.string = '忍者立绘';
            this.main.string = '连续演示';
            this.status.string = '小队演练';
            this.hits.string = '选择招式';
            this.tabs.forEach((tab, i) => { tab.string = ['普攻', '红莲一闪', '狐火'][i]; });
            return;
        }
        this.switching = true;
        this.status.string = '正在加载立绘';
        try {
            this.gallery ??= await this.nav.gallery();
            if (!this.root.isValid) return;
            this.team.active = false;
            this.mode.string = '返回小队';
            this.main.string = '展示动作';
            this.tabs.forEach((tab, i) => { tab.string = titles[i]; });
            this.showHero(this.selected);
        } catch {
            this.status.string = '立绘未加载，请重试';
        } finally { this.switching = false; }
    }

    /** @param index 角色编号。@param focus 是否播放展示动作。@returns 无。 */
    private showHero(index: number, focus = false): void {
        this.selected = index;
        const data = this.gallery!.get('hero-' + index)!;
        const { height } = view.getVisibleSize();
        const { top, bottom } = safeInsets();
        const scale = Math.min(0.52, (height - top - bottom - 280) / 1024);
        this.portrait ??= actor(this.root, data, 'Portrait', 0, bottom - height / 2 + 191, scale);
        this.portrait.node.active = true;
        this.portrait.skeletonData = data;
        this.portrait.setAnimation(0, focus ? 'focus' : 'idle', !focus);
        if (focus) this.portrait.addAnimation(0, 'idle', true);
        this.status.string = titles[index];
        this.hits.string = '忍者立绘';
    }

    /** @returns 无。销毁演出层引用。 */
    dispose(): void { this.squad.dispose(); }
}
