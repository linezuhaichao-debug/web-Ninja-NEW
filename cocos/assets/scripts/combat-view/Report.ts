import { Color, Graphics, Mask, Node, Rect, Sprite, SpriteFrame, UITransform } from 'cc';
import { alignCaption, gold, ink, node, paper, plate } from '../arena/Controls';
import type { Raid } from '../app/Raid';
import { stages } from '../domain/Catalog';
import { waveStatus } from '../domain/battle/BattleConfig';
import type { Page } from '../views/Layout';
import { short, tap, textAt } from '../views/Layout';
import { crimson, key, part, title } from '../views/Skin';
import { portrait } from './ReelWindow';

const rem=390/40, content=32.14*rem;
const dark=new Color(25,17,22), red=new Color(164,29,32), textInk=new Color(41,27,32);

/** @param root 战报。@param top 纸屑图层顶部。@returns 无。按原画中九片金纸的中心、长度及方向绘制。 */
function confetti(root:Node,top:number):void {
  const g=node(root,'Confetti',-191.4,top).addComponent(Graphics);
  for(const [x,y,w,h,a] of [[18,51,22,9,.4],[52,52,13,5,-.25],[79,68,11,4,-.76],
    [268,32,20,9,.79],[302,59,7,3,.7],[349,26,8,3,-.43],[274,89,12,5,-.27],
    [373,209,13,5,.65],[16,245,21,9,-.26]]) {
    const c=Math.cos(a),s=Math.sin(a);
    const px=(u:number,v:number)=>x+c*u-s*v,py=(u:number,v:number)=>-y+s*u+c*v;
    g.moveTo(px(-w/2,h*.4),py(-w/2,h*.4));
    for(const [u,v] of [[0,h*.6],[w/2,h*.4],[w/2,-h*.6],[0,-h*.4],[-w/2,-h*.6]])
      g.lineTo(px(u,v),py(u,v));
    g.close();
  }
  g.fillColor=gold;g.strokeColor=new Color(131,77,20);g.lineWidth=.6;g.stroke();g.fill();
}

/** @param sprite 待裁切的控件。@param w,h 保留左上角的宽、高比例。
 * @returns 无。仅新建帧描述，复用纹理，不改变共享图集和点击区。
 */
function trim(sprite:Sprite,w:number,h:number):void {
  const source=sprite.spriteFrame!,r=source.rect,frame=new SpriteFrame();
  frame.texture=source.texture;
  frame.rect=new Rect(r.x,r.y,Math.round(r.width*w),Math.round(r.height*h));
  sprite.spriteFrame=frame;
  sprite.node.once(Node.EventType.NODE_DESTROYED,()=>frame.destroy());
}

/** @param root 战报。@param key 字段。@param value 数值。@param x,y 整组中心。@param before,after 两侧文案。
 * @param size 文字字号。@param gap 数字与文字间隔。@returns 无。按 flex 的实际文本宽度分配空间。
 */
function stat(root:Node,key:string,value:number,x:number,y:number,before:string,after='',
  size=1.54*rem,gap=.44*rem):void {
  const n=value>99999?short(value):String(value),font=(key==='Record'?3.12:2.56)*rem;
  const left=before.length*size+gap,right=after?after.length*size+gap:0;
  const cx=x+(left-right)/2;
  // 纯数字按原版 0.596em 等宽排布，带小数点和缩写时取当前字体实际宽度。
  const number=textAt(root,key,n,cx,y-1,font,red);
  alignCaption(number,true);
  const half=(value>99999?number.node.getComponent(UITransform)!.width:n.length*font*.596)/2;
  alignCaption(textAt(root,'Category',before,cx-half-gap-before.length*size/2,y,size,dark));
  if(after) alignCaption(textAt(root,'Measure',after,cx+half+gap+after.length*size/2,y,size,dark));
}

/** @param p 页面。@param root 战报。@param raid 最终对局。@param top 统计区顶部。@returns 统计区下边缘。 */
function stats(p:Page,root:Node,raid:Raid,top:number):number {
  const f=raid.fight,y=top-2.34*rem,mid=top-4.68*rem,y2=mid-1.925*rem;
  for(const x of [-content/4,content/4]) p.art.pic(root,'recap.stat',x,y,content/2);
  stat(root,'Record',f.record,-content/4,y,'最高','连击');
  stat(root,'Damage',f.total,content/4,y,'累计伤害');
  p.art.pic(root,'recap.divider',0,mid+2.18,content,4.37);
  const stride=(content+1)/3;
  for(const x of [-stride/2,stride/2]) plate(root,'Rule',1,2.56*rem,y2,new Color(138,84,52)).setPosition(x,y2);
  [f.spins,f.awakenings,f.scrolls.length].forEach((v,i)=>
    stat(root,'Stats',v,(i-1)*stride,y2,['转盘','觉醒','秘卷'][i],i===2?'卷':'次'));
  return mid-3.85*rem;
}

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
  const scrollTop=bottom+(tall?37.7:35.56)*rem;
  // CSS 是 min(0, upper - margin)，换成向上的场景坐标时需取 max，不能在长屏顶部留黑。
  const faceTop=Math.max(height/2,top+(won?3.52:4.81)*rem);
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
  const floorHeight=scrollTop-24*rem+height/2;
  const rect=art.get('recap.floor').rect;
  const dh=Math.max(floorHeight,width*rect.height/rect.width);
  art.pic(mask,'recap.floor',0,scrollTop-24*rem-dh/2,dh*rect.width/rect.height,dh);
  const pose=won?'recap.cheerPose':'recap.restPose';
  const w=won?tall?44.37*rem:Math.min(39.26*rem,(top-bottom-40*rem)*1.45)
    :tall?37.59*rem:Math.min(35.22*rem,(top-bottom-47*rem)*1.56);
  const h=w*(won?988/1533:907/1516);
  art.pic(mask,pose,0,won?top-6.11*rem-h/2:scrollTop+8.59*rem+h/2,w,h);
  if(won) confetti(mask,top-5.1*rem);
  const waveY=top-3.74*rem;
  art.pic(mask,'recap.stage',0,waveY,26.44*rem,4.14*rem);
  const wave=title(mask,'Wave',stages[f.index].name+' · 第'+f.wave+'/5波',.5*rem,waveY,1.87*rem,paper);
  wave.enableOutline=true;wave.outlineColor=ink;wave.outlineWidth=1;alignCaption(wave);
  // 卷轴切图下沿另含一组长屏按钮，去掉后只显示随屏幕比例排布的独立操作行。
  const id=won?'victory':'defeat',[sx,,sw,sh]=art.boxes[id],keep=Math.min(sh,354);
  trim(part(p,mask,id,sx+sw/2-width/2,scrollTop+95.425-keep/2,sw,keep),1,keep/sh);
  const footer=stats(p,mask,raid,scrollTop-4.6*rem);
  let next=f.index;
  if (won) {
    const r=claim();
    if (!r) {
      title(mask,'Error','保存失败，请检查空间后重试',0,footer-66,18,crimson);
      key(p,mask,'Retry','重试保存',86,bottom+61,147,51,()=>{ mask.destroy(); report(p,raid,leave); });
      key(p,mask,'Leave','返回关卡',-86,bottom+61,147,51,()=>leave(4));
      return;
    }
    p.sound(1);
    if (r.first) next=Math.min(f.index+1,stages.length-1);
    const loot=footer-1.67*rem, banner=loot+.31*rem;
    const border=art.pic(mask,'trim.inset',0,loot-49.92,content,99.84);
    const frame=border.spriteFrame!.clone();
    frame.insetTop=frame.insetBottom=frame.insetLeft=frame.insetRight=1.63*rem;
    border.spriteFrame=frame;border.type=Sprite.Type.SLICED;
    mask.once(Node.EventType.NODE_DESTROYED,()=>frame.destroy());
    art.pic(mask,'recap.first',0,banner,18.22*rem,3.24*rem);
    const first=title(mask,'First',r.first?'首次通关':'通关奖励',0,banner,2.29*rem,Color.WHITE);
    first.enableOutline=true;first.outlineColor=ink;first.outlineWidth=1;alignCaption(first);
    const items:[string,string,number][]=[['铜钱','ui.coin',r.gold],['卷轴','ui.scroll',r.scrolls],['强化石','ui.stone',r.stones]];
    if (r.tickets) items.push(['抽卡券','money.ticket',r.tickets]);
    // 标题脱离布局，奖励格占内容区的 20%，余下宽度按 space-evenly 均分。
    const cell=(content-.44*rem)/5,stride=6*cell/(items.length+1);
    const row=loot-1.13*rem,iconY=row-2.375*rem,side=4.33*rem;
    items.forEach(([name,sprite,count],i)=>{
      const x=(i-(items.length-1)/2)*stride;
      art.pic(mask,'recap.reward',x,row-42.1,cell);
      if(i===3) {
        part(p,mask,'frame4',x,iconY,side,side);
        art.pic(mask,sprite,x,iconY,side*.83,side*.83);
        const badge=node(mask,'FirstMark',x-cell/2+.15*rem,row-.28*rem);
        const mark=badge.addComponent(Graphics);
        mark.fillColor=new Color(152,29,56);
        mark.moveTo(0,0);mark.lineTo(32.6,0);mark.lineTo(29.34,-16.7);mark.lineTo(0,-16.7);mark.close();mark.fill();
        alignCaption(title(badge,'Mark','首通',15,-8,1.28*rem,paper));
      } else art.pic(mask,sprite,x,iconY,side,side);
      alignCaption(textAt(mask,'Name',name,x,row-52.6,1.51*rem,textInk));
      alignCaption(textAt(mask,'Amount','×'+count,x,row-71.6,1.81*rem,textInk),true);
    });
  } else {
    const {name,boss}=waveStatus(f),center=footer-5.565*rem,gap=.74*rem;
    art.pic(mask,'recap.divider',0,footer-2.18,content,4.37);
    if(!boss?.hp) {
      const left=f.enemies.filter(e=>e.hp>0).length;
      stat(mask,'Remain',left,0,center,'场上还剩','名敌人',1.85*rem,gap);
    } else {
      const percent=Math.max(1,Math.min(100,Math.round(100*boss.hp/boss.max)));
      // 生命条保持宽度，百分比多一位时只压缩头像，三者整体居中。
      const rate=(String(percent).length*.596+.97)*2.56*rem,track=19.93*rem;
      const size=Math.min(6.6*rem,content-2*gap-track-rate),left=-(size+2*gap+track+rate)/2;
      const faceX=left+size/2,start=left+size+gap,barY=center-1.605*rem;
      plate(mask,'Boss',size,size,center,gold,size/2).setPosition(faceX,center);
      const face=node(mask,'Face',faceX,center),d=size-2;
      face.getComponent(UITransform)!.setContentSize(d,d);
      face.addComponent(Mask).type=Mask.Type.GRAPHICS_ELLIPSE;
      plate(face,'Ink',d,d,0,ink);
      if(boss.id===6) art.pic(face,'guide.oni',0,0,d,d);
      else {
        // 头像帧按 410% 裁过，战报则是 171% 的容器配 300% 的原图，顶部外移 17%。
        const side=d*1.71*3/4.1;
        art.pic(face,portrait(boss.id),-.005*d,.67*d-side/2,side,side);
      }
      const label=name+'剩余生命';
      alignCaption(textAt(mask,'Remain',label,start+label.length*1.85*rem/2,center+1.315*rem,1.85*rem,dark));
      art.pic(mask,'recap.track',start+track/2,barY,track,1.84*rem);
      const life=(track-.66*rem)*percent/100,lh=1.26*rem;
      const fill=node(mask,'Life',start+.33*rem+life/2,barY);
      fill.getComponent(UITransform)!.setContentSize(life,lh);
      fill.addComponent(Mask).type=Mask.Type.GRAPHICS_STENCIL;
      const g=fill.getComponent(Graphics)??fill.addComponent(Graphics);
      g.clear();g.roundRect(-life/2,-lh/2,life,lh,Math.min(life,lh)/2);g.fill();
      art.pic(fill,'recap.life',0,0,life,lh);
      alignCaption(textAt(mask,'Rate',percent+'%',start+track+gap+rate/2,center-1.5*rem-1,2.56*rem,red),true);
    }
  }
  const y=bottom+(tall?60.65:46.6);
  if (won&&next===f.index) {
    const back=tap(mask,'Return',-109,y,144,51,()=>leave(4));
    trim(part(p,back,'next',0,0,142,61),142/360,1);
    const replay=key(p,mask,'Next','再战一次',74,y,211,60,()=>leave(4,next));
    replay.fontSize=3.18*rem;
    alignCaption(replay);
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
