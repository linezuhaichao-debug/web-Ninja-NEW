import { Color, Graphics, Label, Node, UITransform } from 'cc';

/** 来自 art.js 的固定 sRGB 色。 */
export const ink = new Color(16, 19, 40);
export const night = new Color(37, 44, 78);
export const paper = new Color(255, 242, 207);
export const gold = new Color(255, 202, 71);
export const jade = new Color(83, 224, 176);

/** @param parent 父层。@param name 节点名。@param x 横向偏移。@param y 纵向偏移。@returns 新 UI 节点。 */
export function node(parent: Node, name: string, x = 0, y = 0): Node {
    const item = new Node(name);
    item.layer = parent.layer;
    item.parent = parent;
    item.addComponent(UITransform);
    item.setPosition(x, y);
    return item;
}

/**
 * @param parent 父节点。@param name 名称。@param w 宽。@param h 高。@param y 纵向中心。
 * @param color 背景色。@param radius 圆角。@returns 实际尺寸与触摸范围一致的底板。
 */
export function plate(parent: Node, name: string, w: number, h: number, y: number,
    color: Color, radius = 0): Node {
    const item = node(parent, name, 0, y);
    item.getComponent(UITransform)!.setContentSize(w, h);
    const g = item.addComponent(Graphics);
    g.fillColor = color;
    if (radius) g.roundRect(-w / 2, -h / 2, w, h, radius);
    else g.rect(-w / 2, -h / 2, w, h);
    g.fill();
    return item;
}

/**
 * @param parent 父节点。@param name 名称。@param text 文案。@param y 纵向中心。
 * @param size 字号。@param color 文字色。@returns 可动态更新的标签。
 */
export function label(parent: Node, name: string, text: string, y: number, size = 18, color = paper): Label {
    const item = node(parent, name, 0, y).addComponent(Label);
    item.fontSize = size;
    item.lineHeight = size + 6;
    item.isBold = true;
    item.color = color;
    item.string = text;
    return item;
}

/**
 * @param parent 容器。@param name 操作名。@param text 标题。@param x 横向位置。@param y 纵向位置。
 * @param w 按钮宽度。@param tap 触摸结束回调。@param primary 金色主按钮。@returns 按钮标题。
 */
export function action(parent: Node, name: string, text: string, x: number, y: number, w: number,
    tap: () => void, primary = false): Label {
    const item = plate(parent, name, w, 50, y, primary ? gold : night, 12);
    item.setPosition(x, y);
    const title = label(item, 'Title', text, 0, 17, primary ? ink : paper);
    item.on(Node.EventType.TOUCH_START, () => item.setScale(0.96, 0.96, 1));
    item.on(Node.EventType.TOUCH_CANCEL, () => item.setScale(1, 1, 1));
    item.on(Node.EventType.TOUCH_END, () => {
        item.setScale(1, 1, 1);
        tap();
    });
    return title;
}
