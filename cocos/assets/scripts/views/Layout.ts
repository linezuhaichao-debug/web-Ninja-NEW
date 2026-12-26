import { Color, Label, Node, UITransform, view } from 'cc';
import { action, gold, ink, label, night, node, paper, plate } from '../arena/Controls';
import { safeInsets } from '../platform/WeChat';
import type { Artwork } from './Artwork';
import type { GameSession } from '../app/GameSession';
import type { Progress } from '../domain/Progress';
import type { Order } from '../app/GameSession';

export const wine = new Color(152, 29, 56);
export const slate = new Color(72, 92, 134);
export const shade = new Color(16, 19, 40, 195);
export const tiers = [paper, new Color(83, 224, 176), new Color(101, 207, 255), new Color(211, 154, 255), gold];

export interface Page {
  root: Node; art: Artwork; session: GameSession; s: Progress; revision: number;
  tab: number; top: number; bottom: number; width: number; height: number;
  navigate(tab: number): void;
  confirm(order: Order): boolean;
  wallet(currency?: number): void;
  toast(text: string): void;
  sound(index: number): void;
  /** 记录和结算展开后，首页下移机柜并收起双人立绘，退出时还原。 */
  ledger?(shown: boolean): void;
  training(): void;
  fight(index: number): void;
}

/** @returns 左右居中，顶部避开微信胶囊，底部避开系统手势。 */
export function bounds() {
  const { width, height } = view.getVisibleSize();
  const insets = safeInsets();
  // 同 ui/common.css，长屏多出的顶部与底部留白分别占 58% 和 42%。
  const gap = Math.max(0, Math.min(height - 78 * width / 40, width * 8.2963 / 40));
  return { width, height, top: height / 2 - Math.max(gap * 0.58, insets.top),
    bottom: Math.max(gap * 0.42, insets.bottom) - height / 2 };
}

/** @param parent 父节点。@param name 按钮名。@param x 横坐标。@param y 纵坐标。@param w 宽。@param h 高。@param fn 点击回调。@returns 透明热区。 */
export function tap(parent: Node, name: string, x: number, y: number, w: number, h: number, fn?: () => void): Node {
  const item = node(parent, name, x, y);
  item.getComponent(UITransform)!.setContentSize(w, h);
  item.on(Node.EventType.TOUCH_START, () => {});
  if (fn) item.on(Node.EventType.TOUCH_END, () => { if (item.activeInHierarchy) fn(); });
  return item;
}

/** @param parent 容器。@param name 节点。@param text 内容。@param x 横坐标。@param y 纵坐标。@param size 字号。@param color 颜色。@param max 换行宽度。@returns 标签。 */
export function textAt(parent: Node, name: string, text: string, x: number, y: number, size = 16, color = paper, max = 0): Label {
  const l = label(parent, name, text, y, size, color);
  l.node.setPosition(x, y);
  if (max) {
    l.overflow = Label.Overflow.RESIZE_HEIGHT;
    l.enableWrapText = true;
    l.node.getComponent(UITransform)!.width = max;
  }
  return l;
}

/** @param root 画布内页面。@param name 弹层标识。@param title 标题。@param h 高。@param close 关闭回调。@returns 遮罩、内容板、关闭函数。 */
export function panel(root: Node, name: string, title: string, h: number, close?: () => void) {
  const { width, height, top, bottom } = bounds();
  const mask = plate(root, name, width, height, 0, shade);
  mask.on(Node.EventType.TOUCH_START, () => {});
  const outer = plate(mask, 'Border', 358, h + 4, (top + bottom) / 2, gold, 21);
  const body = plate(outer, 'Sheet', 354, h, 0, night, 20);
  const dismiss = () => {
    if (!mask.active) return;
    mask.active = false;
    mask.destroy();
    close?.();
  };
  plate(body, 'Heading', 328, 46, h / 2 - 35, ink, 13);
  label(body, 'Title', title, h / 2 - 35, 20, gold);
  action(body, 'Close', '返回', 136, h / 2 - 35, 66, dismiss);
  return { body, mask, dismiss };
}

/** @param n 非负整数。@returns 顶栏数字缩写，库存详情保留原值。 */
export function short(n: number): string {
  const units = ['', 'K', 'M', 'B', 'T'];
  let base = 1, tier = 0;
  while (n >= base * 1000 && tier < units.length - 1) { base *= 1000; tier++; }
  if (!tier) return String(n);
  const whole = Math.floor(n/base);
  const tenth = whole < 100 ? Math.floor((n%base)/(base/10)) : 0;
  return String(whole) + (tenth ? '.' + tenth : '') + units[tier];
}
