import { Color, Graphics, Label, Node, Sprite, UIOpacity } from 'cc';
import { gold, ink, label, node, paper, plate } from '../arena/Controls';
import { BANNER_DURATION, RESULT_HOLD, WAVE_INTRO_DURATION, waveStatus, reelStops } from '../domain/battle/BattleConfig';
import { finisher } from '../domain/battle/Reels';
import { tap, textAt } from '../views/Layout';
import type { Page } from '../views/Layout';
import { portrait, ReelWindow } from './ReelWindow';
import { TomeRail } from './TomeRail';
import { part, title } from '../views/Skin';
import type { Raid } from '../app/Raid';
import { ease } from './Field';
import { realmFraction } from './Shot';
import type { Field } from './Field';
import { BattleCues, roundPortrait } from './BattleCues';

const dim = new Color(209,198,181);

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
    this.short=p.height<758;
    const bar = this.bar = node(root, 'Hud', 0, top - 27);
    const info = this.info = node(bar,'WaveInfo');
    part(p, tap(bar,'Pause',-157,0,58,44,()=>inspect(0)), 'pause', 0,0);
    part(p,info,'wave',-93,0);
    this.wave = textAt(info,'Wave','',-85,0,15);
    const control = (name:string,x:number,fn:()=>void) => {
      const b = tap(bar,name,x,0,60,44,fn);
      plate(b,'Edge',56,27,0,gold,13);
      plate(b,'Lacquer',53,24,0,ink,12);
      return title(b,'Value','',0,1,19,paper);
    };
    this.speed = control('Speed',93,()=>{raid.speed = raid.speed === 1 ? 2 : 1;});
    this.auto = control('Auto',157,()=>{raid.auto = !raid.auto;});
    part(p,info,'unit',-151,-43);
    this.face=node(info,'Boss');
    this.portrait = roundPortrait(p,this.face,-151,-43,54);
    this.enemy = title(info,'Name','',-81,-29,19,paper,90);
    const track = art.pic(info,'bar.enemy.track',25,-50,288,17).node;
    this.life = art.pic(track,'bar.enemy.hp',0,0,284,13).node;
    this.combo = node(bar,'Combo',-154,27-Math.max(184.275,field.height*.445));
    this.cues=new BattleCues(p,info,bar,field.height);
    this.enemy.enableOutline=true; this.enemy.outlineColor=ink;

    const deck = this.deck = node(root,'Deck',0,bottom);
    deck.setScale(1,field.dock/258,1);
    part(p,deck,'deck',0,129,390,258);
    this.tomes=new TomeRail(p,deck,inspect,field.reduced);
    this.chakra=node(deck,'Chakra',0,190).addComponent(Graphics);
    for (const x of [-164,164]) art.pic(deck,'road.energy',x,190,23,23);
    for (let i=0;i<3;i++) {
      const cell=node(deck,'Cell'+i,109.5*(i-1),139.5);
      this.slots.push(new ReelWindow(cell,art,i,p.sound));
    }
    const btn=tap(deck,'Spin',0,51,215,72,()=>raid.spin());
    art.pic(btn,'art.spin',0,0,215,72).color=dim;
    this.ready=part(p,btn,'key',0,0);
    this.command=title(btn,'Command','',0,15,25);
    const badge=plate(btn,'Pill',55,16,-8,new Color(85,32,14),7);
    this.charges=label(badge,'Charges','',0,13);
    this.intro=art.pic(root,'battle.wave1',0,top-field.height*.431,this.short?234:257);
    this.banner=node(root,'Banner',0,top-field.height*0.37);
    const h=Math.min(112,field.height*.25);
    plate(this.banner,'Border',424,h+4,0,paper);
    plate(this.banner,'Frame',422,h+2,0,ink);
    this.strip=art.pic(this.banner,'art.strip',0,0,421,h-3);
    this.stripFace=art.pic(this.banner,portrait(0),-116,0,202,h-3);
    this.banner.angle=5;
    this.caption=title(this.banner,'Mark','觉醒 ·',12,-h/2+29,24,Color.WHITE);
    this.heading=title(this.banner,'Title','',106,-h/2+29,30,new Color(255,214,65));
    const result=node(root,'Finish',0,top-Math.max(144,field.height*.35));
    art.pic(result,'fx.toast.ink',0,0,314,59);
    const outcome=title(result,'Result','',0,0,35,gold);
    this.finished=outcome.node.parent!.addComponent(UIOpacity);
    this.outcome=outcome;
    for(const l of [this.heading,this.caption,outcome]) {
      l.enableOutline=true; l.outlineColor=ink; l.outlineWidth=3;
    }
  }

  /** @param value 查克拉百分比。@returns 无。二次弧线按原版 SVG 控制点换算，槽和填充共享路径。 */
  private gauge(value: number) {
    if (value===this.mana) return;
    this.mana=value;
    const g=this.chakra;
    g.clear();
    const stroke=(pct:number,width:number,color:Color)=>{
      if (pct<=0) return;
      g.lineWidth=width; g.strokeColor=color;
      g.moveTo(-154,0);
      for (let i=1;i<=Math.ceil(pct);i++) {
        const t=Math.min(i,pct)/100;
        g.lineTo(-154+308*t,51*t*(1-t));
      }
      g.stroke();
    };
    stroke(100,24,ink); stroke(100,22,gold); stroke(100,19,ink); stroke(100,14,new Color(24,55,85));
    stroke(value,13,new Color(0,142,188)); stroke(value,11,new Color(4,223,237));
    stroke(value,6,new Color(115,251,255)); stroke(value,2,new Color(225,255,255));
    g.lineWidth=1.6;g.strokeColor=new Color(8,36,65,166);
    for (let i=1;i<=5;i++) {
      const x=-154+308*i/6, y=51*i/6*(1-i/6);
      g.moveTo(x,y-6);g.lineTo(x,y+6);g.stroke();
    }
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
    this.enemy.node.setPosition(-119+9.5*w.name.length,-29);
    this.cues.refresh(f,w.boss,covered);
    this.auto.string=this.raid.auto?'自动中':'自动';
    this.auto.fontSize=this.raid.auto?15:19;
    this.auto.color=this.raid.auto?gold:paper;
    this.speed.string=this.raid.speed+'×';
    this.combo.active=f.combo>1&&!covered&&f.phase!=='draft';
    if (this.combo.active&&this.digits!==f.combo) {
      this.digits=f.combo;
      for (const n of [...this.combo.children]) n.destroy();
      const num=String(f.combo);
      const size=Math.min(this.short?56:66,125/num.length);
      num.split('').forEach((d,i)=>art.pic(this.combo,'battle.digit'+d,(size-12)*i,0,size,size*1.18));
      art.pic(this.combo,'battle.combo',size*.97+(size-12)*(num.length-1),0,77,48);
    }
    const r=f.spin;
    this.ready.node.active=!r&&!f.transition;
    this.ready.color=f.chances&&f.phase==='battle'?Color.WHITE:dim;
    this.command.string=f.transition?'待 战':!r?'':f.activeTime-r.start<reelStops[2]?'转动中':
      r.triple?'觉醒中':r.index?'施放中':'结印中';
    this.charges.string='×'+f.chances;
    this.gauge(!f.outro&&f.activeTime<(f.fullUntil??0)?100:f.chakra);
    this.slots.forEach(slot=>slot.render(f));
    this.tomes.render(f);
    this.intro.node.active=show;
    if (show) {
      this.intro.spriteFrame=art.get(wave===5?'battle.boss':'battle.wave'+wave);
      const t=(f.transition?.elapsed??f.sceneTime)/WAVE_INTRO_DURATION;
      const dx=this.field.reduced?0:(ease(t,0,.18)+ease(t,.82,1)-1)*18;
      this.intro.node.setPosition(dx,this.p.top-this.field.height*.431);
    }
    if (cut&&turn>=.5&&!this.banner.active) this.p.sound(1);
    this.banner.active=!!cut&&turn>=.5;
    if (cut) {
      this.banner.setScale(1,this.field.reduced?1:Math.max(.001,-Math.cos(turn*Math.PI)),1);
      this.strip.spriteFrame=art.get(cut.cast.id===0?'art.strip':'fx.toast.ink');
      this.stripFace.node.active=cut.cast.id!==0;
      if (cut.cast.id!==0) this.stripFace.spriteFrame=art.get(portrait(cut.cast.id));
      this.heading.string=finisher(cut.cast.id);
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
