import { Color, Graphics, Mask, Node, Sprite, UITransform } from 'cc';
import { ink, node, paper, plate } from '../arena/Controls';
import type { Raid } from '../app/Raid';
import { stages } from '../domain/Catalog';
import { waveStatus } from '../domain/battle/BattleConfig';
import type { Page } from '../views/Layout';
import { short, tap, textAt } from '../views/Layout';
import { brown, crimson, key, part, title } from '../views/Skin';
import { portrait } from './ReelWindow';

/**
 * @param p 战报页面。@param parent 战报底层。@param tall 是否启用长屏卷轴位置。
 * @param imageH 夜景等宽缩放后的高度。@returns 无。复用夜景图还原 recapLoss::before，
 * 桥面跟随战报卷轴，天空仍以屏幕顶部为参照。裁剪边缘绕过两根桥柱。
 */
function lossBridge(p:Page,parent:Node,tall:boolean,imageH:number):void {
  const {width,height,bottom}=p,rem=width/40;
  const top=bottom+((tall?37.7:35.56)+18.1)*rem;
  const h=height/2+top;
  const clip=node(parent,'BridgeRail',0,top-h/2);
  clip.getComponent(UITransform)!.setContentSize(width,h);
  clip.addComponent(Mask).type=Mask.Type.GRAPHICS_STENCIL;
  const g=clip.getComponent(Graphics)??clip.addComponent(Graphics);
  g.clear();
  g.moveTo(-width/2,h/2);
  // CSS 背景本身只画在伪元素内，原 polygon 伸至 -4% 的桥柱部分在上边界处截断。
  for(const [x,y] of [[14,0],[50,2],[86,0],[100,0],[100,100],[0,100]]) {
    g.lineTo((x/100-.5)*width,(.5-y/100)*h);
  }
  g.close();g.fill();
  p.art.pic(clip,'v10.nightfield',0,h/2+28.32*rem-imageH/2,width,imageH);
}

/** @param p 战场。@param raid 对局。@param leave 跳转到页签或开始指定关卡。
 * @returns 无。仅用本次实际入账的结果绘制奖励，写入失败时保留重试入口。
 */
export function report(p:Page,raid:Raid,leave:(tab:number,next?:number,retry?:boolean)=>void) {
  const {width,height,top,bottom,art}=p;
  const f=raid.fight, won=f.over==='胜利';
  const mask=plate(p.root,'Report',width,height,0,ink);
  mask.on(Node.EventType.TOUCH_START,()=>{});
  const tall=width/height<=18/35;
  const cy=bottom+(tall?246.58:225.71);
  // CSS 是 min(0, upper - margin)，换成向上的场景坐标时需取 max，不能在长屏顶部留黑。
  const faceTop=Math.max(height/2,top+(won?3.52:4.81)*9.75);
  const backdropH=width*1676/945;
  if (won) {
    const bridge=node(mask,'Background',0,faceTop-backdropH/2);
    const bg=bridge.addComponent(Sprite);
    bg.sizeMode=Sprite.SizeMode.CUSTOM;
    bg.spriteFrame=p.root.getChildByName('Bridge')!.getComponent(Sprite)!.spriteFrame;
    bridge.getComponent(UITransform)!.setContentSize(width,backdropH);
  } else {
    art.pic(mask,'v10.nightfield',0,faceTop-backdropH/2,width,backdropH);
    lossBridge(p,mask,tall,backdropH);
  }
  const floorHeight=cy-113+height/2;
  const rect=art.get('recap.floor').rect;
  const dh=Math.max(floorHeight,width*rect.height/rect.width);
  art.pic(mask,'recap.floor',0,cy-113-dh/2,dh*rect.width/rect.height,dh);
  const pose=won?'recap.cheerPose':'recap.restPose';
  const w=won?tall?433:Math.min(382.8,(top-bottom-390)*1.45):tall?367:Math.min(343.4,(top-bottom-458.25)*1.56);
  const h=w*art.get(pose).rect.height/art.get(pose).rect.width;
  art.pic(mask,pose,0,won?top-6.11*9.75-h/2:cy+205.5+h/2,w,h);
  art.pic(mask,'recap.stage',0,top-36,258,40);
  title(mask,'Wave',stages[f.index].name+'  ·  第'+f.wave+'/5波',2,top-36,18,paper);
  part(p,mask,won?'victory':'defeat',0,cy);
  const stat=(value:number)=>value>99999?short(value):String(value);
  const red=new Color(164,29,32);
  for(const x of [-78,78]) art.pic(mask,'recap.stat',x,cy+53,157);
  const dx=Math.min(29,stat(f.record).length*9);
  textAt(mask,'Max','最高',-99-dx,cy+53,15,brown);
  textAt(mask,'Record',stat(f.record),-78,cy+53,30.4,red).isBold=false;
  textAt(mask,'Combo','连击',-57+dx,cy+53,15,brown);
  const span=Math.min(39,stat(f.total).length*7.4);
  textAt(mask,'Total','累计伤害',75-span,cy+53,15,brown);
  textAt(mask,'Damage',stat(f.total),110,cy+53,25,red).isBold=false;
  art.pic(mask,'recap.divider',0,cy+32,313,3);
  for(const x of [-52,52]) plate(mask,'Rule',1,25,cy+12,new Color(138,84,52)).setPosition(x,cy+12);
  [f.spins,f.awakenings,f.scrolls.length].forEach((value,i)=>{
    const x=(i-1)*104.3,d=stat(value).length*7.4;
    textAt(mask,'Category',['转盘','觉醒','秘卷'][i],x-12-d,cy+12,15,brown);
    textAt(mask,'Stats',stat(value),x+7.5,cy+12,25,red).isBold=false;
    textAt(mask,'Measure',i===2?'卷':'次',x+20+d,cy+12,15,brown);
  });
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
    const border=art.pic(mask,'trim.inset',0,cy-73,313,100);
    const frame=border.spriteFrame!.clone();
    frame.insetTop=frame.insetBottom=frame.insetLeft=frame.insetRight=16;
    border.spriteFrame=frame;border.type=Sprite.Type.SLICED;
    mask.on(Node.EventType.NODE_DESTROYED,()=>frame.destroy());
    art.pic(mask,'recap.first',0,cy-21,178,32);
    const first=title(mask,'First',r.first?'首次通关':'通关奖励',0,cy-21,22,paper);
    first.enableOutline=true;first.outlineColor=ink;first.outlineWidth=1;
    const items:[string,string,number][]=[['铜钱','ui.coin',r.gold],['卷轴','ui.scroll',r.scrolls],['强化石','ui.stone',r.stones]];
    if (r.tickets) items.push(['抽卡券','money.ticket',r.tickets]);
    items.forEach(([name,sprite,count],i)=>{
      const x=(i-(items.length-1)/2)*74;
      art.pic(mask,'recap.reward',x,cy-76,62);
      if(i===3) {
        part(p,mask,'frame4',x,cy-57,42,42);
        art.pic(mask,sprite,x,cy-57,35,35);
        plate(mask,'FirstMark',33,17,cy-45,crimson).setPosition(x-12,cy-45);
        textAt(mask,'Mark','首通',x-12,cy-45,12,paper);
      } else art.pic(mask,sprite,x,cy-57,42,42);
      textAt(mask,'Name',name,x,cy-87,14.7,brown);
      textAt(mask,'Amount','×'+count,x,cy-105,17.65,brown).isBold=false;
    });
  } else {
    const {name,boss}=waveStatus(f);
    art.pic(mask,'recap.divider',0,cy-7,313,3);
    if(!boss?.hp) {
      const left=f.enemies.filter(e=>e.hp>0).length;
      textAt(mask,'Remain','场上还剩 '+left+' 名敌人',0,cy-61,18,brown);
    } else {
      const percent=Math.max(1,Math.min(100,Math.round(100*boss.hp/boss.max)));
      plate(mask,'Boss',51,51,cy-61,ink,25.5).setPosition(-131,cy-61);
      art.pic(mask,boss.id===6?'guide.oni':portrait(boss.id),-131,cy-61,49,49);
      textAt(mask,'Remain',name+'剩余生命',-99+9*(name.length+4),cy-46,18,brown);
      art.pic(mask,'recap.track',-2,cy-76,194,18);
      art.pic(mask,'recap.life',-96+.94*percent,cy-76,1.88*percent,12);
      textAt(mask,'Rate',percent+'%',129,cy-76,25,red).isBold=false;
    }
  }
  const y=bottom+(tall?60.65:46.6);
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
