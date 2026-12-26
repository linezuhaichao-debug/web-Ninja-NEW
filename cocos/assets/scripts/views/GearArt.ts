import { Node } from 'cc';
import { alignCaption, gold, ink, node, paper } from '../arena/Controls';
import { quality } from '../domain/Catalog';
import { icon } from './Artwork';
import { textAt } from './Layout';
import type { Page } from './Layout';
import { face, part, stars } from './Skin';



/** @param p 当前背包。@param keys 排序后的实例。@returns 闲置同名同星同强化等级合并，已穿戴件各占一格。 */
export function stacks(p: Page, keys: number[]) {
  const items = new Map<string, { id:number; count:number }>();
  for (const id of keys) {
    const g = p.s.equips[id];
    const tag = g.owner == null ? [g.kind,g.lv,g.star].join('.') : '#' + id;
    const found = items.get(tag);
    if (found) found.count++;
    else items.set(tag,{id,count:1});
  }
  return Array.from(items.values());
}

/** @param p 页面。@param parent 父容器。@param id 实例键。@param x,y 中心。@param w 边长。@param owner 是否显示穿戴者。 */
export function gearIcon(p: Page,parent: Node,id: number,x: number,y: number,w: number,owner=false) {
  const g = p.s.equips[id];
  const cell = node(parent,'Item'+id,x,y);
  const tier=quality[g.kind],rare=tier===4;
  part(p,cell,'frame'+tier,0,0,w,w);
  // quality.css 的 ranked 内窗以宽高分别限幅，再按原图比例放入。横扇与方形刀刃不能等宽拉伸。
  const key=icon(g.kind),rect=p.art.get(key).rect;
  const scale=Math.min(w*.77/rect.width,w*.705/rect.height);
  p.art.pic(cell,key,0,w*.0815,rect.width*scale,rect.height*scale);
  stars(p,cell,g.star,5,0,-w*.328,w*.124);
  const size=Math.max(13,w*.196);
  // stockTile 顶部给成长红点留空，即使已经升满、红点消失，等级也应和同一排对齐。
  const top=owner?1.8*9.75-.03*w+1:.08*w;
  const tag = textAt(cell,'Level','+'+g.lv,w*.43-size*(g.lv>9?.9:.6),w*.5-top-size/2,size,rare?paper:gold);
  tag.enableOutline=true; tag.outlineColor=ink; tag.outlineWidth=rare?2.73:2.15;
  if (owner) {
    // CSS 字体描边一半埋在填色下方，Canvas 的描边宽度按外扩部分设置。
    tag.outlineWidth*=.5;
    alignCaption(tag,true);
  }
  if (owner && g.owner!=null) face(p,cell,g.owner,-w*.355,w*.35,w*.37);
}
