import { Color, Node, Sprite } from 'cc';
import { gold, paper, plate } from '../arena/Controls';
import { gear, names } from '../domain/Catalog';
import { gearSlots, gearStarUp, gearUpgrade, gearValue, slotCandidates } from '../domain/Growth';
import { icon } from './Artwork';
import { short, tap, textAt } from './Layout';
import type { Page } from './Layout';
import { brown, crimson, face, green, key, part, scroll, sheet, stars, title } from './Skin';
import { gearIcon, stacks } from './GearArt';

/** @param p 页面。@param root 容器。@param id 实例。@param y 中点。@returns 无，保持实例等级、穿戴者和属性关联。 */
function showcase(p:Page,root:Node,id:number,y:number) {
  const g=p.s.equips[id];
  p.art.pic(root,icon(g.kind),0,y,148,139);
  const count=textAt(root,'Rank','+'+g.lv,76,y+49,27,gold);
  count.enableOutline=true; count.outlineWidth=2; count.outlineColor=brown;
  if (g.owner!=null) face(p,root,g.owner,-82,y-36,60);
}

/** @param p 页面。@param root 正文。@param id 装备。@param y 中心。@param full 已达上限。@returns 无。 */
function stat(p:Page,root:Node,id:number,y:number,full:boolean) {
  const g=p.s.equips[id];
  const attr=gear[g.kind-12][1]==='武器'?'攻击':'生命';
  title(root,'Stat',attr+'   '+gearValue(p.s,id),-60,y,22,brown);
  title(root,'New',full?'已达上限':'➜   '+gearValue(p.s,id,1)+' ↑',63,y,22,green);
}

/** @param p 当前页。@param root 来源。@param id 目标实例。@param done 提交后刷新。@param star 当前页签。@param dirty 是否需要重排来源页。
 * @returns 无。强化与升星在同一纸页切换，消耗前单独选择一件闲置副本。
 */
export function train(p:Page,root:Node,id:number,done:()=>void,star=false,dirty=false) {
  const {s}=p, g=s.equips[id];
  const q=star?gearStarUp(s,id):gearUpgrade(s,id);
  // 连续强化保持在当前弹窗。只在用户关闭时重排货架，避免旧节点销毁父页。
  let replacing=false;
  const {body,dismiss,cy}=sheet(p,root,'Train','train',()=>{ if (dirty&&!replacing) done(); });
  const change=(mode:boolean)=>{ if (mode!==star) { replacing=true; dismiss(); train(p,root,id,done,mode,dirty); } };
  for (const i of [0,1]) {
    const btn=tap(body,i?'Star':'Level',(i-0.5)*151,cy-271,149,53,()=>change(!!i));
    p.art.pic(btn,!!i===star?'trim.tabGold':'trim.tabSilver',0,0,148,50);
    p.art.pic(btn,i?'symbol.star':'v10.shuriken',-31,0,26,26);
    title(btn,'Title',i?'升星':'强化',14,0,21);
  }
  showcase(p,body,id,cy-369);
  p.art.pic(body,'trim.gearName',0,cy-458,227,39);
  title(body,'Name',names[g.kind],0,cy-458,22,paper);
  stars(p,body,g.star,5,0,cy-493,24);
  stat(p,body,id,cy-524,q.full);
  const cost=plate(body,'Cost',301,71,cy-577,new Color(247,226,194),7);
  if (q.full) title(cost,'Limit',star?'星级已满':'强化已达上限 +12',0,0,20,green);
  else {
    const y=star?0:16;
    if (star) p.art.pic(cost,icon(g.kind),-122,y,32,32); else part(p,cost,'stone',-122,y,32);
    title(cost,'Resource',q.material,-46,y,17,brown,115);
    textAt(cost,'Count',q.have+' / '+q.cost,82,y,17,q.have>=q.cost?green:crimson);
    if (!star) {
      part(p,cost,'coin',-122,-17,30);
      title(cost,'Gold','铜钱',-66,-17,17);
      textAt(cost,'Balance',short(s.gold)+' / '+short(q.gold!),79,-17,17,s.gold>=q.gold!?green:crimson);
    }
  }
  const buy=(material?:number)=>{
    if (!p.confirm({type:'grow',id,star,material})) return;
    replacing=true; dismiss(); train(p,root,id,done,star,true);
    p.toast(star?'升星成功 '+(g.star+1)+' 星':'强化成功 +'+(g.lv+1));
  };
  const btn=key(p,body,'Upgrade',q.full?'已满级':star?'确认升星':'强化至 +'+(g.lv+1),0,cy-644,245,58,()=>{
    if (q.missing) return p.toast(q.missing);
    if (star) copies(p,root,id,q.candidates!,buy); else buy();
  });
  if (q.full) btn.node.parent!.children[0].getComponent(Sprite)!.grayscale=true;
}

/** @param p 页面。@param parent 弹层父节点。@param id 目标。@param keys 同名闲置实例。@param buy 选定后提交。 */
function copies(p:Page,parent:Node,id:number,keys:number[],buy:(k:number)=>void) {
  const g=p.s.equips[id], rows=stacks(p,keys);
  const {body,dismiss,cy}=sheet(p,parent,'Copies','confirm');
  showcase(p,body,id,cy-315);
  title(body,'Compare',names[g.kind]+'　'+g.star+'星 → '+(g.star+1)+'星',0,cy-409,20,brown);
  stat(p,body,id,cy-445,false);
  p.art.pic(body,'trim.slate',0,cy-479,215,28);
  title(body,'Choose','消耗一件同名忍具',0,cy-479,16,paper);
  let selected=rows[0].id;
  const {content}=scroll(body,'Choices',0,cy-556,305,116,rows.length*57);
  const tick=p.art.pic(content,'trim.check',133,-28,28);
  rows.forEach(({id:k,count},i)=>{
    const row=tap(content,'Gear'+k,0,-28-i*57,300,56,()=>{
      selected=k; tick.node.setPosition(133,-28-i*57);
    });
    gearIcon(p,row,k,-122,0,49);
    title(row,'Unit',names[g.kind],-28,11,15);
    stars(p,row,p.s.equips[k].star,5,-28,-11,13);
    textAt(row,'Qty','×'+count,77,0,17,brown);
  });
  tap(body,'Cancel',-85,cy-646,120,52,dismiss);
  tap(body,'Accept',67,cy-646,164,52,()=>{ dismiss(); buy(selected); });
}

/** @param p 当前页面。@param parent 详情层。@param hero 接收者。@param id 独立实例。
 * @param apply 二次确认后转移。@returns 无。 */
function transfer(p:Page,parent:Node,hero:number,id:number,apply:()=>void) {
  const {body,dismiss,cy}=sheet(p,parent,'Transfer','transfer');
  const g=p.s.equips[id];
  showcase(p,body,id,cy-314);
  stars(p,body,g.star,5,0,cy-391,22);
  p.art.pic(body,'trim.gearName',0,cy-432,227,39);
  title(body,'Name',names[g.kind],0,cy-432,20,paper);
  face(p,body,g.owner!,-92,cy-504,93); face(p,body,hero,92,cy-504,93);
  title(body,'Arrow','➜',0,cy-504,42,crimson);
  title(body,'Warning','原装备将放回背包',0,cy-586,16);
  tap(body,'Cancel',-82,cy-643,123,53,dismiss);
  tap(body,'Accept',65,cy-643,162,53,()=>{ dismiss(); apply(); });
}

/** @param p 当前页面。@param parent 详情层。@param hero 接收者。@param slot 装备槽。@param refresh 返回详情时重画。
 * @returns 无。用滚动区展示装备中与闲置两组，保持穿戴者和备选对象分离。
 */
export function equip(p: Page, parent: Node, hero: number, slot: number, refresh: () => void):void {
  const { s }=p;
  const { body,dismiss,cy }=sheet(p,parent,'Equip','picker',refresh);
  const { current,equipped,idle }=slotCandidates(s,hero,slot);
  const attr=gearSlots[slot];
  title(body,'Heading','选择'+attr.type,0,cy-201,30,paper);
  title(body,'Stat','当前'+attr.stat+'   +'+(current==null?0:gearValue(s,current)),0,cy-267,20,brown);
  const groups=[stacks(p,equipped),stacks(p,idle)];
  const { content }=scroll(body,'Items',0,cy-491,315,400,groups.reduce((n,g)=>n+35+Math.max(1,g.length)*108,0));
  let pos=0;
  groups.forEach((group,i)=>{
    p.art.pic(content,'trim.slate',-90,-pos-15,126,27);
    title(content,'Heading',i?'闲置':'装备中',-90,-pos-15,16,paper);
    pos+=35;
    if (!group.length) { title(content,'Empty','暂无忍具',0,-pos-49,17); pos+=108; }
    for (const {id,count} of group) {
      const item=s.equips[id];
      const row=plate(content,'Row'+id,301,103,-pos-53,new Color(253,238,209),8);
      const improve=()=>train(p,parent,id,()=>{ dismiss(); equip(p,parent,hero,slot,refresh); });
      gearIcon(p,row,id,-105,0,83);
      tap(row,'Preview',-105,0,85,88,improve);
      title(row,'Name',names[item.kind],0,21,17,brown,112);
      if (item.owner!=null) face(p,row,item.owner,-25,-19,43);
      else textAt(row,'Value',attr.stat+' +'+gearValue(s,id)+(count>1?' ×'+count:''),0,-19,15,green);
      const moved=item.owner!=null && item.owner!==hero;
      const apply=()=>{ if(p.confirm({type:'equip',hero,slot,item:id===current?null:id})) dismiss(); };
      key(p,row,'Train','养成',105,23,81,44,improve,'mini.jade');
      key(p,row,'Wear'+id,id===current?'卸下':moved?'转移':current==null?'装配':'替换',105,-23,81,44,
        ()=>moved?transfer(p,parent,hero,id,apply):apply(),id===current?'mini.red':'mini.sun');
      pos+=108;
    }
  });
}
