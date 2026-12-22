import { Node } from 'cc';
import { gold, ink, node } from '../arena/Controls';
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
  part(p,cell,'frame'+quality[g.kind],0,0,w,w);
  p.art.pic(cell,icon(g.kind),0,w*0.07,w*0.78,w*0.72);
  stars(p,cell,g.star,5,0,-w*0.317,w*0.129);
  const tag = textAt(cell,'Level','+'+g.lv,w*0.33,w*0.35,Math.max(14,w*0.21),gold);
  tag.enableOutline=true; tag.outlineColor=ink; tag.outlineWidth=2;
  if (owner && g.owner!=null) face(p,cell,g.owner,-w*0.37,w*0.37,w*0.38);
}
