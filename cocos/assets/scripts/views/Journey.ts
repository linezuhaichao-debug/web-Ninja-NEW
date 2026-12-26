import { Color, Graphics, Node, Rect, UITransform, view } from 'cc';
import { alignCaption, gold, ink, label, node, paper, plate } from '../arena/Controls';
import { ids, names, stages, heroes, quality } from '../domain/Catalog';
import { stageRewards, unlocked } from '../domain/Economy';
import { bossTraits, FINAL_WAVE, waveHealth } from '../domain/battle/BattleConfig';
import { power } from '../domain/Growth';
import { icon } from './Artwork';
import { tap, textAt, tiers } from './Layout';
import type { Page } from './Layout';
import { brown, crimson, compactBox, dockHeight, key, part, scroll, sheet, title } from './Skin';

/**
 * @param p 当前页面。@param body 换人卷轴。@param y 状态栏中心。@param slot 阵位索引。
 * @returns 按选中忍者更新身份、等级和出战状态，阵位保留在当前行。
 */
function memberStatus(p:Page,body:Node,y:number,slot:number) {
  const state=p.art.pic(body,'trim.formation',0,y,300,38).node;
  const description=textAt(state,'State','',-100,0,14,brown);
  const member=textAt(state,'Hero','',-39,0,14,crimson);
  const level=textAt(state,'Level','',26,0,14,brown);
  const badge=p.art.pic(state,'trim.position',103,0,53,23).node;
  textAt(badge,'Lane',['中路','下路','上路'][slot],0,0,15,Color.WHITE);
  return (id:number,current:boolean)=>{
    description.string=current?'当前出战':'准备出战';
    member.string=names[id];
    level.string=heroes[id][1]+' Lv.'+p.s.roster[id].lv;
  };
}

/** @param art 静止候选卡上的图像。@returns 无。按浏览器的图像边界分别取整，触摸矩形保持原位置。 */
function snapImage(art: Node) {
  const rect=art.getComponent(UITransform)!;
  const scale=view.getScaleX();
  if (scale<=0 || art.worldScale.x!==1 || art.worldScale.y!==1) return;
  const snap=(v:number)=>Math.round(v*scale)/scale;
  const {x,y}=art.worldPosition;
  const l=snap(x-rect.width/2), r=snap(x+rect.width/2);
  const t=snap(y+rect.height/2), b=snap(y-rect.height/2);
  rect.setContentSize(r-l,t-b);
  art.setPosition(art.position.x+(l+r)/2-x,art.position.y+(t+b)/2-y);
}

/** 按原版 object-fit: cover 裁剪各自的头像，保留共享图集的原始帧。
 * @param p 页面。@param card 卡牌。@param id 角色编号。@param pet 是否通灵兽。@param locked 未解锁。@returns 无。 */
function memberPlaque(p:Page,card:Node,id:number,pet:boolean,locked:boolean) {
  const w=pet?131.75:125.31,h=pet?133.03:118.27,y=pet?13.92:0;
  const image=p.art.pic(card,icon(id),0,y,w,h);
  const frame=image.spriteFrame!.clone(),r=frame.rect;
  // 非位图的通灵兽在网页使用 14.25rem 方形画布，居中裁去余边。
  const side=pet && id!==8 && id!==9 ? 138.94 : w;
  const scale=Math.max(side/r.width,h/r.height);
  const fw=w/scale,fh=h/scale;
  const anchor=id===4 || id===5 ? .55 : pet ? .5 : .33;
  frame.rect=new Rect(r.x+(r.width-fw)*.5,r.y+(r.height-fh)*anchor,fw,fh);
  image.spriteFrame=frame;
  card.on(Node.EventType.NODE_DESTROYED,()=>frame.destroy());
  if (locked) { image.grayscale=true; image.color=new Color(130,130,130); p.art.pic(card,'trim.lock',0,8,42); }
  const caption=node(card,'Name',0,pet?-37.64:-44.2);
  const g=caption.addComponent(Graphics),half=pet?65.72:62.52;
  const tier=tiers[quality[id]??0];
  g.fillColor=new Color(20,20,36,245);
  g.moveTo(-half,14.8);g.lineTo(half,14.8);g.lineTo(half,5);
  g.quadraticCurveTo(half,-14.8,half-21,-14.8);g.lineTo(-half+21,-14.8);
  g.quadraticCurveTo(-half,-14.8,-half,5);g.close();g.fill();
  plate(caption,'Rule',half*2,1.27,14.16,tier);
  alignCaption(title(caption,'Text',names[id],0,2.36,18.03,Color.WHITE));
  for(const side of [-1,1]){
    const diamond=plate(caption,'Corner',4.7,4.7,2,tier);
    diamond.setPosition(side*(pet?42.5:36.2),2);
    diamond.angle=45;
  }
  // 银框源于选中牌，右下额外保留光晕。按实际金属边对齐，其余品质无此空白。
  const rim='rim'+quality[id],box=p.art.boxes[rim];
  const sx=(pet?147.64:140.44)/140,sy=(pet?149.11:132.55)/133;
  const border=quality[id]===0 && box[2]>144 ? part(p,card,rim,2.5*sx,y-2.5*sy,box[2]*sx,box[3]*sy)
    : part(p,card,rim,0,y,pet?147.64:140.44,pet?149.11:132.55);
  // 忍者卡为静止三行。通灵兽列表保留亚像素坐标，避免滚动时产生一像素的跳变。
  if (!pet) {
    snapImage(image.node);
    snapImage(border.node);
  }
}

/** @param p 页面。@param slot 当前替换的阵位。@param done 已确认后刷新上一层。@returns 无，取消时不动原队。 */
function swap(p: Page, slot: number, done: () => void): void {
  const pet = slot === 3;
  const { body, dismiss, cy } = sheet(p,p.root,'Swap',pet?'summonPet':'squad');
  const choices = [...ids[pet?1:0]];
  if (pet) choices.sort((a,b)=>Number(!!p.s.pets[b])-Number(!!p.s.pets[a]));
  const origin = pet ? p.s.pet : p.s.team[slot];
  let selected = origin;
  const area = scroll(body,'Grid',0,cy-(pet?456.35:414.66),pet?308.7:299.73,pet?374.42:415.08,pet?553.68:415.08);
  const cardX=(i:number)=>pet && i===4 ? 0 : (i%2?1:-1)*(pet?80.23:79.27);
  const cardY=(i:number)=>-(pet?86.77:66.73)-(pet?188.07:136.5)*Math.floor(i/2);
  const pick = node(area.content,'Selected');
  const summary = pet ? undefined : memberStatus(p,body,cy-646,slot);
  const select = (id: number) => {
    const index = choices.indexOf(id);
    if (!pet) confirm.string = id!==origin && p.s.team.includes(id) ? '交换位置' : '出战';
    selected = id;
    pick.setPosition(cardX(index),cardY(index));
    summary?.(id,id===origin);
  };
  choices.forEach((id,i) => {
    const h = p.s.roster[id], beast = p.s.pets[id];
    const card = tap(area.content,'Choose'+id,cardX(i),cardY(i),pet?144.75:137.69,pet?174.03:129.95,() => {
      if (!h && !beast) return;
      select(id);
    });
    memberPlaque(p,card,id,pet,!h && !beast);
    if (pet) for(let j=0;j<8;j++) {
      const star=p.art.pic(card,'symbol.star',(j-3.5)*18.09,-74.68,18.09,18.09);
      if (j>=(beast?.rank||0)) { star.grayscale=true;star.color=new Color(188,188,188,179); }
    }
    if (!pet && p.s.team.includes(id)) part(p,card,'tag',-39.02,45.97,54.2,26.33);
  });
  pick.setSiblingIndex(area.content.children.length-1);
  p.art.pic(pick,'trim.check',pet?52.11:49.75,pet?66.75:45.88,36.66);
  const confirm=key(p,body,'Confirm',pet?'确认出战':'出战',0,cy-(pet?680.55:694.05),pet?263.25:185.25,pet?64.05:48.75,() => {
    if (selected !== origin && !p.confirm({ type:'deploy', id:selected, slot })) return;
    dismiss(); done();
  });
  confirm.fontSize=pet?31.59:28.18;
  select(origin);
  alignCaption(confirm);
  if (pet) {
    // petPickSheet 的金红纸轨仅表示实际可滚动范围，不占用候选卡的宽度。
    const height=353.25, thumbHeight=height*374.42/553.68;
    const rail=plate(body,'Track',5.6,height,cy-455.91,new Color(154,92,46,102),2);
    rail.setPosition(158.11,cy-455.91);
    const thumb=plate(rail,'Thumb',8.48,thumbHeight,0,new Color(87,33,40),4);
    plate(thumb,'Bar',6.53,thumbHeight-2,0,new Color(151,43,33),3);
    plate(thumb,'Highlight',1.95,thumbHeight-4,0,new Color(252,178,74),1).setPosition(-2.2,0);
    const sync=()=>{
      const progress=area.view.getScrollOffset().y/Math.max(1,area.view.getMaxScrollOffset().y);
      thumb.setPosition(0,(height-thumbHeight)*(.5-Math.max(0,Math.min(1,progress))));
    };
    area.view.node.on('scrolling',sync);
    if (choices.indexOf(origin)>=4) area.view.scrollToBottom(0);
    sync();
  }
}

/** @param p 当前页。@param parent 关卡或战报。@param index 关卡号。@param y 奖励区域中心。
 * @param tickets 首通或重玩。@returns 无。 */
export function loot(p: Page, parent: Node, index: number, y: number, tickets: boolean) {
  const reward = stageRewards(p.s,index);
  const list: [string,string,number][] = [['铜钱','ui.coin',reward.gold],['卷轴','ui.scroll',reward.scrolls],
    ['强化石','ui.stone',reward.stones]];
  if (tickets) list.push(['抽卡券','money.ticket',6]);
  list.forEach(([name,art,num],i) => {
    const x = (i-(list.length-1)/2)*(tickets?73:88.53);
    const slot = node(parent,'Loot'+i,x,y);
    p.art.pic(slot,art,0,0,56.74,56.74);
    // 数量按原版 partyLoot b 右对齐。短数字也压在图标右下方，黑字米色描边。
    const n = label(slot,'Amount','×'+num,-24.96,17.06,ink);
    n.enableOutline=true;n.outlineColor=paper;n.outlineWidth=2;
    n.isBold=false;
    n.node.getComponent(UITransform)!.setAnchorPoint(1,.5);
    n.node.setPosition(27.24,-24.96);
    alignCaption(textAt(slot,'Label',name,0,-48.24,15.4,brown));
  });
}

/** @param p 关卡页。@param index 关卡序号。@returns 无，侦查、编队、首通奖励与正式出战共用一份存档。 */
export function formation(p: Page,index: number): void {
  const chrome = p.root.children.filter(n => !['scene.chapters','summon','Formation','Swap'].includes(n.name) && n.active);
  chrome.forEach(n => { n.active=false; });
  const bg=p.root.getChildByName('scene.chapters')!;
  const clear=p.art.get('summon').rect;
  const ratio=Math.max(p.width/clear.width,p.height/clear.height);
  const cover=p.art.pic(p.root,'summon',0,0,clear.width*ratio,clear.height*ratio);
  bg.active=false;
  const { body, dismiss, cy, cut } = sheet(p,p.root,'Formation','party',() => {
    cover.node.destroy(); bg.active=true; chrome.forEach(n => { n.active=true; });
  });
  const head=cy-cut/2, lower=cy+cut/2;
  const { boss } = stages[index], info = bossTraits[boss];
  p.art.pic(body,'road.brush',0,head-160.19,203,52.16);
  alignCaption(title(body,'Heading',stages[index].name,0,head-160.19,38.51,paper));
  const night = boss !== 6;
  const height = 180-cut+(cut?2.4:0);
  const scout=tap(body,'Scout',0,cy-281-(cut?1.35:0),266,height,()=>{ detail.active=!detail.active; });
  if (night) {
    p.art.pic(scout,'road.scene'+(index+1),0,0,266,height);
    part(p,scout,'raider',18,0,229,height);
    part(p,scout,'raiderName',-94,height/2-51);
    part(p,scout,'question',113,19-height/2);
  } else part(p,scout,'enemy',-94.5,height/2-50.5);
  // 侦查原位展开，底部阵位与开战按钮仍可使用，再点同一张图收起。
  const detail=plate(scout,'Info',266,height,0,new Color(9,15,35,212),6);
  detail.active=false;
  title(detail,'Move','第'+FINAL_WAVE+'波 · '+info.move,0,height/2-27,21,gold);
  textAt(detail,'Stats','生命 '+waveHealth(index,FINAL_WAVE).toLocaleString('en-US')+'　攻击 '+stages[index].atk,0,height/2-58,16,paper);
  textAt(detail,'Hint',night?'上挑后现身 1.2 秒，受伤 +35%\n分身或接力追击可直接破防':'蓄力时削韧翻倍，破防打断重击',0,-32,16,paper,255);
  alignCaption(textAt(body,'Power',String(power(p.s)),40.68,lower-(cut?425.5:422.78),25.64,new Color(255,236,93)),true);
  [...p.s.team,p.s.pet].forEach((id,slot) => {
    // 原版可点范围包含名签，头像绘制中心比点击中心高一行。
    const item = tap(body,'Slot'+slot,(slot-1.5)*70.195,lower-(cut?495.4:492.78),69.41,95.58,() => swap(p,slot,() => {
      dismiss(); formation(p,index);
    }));
    const portrait=node(item,'Face',0,13.09);
    p.art.pic(portrait,icon(id),0,0,63.16,63.16);
    // 银框的图集右下角比其他品质多出选中投影。按实际 140 × 133 主体换算。
    const side=7.12*9.75*1.02, rim='rim'+quality[id];
    if (quality[id]===0) part(p,portrait,rim,side*2.5/140,-side*2.5/133,side*147/140,side*139/133);
    else part(p,portrait,rim,0,0,side,side);
  });
  loot(p,body,index,lower-(cut?621.25:618.4),false);
  tap(body,'Start',0,lower-(cut?721.1:718.67),265.58,63.86,() => p.fight(index));
}

/** @param p 关卡页。@returns 无，动态切换已通关、挑战、未解锁三种状态。 */
export function journey(p: Page): void {
  // ui/journey.css 使用 40rem 宽画布。挑战行占 1.18 份，其他五行各一份。
  const rem=390/40;
  const gap=.57*rem;
  const height = p.top-p.bottom-dockHeight(p)-(6.48+8.7+.28+1.2)*rem-gap*5;
  const step=height/(p.s.cleared<stages.length?6.18:6);
  const small=!!compactBox(p,'roadTitle');
  const u=p.width/(small?360:390);
  // 原图按各自的不透明边沿裁切，同为锁定的卡牌也有一像素高差。保留定位精度，
  // 可变高度只由关卡行在 CSS 布局中额外分得的空间决定，不缩放整张列表。
  const pixel=(y:number)=>Math.round((p.height/2-y)/u)*u;
  let y=p.top-(6.48+8.7+.28)*rem;
  const titleBox=compactBox(p,'roadTitle')??p.art.boxes.roadTitle;
  part(p,p.root,'roadTitle',(titleBox[0]+titleBox[2]/2)*u-p.width/2,
    p.height/2-pixel(p.top-6.48*rem)-titleBox[3]*u/2);
  stages.forEach((_stage,i) => {
    const open = unlocked(p.s,i);
    const state = i < p.s.cleared ? 2 : open ? 1 : 0;
    const h = step * (state===1?1.18:1);
    const row = tap(p.root,'Stage'+i,0,y-h/2,state===1?377:360,h,open ? () => formation(p,i) : undefined);
    const key='road'+i+state;
    const box=compactBox(p,key)??p.art.boxes[key];
    const base=small?(state===1?72.35:61.31):(state===1?89.41:75.78);
    // 短屏关卡前景来自二倍图，末行可占半个逻辑像素。沿底边对齐，避免再次放大整张卡。
    const crop=small ? box[3]-p.art.get('short.'+key).rect.height/2 : 0;
    const actual=(box[3]+Math.round(h/u-base)-crop)*u;
    part(p,row,key,(box[0]+box[2]/2)*u-p.width/2,p.height/2-pixel(y)-crop*u-actual/2-row.position.y,box[2]*u,actual);
    y -= h+gap;
  });
  alignCaption(textAt(p.root,'Count',p.s.cleared+'/6',67,p.top-105,21,gold), true);
}
