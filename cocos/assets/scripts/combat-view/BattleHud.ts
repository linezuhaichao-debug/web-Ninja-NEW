import { Color, Graphics, Label, Node, Sprite } from 'cc';
import { gold, ink, jade, label, node, paper, plate } from '../arena/Controls';
import { waveStatus, bossOpening } from '../domain/battle/BattleConfig';
import { finisher, slotSkill } from '../domain/battle/Reels';
import { names } from '../domain/Catalog';
import { tap, textAt } from '../views/Layout';
import type { Page } from '../views/Layout';
import { portrait, ReelWindow } from './ReelWindow';
import { seal } from '../views/Artwork';
import { part, title } from '../views/Skin';
import type { Raid } from '../app/Raid';
import type { Field } from './Field';

const cyan = new Color(37,207,244);
const dim = new Color(179,161,146);

/** 战斗 HUD 对应原版 orders 和 waveInfo。只读取对局状态，资源消耗由 Raid 完成。 */
export class BattleHud {
  private readonly wave: Label;
  private readonly enemy: Label;
  private readonly portrait: Sprite;
  private readonly life: Node;
  private readonly speed: Label;
  private readonly auto: Label;
  private readonly command: Label;
  private readonly charges: Label;
  private readonly ready: Sprite;
  private readonly chakra: Graphics;
  private readonly slots: ReelWindow[] = [];
  private readonly tomes: Sprite[] = [];
  private readonly combo: Node;
  private digits = -1;
  private readonly info:Node;
  private readonly intro: Sprite;
  private readonly banner: Node;
  private readonly strip: Sprite;
  private readonly heading: Label;
  private readonly cue: Label;
  private until = 0;
  private mana = -1;

  /** @param p 画布。@param field 战场尺寸。@param raid 本局。@param inspect 查看暂停、卷印或技能。 */
  constructor(private readonly p: Page, field: Field, private readonly raid: Raid, inspect: (section: number) => void) {
    const { root, top, bottom, art } = p;
    const bar = node(root, 'Hud', 0, top - 27);
    const info = this.info = node(bar,'WaveInfo');
    part(p, tap(bar,'Pause',-157,0,58,44,()=>inspect(0)), 'pause', 0,0);
    part(p,info,'wave',-93,0);
    this.wave = textAt(info,'Wave','',-85,0,15);
    const control = (name:string,x:number,fn:()=>void) => {
      const b = tap(bar,name,x,0,60,44,fn);
      plate(b,'Edge',56,27,0,gold,13);
      plate(b,'Lacquer',53,24,0,ink,12);
      return label(b,'Value','',0,15,paper);
    };
    this.speed = control('Speed',93,()=>{raid.speed = raid.speed === 1 ? 2 : 1;});
    this.auto = control('Auto',157,()=>{raid.auto = !raid.auto;});
    part(p,info,'unit',-151,-43);
    this.portrait = art.pic(info,portrait(6),-151,-43,42,42);
    this.enemy = title(info,'Name','',-81,-29,17,paper,83);
    const track = art.pic(info,'bar.enemy.track',25,-50,288,17).node;
    this.life = art.pic(track,'bar.enemy.hp',0,0,284,13).node;
    this.combo = node(bar,'Combo',-142,-188);
    this.cue = textAt(bar,'Cue','',89,-102,16);
    for (const l of [this.enemy,this.cue]) { l.enableOutline = true; l.outlineColor = ink; }

    const deck = node(root,'Deck',0,bottom);
    deck.setScale(1,field.dock/258,1);
    part(p,deck,'deck',0,129,390,258);
    part(p,deck,'tomes',2,247.5);
    for (let i=0; i<4; i++) {
      const t=tap(deck,'Tome'+i,68.25*(i-1.5),i===0||i===3?247:254,65,55,()=>inspect(1));
      this.tomes.push(art.pic(t,seal(),0,0,40,40));
    }
    this.chakra=node(deck,'Chakra',0,190).addComponent(Graphics);
    for (const x of [-164,164]) art.pic(deck,'road.energy',x,190,23,23);
    for (let i=0;i<3;i++) {
      const cell=tap(deck,'Cell'+i,109.5*(i-1),139.5,76,76,()=>inspect(2));
      this.slots.push(new ReelWindow(cell,art,i));
    }
    const btn=tap(deck,'Spin',0,51,215,72,()=>raid.spin());
    art.pic(btn,'art.spin',0,0,215,72).color=dim;
    this.ready=part(p,btn,'key',0,0);
    this.command=title(btn,'Command','',0,9,24);
    const badge=plate(btn,'Pill',53,15,-17,new Color(85,32,14),7);
    this.charges=label(badge,'Charges','',0,13);
    this.intro=art.pic(root,'battle.wave1',0,top-field.height*0.43,257,102);
    this.banner=node(root,'Banner',0,top-field.height*0.37);
    this.strip=art.pic(this.banner,'art.strip',0,0,429,123);
    this.banner.angle=5;
    this.heading=title(this.banner,'Title','',0,0,24,gold);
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
    stroke(100,14,ink); stroke(100,10,new Color(15,55,104));
    stroke(value,10,cyan); stroke(value,4,new Color(149,248,255));
  }

  /** @returns 无。停轮之前保留万能星，第三格停稳再显示转换结果。 */
  render(): void {
    const f=this.raid.fight, art=this.p.art;
    const w=waveStatus(f);
    const ratio=Math.max(0,Math.min(1,w.hp/w.max));
    this.life.setScale(ratio,1,1);
    this.life.setPosition((ratio-1)*142,0);
    this.wave.string=w.wave+'/5';
    this.info.active=f.phase!=='draft';
    this.portrait.node.active=!!w.boss;
    if (w.boss) this.portrait.spriteFrame=art.get(portrait(w.boss.id));
    this.enemy.string=w.name+(w.boss?' '+(bossOpening(w.boss,f.time)?.cue || (f.enraged?'狂暴':'霸体')):'');
    this.auto.string=this.raid.auto?'自动✓':'自动';
    this.auto.color=this.raid.auto?jade:paper;
    this.speed.string=this.raid.speed+'×';
    this.combo.active=f.combo>1&&!f.banner&&!f.transition&&f.sceneTime>=1.1&&f.phase==='battle';
    if (this.combo.active&&this.digits!==f.combo) {
      this.digits=f.combo;
      for (const n of [...this.combo.children]) n.destroy();
      const num=String(f.combo);
      const size=Math.min(62,125/num.length);
      num.split('').forEach((d,i)=>art.pic(this.combo,'battle.digit'+d,(size-12)*i,0,size,size*1.18));
      art.pic(this.combo,'battle.combo',size*0.87+(size-12)*(num.length-1),0,64,43);
    }
    const r=f.spin;
    this.ready.node.active=!r&&!!f.chances;
    this.command.string=r?(r.triple?'觉醒中':'施放中'):f.chances?'':'积攒中';
    this.charges.string='×'+f.chances;
    this.gauge(f.chakra);
    this.slots.forEach(slot=>slot.render(f));
    this.tomes.forEach((sp,i)=>{
      const k=f.scrolls[i];
      sp.node.active=!!k||i!==3;
      sp.grayscale=!k;
      sp.color=k?Color.WHITE:new Color(128,128,128,142);
      sp.spriteFrame=art.get(seal(k));
    });
    for (const e of f.events) if (e.type==='cast'||e.type==='summon') {
      this.cue.string=names[e.id]+' · '+slotSkill(e.id);
      this.until=f.sceneTime+1.1;
    }
    if (f.sceneTime>=this.until) this.cue.string='';
    const cut=f.banner;
    const wave=f.transition?.wave??f.wave;
    const show=f.phase!=='draft'&&(!!f.transition||f.sceneTime<1.1);
    this.intro.node.active=show&&!cut;
    if (this.intro.node.active) this.intro.spriteFrame=art.get(wave===5?'battle.boss':'battle.wave'+wave);
    this.banner.active=!!cut||!!f.outro;
    this.strip.spriteFrame=art.get(cut&&cut.cast.id===0?'art.strip':'fx.toast.ink');
    this.heading.node.setPosition(cut&&cut.cast.id===0?76:0,cut?-22:0);
    this.heading.enableOutline=true;
    this.heading.outlineColor=ink;
    this.heading.string=cut?'觉醒 · '+finisher(cut.cast.id):f.outro?f.lost?'全队阵亡':'击破首领':'首领来袭';
  }
}
