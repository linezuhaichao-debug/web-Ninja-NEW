import { Color, Label, Node, UITransform } from 'cc';
import { ink, node, paper, plate } from '../arena/Controls';
import { names, stages } from '../domain/Catalog';
import { laneNames, scrollBook } from '../domain/battle/BattleConfig';
import type { Fight } from '../domain/battle/Model';
import { roundPortrait } from './BattleCues';
import { finisher, slotSkill } from '../domain/battle/Reels';
import { seal, skill } from '../views/Artwork';
import { abilityEffect, inspectAbility } from '../views/Ability';
import type { Page } from '../views/Layout';
import { tap, textAt } from '../views/Layout';
import { brown, crimson, part, scroll, sheet, title, veil } from '../views/Skin';

/** @param p 页面。@param body 纸面。@param f 当前对局。@param mask 技能弹窗挂点。
 * @returns 暂停名单的可滚动视口。摘要可独立展开，点击技能不触发折叠。
 */
function lineup(p:Page, body:Node, f:Fight, mask:Node) {
  const {content,view}=scroll(body,'Lineup',0,-50,330,363,363);
  const rows:{row:Node;details:Node;size:number;arrow:Node}[]=[];
  const arrange=()=>{
    let offset=0;
    for(const {row,details,size,arrow} of rows) {
      row.setPosition(0,-43-offset);
      arrow.angle=details.active?180:0;
      offset+=89+(details.active?size:0);
    }
    const h=Math.max(363,offset);
    const box=content.getComponent(UITransform)!;
    box.height=h;
    view.elastic=h>363;
    view.stopAutoScroll();
    content.setPosition(0,Math.max(181.5,Math.min(h-181.5,content.position.y)));
  };
  for(let i=0;i<4;i++) {
    const pet=i===3, u=f.units[i];
    const id=pet?f.pet:u.id;
    const row=node(content,'Member'+i);
    part(p,row,'row',0,0,326,86);
    const details=node(row,'Details');
    const position=pet?'通灵兽':laneNames[u.lane];
    const level=pet?p.s.pets[id].rank+' 阶':'Lv.'+p.s.roster[id].lv+' · '+p.s.roster[id].star+' 星';
    const stat=pet?'威力 '+f.value:'攻击 '+u.atk;
    const lines=[position+'　'+level+'　'+stat,slotSkill(id)+'　'+abilityEffect(id,false),
      '觉醒技 · '+finisher(id)+'　'+abilityEffect(id,true)];
    const size=lines.reduce((n,line)=>n+Math.ceil(line.length/19)*21,15);
    part(p,details,'row',0,-40-size/2,326,size+5);
    const desc=textAt(details,'Description',lines.join('\n'),0,-40-size/2,15,brown,294);
    desc.horizontalAlign=Label.HorizontalAlign.LEFT;
    details.active=false;
    tap(row,'Summary',-68,0,172,82,()=>{details.active=!details.active;arrange();});
    const face=roundPortrait(p,row,-119,0,60);
    face.grayscale=!pet&&!u.hp;
    title(row,'Name',names[id],-40,16,21);
    const arrow=part(p,row,'cursor',-40+names[id].length*10.5+10,16,13,12).node;
    rows.push({row,details,size,arrow});
    if (!pet) {
      const bar=plate(row,'Hp',100,12,-3,ink,5);
      bar.setPosition(-32,-3);
      const width=96*u.hp/u.max;
      if (width>0) plate(bar,'Fill',width,8,0,new Color(30,194,123),3).setPosition((width-96)/2,0);
      title(row,'Stat',(u.hp||'倒下')+' / '+u.max,-32,-22,15);
    } else title(row,'Stat',stat,-32,-13,17,crimson);

    for (const big of [false,true]) {
      const b=tap(row,big?'Special':'Basic',big?123:56,0,62,78,()=>inspectAbility(p,mask,id,big));
      p.art.pic(b,skill(id,big),0,10,51,51);
      p.art.pic(b,'detail.skillFrame',0,10,54,54);
      part(p,b,big?'skillTag1':'skillTag0',0,-28,61,19);
    }
  }
  arrange();
  return view.node;
}

/** @param p 当前页面。@param parent 遮罩挂点。@param name 路径。@param f 当前战斗。@param resume 恢复先前画面。
 * @returns 本局秘卷对话框，可以从战场和选择页分别打开。
 */
export function learned(p:Page,parent:Node,name:string,f:Fight,resume:()=>void) {
  const empty=!f.scrolls.length;
  const {body,mask,dismiss}=sheet(p,parent,name,empty?'empty':'scrolls',resume,false,empty?428.5-(p.bottom+299.5-(p.top+p.bottom)/2):undefined);
  if (!empty) p.art.pic(body,'guide.stagePlate',0,192,201,32);
  if (!empty) title(body,'Count','已习得 '+f.scrolls.length+' 卷',0,192,17,paper);
  f.scrolls.forEach((k,i)=>{
    const row=node(body,'Owned'+i,0,118-100*i);
    part(p,row,'row',0,0,326,94);
    p.art.pic(row,seal(k),-109,0,86,86);
    title(row,'Name',scrollBook[k][1],16,19,21);
    textAt(row,'Description',scrollBook[k][2],33,-15,14,brown,181);
  });
  tap(body,'Resume',0,empty?-213:-269,248,58,dismiss);
  return mask;
}

/** @param p 画布。@param f 对局。@param rules 是否显示说明。@param resume 继续战斗。@param leave 撤退。
 * @returns 在同一遮罩中切换说明和阵容，不触发计时器。
 */
export function pause(p:Page, f:Fight,rules:boolean,resume:()=>void,leave:()=>void) {
  const {body,mask,dismiss}=sheet(p,p.root,'Pause',rules?'rules':'paused',resume,false);
  const board=body.children[0];
  p.art.pic(body,'guide.stagePlate',0,192,201,32);
  title(body,'Wave',stages[f.index].name+'  ·  第'+(f.transition?.wave??f.wave)+'/5波',0,192,17,paper);
  const team=lineup(p,body,f,mask);
  const {content,view}=scroll(body,'Guide',0,-51,328,372,1196);
  part(p,content,'rulesList',0,-598);
  const toggle=(show:boolean)=>{
    view.node.active=show;
    team.active=!show;
    other.active=show;
    squad.active=!show;
  };
  const other=rules?board:part(p,body,'rules',0,0).node;
  const squad=rules?part(p,body,'paused',0,0).node:board;
  other.setSiblingIndex(0); squad.setSiblingIndex(0);
  toggle(rules);
  tap(body,'Info2',-77,156,157,44,()=>toggle(false));
  tap(body,'Info3',77,156,157,44,()=>toggle(true));
  tap(body,'Retreat',-87,-269,143,51,leave);
  tap(body,'Resume',72,-269,171,51,dismiss);
  return mask;
}

/** @param p 页面。@param f 对局。@param learn 交由会话验证选择并解除冻结。@returns 选卷面板。 */
export function draft(p:Page,f:Fight,learn:(k:string)=>void) {
  const mask=plate(p.root,'Draft',p.width+20,p.height+20,0,veil);
  mask.on(Node.EventType.TOUCH_START,()=>{});
  const cy=p.bottom+299.5;
  part(p,mask,f.wave===4?'forbidden':'draft',0,cy);
  f.options.forEach((k,i)=>{
    const card=node(mask,'Pick'+i,0,cy+94-114*i);
    part(p,card,'row',0,0);
    p.art.pic(card,seal(k),-110,0,94,94);
    const [,name,description]=scrollBook[k];
    p.art.pic(card,'art.label',0,23,115,32);
    title(card,'Name',name,0,23,19);
    textAt(card,'Description',description,33,-16,15,brown,183);
    tap(card,'Learn',0,0,336,109,()=>learn(k));
  });
  const owned=f.scrolls.map(k=>scrollBook[k][1]).join(' · ')||'暂无';
  const button=tap(mask,'Owned',0,cy-236,289,51,()=>learned(p,mask,'Scrolls',f,()=>{}));
  part(p,button,'owned',0,0);
  title(button,'Caption','已习得　'+owned,0,1,16,paper,251);
  return mask;
}
