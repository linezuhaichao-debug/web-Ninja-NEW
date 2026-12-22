import { Color, Node } from 'cc';
import { paper, plate } from '../arena/Controls';
import { heroes, names, petInfo } from '../domain/Catalog';
import { equippedItem, gearSlots, growthHints, improvement, petValue, stats } from '../domain/Growth';
import { finisher, slotSkill } from '../domain/battle/Reels';
import { skill } from './Artwork';
import { brown, crimson, dot, face, green, key, part, stars, title } from './Skin';
import { short, tap, textAt } from './Layout';
import type { Page } from './Layout';
import { gearIcon } from './GearArt';
import { equip } from './Forge';

interface Info {
  p: Page; id: number; root: Node; layer: Node; mode: number;
  ability(big:boolean):void;
  show(tab:number):void;
}

/** @param ctx 当前角色和纸面。@returns 无。原始属性与装备加成使用战斗同一函数。 */
function overview({p,id,root,ability,show}:Info) {
  const hero=p.s.roster[id], beast=p.s.pets[id], pet=id>6;
  if (pet) {
    const power = beast ? petValue(p.s,id) : petInfo(id)[3];
    title(root,'Power','威力',-56,beast?233:211,24);
    textAt(root,'Value',String(power),34,beast?233:211,34,crimson);
    if (!beast) title(root,'Lock','🔒 未获得',0,248,17);
    key(p,root,'Tab2',!beast?'前往转盘':p.s.pet===id?'出战中':'设为出战',0,57,245,59,()=>{
      if (!beast) { p.navigate(2); return; }
      if (p.s.pet!==id && p.confirm({type:'deploy',slot:3,id})) { show(0); p.toast(names[id]+'已出战'); }
    });
  } else {
    const stat=hero?stats(p.s,id):{atk:heroes[id][4],hp:heroes[id][5]};
    [stat.atk,stat.hp].forEach((value,i)=>{
      const y=267-i*41;
      p.art.pic(root,i?'trim.heart':'nav.battle',-125,y,31,31);
      title(root,'Attribute',i?'生命':'攻击',-62,y,24);
      textAt(root,'Number',String(value),103,y,29,crimson);
    });
    plate(root,'Rule',300,1,247,new Color(179,125,75));
  }
  [false,true].forEach((big,i)=>{
    const cell=tap(root,big?'Awaken':'Skill',(i-0.5)*162,pet?148:138,157,80,()=>ability(big));
    part(p,cell,'skillPlate',0,0,156,78);
    p.art.pic(cell,skill(id,big),-39,0,62,62);
    p.art.pic(cell,'detail.skillFrame',-39,0,63,63);
    const brush=p.art.pic(cell,'detail.skillBrush',34,12,76,24);
    if (big) brush.color=new Color(244,110,119);
    title(cell,'Kind',big?'觉醒技':'技能',34,12,15,paper);
    title(cell,'Title',big?finisher(id):slotSkill(id),34,-13,17,brown,79);
  });
}

/** @param ctx 当前角色。@returns 无。升级预览在独立对象上估算，确认时再按原报价扣费。 */
function growth({p,id,root,mode,show}:Info) {
  const {s}=p, pet=id>6, star=pet||mode===2;
  const q=improvement(s,id,star);
  const add=q.full?0:1;
  if (pet) {
    const rank=s.pets[id].rank;
    const next=petValue({...s,pets:{...s.pets,[id]:{...s.pets[id],rank:rank+add}}},id);
    title(root,'Rank','阶级  '+rank+'  ➜  '+(rank+add),0,232,28,crimson);
    title(root,'Power','技能威力  '+petValue(s,id)+'  ➜  '+next,0,191,23,crimson);
  } else {
    const hero=s.roster[id], old=stats(s,id);
    const next=stats({...s,roster:{...s.roster,[id]:{...hero,lv:hero.lv+(star?0:add),star:hero.star+(star?add:0)}}},id);
    if (!star) part(p,root,'costSheet',0,211);
    else {
      stars(p,root,hero.star,hero.star,-79,296,Math.min(24,133/hero.star));
      stars(p,root,hero.star+add,hero.star+add,82,296,Math.min(24,133/(hero.star+add)));
      title(root,'Arrow','➜',0,296,22,crimson);
      title(root,'Costs','进阶消耗',0,207,16);
    }
    [[hero.lv,hero.lv+add],[old.atk,next.atk],[old.hp,next.hp]].forEach(([now,after],i)=>{
      const y=295-i*30;
      if (star && !i) return;
      if (star) {
        p.art.pic(root,i===1?'nav.battle':'trim.heart',-131,y,23,23);
        title(root,'Type',i===1?'攻击':'生命',-94,y,18);
        title(root,'Change','➜',23,y,18,crimson);
      }
      textAt(root,'From',String(now),-28,y,19,brown);
      textAt(root,'To',String(after),85,y,19,green);
    });
  }
  const y=pet?133:166;
  if (!q.full) {
    if (star) face(p,root,id,-129,y,47);
    else part(p,root,'scroll',-129,y,47);
    part(p,root,'coin',33,y,47);
    [q.material,'铜钱'].forEach((name,i)=>{
      const x=-59+158*i, have=i?s.gold:q.have, cost=i?q.gold!:q.cost;
      title(root,'Label',name,x,y+10,14,brown,94);
      textAt(root,'Sum',short(have)+' / '+short(cost),x,y-10,14,have<cost?crimson:green);
    });
  } else title(root,'Full','已满级',0,y,18,green);
  key(p,root,'Grow',q.full?'已满级':'确认'+q.title,0,pet?57:105,245,59,()=>{
    if (q.missing) return p.toast(q.missing);
    if (p.confirm({type:'grow',id,star})) { show(mode); p.toast(q.title+'成功'); }
  });
}

/** @param ctx 角色详情。@returns 无。两个槽位按实例维护，状态变化刷新当前页。 */
function mounted({p,id,root,layer,show}:Info) {
  const values=stats(p.s,id);
  gearSlots.forEach(({type,stat},slot)=>{
    const x=(slot-0.5)*178;
    p.art.pic(root,slot?'trim.heart':'nav.battle',x-59,269,33,32);
    title(root,'Attr',stat,x-15,269,21);
    textAt(root,'Point',String(slot?values.hp:values.atk),x+41,269,21,crimson);
    const item=equippedItem(p.s,id,slot);
    const btn=tap(root,'Slot'+slot,x,163,172,169,()=>equip(p,layer,id,slot,()=>show(3)));
    p.art.pic(btn,'mount.paper',0,0,172,169);
    if (item!=null) gearIcon(p,btn,item,0,16,117);
    else p.art.pic(btn,'mount.plus',0,9,68);
    p.art.pic(btn,'mount.name',0,-61,145,36);
    title(btn,'Item',item==null?type:names[p.s.equips[item].kind],0,-61,18,paper);
  });
}

/** @param ctx 角色和选中的页签。@returns 无。坐标原点在安全区底边，保留底栏和上层立绘重叠。 */
export function dossier(ctx: Info) {
  const {p,id,root,mode,show}=ctx;
  const pet=id>6, owned=!!(p.s.roster[id]||p.s.pets[id]);
  const hints=growthHints(p.s);
  if (pet) {
    part(p,root,'petPaper',0,188);
    part(p,root,mode?'evolveTabs':'petTabs',0,300);
    if (hints.pets.has(id)) dot(p,root,149,323);
  } else {
    part(p,root,mode===3?'mountPaper':'heroPaper',0,mode===3?168:161);
    part(p,root,['heroTabs','levelTabs','starTabs','gearTabs'][mode],0,18);
    [false,hints.level.has(id),hints.star.has(id),hints.owners.has(id)||hints.fillable.some(items=>items.has(id))]
      .forEach((ready,i)=>{ if(ready) dot(p,root,(i-1.5)*92+34,55); });
  }
  for(let i=0;i<(pet?2:4);i++) tap(root,'Tab'+i,pet?(i-0.5)*162:(i-1.5)*92,pet?300:33,pet?162:89,58,()=>{
    if(!owned && i) return p.toast('请先通过召集获得角色');
    show(i);
  });
  if (!mode) overview(ctx);
  else if (mode===3) mounted(ctx);
  else growth(ctx);
}
