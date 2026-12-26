import { Color, Graphics, Label, Mask, Node, ScrollView, Sprite, UITransform } from 'cc';
import { node, plate } from '../arena/Controls';
import { quality } from '../domain/Catalog';
import { icon } from './Artwork';
import type { Page } from './Layout';
import { tap, textAt } from './Layout';

export const brown = new Color(43, 26, 30);
export const crimson = new Color(151, 32, 51);
export const green = new Color(6, 116, 45);
export const veil = new Color(8, 14, 39, 160);

/** @param p 页面。@returns 当前屏的底栏高度，对应 CSS 的两档 --dockHeight。 */
export const dockHeight = (p: Page) => p.top - p.bottom < 758 ? 92 : 105;

/** @param root 父节点。@param key 文字键。@param title 文案。@param x,y 中心。@param size 逻辑字号。
 * @param color 墨色。@param width 可选的最大宽度。@returns 可在原位更新的毛笔标题。
 */
export function title(root: Node, key: string, title: string, x: number, y: number, size = 20,
  color = brown, width = 0): Label {
  const l = textAt(root, key, title, x, y, size, color);
  l.fontFamily = 'KaiTi,STKaiti,serif';
  if (width) {
    l.enableWrapText = false;
    l.overflow = Label.Overflow.SHRINK;
    l.node.getComponent(UITransform)!.setContentSize(width, size + 10);
  }
  return l;
}

/** @param p 页面。@param root 父节点。@param id 切图名。@param x,y 中点。@param w,h 可选尺寸。
 * @returns 透明控件，原始大小和源自 HTML 的布局信息在同一份索引里。
 */
export function part(p: Page, root: Node, id: string, x: number, y: number, w?: number, h?: number) {
  const box = p.art.boxes[id];
  return p.art.pic(root, 'ui.' + id, x, y, w ?? box[2], h ?? (w ? w * box[3] / box[2] : box[3]));
}

/** @param p 页面。@param root 容器。@param id 字段。@param value 文案。@param x,y 中心。@param w,h 尺寸。
 * @param fn 点击操作。@param skin 按钮贴图。@returns 文字可直接刷新的触控节点。
 */
export function key(p: Page, root: Node, id: string, value: string, x: number, y: number, w: number, h: number,
  fn: () => void, skin = 'art.cta') {
  const btn = tap(root, id, x, y, Math.max(44,w), Math.max(44,h), fn);
  p.art.pic(btn, skin, 0, 0, w, h);
  const dark = skin === 'mini.jade' || skin === 'mini.red' || skin === 'mini.sky';
  return title(btn, 'Title', value, 0, 1, Math.min(h * 0.47, w / Math.max(value.length + 0.65, 3)), dark ? Color.WHITE : brown, w * 0.91);
}

/** @param p 页面。@param root 标记所在容器。@param x,y 红点中心坐标。@returns 无。 */
export function dot(p: Page, root: Node, x: number, y: number) { part(p, root, 'dot', x, y); }

/** @param p 页面。@param root 名签。@param count 已亮颗数。@param cap 容量。@param x,y 中点。@param size 单星尺寸。 */
export function stars(p: Page, root: Node, count: number, cap: number, x: number, y: number, size: number) {
  for (let i = 0; i < cap; i++) {
    const s = p.art.pic(root, 'symbol.star', x + (i - (cap - 1) / 2) * size, y, size * 1.09, size * 1.09);
    if (i >= count) { s.grayscale = true; s.color = new Color(170, 170, 170); }
  }
}

/** @param p 页面。@param root 挂点。@param id 角色号。@param x,y 中心。@param size 边长。@returns 头像节点。 */
export function face(p: Page, root: Node, id: number, x: number, y: number, size: number) {
  const item = node(root, 'Face', x, y);
  p.art.pic(item, icon(id), 0, 0, size * 0.91, size * 0.91);
  part(p,item,'rim'+quality[id],0,0,size*1.045,size*1.045);
  return item;
}

/**
 * @param p 当前页面。@param parent 父节点。@param name 路由名。@param skin 纸面控件。
 * @param close 退出后动作。@param cross 是否有右上角关闭印。@param center 参考图的中心纵坐标。
 * @returns 屏蔽下层点击的原生弹层，正文坐标以底板中心为原点。
 */
export function sheet(p: Page, parent: Node, name: string, skin: string, close?: () => void, cross = true,
  center?: number) {
  const [, y, w, h] = p.art.boxes[skin];
  // 短屏的出战卷轴在侦查插画内收缩，标题、队员和奖励保持原字号。
  const shortParty=skin==='party'&&p.top-p.bottom<735;
  const cut=shortParty?Math.max(0,h-(p.top-p.bottom-19)):0;
  const scale = Math.min(1, (p.top - p.bottom - 6) / (h-cut));
  // 原版二次确认会替换旧纸页。只有编队保留底层卷轴，此时原卷轴不再绘制第二层遮罩。
  const below = parent.children.find(n=>n.active && n.getChildByPath('Border/Sheet'));
  const dimmer = skin==='squad'||skin==='summonPet' ? below?.getComponent(Graphics) : null;
  if (dimmer) dimmer.enabled=false;
  else if (below) below.active=false;
  // 货架是顶栏的兄弟节点，弹窗打开时须连同遮罩一起放到顶层，否则顶栏会穿透。
  const previousIndex = parent.name==='Bag' ? parent.getSiblingIndex() : -1;
  if (previousIndex>=0) parent.setSiblingIndex(-1);
  const mask = plate(parent, name, p.width + 20, p.height + 20, 0, veil);
  // 货架原点在标题下沿，详情与战场以屏幕为原点。遮罩始终对齐本页画布。
  mask.setWorldPosition(p.root.worldPosition);
  const mid = (p.top + p.bottom) / 2;
  const room = p.top - p.bottom;
  const supply = skin==='tasks'||skin==='daily'||skin==='odds';
  const squeeze = supply ? Math.max(0.86,Math.min(1,(room-99)/655)) : 1;
  const limit = Math.max(0, (room - h * scale * squeeze) / 2);
  const offset = Math.max(-limit, Math.min(limit, (428.5 - (center ?? y + h / 2)) * scale));
  const outer = node(mask, 'Border', 0, mid + (shortParty?0:offset));
  // 记录与结算的纸张在短屏上纵向压缩，保持原来的宽度和点击范围。
  const book = (skin==='log'||skin==='miss'||skin==='win') && p.top-p.bottom<735;
  // CSS 记录列表固定显示三行。用可用正文高度算压缩量，保持卷轴脚不偏移。
  if (book && skin==='log') outer.setPosition(0,mid);
  outer.setScale(scale,book?scale*(skin==='win'?0.91:skin==='miss'?0.97:0.876):scale*squeeze,1);
  const body = tap(outer, 'Sheet', 0, 0, w, h-cut);
  const panel=part(p,body,skin,0,0,w,h-cut);
  if (cut>0) {
    const frame=panel.spriteFrame!.clone();
    frame.insetTop=92; frame.insetBottom=432;
    panel.spriteFrame=frame;
    panel.type=Sprite.Type.SLICED;
    body.on(Node.EventType.NODE_DESTROYED,()=>frame.destroy());
  }
  const dismiss = () => {
    if (!mask.isValid || !mask.active) return;
    mask.active=false; mask.destroy();
    if (below?.isValid) {
      if (dimmer) dimmer.enabled=true;
      else below.active=true;
    }
    if (previousIndex>=0) parent.setSiblingIndex(previousIndex);
    close?.();
  };
  mask.on(Node.EventType.TOUCH_START, () => {});
  if (cross || skin==='win' || skin==='miss') {
    mask.on(Node.EventType.TOUCH_END, (e: { target: Node }) => { if (e.target === mask) dismiss(); });
  }
  if (cross) {
    const pos: Record<string, number[]> = {
      party:[140,160], squad:[143,169], summonPet:[131,234], picker:[143,201], transfer:[143,223],
      train:[143,198], confirm:[143,198], player:[147,296], settings:[147,296], technique:[147,296], log:[151,205],
      tasks:[154,195], daily:[154,195], odds:[154,195],
    };
    const [x, cy] = pos[skin] ?? [154,248];
    tap(body, 'Close', x, y + (h-cut) / 2 - cy, 55, 55, dismiss);
  }
  return { body, mask, dismiss, cy:y + h / 2, cut };
}

/**
 * @param parent 上层。@param name 列表名。@param x,y 视口中心。@param w,h 可见尺寸。
 * @param length 正文总长度。@returns 可垂直滚动的正文，原点在顶边中心，滚动时取消子按钮。
 */
export function scroll(parent: Node, name: string, x: number, y: number, w: number, h: number, length: number) {
  const viewport = node(parent, name, x, y);
  viewport.getComponent(UITransform)!.setContentSize(w, h);
  viewport.addComponent(Mask).type = Mask.Type.GRAPHICS_RECT;
  const content = node(viewport, 'List', 0, h / 2);
  const rect = content.getComponent(UITransform)!;
  rect.setAnchorPoint(0.5, 1);
  rect.setContentSize(w, Math.max(length,h));
  const view = viewport.addComponent(ScrollView);
  view.horizontal = false;
  view.elastic = length > h;
  view.cancelInnerEvents = true;
  view.content = content;
  return { content, view };
}
