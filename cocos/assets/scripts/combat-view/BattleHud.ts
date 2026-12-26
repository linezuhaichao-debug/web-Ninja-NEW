import { Color, Graphics, Label, Mask, Node, Rect, Sprite, UIOpacity, UITransform, view } from 'cc';
import { gold, ink, label, node, paper, plate } from '../arena/Controls';
import { BANNER_DURATION, RESULT_HOLD, WAVE_INTRO_DURATION, waveStatus, reelStops } from '../domain/battle/BattleConfig';
import { finisher } from '../domain/battle/Reels';
import { tap, textAt } from '../views/Layout';
import type { Page } from '../views/Layout';
import { flipOffset, portrait, ReelWindow, snapBattleImage } from './ReelWindow';
import { TomeRail } from './TomeRail';
import { part, title } from '../views/Skin';
import type { Raid } from '../app/Raid';
import { ease } from './Field';
import { realmFraction } from './Shot';
import type { Field } from './Field';
import { BattleCues, roundPortrait } from './BattleCues';

const dim = new Color(224,224,224);

/**
 * @param item 横幅上已经按设计尺寸排版的文字。@param density 旋转前的字形采样倍率。
 * @returns 无。仅初始化时提高字形纹理密度，反向缩放保持布局和翻转轴不变。
 * field.css 的 .48rem 描边居中，Cocos 的 outlineWidth 取外侧一半。
 */
function stripLettering(item:Label,density:number) {
  item.fontSize*=density;
  item.lineHeight*=density;
  item.enableOutline=true;
  item.outlineColor=ink;
  item.outlineWidth=2.34*density;
  item.node.setScale(1/density,1/density,1);
}

/** 战斗 HUD 对应原版 orders 和 waveInfo。只读取对局状态，资源消耗由 Raid 完成。 */
export class BattleHud {
  private readonly wave: Label;
  private readonly bar:Node;
  private readonly deck:Node;
  private readonly enemy: Label;
  private readonly portrait: Sprite;
  private readonly face:Node;
  private readonly life: Node;
  private readonly speed: Label;
  private readonly auto: Label;
  private readonly command: Label;
  private readonly charges: Label;
  private readonly ready: Sprite;
  private readonly chakra: Graphics;
  private readonly slots: ReelWindow[] = [];
  private readonly tomes:TomeRail;
  private readonly combo: Node;
  private digits = -1;
  private readonly info:Node;
  private readonly intro: Sprite;
  private readonly introClip:UITransform;
  private readonly faded:Sprite;
  private previous=-1;
  private readonly banner: Node;
  private readonly strip: Sprite;
  private readonly heading: Label;
  private readonly cues:BattleCues;
  private readonly stripFace:Sprite;
  private readonly caption:Label;
  private readonly finished:UIOpacity;
  private readonly outcome:Label;
  private readonly short:boolean;
  private mana = -1;

  /** @param p 画布。@param field 战场尺寸。@param raid 本局。@param inspect 查看暂停、卷印或技能。 */
  constructor(private readonly p: Page, private readonly field: Field, private readonly raid: Raid, inspect: (section: number) => void) {
    const { root, top, bottom, art } = p;
    this.short=p.width/p.height>18/35;
    const bar = this.bar = node(root, 'Hud', 0, top - 27.4);
    const info = this.info = node(bar,'WaveInfo');
    part(p, tap(bar,'Pause',-157,0,58,44,()=>inspect(0)), 'pause', 0,0);
    snapBattleImage(part(p,info,'wave',-93,0));
    this.wave = textAt(info,'Wave','',-85,0,16.4);
    this.wave.isBold=false;
    const control = (name:string,x:number,fn:()=>void) => {
      const b = tap(bar,name,x,0,60,44,fn);
      const bg=art.pic(b,'road.pill',0,0,56.55,28.18);
      if(this.short) snapBattleImage(bg);
      return title(b,'Value','',0,1,19,paper);
    };
    this.speed = control('Speed',93,()=>{raid.speed = raid.speed === 1 ? 2 : 1;});
    this.auto = control('Auto',157,()=>{raid.auto = !raid.auto;});
    const backing=node(info,'Shadow',8,-29.5);
    for(let i=0;i<17;i++){
      const c=new Color(11,25,53,Math.round(i<7?225-5*i:190*(17-i)/10));
      plate(backing,'Tone',13.1,26,0,c).setPosition(-153+i*13,0);
    }
    part(p,info,'unit',-151,-42.7);
    this.face=node(info,'Boss');
    this.portrait = roundPortrait(p,this.face,-150.58,-42.56,54.5);
    this.enemy = title(info,'Name','',-81,-29,19,paper,90);
    const track = art.pic(info,'bar.enemy.track',25.2,this.short?-49.37:-49.62,288.13,16.95);
    const border=track.spriteFrame!.clone();
    border.insetLeft=border.insetRight=7.5;
    border.insetBottom=border.insetTop=5.36;
    track.spriteFrame=border;track.type=Sprite.Type.SLICED;
    info.on(Node.EventType.NODE_DESTROYED,()=>border.destroy());
    const hp=art.pic(track.node,'bar.enemy.hp',0,0,284,this.short?12.675:11.75);
    const cropHp=hp.spriteFrame!.clone(),r=cropHp.rect;
    cropHp.rect=new Rect(r.x+r.width*.065,r.y+r.height*.125,r.width/1.15,r.height*.75);
    hp.spriteFrame=cropHp;this.life=hp.node;
    info.on(Node.EventType.NODE_DESTROYED,()=>cropHp.destroy());
    this.combo = node(bar,'Combo',-154,27-Math.max(184.275,field.height*.445));
    this.cues=new BattleCues(p,info,bar,field.height);
    this.enemy.enableOutline=true; this.enemy.outlineColor=ink;

    const deck = this.deck = node(root,'Deck',0,bottom);
    deck.setScale(1,field.dock/258,1);
    // 长屏底板切图从 y=553 到 810，裁掉了顶部一个透明行。还原裁切高度，保留交互层的 CSS 尺寸。
    const baseHeight=this.short?258:258*257/(26.5*9.75);
    part(p,deck,'deck',0,baseHeight/2,390,baseHeight);
    this.tomes=new TomeRail(p,deck,inspect,field.reduced);
    // SVG 的非等比视口使用亚像素中心。保留底板坐标，只校正原生描边与 SVG 的采样位置。
    this.chakra=node(deck,'Chakra',0,258*(1-.34*145/190)-(this.short?.5:.75)).addComponent(Graphics);
    this.chakra.lineCap=Graphics.LineCap.ROUND;
    for (const x of [-163.8,163.8]) {
      const seal=node(deck,'End',x,258*(1-.2665)-(this.short?.4:.25));
      seal.setScale(1,1/deck.scale.y,1);
      for(const [w,c] of [[31.4,new Color(41,22,38)],[28.47,new Color(255,205,85)],[25.35,new Color(102,48,16)]] as const) plate(seal,'Ring',w,w,w>31?-.975:0,c,w/2);
      art.pic(seal,'road.energy',0,0,22.62,22.62).node.setScale(x>0?-1:1,1,1);
    }
    for (let i=0;i<3;i++) {
      const cell=node(deck,'Cell'+i,109.421*(i-1),139.32);
      this.slots.push(new ReelWindow(cell,art,i,p.sound));
    }
    const btn=tap(deck,'Spin',0,51,215,72,()=>raid.spin());
    btn.setScale(1,1/deck.scale.y,1);
    const face=art.pic(btn,'art.spin',0,0,214.5,71.28);
    face.color=dim;
    this.ready=part(p,btn,'key',this.short?0:-.5,0);
    this.faded=part(p,btn,'key',this.short?0:-.5,0);
    this.faded.grayscale=true;
    this.faded.color=new Color(224,224,224,115);
    this.command=title(btn,'Command','',0,15.94,25.155);
    const badge=art.pic(btn,'detail.counter',0,-8.2,53,16.4).node;
    // ui.key 含静态“转动”字样，使用已裁好的尺寸。转动期间只对齐空白底图和计数牌。
    if(this.short) for(const picture of [face,this.faded,badge.getComponent(Sprite)!]) snapBattleImage(picture);
    this.charges=label(badge,'Charges','',0,13.65);
    this.charges.isBold=false;
    this.charges.node.getComponent(UITransform)!.setContentSize(55,17);
    const clip=node(root,'WaveClip',0,top-field.height*.431);
    this.introClip=clip.getComponent(UITransform)!;
    this.introClip.setContentSize(this.short?234:257.4,160);
    clip.addComponent(Mask).type=Mask.Type.GRAPHICS_RECT;
    this.intro=art.pic(clip,'battle.wave1',0,0,this.short?234:257.4);
    this.banner=node(root,'Banner',0,top-field.height*.365);
    // field.css 的横幅采用 border-box。两档截图的边框均为 2 CSS 像素，内图按内容区居中裁切。
    const h=Math.min(112.125,field.height*.25),width=390*1.08;
    const scale=view.getScaleX()||1,edge=Math.max(1,Math.floor(.28*9.75*scale))/scale,body=h-2*edge;
    plate(this.banner,'Border',width+2.925,h+2.925,0,paper);
    plate(this.banner,'Frame',width,h,0,ink);
    const crop=node(this.banner,'Art');
    crop.getComponent(UITransform)!.setContentSize(width,body);
    crop.addComponent(Mask).type=Mask.Type.GRAPHICS_RECT;
    this.strip=art.pic(crop,'art.strip',0,0,width);
    const faceMask=node(crop,'Portrait',-width*.26,0);
    faceMask.getComponent(UITransform)!.setContentSize(width*.48,body);
    faceMask.addComponent(Mask).type=Mask.Type.GRAPHICS_RECT;
    this.stripFace=art.pic(faceMask,portrait(0),0,-(width*.48-body)*.15,width*.48,width*.48);
    this.banner.angle=5;
    // 原版的 span 和 strong 共用基线，两个字号不能按同一中心线摆放。
    this.caption=title(this.banner,'Mark','觉醒 ·',0,-h*.4+13.5,23.985,Color.WHITE);
    this.heading=title(this.banner,'Title','',width*.43+2.19,-h*.4+15.625,30.42,new Color(255,214,65));
    stripLettering(this.caption,1.5);
    stripLettering(this.heading,2);
    this.heading.node.getComponent(UITransform)!.setAnchorPoint(1,.5);
    const result=node(root,'Finish',0,top-Math.max(144,field.height*.35));
    art.pic(result,'fx.toast.ink',0,0,314,59);
    const outcome=title(result,'Result','',0,0,35,gold);
    this.finished=outcome.node.parent!.addComponent(UIOpacity);
    this.outcome=outcome;
    outcome.enableOutline=true; outcome.outlineColor=ink; outcome.outlineWidth=3;
  }

  /** @param value 查克拉百分比。@returns 无。二次弧线按原版 SVG 控制点换算，槽和填充共享路径。 */
  private gauge(value: number) {
    if (value===this.mana) return;
    this.mana=value;
    const g=this.chakra;
    g.clear();
    const stroke=(pct:number,width:number,color:Color,dy=0)=>{
      if (pct<=0) return;
      g.lineWidth=width; g.strokeColor=color;
      g.moveTo(-154,dy);
      for (let i=1;i<=Math.ceil(pct);i++) {
        const t=Math.min(i,pct)/100;
        g.lineTo(-154+308*t,dy+50.8*t*(1-t));
      }
      g.stroke();
    };
    stroke(100,24.9,ink,-.92);stroke(100,22.6,new Color(133,51,20),-.92);stroke(100,21.7,gold,.46);
    stroke(100,18,paper,-.46);stroke(100,18,new Color(11,13,36),.46);stroke(100,13.85,new Color(24,55,85),-.46);
    stroke(value,12.93,new Color(0,142,188));stroke(value,11.08,new Color(4,223,237),.92);
    stroke(value,6.46,new Color(115,251,255),2.77);stroke(value,2.31,new Color(225,255,255),4.62);
    // 沿用 chakraRail 原 SVG 的五段刻度，最外侧向内倾斜两个单位。
    g.lineCap=Graphics.LineCap.BUTT;
    g.lineWidth=1.56;g.strokeColor=new Color(8,36,65,166);
    for (const [x,y,dx] of [[236,116,2],[368,107,1],[500,104,0],[632,107,-1],[764,116,-2]]) {
      const sy=258*.34/190;
      g.moveTo((x-500)*.39,(145-y)*sy);
      g.lineTo((x+dx-500)*.39,(118-y)*sy);
      g.stroke();
    }
    g.lineCap=Graphics.LineCap.ROUND;
  }

  /** @returns 无。停轮之前保留万能星，第三格停稳再显示转换结果。 */
  render(): void {
    const f=this.raid.fight, art=this.p.art;
    const w=waveStatus(f);
    const close=!!f.awake&&realmFraction(f.awake.cast.id,f.awake.elapsed)===1;
    this.bar.active=this.deck.active=!close;
    const ratio=Math.max(0,Math.min(1,w.hp/w.max));
    this.life.setScale(ratio,1,1);
    this.life.setPosition((ratio-1)*142,0);
    const wave=f.transition?.wave??f.wave;
    const show=!!f.transition||(f.wave===1&&f.phase==='battle'&&!f.spins&&f.sceneTime<WAVE_INTRO_DURATION);
    const cut=f.banner;
    const turn=cut?Math.min(1,Math.max(0,(cut.elapsed/BANNER_DURATION-.13)/.32)):0;
    const covered=show||turn>=.5;
    this.wave.string=wave+'/5';
    this.info.active=f.phase!=='draft'&&!f.transition;
    this.face.active=!!w.boss;
    if (w.boss) this.portrait.spriteFrame=art.get(portrait(w.boss.id));
    this.enemy.string=w.name;
    this.enemy.node.setPosition(-118.88+9.31*w.name.length,-29.34);
    this.cues.refresh(f,w.boss,covered,w);
    this.auto.string=this.raid.auto?'自动中':'自动';
    this.auto.fontSize=this.raid.auto?15:19;
    this.auto.color=this.raid.auto?gold:paper;
    this.speed.string=this.raid.speed+'×';
    this.combo.active=f.combo>1&&!covered&&f.phase!=='draft';
    if (this.combo.active&&this.digits!==f.combo) {
      this.digits=f.combo;
      for (const n of [...this.combo.children]) n.destroy();
      const num=String(f.combo);
      const h=this.short?Math.min(67.275,this.field.height*.145):Math.min(73.125,this.field.height*.18);
      const width=77*h/73.125, size=Math.min(h*.9,(164-width+12.675*(num.length-1))/num.length);
      num.split('').forEach((d,i)=>art.pic(this.combo,'battle.digit'+d,(size-12.675)*i+size/2-33,0,size,h));
      art.pic(this.combo,'battle.combo',size+(size-12.675)*(num.length-1)+width/2-40.8,0,width,h*.65);
    }
    const r=f.spin;
    this.ready.node.active=!r&&!f.transition;
    const enabled=!r&&f.chances>0&&f.phase==='battle';
    this.ready.color=enabled?Color.WHITE:dim;
    this.faded.node.active=!enabled;
    if(!this.short) this.faded.node.setPosition(this.ready.node.active?-.5:0,0);
    this.faded.spriteFrame=art.get(this.ready.node.active?'ui.key':'art.spin');
    if(this.previous>=0&&f.chances>this.previous&&!r&&!f.outro) this.p.sound(3);
    this.previous=f.chances;
    this.command.string=f.transition?'待 战':!r?'':f.activeTime-r.start<reelStops[2]?'转动中':
      r.triple?'觉醒中':r.index?'施放中':'结印中';
    this.charges.string='×'+f.chances;
    this.gauge(!f.outro&&f.activeTime<(f.fullUntil??0)?100:f.chakra);
    this.slots.forEach(slot=>slot.render(f));
    this.tomes.render(f);
    this.introClip.node.active=show;
    if (show) {
      this.intro.spriteFrame=art.get(wave===5?'battle.boss':'battle.wave'+wave);
      const t=(f.transition?.elapsed??f.sceneTime)/WAVE_INTRO_DURATION;
      const enter=this.field.reduced?1:ease(t,0,.18),leave=this.field.reduced?0:ease(t,.82,1);
      const wide=this.short?234:257.4, x=(enter+leave-1)*wide/2;
      this.introClip.width=Math.max(.01,(enter-leave)*wide);
      this.introClip.node.setPosition(x,this.p.top-this.field.height*.431);
      this.intro.node.setPosition((enter+leave-1)*18-x,0);
    }
    if (cut&&turn>=.5&&!this.banner.active) this.p.sound(1);
    this.banner.active=!!cut&&turn>=.5;
    if (cut) {
      // 先按 CSS 透视计算局部纵向偏移，再按横幅自身的 -5° 旋转换算到场景。
      const dy=this.field.reduced?0:flipOffset(turn,Math.min(112.125,this.field.height*.25));
      this.banner.setPosition(-dy*Math.sin(Math.PI/36),this.p.top-this.field.height*.365+dy*Math.cos(Math.PI/36));
      this.banner.setScale(1,this.field.reduced?1:Math.max(.001,-Math.cos(turn*Math.PI)),1);
      this.strip.spriteFrame=art.get(cut.cast.id===0?'art.strip':'fx.cast.speed');
      this.stripFace.node.active=cut.cast.id!==0;
      if (cut.cast.id!==0) this.stripFace.spriteFrame=art.get(portrait(cut.cast.id));
      this.heading.string=finisher(cut.cast.id);
      this.caption.node.setPosition(421.2*.43-54.2-this.heading.string.length*30.42,this.caption.node.position.y);
    }
    const age=f.outro?f.time-f.outro.titleAt:-1;
    this.finished.node.active=age>=0;
    if (age>=0) {
      this.outcome.string=f.lost?'败 北':'胜 利';
      this.outcome.color=f.lost?paper:gold;
      this.finished.opacity=Math.round(255*ease(age,0,.1)*ease(RESULT_HOLD-age,0,.15));
      this.finished.node.setScale(this.field.reduced?1:.78+.22*ease(age,0,.15),1,1);
    }
  }
}
