import { Color, Label, Node, Rect, Sprite } from 'cc';
import { alignCaption, paper, plate } from '../arena/Controls';
import { heroes, names, petInfo, quality } from '../domain/Catalog';
import { icon } from './Artwork';
import { equippedItem, gearSlots, growthHints, improvement, petValue, stats } from '../domain/Growth';
import { abilityCards } from './Ability';
import { brown, crimson, dot, green, key, part, stars, title } from './Skin';
import { short, tap, textAt } from './Layout';
import type { Page } from './Layout';
import { gearIcon } from './GearArt';
import { equip } from './Forge';

interface Info {
  p: Page; id: number; root: Node; layer: Node; mode: number; cut:number;
  ability(big:boolean):void;
  show(tab:number):void;
  focus():void;
}

/** @param item 主操作标题。@returns 无。沿用 common.css 的 3.24rem 主按钮字号和底部留白，保持点击范围。 */
function primaryText(item:Label) {
  item.overflow=Label.Overflow.NONE;
  item.fontSize=3.24*9.75;
  item.lineHeight=item.fontSize+6;
  item.node.setPosition(0,.225*9.75-1);
  alignCaption(item);
}

/** @param ctx 当前角色和纸面。@returns 无。原始属性与装备加成使用战斗同一函数。 */
function overview({p,id,root,ability,show,cut}:Info) {
  const hero=p.s.roster[id], beast=p.s.pets[id], pet=id>6;
  if (pet) {
    const power = beast ? petValue(p.s,id) : petInfo(id)[3];
    const y=beast?233-cut:209-cut*2/3;
    alignCaption(title(root,'Power','威力',beast?-52:-38,y,beast?32:27));
    alignCaption(textAt(root,'Value',String(power),beast?39:34,y,beast?48:37,crimson),true);
    if (!beast) {
      p.art.pic(root,'trim.slate',0,253-cut,122,27);
      p.art.pic(root,'trim.lock',-29,253-cut,17);
      title(root,'Lock','未获得',12,253-cut,17,paper);
    }
    const deploy=key(p,root,'Tab2',!beast?'前往转盘':p.s.pet===id?'已出战':'设为出战',0,56,245,59,()=>{
      if (!beast) { p.navigate(2); return; }
      if (p.s.pet!==id && p.confirm({type:'deploy',slot:3,id})) { show(0); }
    });
    primaryText(deploy);
    if(beast&&p.s.pet===id) deploy.node.parent!.children[0].getComponent(Sprite)!.grayscale=true;
  } else if (!hero) {
    [heroes[id][4],heroes[id][5]].forEach((n,i)=>{
      const x=(i-.5)*161;
      plate(root,'Stat',157,38,279,new Color(243,218,184),7).setPosition(x,279);
      p.art.pic(root,i?'trim.heart':'nav.battle',x-57,279,31,31);
      title(root,'Attribute',i?'生命':'攻击',x-21,279,18);
      textAt(root,'Number',String(n),x+46,279,29,crimson);
    });
    key(p,root,'Summon','前往转盘',0,118,245,59,()=>p.navigate(2));
  } else {
    const stat=stats(p.s,id);
    [stat.atk,stat.hp].forEach((value,i)=>{
      const y=267.6-i*42.8-cut*2/3;
      plate(root,'AttributeRow',317,38,y,new Color(197,123,70,38),7);
      p.art.pic(root,i?'trim.heart':'nav.battle',-123.5,y,31,31);
      alignCaption(title(root,'Attribute',i?'生命':'攻击',-58,y-1,2.34*9.75));
      alignCaption(textAt(root,'Number',String(value),139-String(value).length*8.8,y-1,3.05*9.75,crimson),true);
    });

  }
  // 原版忍者页对属性和招式均分剩余高度，通灵兽页在威力和出战按钮之间等距摆放技能。
  const rem=9.75, width=(40-2*(pet?3.35:3.75))*rem;
  let center=pet?139-cut/3:203-cut/2;
  if (beast) {
    const paperHeight=376-cut;
    center=(paperHeight+(2.72+6.1-4.48-6.65-1.36-4.37)*rem)/2;
  } else if (hero) {
    const paperHeight=357.5-cut-6.704*rem;
    const cards=((width-.38*rem)/2-1.32*rem)*.42+1.8*rem;
    const free=paperHeight-(4.65+.82+2*3.92+.47+.38)*rem-cards;
    center=(6.704+.82)*rem+cards/2+free/3;
  }
  // 英雄纸面图标和文字共用半像素对齐，未契约的灵兽还要补上锁定标记的下沿。
  // 精确的 CSS 网格仍作为热区，视觉层对齐不改变按钮中心。
  const lift=hero?(Math.round(center)-center)/2:pet&&!beast?.5:0;
  abilityCards(p,root,id,center,ability,width,lift);
}

/** @param p 页面。@param root 纸页。@param x,y 中心。@param w 箭头宽度。@returns 无。
 * 沿用升级行的金色箭头，截取独立的帧引用，不改整张共享图集。
 */
function arrow(p:Page,root:Node,x:number,y:number,w:number) {
  const sprite=part(p,root,'costSheet',x,y,w,w*.76);
  const frame=sprite.spriteFrame!.clone(),r=frame.rect;
  frame.rect=new Rect(r.x+205,r.y+50,26,20);
  sprite.spriteFrame=frame;
  root.once(Node.EventType.NODE_DESTROYED,()=>frame.destroy());
}

/** @param ctx 当前角色。@returns 无。升级预览在独立对象上估算，确认时再按原报价扣费。 */
function growth({p,id,root,mode,show,focus,cut}:Info) {
  const {s}=p, pet=id>6, star=pet||mode===2;
  const q=improvement(s,id,star);
  const add=q.full?0:1;
  if (pet) {
    const rank=s.pets[id].rank;
    const next=petValue({...s,pets:{...s.pets,[id]:{...s.pets[id],rank:rank+add}}},id);
    const y=233-cut;
    alignCaption(title(root,'Rank','阶级',-53,y+2,30));
    alignCaption(title(root,'Power','技能威力',-99,y-41,25));
    plate(root,'Rule',325,1,y-21,new Color(190,149,87,119));
    [[rank,rank+add],[petValue(s,id),next]].forEach(([now,after],i)=>{
      const row=y-i*42,size=i?35:44;
      alignCaption(textAt(root,'From',String(now),q.full?63:1,row-i*2,size,crimson),true);
      if(q.full) return;
      arrow(p,root,i?55:41,row,i?26:36);
      alignCaption(textAt(root,'To',String(after),i?117:81,row-i*2,size,crimson),true);
    });
  } else {
    const hero=s.roster[id], old=stats(s,id);
    const next=stats({...s,roster:{...s.roster,[id]:{...hero,lv:hero.lv+(star?0:add),star:hero.star+(star?add:0)}}},id);
    const offset=cut*.8;
    if (!star&&!q.full) part(p,root,'costSheet',0,211-offset,388,290);
    else if(!q.full) {
      stars(p,root,hero.star,hero.star,-86,295-offset,Math.min(25.35,145/hero.star));
      stars(p,root,hero.star+add,hero.star+add,86,295-offset,Math.min(25.35,145/(hero.star+add)));
      arrow(p,root,0,295-offset,28);
      plate(root,'Rule',317,1,206-offset/2,new Color(170,115,70));
      plate(root,'Strip',119,20,206-offset/2,new Color(155,101,56),9);
      title(root,'Costs','进阶消耗',0,206-offset/2,17,paper);
    }
    [[hero.lv,hero.lv+add],[old.atk,next.atk],[old.hp,next.hp]].forEach(([now,after],i)=>{
      const y=295-i*30-offset-(star?1.5:0);
      if(q.full) {
        title(root,'Type',[star?'星级':'等级','攻击','生命'][i],-65,y,20);
        textAt(root,'Value',String(!i&&star?hero.star:now),91,y,23,brown);
        return;
      }
      if (star && !i) return;
      if (star) {
        plate(root,'AttributeRow',317,28.9,y,new Color(167,87,39,38),7);
        p.art.pic(root,i===1?'nav.battle':'trim.heart',-129,y,26,26);
        title(root,'Type',i===1?'攻击':'生命',-90,y,20);
        arrow(p,root,24,y,26);
        if(after>now) title(root,'Change','↑',139,y,23,green);
      }
      alignCaption(textAt(root,'From',String(now),-28.5,y-1,2.35*9.75,brown),true);
      alignCaption(textAt(root,'To',String(after),85.5,y-1,2.35*9.75,green),true);
    });
  }
  if(q.full) {
    title(root,'Full','已达最高'+(pet?'阶级':star?'星级':'等级'),0,pet?100:145,28,crimson);
    return;
  }
  const y=pet?128-cut/2:166-cut*.4-(star?1:0);
  [q.material,'铜钱'].forEach((name,i)=>{
    const x=i?57:pet?-108:-104, have=i?s.gold:q.have, cost=i?q.gold!:q.cost;
    if(pet) p.art.pic(root,'trim.paper',i?82:-82,y,160,54);
    // 原版消耗的是碎片，品级框和左下角拼图标记与背包一致。
    const size=4.8*9.75, cx=x-27.5;
    if (!i&&star) {
      part(p,root,'frame'+quality[id],cx,y,size,size);
      p.art.pic(root,icon(id),cx,y,size*.84,size*.84);
      p.art.pic(root,'art.stamp',cx-size*.335,y-size*.325,size*.37);
    } else part(p,root,i?'coin':'scroll',cx,y,size,size);
    const number=short(have);
    const width=number.length*9.8-(number.includes('.')?5:0);
    alignCaption(textAt(root,'Label',name,x+name.length*7,y+(pet?11:9),14,brown));
    alignCaption(textAt(root,'Have',number,x+width/2,y-(pet?9:10),17,have<cost?crimson:green),true);
    const need='/ '+short(cost);
    alignCaption(textAt(root,'Need',need,x+width+4+need.length*3.9,y-10,15,brown),true);
  });
  const button=key(p,root,'Grow','确认'+q.title,0,pet?56:105-cut*.2,245,59,()=>{
    if (q.missing) return p.toast(q.missing+'，可通过'+(q.material==='修行卷轴'||q.missing==='铜钱不足'?'战斗':'转盘')+'获取');
    if (p.confirm({type:'grow',id,star})) {
      show(mode);
      if (id!==0 && id!==8) focus();
      p.toast(names[id]+q.title+'成功');
    }
  });
  primaryText(button);
  if(!q.missing) dot(p,button.node.parent!,106,20);
}

/** @param ctx 角色详情。@returns 无。两个槽位按实例维护，状态变化刷新当前页。 */
function mounted({p,id,root,layer,show}:Info) {
  const values=stats(p.s,id),hints=growthHints(p.s);
  plate(root,'Rule',1,20,269,new Color(174,107,60));
  gearSlots.forEach(({type,stat},slot)=>{
    // 两个槽位平分标题和属性行之下的可用纸面。点击范围以外框为准，包含铭牌。
    const rem=9.75, w=(40-2*1.55-1.14)*rem/2;
    const h=(31.26-4.33-1.46-4-3.4-2*.38)*rem;
    const x=(slot-.5)*(w+1.14*rem), y=(6.704+1.46)*rem+h/2;
    const center=(slot-.5)*163;
    p.art.pic(root,slot?'trim.heart':'nav.battle',center-53,269,31,31);
    title(root,'Attr',stat,center-11,269,19.5);
    textAt(root,'Point',String(slot?values.hp:values.atk),center+42,269,30,crimson);
    const item=equippedItem(p.s,id,slot);
    const btn=tap(root,'Slot'+slot,x,y,w,h,()=>equip(p,layer,id,slot,()=>show(3)));
    p.art.pic(btn,'mount.paper',0,0,174,169);
    if (item!=null) gearIcon(p,btn,item,0,11,140);
    else p.art.pic(btn,'mount.plus',0,10,61);
    p.art.pic(btn,'mount.name',0,-67.5,item==null?139:152,31);
    title(btn,'Item',item==null?type:names[p.s.equips[item].kind],0,-67.5,19,paper);
    if(item==null?hints.fillable[slot].has(id):hints.gear.has(item)) dot(p,btn,73,73);
  });
}

/** @param ctx 角色和选中的页签。@returns 无。坐标原点在安全区底边，保留底栏和上层立绘重叠。 */
export function dossier(ctx: Info) {
  const {p,id,root,mode,show,cut}=ctx;
  const pet=id>6, owned=!!(p.s.roster[id]||p.s.pets[id]);
  const hints=growthHints(p.s);
  // 紧凑纸面的上下边界在原版分别取整，整张图直接缩放时会多出一行。仅修正裁切的像素余量。
  const inset=p.width*35>(p.top-p.bottom)*18?.5:0;
  if (pet) {
    // 还原透明边界的半像素余量，让控件以原始栅格显示，热区由下方 CSS 公式单独布局。
    part(p,root,'petPaper',.5,188.5-cut/2,389,373-cut-2*inset);
    part(p,root,mode?'evolveTabs':'petTabs',0,300-cut-inset);
    if (hints.pets.has(id)) dot(p,root,152,320-cut);
  } else {
    if(mode===3) part(p,root,'mountPaper',0,168);
    else part(p,root,'heroPaper',0,161.5-cut/2+2*inset,390,389-cut-inset);
    if (!owned) {
      part(p,root,'unowned',0,33);
      overview(ctx);
      return;
    }
    part(p,root,['heroTabs','levelTabs','starTabs','gearTabs'][mode],0,mode===3?18:18.5);
    [false,hints.level.has(id),hints.star.has(id),hints.owners.has(id)||hints.fillable.some(items=>items.has(id))]
      .forEach((ready,i)=>{ if(ready) dot(p,root,(i-1.5)*92+34,55); });
  }
  const rem=9.75;
  const tabWidth=(pet?(40-2*3.35)/2:9.1)*rem;
  const tabY=pet?376-cut-(4.48+6.65/2)*rem:(6.704-6.65/2)*rem;
  for(let i=0;i<(pet?2:4);i++) tap(root,'Tab'+i,(i-(pet?.5:1.5))*(tabWidth+(pet?0:.28*rem)),tabY,tabWidth,6.2*rem,()=>{
    if(!owned && i) return;
    show(i);
  });
  if (!mode) overview(ctx);
  else if (mode===3) mounted(ctx);
  else growth(ctx);
}
