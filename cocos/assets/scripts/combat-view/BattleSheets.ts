import { Color, Graphics, Label, Mask, Node, Rect, Sprite, UITransform, view as viewport } from 'cc';
import { alignCaption, node, paper, plate, refreshLabel } from '../arena/Controls';
import { names, nightBoss, stages } from '../domain/Catalog';
import { progress } from './Tome';
import { BASIC_GAIN, BREAK_DURATION, CHAKRA_MAX, COMBO_WINDOW, bossTraits, breakBonus,
  laneNames, reelStarPercent, scrollBook } from '../domain/battle/BattleConfig';
import { living } from '../domain/battle/Model';
import type { Fight } from '../domain/battle/Model';
import { roundPortrait } from './BattleCues';
import { finisher, slotId, slotSkill } from '../domain/battle/Reels';
import { seal, skill } from '../views/Artwork';
import { abilityEffect, inspectAbility } from '../views/Ability';
import type { Page } from '../views/Layout';
import { tap, textAt } from '../views/Layout';
import { brown, compactBox, crimson, part, scroll, sheet, title, veil } from '../views/Skin';

/** @param p 页面。@param row 队员行。@returns 文字展开时只拉伸内页，不压扁折角。 */
function memberPaper(p:Page,row:Node) {
  const paper=p.art.pic(row,'trim.paper',0,0,658,176);
  paper.node.setScale(.5,.5,1);
  const frame=paper.spriteFrame!.clone();
  frame.insetTop=frame.insetBottom=frame.insetLeft=frame.insetRight=38;
  paper.spriteFrame=frame;paper.type=Sprite.Type.SLICED;
  row.on(Node.EventType.NODE_DESTROYED,()=>frame.destroy());
  return paper.node.getComponent(UITransform)!;
}

/**
 * @param p 当前战场。@param row 角色所在行。@param parent 按钮或行本身。
 * @param key 独立透明切片。@param offset 第二个技能相对首个技能的间距。
 * @returns 图像节点。按原版行内相对位置渲染，标题和边框使用匹配当前画布密度的图。
 */
function rowArt(p:Page,row:Node,parent:Node,key:string,offset=0) {
  const small=compactBox(p,key),u=small?390/360:1;
  const frame=small||p.art.boxes[key];
  const [cx,cy,cw,ch]=compactBox(p,'memberCard')||p.art.boxes.memberCard;
  const [x,y,w,h]=frame;
  const hd=key!=='memberCard'&&viewport.getScaleX()*u>1.001;
  const prefix=hd?(small?'battleSmall.':'battleWide.'):(small?'short.':'ui.');
  const dx=(x+w/2-cx-cw/2)*u+offset,dy=(cy+ch/2-y-h/2)*u;
  return p.art.pic(parent,prefix+key,dx-(parent===row?0:parent.position.x),
    dy-(parent===row?0:parent.position.y),w*u,h*u).node;
}

/** @param p 页面。@param body 纸面。@param f 当前对局。@param mask 技能弹窗挂点。
 * @returns 暂停名单的可滚动视口。摘要可独立展开，点击技能不触发折叠。
 */
function lineup(p:Page, body:Node, f:Fight, mask:Node) {
  const {content,view}=scroll(body,'Lineup',0,-54.5,330,366,366);
  const rows:{row:Node;details:Node;size:number;arrow:Node}[]=[];
  const arrange=()=>{
    let offset=0;
    for(const {row,details,size,arrow} of rows) {
      row.setPosition(0,-44-offset);
      arrow.angle=details.active?180:0;
      offset+=89.375+(details.active?size:0);
    }
    const h=Math.max(366,offset);
    const box=content.getComponent(UITransform)!;
    box.height=h;
    view.elastic=h>366;
    view.stopAutoScroll();
    content.setPosition(0,Math.max(183,Math.min(h-183,content.position.y)));
    // 装入名单和展开详情都会移动后续行。按最终世界位置对齐字形，热区保留原始坐标。
    for (const {row} of rows) {
      for (const child of row.children) {
        const caption=child.getComponent(Label);
        if(caption) refreshLabel(caption);
      }
    }
  };
  for(let i=0;i<4;i++) {
    const pet=i===3, u=f.units[i];
    const id=pet?f.pet:u.id;
    const row=node(content,'Member'+i);
    const background=memberPaper(p,row);
    const card=rowArt(p,row,row,'memberCard');
    background.node.active=false;
    const details=node(row,'Details');
    const position=pet?'通灵兽':laneNames[u.lane];
    const level=pet?p.s.pets[id].rank+' 阶':'Lv.'+p.s.roster[id].lv+' · '+p.s.roster[id].star+' 星';
    const fmt=(n:number)=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,',');
    const stat=pet?'威力 '+fmt(f.value):'攻击 '+fmt(u.atk);
    const lines=[position+'　'+level+'　'+stat,slotSkill(id)+'　'+abilityEffect(id,false),
      '觉醒技 · '+finisher(id)+'　'+abilityEffect(id,true)];
    const size=lines.reduce((n,line)=>n+Math.ceil(line.length/19)*21,15);
    plate(details,'Divider',305,1,-40,new Color(201,135,66));
    const desc=textAt(details,'Description',lines.join('\n'),0,-40-size/2,15,brown,294);
    desc.horizontalAlign=Label.HorizontalAlign.LEFT;
    details.active=false;
    // summary 和双技能属于同一网格行，中心均在首张卡片上边沿以下 42.45。
    tap(row,'Summary',-67.16,1.35,170.92,79.45,()=>{
      details.active=!details.active;
      card.active=!details.active;
      background.node.active=details.active;
      const extra=details.active?size:0;
      background.height=176+extra*2;
      background.node.setPosition(0,-extra/2);
      arrange();
    });
    const face=roundPortrait(p,row,-122,1,62,id);
    face.grayscale=!pet&&!u.hp;
    alignCaption(title(row,'Name',names[id],-80.42+names[id].length*11.46,pet?11.3:19.6,22.9));
    const arrow=p.art.pic(row,'road.cursor',-80+names[id].length*22.9+11,pet?11:18,12,10.6).node;
    rows.push({row,details,size,arrow});
    if (!pet) {
      const bar=p.art.pic(row,'bar.ally.track',-33,-5,103,14).node;
      const width=98*u.hp/u.max;
      if(width>0) {
        const hp=p.art.pic(bar,'bar.ally.hp',(width-98)/2,0,width,10);
        // CSS 以 115% × 150% 居中，裁掉原素材透明边。
        const cropped=hp.spriteFrame!.clone(),r=cropped.rect;
        cropped.rect=new Rect(r.x+r.width*.065,r.y+r.height/6,r.width/1.15,r.height/1.5);
        hp.spriteFrame=cropped;
        bar.on(Node.EventType.NODE_DESTROYED,()=>cropped.destroy());
      }
      alignCaption(textAt(row,'Stat',(u.hp?fmt(u.hp):'倒下')+' / '+fmt(u.max),-33.15,-22.15,15.6,brown),true);
    } else {
      alignCaption(textAt(row,'Power','威力',-50,-16,15.6,crimson));
      alignCaption(textAt(row,'Stat',fmt(f.value),-15.95,-15.6,15.6,crimson),true);
    }

    for (const big of [false,true]) {
      const b=tap(row,big?'Special':'Basic',big?121.48:55.53,1.35,62.25,79.45,()=>inspectAbility(p,mask,id,big));
      const icon=node(b,'Icon',0,10);
      icon.getComponent(UITransform)!.setContentSize(50,50);
      icon.addComponent(Mask).type=Mask.Type.GRAPHICS_STENCIL;
      const g=icon.getComponent(Graphics)??icon.addComponent(Graphics);
      g.clear();g.roundRect(-25,-25,50,50,8);g.fill();
      p.art.pic(icon,skill(id,big),0,0,50,50);
      rowArt(p,row,b,'moveRim',big?65.95:0);
      rowArt(p,row,b,big?'specialBrush':'basicBrush');
    }
  }
  arrange();
  return view.node;
}

/** @param parent 卡片。@param value 效果说明。@param x,y 文本区左边与中线。
 * @param width 可用宽度。@param size 字号。@param highlight 是否全红。@returns 无。按数值分词换行，保留红色强调。
 */
function description(parent:Node,value:string,x:number,y:number,width:number,size:number,highlight=false) {
  const lines:{word:string;red:boolean;w:number}[][]=[[]];
  let used=0;
  const words=value.match(/\d+(?:\.\d+)?%?|./gu)??[];
  for(const [index,word] of words.entries()) {
    const red=highlight||/^\d/.test(word);
    const w=Array.from(word).reduce((sum,c)=>sum+size*(c===' '?0.26:c==='%'?.92:c.charCodeAt(0)<128?.59:1),0);
    // HTML 的 pretty 换行会将句尾百分比和前一个汉字留在同一行，避免标点单独占行。
    const suffix=words[index+1]===' '&&/^\d+%$/.test(words[index+2])&&words[index+3]==='。'
      ?size*(.26+(words[index+2].length-1)*.59+.92+1):0;
    if(used&&used+w+suffix>width&& !/[。！、，]/.test(word)) {lines.push([]);used=0;}
    const line=lines[lines.length-1],prev=line[line.length-1];
    if(prev&&prev.red===red){prev.word+=word;prev.w+=w;}
    else line.push({word,red,w});
    used+=w;
  }
  lines.forEach((line,i)=>{
    let left=x;
    for(const run of line) {
      const label=textAt(parent,'Description',run.word,left+run.w/2,y+((lines.length-1)/2-i)*size*1.17-1,size,run.red?crimson:brown);
      alignCaption(label,/^\d/.test(run.word));
      left+=run.w;
    }
  });
}

/** @param p 当前页面。@param row 条目。@param name 卷名。@param x 左端位置。@param y 条目内高度。@returns 无。 */
function tag(p:Page,row:Node,name:string,x:number,y:number) {
  const long=name.length>2,w=long?118:92;
  p.art.pic(row,long?'tome.long':'tome.short',x+w/2,y,w,29.5);
  alignCaption(title(row,'Name',name,x+w/2,y-1,21));
}

/** @param p 当前页面。@param parent 遮罩挂点。@param name 路径。@param f 当前战斗。@param resume 恢复先前画面。
 * @returns 本局秘卷对话框，可以从战场和选择页分别打开。
 */
export function learned(p:Page,parent:Node,name:string,f:Fight,resume:()=>void) {
  const empty=!f.scrolls.length;
  const {body,mask,dismiss}=sheet(p,parent,name,empty?'empty':'scrolls',resume,false,empty?428.5-(p.bottom+299.5-(p.top+p.bottom)/2):undefined);
  if (!empty) p.art.pic(body,'guide.stagePlate',0,192,201,29);
  if (!empty) alignCaption(title(body,'Count','已习得 '+f.scrolls.length+' 卷',-1,192,16.77,paper));
  const marks:Record<string,[string,string]>={
    fire:['tome.flame','普攻点燃目标。'],guard:['recap.shield',scrollBook.guard[2].replace('受到的伤害降低','减伤')],
    sun:['tome.rain','忍者技能召唤火雨。'],fortune:['tome.wind',''],
  };
  f.scrolls.forEach((k,i)=>{
    const row=node(body,'Owned'+i,0,119-100.6*i);
    const small=compactBox(p,'learnedRow');
    if(p.art.boxes.learnedRow||small) {
      const unit=small?390/360:1, [,top,,h]=small||p.art.boxes.learnedRow;
      // 首行以图集真实透明边界定位，后续各行由 CSS 网格的 23.6% 高度和 1.65% 外边距决定。
      const center=small?320:428.5;
      const y=(center-top-h/2-Math.round(i*100.6/unit))*unit;
      part(p,row,'learnedRow',0,y-row.position.y);
    }
    else p.art.pic(row,'tome.paper',0,0,329,95);
    const art=p.art.get(seal(k)).rect,scale=Math.min(100/art.width,84/art.height);
    p.art.pic(row,seal(k),-106,0,art.width*scale,art.height*scale);
    const [,name,full]=scrollBook[k],mark=marks[k],state=progress(f,k);
    tag(p,row,name,-51,mark?11:19);
    if(mark) p.art.pic(row,mark[0],126,0,54,54);
    description(row,mark?mark[1]||state:full+(state?' '+state:''),-51,-16,mark?148:206,mark?17.16:15.6,k==='fortune');
  });
  const resumeKey=tap(body,'Resume',0,empty?-200.13:-269.5,empty?294:248,empty?101:51,dismiss);
  if(f.phase==='draft') {
    if(empty) {
      plate(body,'Hint',235,30,-126.5,new Color(255,236,202));
      textAt(body,'Choose','从三卷中任选一卷',0,-126.5,19,brown);
      p.art.pic(resumeKey,'art.spin',0,0,294,98);
    } else p.art.pic(resumeKey,'mini.sun',0,0,248,51);
    title(resumeKey,'Back','返回选卷',0,empty?5:1,empty?39.5:29.35);
  }
  return mask;
}

/** @param f 暂停快照。@returns 仅列存活单位上仍生效的状态，与原版一样按战斗时钟向上取整到十分之一秒。 */
function activeEffects(f:Fight):string[] {
  const lines=new Set<string>();
  const timed=(effect:string,until:number)=>{
    if(until>f.time) lines.add(effect+'，剩余 '+(Math.ceil((until-f.time)*10)/10).toFixed(1)+' 秒');
  };
  timed('我方全队减伤 65%',f.guard);
  timed('我方全队攻击提高 35%',f.buff);
  for(const foe of living(f.enemies)) {
    const who=foe.boss?names[foe.id]:laneNames[foe.lane]+'敌人';
    if(foe.boss&&f.enraged) lines.add(who+'狂暴，出招间隔缩短');
    timed(who+'冰封',foe.frozenUntil);
    timed(who+'中蝶毒，受伤增加 45%',foe.weakUntil);
  }
  return [...lines];
}

/** @param p 页面。@param body 暂停页。@param f 当前战斗。@returns 带动态说明的滚动区。
 * 静态说明按原版卡片之间的透明横缝分段，变化的条目整段替换，避免旧数值透到新文字下。
 */
function guide(p:Page,body:Node,f:Fight) {
  // 对齐原版首张图解上边框。图集裁切去掉了一行空白，滚动视口也要相应下移。
  const compact=compactBox(p,'rulesList'), unit=compact?390/360:1;
  const width=compact?compact[2]*unit:328;
  const top=compact?Math.round((.5-.29)*65.78*9.75/unit)*unit:133.5;
  const {content,view}=scroll(body,'Guide',0,top-186,width,372,1208);
  let offset=0;
  /** @param from,to 原 328 × 1196 图解中的起止行。@returns 无，裁切帧随滚动区一起释放。 */
  const diagram=(from:number,to:number)=>{
    // 切片以当前图集的原生像素为单位，两个相邻段共享取整后的分界行，不重复缩放。
    const first=Math.round(from/unit),rows=Math.round(to/unit)-first;
    const height=rows*unit;
    const img=p.art.pic(content,compact?'short.rulesList':'ui.rulesList',0,-offset-height/2,width,height);
    const frame=img.spriteFrame!.clone(),r=frame.rect;
    frame.rect=new Rect(r.x,r.y+first,r.width,rows);
    img.spriteFrame=frame;
    content.on(Node.EventType.NODE_DESTROYED,()=>frame.destroy());
    offset+=height;
  };
  /** @param name 原版小节名。@param text 实时正文。@returns 无，按当前字体实际换行高度排下一节。 */
  const section=(name:string,text:string)=>{
    const block=node(content,'Rule',0,-offset);
    const bg=p.art.pic(block,'trim.inset',0,0,328,64);
    const rim=bg.spriteFrame!.clone();
    rim.insetTop=rim.insetBottom=rim.insetLeft=rim.insetRight=16;
    bg.spriteFrame=rim;bg.type=Sprite.Type.SLICED;
    block.on(Node.EventType.NODE_DESTROYED,()=>rim.destroy());
    p.art.pic(block,'guide.section',0,-19,329,36.3);
    const caption=title(block,'Heading',name,-122,-17.5,name.length>5?16.1:21.25,paper);
    caption.node.getComponent(UITransform)!.setAnchorPoint(0,.5);
    const desc=textAt(block,'Description',text,0,-37.25,15.6,brown,305);
    desc.horizontalAlign=Label.HorizontalAlign.LEFT;
    desc.lineHeight=18.1;
    const box=desc.node.getComponent(UITransform)!;
    box.setAnchorPoint(.5,1);
    desc.updateRenderData(true);
    const height=44.5+Math.max(box.height,18.1);
    bg.node.getComponent(UITransform)!.height=height-2;
    bg.node.setPosition(0,1-height/2);
    offset+=height;
  };
  diagram(0,372);
  // 与 HTML battleOrder 一致，技能顺序为第三、第一、第二位，三连图取最右一位。
  const ids=[2,0,1].map(k=>slotId(f,k));
  ids.forEach((id,i)=>{
    if(id!==[1,2,0][i]) roundPortrait(p,content,-117+65.5*i,-210,58,id);
  });
  if(ids[2]!==0) {
    for(const x of [-122,-44,34]) roundPortrait(p,content,x,-344,40,ids[2]);
    roundPortrait(p,content,122,-344,40,ids[2]);
  }
  const boss=stages[f.index].boss;
  if(boss===nightBoss) roundPortrait(p,content,115,-86,58,boss);
  const effects=activeEffects(f);
  if(effects.length) section('当前状态',effects.join('\n'));
  if(f.scrolls.includes('focus')) section('普攻蓄力','命中 +'+(BASIC_GAIN+4)+' 查克拉，满 '+CHAKRA_MAX+
    ' 点转一次。只计全队普攻连击，超过 '+COMBO_WINDOW+' 秒未命中或换波时断连。');
  else diagram(372,470);
  diagram(470,730);
  if(f.scrolls.includes('crush')) section('生命与韧性',
    '红条含援军生命，点按查看血量和守关进度。击倒小怪后援军陆续进场，击退一波自动回血。\n'+
    '金条代表首领韧性。霸体时受伤不会后仰或被击退，仍可冰封。打空金条可打断出招并破防 '+BREAK_DURATION+
    ' 秒，后续伤害提高 '+breakBonus(f)+'%。');
  else diagram(730,883);
  diagram(883,1027);
  section(names[boss]+'·'+bossTraits[boss].move,bossTraits[boss].hint);
  const rate=reelStarPercent(f);
  section('每格概率','万能星 '+rate+'%，四种头像各 '+(100-rate)/4+'%。');
  textAt(content,'Stats','本局转动 '+f.spins+' 次　觉醒 '+f.awakenings+' 次',0,-offset-19.5,15.6,brown);
  content.getComponent(UITransform)!.height=offset+39;
  return view;
}

/** @param p 画布。@param f 对局。@param rules 是否显示说明。@param resume 继续战斗。@param leave 撤退。
 * @returns 在同一遮罩中切换说明和阵容，不触发计时器。
 */
export function pause(p:Page, f:Fight,rules:boolean,resume:()=>void,leave:()=>void) {
  const {body,mask,dismiss}=sheet(p,p.root,'Pause',rules?'rules':'paused',resume,false);
  const board=body.children[0];
  p.art.pic(body,'guide.stagePlate',0,192,201,32);
  alignCaption(title(body,'Wave',stages[f.index].name+' · 第'+(f.transition?.wave??f.wave)+'/5波',0,191,16.77,paper),true);
  const team=lineup(p,body,f,mask);
  const view=guide(p,body,f);
  const toggle=(show:boolean)=>{
    view.node.active=show;
    team.active=!show;
    other.active=show;
    squad.active=!show;
  };
  const other=rules?board:part(p,body,'rules',board.position.x,board.position.y).node;
  const squad=rules?part(p,body,'paused',board.position.x,board.position.y).node:board;
  other.setSiblingIndex(0); squad.setSiblingIndex(0);
  toggle(rules);
  tap(body,'Info2',-77.65,156.25,155.3,53.4,()=>toggle(false));
  tap(body,'Info3',77.65,156.25,155.3,53.4,()=>toggle(true));
  tap(body,'Retreat',-87.4,-269.5,143,51,leave);
  tap(body,'Resume',72.75,-269.5,171,51,dismiss);
  return mask;
}

/** @param p 页面。@param f 对局。@param learn 交由会话验证选择并解除冻结。@returns 选卷面板。 */
export function draft(p:Page,f:Fight,learn:(k:string)=>void) {
  const mask=plate(p.root,'Draft',p.width+20,p.height+20,0,veil);
  mask.on(Node.EventType.TOUCH_START,()=>{});
  const cy=p.bottom+299.5;
  const skin=f.wave===4?'forbidden':'draft',compact=compactBox(p,skin);
  // 透明边界按原画布取整，底部保留 1.4rem 的安全区间距，触控仍以未裁切的面板为准。
  const [left,top,w,h]=compact||p.art.boxes[skin], unit=compact?390/360:1;
  const base=compact?640:844-8.2963*9.75*.42;
  part(p,mask,skin,(left+w/2)*unit-195,p.bottom+(base-top-h/2)*unit);
  f.options.forEach((k,i)=>{
    const card=node(mask,'Pick'+i,0,cy+94.4-114.1*i);
    // 空白行切图已含右侧箭头，末尾百分比在紧凑排版中会略微收窄正文区域。
    const narrow=/\d+%。$/.test(scrollBook[k][2]);
    const shortRow=compactBox(p,'row');
    if(shortRow) part(p,card,'row',0,0);
    else part(p,card,'row',narrow?-1.5:0,0,narrow?333:336,106);
    const icon=p.art.pic(card,seal(k),-109,0,91,91);
    const r=icon.spriteFrame!.rect;
    icon.node.getComponent(UITransform)!.width=Math.min(102,91*r.width/r.height);
    const [,name,desc]=scrollBook[k],boss=stages[f.index].boss;
    const counter=bossTraits[boss]?.counters.includes(k);
    const y=desc.length<12?11:20;
    tag(p,card,name,narrow?-54:-53,y);
    if(counter) title(card,'Counter','克制'+names[boss],name.length>2?98:72,y,14,crimson);
    description(card,desc,narrow?-54:-53,-16,narrow?182:184,15.6);
    tap(card,'Learn',0,0,336,109,()=>learn(k));
  });
  const owned=f.scrolls.map(k=>scrollBook[k][1]).join(' · ')||'暂无';
  const button=tap(mask,'Owned',0,cy-236.8,289,51.5,()=>{
    // HTML 选卷页和已习得页共用一个遮罩，返回时保留本次随机卡片。
    const children=[...mask.children],background=mask.getComponent(Graphics)!;
    background.enabled=false;
    children.forEach(child=>child.active=false);
    learned(p,mask,'Scrolls',f,()=>{
      background.enabled=true;
      children.forEach(child=>child.active=true);
    });
  });
  part(p,button,'owned',0,0);
  alignCaption(title(button,'Caption','已习得　'+owned,0,0,16,paper,251));
  return mask;
}
