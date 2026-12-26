import { Color, Node, Sprite, view } from 'cc';
import { gold, node, paper, plate } from '../arena/Controls';
import { gear, names, quality } from '../domain/Catalog';
import { gearSlots, gearStarUp, gearUpgrade, gearValue, growthHints, slotCandidates } from '../domain/Growth';
import { icon } from './Artwork';
import { short, tap, textAt } from './Layout';
import type { Page } from './Layout';
import { brown, crimson, dot, face, green, key, part, pickerActionHeight, scroll, sheet, stars, title } from './Skin';
import { gearIcon, stacks } from './GearArt';

/** @param p 页面。@param root 容器。@param id 实例。@param y 中点。@param owner 是否展示穿戴者。@returns 无，保持实例等级、穿戴者和属性关联。 */
function showcase(p:Page,root:Node,id:number,y:number,owner=true,full=false) {
  const g=p.s.equips[id];
  const moved=root.parent?.parent?.name==='Transfer';
  const w=moved?220:183, h=moved?114:owner?full?130:138:144;
  const burst=moved?'trim.rays':'v10.gearburst';
  const frame=p.art.get(burst).rect;
  p.art.pic(root,burst,0,y,h*frame.width/frame.height,h);
  // HTML 中忍具主体按 contain 居中，扇面和披风不拉伸。
  const art=p.art.get(icon(g.kind)).rect;
  const scale=Math.min(w/art.width,h/art.height);
  p.art.pic(root,icon(g.kind),0,y+(moved?6:0),art.width*scale,art.height*scale);
  const count=textAt(root,'Rank','+'+g.lv,(moved?74:80)-(g.lv>9?9:0),y+h/2-19,29,gold);
  count.enableOutline=true; count.outlineWidth=2; count.outlineColor=brown;
  if (owner && g.owner!=null) face(p,root,g.owner,-107,y-34,66);
}

/** @param p 页面。@param root 正文。@param id 装备。@param y 中心。@param full 已达上限。@returns 无。 */
function stat(p:Page,root:Node,id:number,y:number,full:boolean) {
  const g=p.s.equips[id];
  const attr=gear[g.kind-12][1]==='武器'?'攻击':'生命';
  const row=node(root,'Stat',0,y);
  if (!full) p.art.pic(row,'trim.statRow',0,0,305,32);
  p.art.pic(row,attr==='生命'?'trim.heart':'nav.battle',full?-75:-112,0,24,24);
  title(row,'Label',attr,full?-23:-64,0,full?25:18);
  if (full) textAt(row,'Value','+'+gearValue(p.s,id),53,0,29,green);
  else {
    textAt(row,'Value',String(gearValue(p.s,id)),26,0,25,brown);
    p.art.pic(row,'trim.gain',68,0,24,24);
    textAt(row,'New',String(gearValue(p.s,id,1)),110,0,24,green);
  }
}

/** @param p 当前页面。@param root 费用或材料行。@param h 行高。@returns 无，九宫格只拉伸中间纸面。 */
function inset(p:Page,root:Node,h:number) {
  const tile=p.art.pic(root,'trim.inset',0,0,305,h);
  const frame=tile.spriteFrame!.clone();
  const edge=Math.min(16,Math.floor(Math.min(frame.rect.width,frame.rect.height)/3));
  frame.insetLeft=frame.insetRight=frame.insetTop=frame.insetBottom=edge;
  tile.spriteFrame=frame; tile.type=Sprite.Type.SLICED;
  root.on(Node.EventType.NODE_DESTROYED,()=>frame.destroy());
}

/** @param root 费用栏。@param key 资源名称。@param have 当前库存。@param cost 消耗。@param y 纵坐标。
 * @returns 无，按 HTML 右对齐库存和所需数量，只有前者随着可用性变色。 */
function quantity(root:Node,key:string,have:number,cost:number,y:number) {
  const need='/ '+short(cost);
  const w=need.length*10;
  textAt(root,key+'Need',need,139-w/2,y,18,brown);
  const value=short(have);
  textAt(root,key,value,134-w-6*value.length,y,21,have>=cost?green:crimson);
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
    const btn=tap(body,i?'Star':'Level',(i-.5)*(15.2+.36)*9.75,cy-428.5+(56.15/2-9.26-5.42/2)*9.75,15.2*9.75,5.42*9.75,()=>change(!!i));
    p.art.pic(btn,!!i===star?'trim.tabGold':'trim.tabSilver',0,0,148,50);
    if (i) p.art.pic(btn,'symbol.star',-26,1,28,28);
    else part(p,btn,'stone',-26,1,28,28);
    title(btn,'Title',i?'升星':'强化',17,1,23);
    if (!(i?gearStarUp(s,id):gearUpgrade(s,id)).missing) dot(p,btn,62,16);
  }
  const lift=q.full?8:0;
  showcase(p,body,id,cy-369+lift/2,true,q.full);
  p.art.pic(body,'trim.inkName',0,cy-458+lift,238,38);
  title(body,'Name',names[g.kind],0,cy-458+lift,25,paper);
  stars(p,body,g.star,5,0,cy-493+lift,29);
  stat(p,body,id,cy-524+lift/2,q.full);
  const cost=node(body,'Cost',0,cy-577);
  inset(p,cost,72);
  if (q.full) {
    title(cost,'Limit',star?'升星上限 5 星':'强化上限 +12',0,0,23,green);
    p.art.pic(cost,'trim.laurel',-95,0,30,50);
    p.art.pic(cost,'trim.laurel',95,0,30,50).node.setScale(-1,1,1);
  } else {
    const y=star?0:17;
    if (star) {
      part(p,cost,'frame'+quality[g.kind],-112,0,52,52);
      p.art.pic(cost,icon(g.kind),-112,0,43,43);
    } else part(p,cost,'stone',-123,y,30);
    title(cost,'Resource',q.material,star?-26:-74,y,18);
    quantity(cost,'Count',q.have,q.cost,y);
    if (!star) {
      plate(cost,'Divider',277,1,0,new Color(171,124,78,136));
      part(p,cost,'coin',-123,-17,30);
      title(cost,'Gold','铜钱',-83,-17,18);
      quantity(cost,'Balance',s.gold,q.gold!,-17);
    }
  }
  const buy=(material?:number)=>{
    if (!p.confirm({type:'grow',id,star,material})) return;
    replacing=true; dismiss(); train(p,root,id,done,star,true);
    p.toast(star?'升星成功 '+(g.star+1)+' 星':'强化成功 +'+(g.lv+1));
  };
  const btn=key(p,body,'Upgrade',q.full?q.missing:star?'升至 '+(g.star+1)+' 星':'强化至 +'+(g.lv+1),0,cy-644,245,58,()=>{
    if (q.full) return;
    if (q.missing) return p.toast(q.missing+(star?'，转盘可获得':'，通关可获得'));
    if (star) copies(p,root,id,q.candidates!,buy); else buy();
  });
  btn.fontSize=29;
  if (q.full) btn.node.parent!.children[0].getComponent(Sprite)!.grayscale=true;
}

/** @param p 页面。@param parent 弹层父节点。@param id 目标。@param keys 同名闲置实例。@param buy 选定后提交。 */
function copies(p:Page,parent:Node,id:number,keys:number[],buy:(k:number)=>void) {
  const g=p.s.equips[id], rows=stacks(p,keys);
  const {body,dismiss,cy}=sheet(p,parent,'Copies','confirm');
  const preview=node(body,'Preview',0,0);
  const art=node(body,'Art',0,0);
  showcase(p,art,id,0,false);
  for (const x of [-76,76]) p.art.pic(preview,'trim.inkShort',x,cy-409,152,33);
  title(preview,'Compare',names[g.kind],-76,cy-409,21,paper);
  textAt(preview,'From',g.star+' 星',38,cy-409,21,paper);
  p.art.pic(preview,'trim.gain',77,cy-410,20,15);
  textAt(preview,'To',(g.star+1)+' 星',113,cy-409,21,new Color(170,250,60));
  stat(p,preview,id,cy-446,false);
  p.art.pic(preview,'trim.materialBar',0,cy-480,259,28);
  title(preview,'Choose','消耗一件同名忍具',0,cy-480,19,paper);
  let selected=rows[0].id;
  const height=Math.min(rows.length*61-4,118);
  const {content}=scroll(body,'Choices',0,cy-616+height/2,305,height,rows.length*61-4);
  const warning=title(body,'Warning','已培养，消耗后不返还投入',0,cy-606,16,crimson);
  const options=rows.map(({id:k,count},i)=>{
    const item=p.s.equips[k];
    const row=tap(content,'Gear'+k,0,-28.5-i*61,305,57,()=>select(k));
    const highlight=p.art.pic(row,'trim.choice',0,0,305,57);
    inset(p,row,57);
    part(p,row,'frame'+quality[g.kind],-117,0,48,48);
    p.art.pic(row,icon(g.kind),-117,0,40,40);
    const level=textAt(row,'Level','+'+item.lv,-98,18,13,gold);
    level.enableOutline=true; level.outlineColor=brown; level.outlineWidth=1;
    title(row,'Unit',names[g.kind],-21,9,16);
    stars(p,row,item.star,5,-21,-10,18);
    textAt(row,'Qty','×'+count,75,0,19,brown);
    const tick=p.art.pic(row,'trim.empty',124,0,35,34);
    return {k,highlight,tick};
  });
  // 再次选中已培养副本时保留勾选与滑动位置，并在确认按钮上方留出损失提示。
  function select(id:number) {
    selected=id;
    const item=p.s.equips[id];
    warning.node.active=item.lv>1 || item.star>1;
    const dy=warning.node.active?23:0;
    content.parent!.setPosition(0,cy-616+height/2+dy);
    preview.setPosition(0,dy+height-118);
    art.setPosition(0,cy-317+(dy+height-118)/2);
    const ratio=Math.min(1,(144+118-height-dy)/144);
    art.setScale(ratio,ratio,1);
    for (const option of options) {
      option.highlight.node.active=option.k===id;
      option.tick.spriteFrame=p.art.get(option.k===id?'trim.picked':'trim.empty');
    }
  }
  select(selected);
  twinKeys(body,3.12,428.5-cy+(56.15/2-3.05-2.7)*9.75,dismiss,()=>{ dismiss(); buy(selected); });
}

/** @param body 纸面。@param side 左右留白的 rem 值。@param down 按钮中线距纸面中心向下的距离。
 * @param cancel 返回上一层。@param accept 确认操作。@returns 无。按原版 1 与 1.32 的伸缩比平分扣除间距后的宽度。 */
function twinKeys(body:Node,side:number,down:number,cancel:()=>void,accept:()=>void) {
  const rem=9.75, gap=.45*rem;
  const left=((37.48-2*side)*rem-gap)/2.32, right=left*1.32;
  tap(body,'Cancel',-(right+gap)/2,-down,left,5.4*rem,cancel);
  tap(body,'Accept',(left+gap)/2,-down,right,5.4*rem,accept);
}

/** @param p 当前页面。@param parent 详情层。@param hero 接收者。@param id 独立实例。
 * @param current 当前槽位的装备，空槽为 undefined。@param apply 二次确认后转移。@returns 无。 */
function transfer(p:Page,parent:Node,hero:number,id:number,current:number|undefined,apply:()=>void) {
  const {body,dismiss,cy}=sheet(p,parent,'Transfer','transfer');
  const g=p.s.equips[id];
  showcase(p,body,id,cy-315.53,false);
  stars(p,body,g.star,5,0,cy-392,16);
  p.art.pic(body,'trim.gearName',0,cy-432,240,40);
  title(body,'Name',names[g.kind],0,cy-432,26,paper);
  // 原版 ownerSwap 把 9.15rem 头像和 5.35rem 箭头以 2.79rem 间隔居中。
  // 普通品质的裁片右下保留了多余透明像素，按实际边框位置还原中心。
  const side=9.15*9.75, dx=(2.79+(9.15+5.35)/2)*9.75, y=cy-508.68;
  for (const [who,x] of [[g.owner!,-dx],[hero,dx]]) {
    const portrait=node(body,'Face',x,y);
    const grade=quality[who], rim=side*1.02;
    p.art.pic(portrait,icon(who),0,0,side*.91,side*.91);
    if (grade===0) part(p,portrait,'rim0',1.64,-1.72,rim*147/140,rim*139/134);
    else part(p,portrait,'rim'+grade,0,0,rim,rim);
  }
  p.art.pic(body,'trim.transfer',0,y,52.16);
  p.art.pic(body,'trim.wash',0,cy-585,287,39);
  const info=current==null?'确认后将从原装备者身上卸下':'原'+gear[g.kind-12][1]+'将放回背包';
  textAt(body,'Warning',info,0,cy-584.63,17.65,brown);
  // 纸签在窄屏上的缩放会把文字基线落在两个像素之间。仅将标题和提示移至设备像素网格。
  const scale=view.getScaleY();
  if (scale>0 && scale<1) for (const name of ['Rank','Name','Warning']) {
    const item=body.getChildByName(name)!;
    const y=item.worldPosition.y*scale;
    item.setPosition(item.position.x,item.position.y+(Math.round(y)-y)/scale);
  }
  twinKeys(body,4,428.5-cy+(56.22/2-3.48-2.7)*9.75,dismiss,()=>{ dismiss(); apply(); });
}

/** @param p 当前页面。@param parent 详情层。@param hero 接收者。@param slot 装备槽。@param refresh 返回详情时重画。
 * @returns 无。用滚动区展示装备中与闲置两组，保持穿戴者和备选对象分离。
 */
export function equip(p: Page, parent: Node, hero: number, slot: number, refresh: () => void):void {
  const { s }=p;
  const { body,dismiss,cy }=sheet(p,parent,'Equip','picker',refresh);
  const { current,equipped,idle }=slotCandidates(s,hero,slot);
  const attr=gearSlots[slot];
  // 原版候选行上下两个动作各自至少为 44 CSS 像素，整张纸按三行增加高度。
  const action=pickerActionHeight(), extra=(action-4.55*9.75)*6;
  const rowHeight=2*action+1.54*9.75, stride=rowHeight+.64*9.75;
  const buttonY=(action+.18*9.75)/2, summaryY=cy-266.5+extra/2;
  title(body,'Heading','选择'+attr.type,0,cy-202+extra/2,38,paper);
  const currentValue=current==null?0:gearValue(s,current);
  const shift=(2-String(currentValue).length)*8.5;
  p.art.pic(body,'trim.wash',33,summaryY,247,47);
  face(p,body,hero,-100.5+shift,summaryY,63);
  p.art.pic(body,slot?'trim.heart':'nav.battle',-43.5+shift,summaryY,27,27);
  textAt(body,'Stat','当前'+attr.stat,22+shift,summaryY-1,22.5,brown);
  textAt(body,'Value','+'+currentValue,106,summaryY-1,29,slot?green:crimson);
  const hints=growthHints(s);
  const groups=[stacks(p,equipped),stacks(p,idle)];
  const length=groups.reduce((n,g)=>g.length?n+32.6+g.length*stride:n,0)-.64*9.75;
  const { content }=scroll(body,'Items',0,cy-494,313,390+extra,length);
  if (!equipped.length&&!idle.length) title(content,'Empty','暂无'+attr.type+'，可通过转盘获得',0,-49,17);
  let pos=.5;
  groups.forEach((group,i)=>{
    if (!group.length) return;
    p.art.pic(content,'trim.slate',-93,-pos-15,128,29);
    title(content,'Heading',i?'闲置':'装备中',-93,-pos-15,16,paper);
    plate(content,'Divider',170,1,-pos-15,new Color(171,124,78,153)).setPosition(55,-pos-15);
    pos+=pos>1?31.6:32.6;
    for (const {id,count} of group) {
      const item=s.equips[id];
      const row=node(content,'Row'+id,0,-pos-rowHeight/2);
      p.art.pic(row,'trim.paper',0,0,313,rowHeight);
      const improve=()=>train(p,parent,id,()=>{ dismiss(); equip(p,parent,hero,slot,refresh); });
      gearIcon(p,row,id,-105,0,86);
      tap(row,'Preview',-105,0,85,88,improve);
      textAt(row,'Name',names[item.kind],-55+names[item.kind].length*9.5,item.owner!=null?buttonY:15,19,brown);
      if (item.owner!=null) face(p,row,item.owner,-33,3-buttonY,44);
      else {
        const value=gearValue(s,id), delta=value-currentValue;
        p.art.pic(row,slot?'trim.heart':'nav.battle',-43,-15,24,24);
        textAt(row,'Value','+'+value,-12,-15,17,brown);
        if (current!=null && delta) textAt(row,'Delta',(delta>0?'↑':'↓')+Math.abs(delta),25,-15,17,delta>0?green:crimson);
        if (count>1) textAt(row,'Qty','×'+count,-76,-31,14,paper);
      }
      const moved=item.owner!=null && item.owner!==hero;
      const apply=()=>{ if(p.confirm({type:'equip',hero,slot,item:id===current?null:id})) dismiss(); };
      const level=key(p,row,'Train','养成',102.5,buttonY,85,action,improve,'mini.jade');
      if (hints.gear.has(id)) dot(p,level.node.parent!,34,16);
      const wear=key(p,row,'Wear'+id,id===current?'卸下':moved?'转移':current==null?'装配':'替换',102.5,-buttonY,85,action,
        ()=>moved?transfer(p,parent,hero,id,current,apply):apply(),id===current?'mini.red':'mini.sun');
      if (item.owner==null && hints.fillable[slot].has(hero)) dot(p,wear.node.parent!,34,16);
      level.fontSize=wear.fontSize=19.5;
      pos+=stride;
    }
  });
}
