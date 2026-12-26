import { Node, Sprite, UITransform } from 'cc';
import { ink, node, paper, plate } from '../arena/Controls';
import type { Raid } from '../app/Raid';
import { stages } from '../domain/Catalog';
import { waveStatus } from '../domain/battle/BattleConfig';
import type { Page } from '../views/Layout';
import { tap } from '../views/Layout';
import { brown, crimson, key, part, title } from '../views/Skin';
import { portrait } from './ReelWindow';

/** @param p 战场。@param raid 对局。@param leave 跳转到页签或开始指定关卡。
 * @returns 无。仅用本次实际入账的结果绘制奖励，写入失败时保留重试入口。
 */
export function report(p:Page,raid:Raid,leave:(tab:number,next?:number,retry?:boolean)=>void) {
  const {width,height,top,bottom,art}=p;
  const f=raid.fight, won=f.over==='胜利';
  const mask=plate(p.root,'Report',width,height,0,ink);
  mask.on(Node.EventType.TOUCH_START,()=>{});
  const tall=width/height<=18/35;
  const cy=bottom+(tall?246.5:225.5);
  if (won) {
    const bridge=node(mask,'Background',0,height/2-346);
    const bg=bridge.addComponent(Sprite);
    bg.sizeMode=Sprite.SizeMode.CUSTOM;
    bg.spriteFrame=p.root.getChildByName('Bridge')!.getComponent(Sprite)!.spriteFrame;
    bridge.getComponent(UITransform)!.setContentSize(width,692);
  } else art.pic(mask,'v10.nightfield',0,height/2-346,width,692);
  const floor=art.pic(mask,'recap.floor',0,0,width);
  const dh=floor.node.getComponent(UITransform)!.height;
  floor.node.setPosition(0,cy-113-dh/2);
  const pose=won?'recap.cheerPose':'recap.restPose';
  const w=won?tall?433:Math.min(382.8,(top-bottom-390)*1.45):tall?367:Math.min(343.4,(top-bottom-458.25)*1.56);
  const h=w*art.get(pose).rect.height/art.get(pose).rect.width;
  art.pic(mask,pose,0,won?top-59-h/2:cy+205.5+h/2,w,h);
  art.pic(mask,'recap.stage',0,top-36,258,40);
  title(mask,'Wave',stages[f.index].name+'  ·  第'+f.wave+'/5波',2,top-36,18,paper);
  part(p,mask,won?'victory':'defeat',0,cy);
  title(mask,'Max','最高',-117,cy+53,17);
  title(mask,'Record',String(f.record),-74,cy+53,29,crimson,54);
  title(mask,'Combo','连击',-29,cy+53,17);
  title(mask,'Total','累计伤害',46,cy+53,17);
  title(mask,'Damage',String(f.total),113,cy+53,27,crimson,83);
  art.pic(mask,'recap.divider',0,cy+33,301,3);
  title(mask,'Stats','转盘 '+f.spins+' 次　│　觉醒 '+f.awakenings+' 次　│　秘卷 '+f.scrolls.length+' 卷',0,cy+12,16,brown,305);
  let next=f.index;
  if (won) {
    const r=claim();
    if (!r) {
      title(mask,'Error','保存失败，请检查空间后重试',0,cy-73,18,crimson);
      key(p,mask,'Retry','重试保存',86,bottom+61,147,51,()=>{ mask.destroy(); report(p,raid,leave); });
      key(p,mask,'Leave','返回关卡',-86,bottom+61,147,51,()=>leave(4));
      return;
    }
    p.sound(1);
    if (r.first) next=Math.min(f.index+1,stages.length-1);
    art.pic(mask,'recap.reward',0,cy-76,313,99);
    if (r.first) {
      art.pic(mask,'recap.first',0,cy-21,177,32);
      title(mask,'First','首次通关',0,cy-21,20,paper);
    }
    const items:[string,string,number][]=[['铜钱','ui.coin',r.gold],['卷轴','ui.scroll',r.scrolls],['强化石','ui.stone',r.stones]];
    if (r.tickets) items.push(['抽卡券','money.ticket',r.tickets]);
    items.forEach(([name,sprite,count],i)=>{
      const x=(i-(items.length-1)/2)*74;
      art.pic(mask,sprite,x,cy-57,42,42);
      title(mask,'Name',name,x,cy-87,14);
      title(mask,'Amount','×'+count,x,cy-106,17);
    });
  } else {
    const {hp,max,name,boss}=waveStatus(f);
    const pct=Math.max(0,Math.min(1,hp/max));
    art.pic(mask,portrait(boss?.id??6),-120,cy-67,53,53);
    title(mask,'Remain',name+'剩余生命',-24,cy-53,17,brown,160);
    const bar=plate(mask,'Track',193,16,cy-82,ink,8);
    bar.setPosition(7,cy-82);
    if (pct>0) plate(bar,'HP',189*pct,12,0,crimson,6).setPosition((pct-1)*94.5,0);
    title(mask,'Rate',Math.round(pct*100)+'%',128,cy-82,20,crimson);
  }
  const y=bottom+(tall?61:47);
  if (won&&next===f.index) {
    key(p,mask,'Return','返回关卡',-109,y,144,51,()=>leave(4),'mid.jade').color=paper;
    key(p,mask,'Next','再战一次',74,y,211,60,()=>leave(4,next));
    return;
  }
  part(p,mask,won?'next':'again',0,y);
  tap(mask,'Return',won?-109:-129,y,won?143:104,52,()=>leave(4));
  if (!won) tap(mask,'Grow',-24,y,104,52,()=>leave(0));
  // HTML 胜利的 nextRaid 先展示编队，败北的 start 直接用原阵容开战。
  tap(mask,'Next',won?74:105,y,won?210:152,60,()=>leave(4,next,!won));

  /** @returns 可重试保存异常不能吞掉后续的贴图或渲染错误。 */
  function claim() {
    try { return raid.claim(); } catch { return undefined; }
  }
}
