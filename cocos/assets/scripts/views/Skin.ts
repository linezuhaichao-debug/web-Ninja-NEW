import { Color, Graphics, Label, Mask, Node, screen, ScrollView, Sprite, UITransform, view } from 'cc';
import { lettering, node, plate } from '../arena/Controls';
import { quality } from '../domain/Catalog';
import { icon } from './Artwork';
import type { Page } from './Layout';
import { tap, textAt } from './Layout';

export const brown = new Color(43, 26, 30);
export const crimson = new Color(151, 32, 51);
export const green = new Color(6, 116, 45);
export const veil = new Color(8, 14, 39, 160);

/** @param p 页面。@returns 当前屏的底栏高度，对应 CSS 的两档 --dockHeight。 */
export const dockHeight = (p: Page) => (p.height < p.width * 35/18 ? 9.48 : 10.74)*9.75;

/** @param root 父节点。@param key 文字键。@param title 文案。@param x,y 中心。@param size 逻辑字号。
 * @param color 墨色。@param width 可选的最大宽度。@returns 可在原位更新的毛笔标题。
 */
export function title(root: Node, key: string, title: string, x: number, y: number, size = 20,
  color = brown, width = 0): Label {
  const l = textAt(root, key, title, x, y, size, color);
  l.fontFamily = lettering(true);
  if (width) {
    l.enableWrapText = false;
    l.overflow = Label.Overflow.SHRINK;
    l.node.getComponent(UITransform)!.setContentSize(width, size + 10);
  }
  return l;
}

/** @param p 当前画布。@param id 控件名。@returns 跨过 CSS 宽高比断点时，返回紧凑版控件的像素边界。 */
export function compactBox(p:Page,id:string):number[]|undefined {
  return p.height*18<p.width*35 ? p.art.compact[id] : undefined;
}

/** @param p 页面。@param root 父节点。@param id 切图名。@param x,y 中点。@param w,h 可选尺寸。
 * @returns 透明控件，原始大小和源自 HTML 的布局信息在同一份索引里。
 */
export function part(p: Page, root: Node, id: string, x: number, y: number, w?: number, h?: number) {
  const small=compactBox(p,id);
  const box=small||p.art.boxes[id];
  const unit=small?390/360:1;
  const standard=view.getScaleX()*unit<=1.0001 && p.art.hasStandard(id,!!small);
  const prefix=small ? (standard?'native.':'short.') : (standard?'normal.':'ui.');
  const sp=p.art.pic(root, prefix+id,x,y,w??box[2]*unit,h??(w?w*box[3]/box[2]:box[3]*unit));
  if(small || standard) sp.node.name='ui.'+id;
  return sp;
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

/** @returns ui/equipment.css 的 --actionHeight。按屏幕像素比还原 CSS 的 44px 保底热区。 */
export function pickerActionHeight():number {
  const width=screen.windowSize.width/screen.devicePixelRatio;
  return Math.max(4.55*9.75,44*390/Math.max(1,width));
}

/** @param p 页面。@param mask 补给遮罩。@returns 无。按 ui/supplies.css 的净台重组前景，避免透出入口和符号。 */
function supplyBackground(p:Page,mask:Node) {
  const rem=p.width/40;
  const root=node(mask,'Stage');
  const bg=p.art.get('summon').rect;
  const scale=Math.max(p.width/bg.width,p.height/bg.height);
  p.art.pic(root,'summon',0,0,bg.width*scale,bg.height*scale);
  const put=(key:string,left:number,down:number,width:number)=>{
    const rect=p.art.get(key).rect;
    const h=width*rect.height/rect.width;
    p.art.pic(root,key,(left+width/2-20)*rem,p.top-(down+h/2)*rem,width*rem,h*rem);
  };
  put('scene.duo',1.98,-5.76,36.71);
  put('cabinet.clean',-2.74,13.67,45.48);
  put('nav.plinth',-1.15,(p.top-p.bottom)/rem-8.22,42.3);
  put('pool.plate',2.81,4.19,5.44);
  put('pool.icon',3.85,5.96,3.33);
  put('pool.cord',4.7,.63,3.07);
  plate(root,'Shade',p.width+2,p.height+2,0,veil);
}

/**
 * @param p 当前页面。@param parent 父节点。@param name 路由名。@param skin 纸面控件。
 * @param close 退出后动作。@param cross 是否有右上角关闭印。@param center 参考图的中心纵坐标。
 * @returns 屏蔽下层点击的原生弹层，正文坐标以底板中心为原点。
 */
export function sheet(p: Page, parent: Node, name: string, skin: string, close?: () => void, cross = true,
  center?: number) {
  const [left, y, w, h] = p.art.boxes[skin];
  // 短屏的出战卷轴在侦查插画内收缩，标题、队员和奖励保持原字号。
  const shortParty=skin==='party'&&p.height<p.width*35/18;
  const cut=shortParty?Math.max(0,h-(Math.min((p.top-p.bottom)*.98,69.48*9.75)-4)):0;
  const extra=skin==='picker'?6*(pickerActionHeight()-4.55*9.75):0;
  const panelH=h-cut+extra;
  const scale = Math.min(1,(p.top-p.bottom-6)/panelH);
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
  // 只有主菜单为天空和底栏留出不对称边距，战斗暂停中的技能说明在视口中间。
  const mid = skin==='technique' && parent.name==='Pause' ? 0 : (p.top + p.bottom) / 2;
  const room = p.top - p.bottom;
  const supply = skin==='tasks'||skin==='daily'||skin==='odds';
  if(supply) supplyBackground(p,mask);
  // 补给卷轴随有效高度铺开，顶部偏移以可用区域为基准。
  // 补给卷轴按参考画布的可用高度计算，裁切后中心与 CSS 外框的差值随缩放保留。
  const longSupply = supply && !compactBox(p,skin);
  const usable = 844-8.2963*9.75;
  const squeeze = longSupply ? room/usable : supply ? room*.858/655 : 1;
  const limit = Math.max(0, (room - h * scale * squeeze) / 2);
  const offset = Math.max(-limit, Math.min(limit, (428.5 - (center ?? y + h / 2)) * scale));
  const outer = node(mask, 'Border', 0, mid + (longSupply ? (428.5-y-h/2)*squeeze : supply ? -room*.055 : shortParty ? 0 : offset));
  outer.setScale(scale,scale*squeeze,1);
  const body = tap(outer, 'Sheet', 0, 0, w, panelH);
  // 透明边框的两侧可能相差一个像素。还原裁切原点，只移动画面，不移动触摸区。
  const panel=part(p,body,skin,left+w/2-195,0,w,panelH);
  const compact=compactBox(p,skin);
  if (compact) {
    // 标题、卷轴脚和边框已由短屏 CSS 排布，不在第二次拉伸时破坏其相对位置。
    const unit=p.width/360;
    const [left,top,cw,ch]=compact;
    const height=supply?ch*unit*room/(640*unit):ch*unit;
    const dx=(left+cw/2-180)*unit;
    const dy=(320-top-ch/2)*unit*(supply?room/(640*unit):1);
    panel.node.setPosition(dx,(dy-(outer.position.y-mid))/squeeze);
    panel.node.getComponent(UITransform)!.setContentSize(cw*unit,height/squeeze);
  } else if (cut>0||extra>0) {
    const frame=panel.spriteFrame!.clone();
    frame.insetTop=extra>0?150:92; frame.insetBottom=extra>0?72:432;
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
      train:[143,198], confirm:[143,198], log:[151,205],
      tasks:[154,195], daily:[154,195], odds:[154,195],
    };
    // 盖印热区以纸面右边缘和标题基线为准，透明裁切后的按钮图形不参与计算。
    const account=skin==='settings'||skin==='player'||skin==='technique';
    const rem=p.width/40;
    const [x, cy] = pos[skin] ?? [154,248];
    const closeX=account ? (39.33/2-1.96-5.34/2)*rem : x;
    let closeY=y + panelH/2-cy;
    if(account) closeY=(43.56/2-8.16)*rem;
    if(supply) closeY=(mid+room*(.858/2-.055)-5.33*rem-outer.position.y)/(scale*squeeze);
    if(shortParty) closeY=(Math.min(room*.98,69.48*rem)/2-6.52*rem)/scale;
    tap(body, 'Close', closeX, closeY, 52.065, 52.065/squeeze, dismiss);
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
