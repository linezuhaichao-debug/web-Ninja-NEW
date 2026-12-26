import { Color, Label, Node, Sprite, SpriteFrame, UITransform, view } from 'cc';
import { lettering } from '../arena/Controls';
import { bounds } from '../views/Layout';

/**
 * 创建独立的 UI 子节点，保持场景 Canvas 的渲染层。
 * @param parent 父节点。
 * @param name 层次面板名称。
 * @returns 包含坐标变换组件的节点。
 */
function child(parent: Node, name: string): Node {
    const node = new Node(name);
    node.layer = parent.layer;
    node.parent = parent;
    node.addComponent(UITransform);
    return node;
}

/**
 * @param parent 画布节点。
 * @param name 资源名。
 * @returns 按逻辑尺寸显示的精灵，避免贴图加载时重设尺寸。
 */
function picture(parent: Node, name: string): Sprite {
    const sprite = child(parent, name).addComponent(Sprite);
    sprite.sizeMode = Sprite.SizeMode.CUSTOM;
    sprite.trim = false;
    return sprite;
}

/** 直接使用 Web 启动页五张原图。位置按安全区和可用高度计算。 */
export class BootView {
    private readonly background: Sprite;
    private readonly palm: Sprite;
    private readonly logo: Sprite;
    private readonly track: Sprite;
    private readonly fill: Sprite;
    private readonly message: Label;
    private readonly retry: Label;

    /** @param canvas 场景根画布。@param reload 玩家主动重试时的入口。 */
    constructor(canvas: Node, reload: () => void) {
        this.background = picture(canvas, 'Background');
        this.palm = picture(canvas, 'Palm');
        this.logo = picture(canvas, 'Logo');
        this.track = picture(canvas, 'Track');
        this.fill = picture(canvas, 'Progress');
        this.fill.type = Sprite.Type.FILLED;
        this.fill.fillType = Sprite.FillType.HORIZONTAL;
        this.message = child(canvas, 'Status').addComponent(Label);
        this.message.color = Color.WHITE;
        this.retry = child(canvas, 'Retry').addComponent(Label);
        this.retry.color = new Color(255, 202, 71);
        for (const label of [this.retry, this.message]) {
            label.enableOutline = true;
            label.outlineColor = new Color(16, 19, 40);
            label.outlineWidth = 2;
        }
        this.retry.string = '↻  重新加载';
        this.retry.overflow = Label.Overflow.CLAMP;
        this.retry.node.on(Node.EventType.TOUCH_END, reload);
        this.layout();
    }

    /** 旋转或回前台时重算布局，包含短屏和微信胶囊。@returns 无。 */
    layout(): void {
        const { width, height } = view.getVisibleSize();
        const { top, bottom } = bounds();
        const h = top - bottom;
        const unit = Math.min(width / 40, h / 66);
        const base = bottom;
        const scale = Math.max(width / 1440, height / 3360);
        this.background.node.getComponent(UITransform)!.setContentSize(1440 * scale, 3360 * scale);
        const hand = Math.min(50.15 * unit / 1314, (h - 17 * unit) / 1197);
        this.palm.node.getComponent(UITransform)!.setContentSize(1314 * hand, 1197 * hand);
        this.palm.node.setPosition(-0.0037 * width, base + 0.604 * h);
        // 与 coverLogo 的 center/contain 一致。保留源图比例，不把徽标拉伸到容器两边。
        const logoScale = Math.min(40.52 * unit / 1044, 19.56 * unit / 504);
        this.logo.node.getComponent(UITransform)!.setContentSize(1044 * logoScale, 504 * logoScale);
        this.logo.node.setPosition(0, base + 19.257 * unit);
        // FILLED 按纹理的非透明包围盒绘制。还原 CSS 九宫格边距内各 7 个透明像素，保留进度槽边框。
        this.track.node.getComponent(UITransform)!.setContentSize(32.44*unit, 2.7*unit);
        const dx = .78*7/(1008*.024), dy = .55*7/(48*.28);
        this.fill.node.getComponent(UITransform)!.setContentSize((32.44-2*dx)*unit, (2.7-2*dy)*unit);
        for (const sprite of [this.track, this.fill]) sprite.node.setPosition(0, base + 3.02 * unit);
        this.message.fontSize = Math.max(16, unit * 2.7);
        this.message.isBold = true;
        this.message.fontFamily = lettering(true);
        this.message.outlineWidth = 1.5;
        this.message.lineHeight = this.message.fontSize + 6;
        // 补偿楷体在 Cocos 字图中的上升部留白。
        this.message.node.setPosition(0, base + 7.33 * unit - .08*this.message.fontSize);
        this.retry.fontSize = Math.max(18, Math.round(unit * 2));
        this.retry.lineHeight = this.retry.fontSize + 6;
        this.retry.node.getComponent(UITransform)!.setContentSize(200, 54);
        this.retry.node.setPosition(0, base + 3.4 * unit);
    }

    /** @param frames 主包徽标、底槽、填充图。@returns 无。 */
    setLocal([logo, track, progress]: SpriteFrame[]): void {
        this.logo.spriteFrame = logo;
        this.track.spriteFrame = track;
        this.fill.spriteFrame = progress;
    }

    /** @param frames 首页分包背景和掌心。@returns 无。 */
    setHome([background, palm]: SpriteFrame[]): void {
        this.background.spriteFrame = background;
        this.palm.spriteFrame = palm;
    }

    /** @param text 当前状态。@param ratio 进度 0 到 1。@param retry 是否显示重试。@returns 无。 */
    show(text: string, ratio: number, retry = false): void {
        // 字体在首页预载时注册，加载失败时仍走系统楷体。
        this.message.fontFamily = lettering(true);
        this.message.string = text;
        // 3.8.8 的 FILLED 精灵写入进度时会立即取纹理宽度。首轮和加载失败时可能还没有帧。
        if (this.fill.spriteFrame) this.fill.fillRange = ratio;
        this.track.node.active = this.fill.node.active = !retry;
        this.retry.node.active = retry;
    }
}
