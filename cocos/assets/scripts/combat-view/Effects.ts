import { ease, Field } from './Field';
import { Color, Graphics, Node, SpriteFrame, UIOpacity } from 'cc';
import { Stamps } from './LotusImpact';
import { tomeHit } from './TomeHit';
import type { TomeStrike } from './TomeHit';
import { gold, jade, node, paper } from '../arena/Controls';
import type { Fight, Unit } from '../domain/battle/Model';
import type { Artwork } from '../views/Artwork';

const fire = new Color(255, 80, 61);
const violet = new Color(211, 154, 255);
const px=.975;
interface Stroke { x: number; y: number; at: number; type: string; color: Color; direction: number }
interface Ember { x:number; y:number; at:number; size:number; blast:boolean }
interface Jets { node:Node; art:Stamps; sparks:Graphics; visible:boolean }

/** @param g 火光画笔。@param x,y 受击或飘散位置。@param r 半径。@param color 外沿颜色。
 * @param angle 顺时针角度。@param alpha 透明度。@returns 无。对应 contractArt.glint 的两层四尖笔锋。
 */
function glint(g:Graphics,x:number,y:number,r:number,color:Color,angle:number,alpha=1):void {
  if(r<.12||alpha<=0) return;
  const c=Math.cos(angle)*r,s=Math.sin(angle)*r;
  for(const k of [1,.81]) {
    const point=(u:number,v:number)=>[x+k*(c*u-s*v),y-k*(s*u+c*v)] as const;
    const tone=k===1?color:paper;
    g.fillColor=new Color(tone.r,tone.g,tone.b,Math.round(255*alpha));
    g.moveTo(...point(-1,0));
    g.quadraticCurveTo(...point(-.11,-.09),...point(0,-.72));
    g.quadraticCurveTo(...point(.08,-.09),...point(1,0));
    g.quadraticCurveTo(...point(.09,.08),...point(0,.72));
    g.quadraticCurveTo(...point(-.08,.11),...point(-1,0));
    g.close();g.fill();
  }
}

/** 独立的原生绘制层。只读规则派发的事件与前摇，不参与数值、随机抽取或战斗时钟。 */
export class Effects {
  private readonly artLayer: Node;
  private readonly pen: Graphics;
  private readonly reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  private strokes: Stroke[] = [];
  private contacts:TomeStrike[]=[];
  private stamp = -10;
  private realm?: UIOpacity;
  private impact = -10;
  private clock = 0;
  private last = 0;
  private awake = 0;
  private readonly fireArt?:Stamps;
  private readonly flareArt?:Stamps;
  private readonly plane:Node|null;
  private readonly jets=new Map<Node,Jets>();
  private readonly sparks?:Graphics;
  private embers:Ember[]=[];

  /** @param parent 战斗场景。@param art 图集引用。@param field 桥面投影。@param elements 通灵兽九格图集。
   * @param ember 余焰图集，包含原画中的短焰、火环和爆燃。
   */
  constructor(parent: Node, private readonly art: Artwork, private readonly field: Field, private readonly elements?:SpriteFrame,
    private readonly ember?:SpriteFrame) {
    this.plane=parent.getChildByName('Actors');
    this.artLayer = node(parent, 'Realms');
    this.artLayer.setSiblingIndex(0);
    this.pen = node(parent, 'Slashes').addComponent(Graphics);
    if(elements) {
      // 事件火光位于角色前、血条和跳字后。足底短焰则跟随各自角色排序。
      const layer=node(parent.getChildByName('Effects')??parent,'Embers');
      layer.setSiblingIndex(0);
      const d=elements.texture.width/3;
      this.fireArt=new Stamps(node(layer,'Flames'),elements.texture,[[0,0,d,d]]);
      if(ember) this.flareArt=new Stamps(node(layer,'Flares'),ember.texture,[[66,4,96,96],[168,4,152,96]]);
      this.sparks=node(layer,'Glints').addComponent(Graphics);
    }
  }

  /** @param actor 被点燃的敌人。@returns 该敌人前、下一排人物后的短焰画笔，随人物节点销毁。 */
  private burning(actor:Node):Jets {
    const old=this.jets.get(actor);
    if(old) return old;
    const root=node(actor,'Burn'),texture=(this.ember??this.elements!).texture,d=texture.width/3;
    const art=new Stamps(root,texture,[this.ember?[4,4,56,96]:[0,0,d,d]]);
    const sparks=node(root,'Sparks').addComponent(Graphics);
    const jets={node:root,art,sparks,visible:false};
    this.jets.set(actor,jets);
    actor.once(Node.EventType.NODE_DESTROYED,()=>this.jets.delete(actor));
    return jets;
  }

  /** @param f 本局战斗。@returns 无。持续标记跟随当前脚底，灼烧跳伤停在事件发生时的位置。
   * 减动模式使用原版固定的两处采样相位，仍保留伤害命中及其淡出时间。
   */
  private drawFire(f:Fight):void {
    const art=this.fireArt,g=this.sparks;
    if(!art||!g) return;
    g.clear();
    this.jets.forEach(j=>j.visible=false);
    if(f.awake) this.embers.length=0;
    if(!f.awake&&!f.transition&&f.phase!=='fall') for(const u of f.enemies) {
      if(!u.hp||u.burn<=f.time) continue;
      const actor=this.plane?.getChildByName('Enemy'+u.wave+'-'+u.slot);
      if(!actor) continue;
      const jet=this.burning(actor),scale=this.field.scale(u),t=this.reduced?.12:f.sceneTime;
      jet.visible=true;
      jet.sparks.clear();
      for(const side of [-1,1]) {
        const h=32+6*Math.sin(t*12+side);
        jet.art.stamp(0,19*side*scale,(h/2+6)*scale,side*18*scale/px,h*scale/px,-side*.28,.93);
        if(!this.reduced) for(let j=0;j<3;j++) {
          const q=(t*1.47+j/3+side*.12+1)%1;
          glint(jet.sparks,side*(18+11*Math.sin(j+4*q))*scale,(24+55*q)*scale,
            (1-q)*5*scale,j?gold:fire,-.75);
        }
      }
      jet.art.finish();
    }
    this.jets.forEach(j=>{ if(j.node.isValid) j.node.active=j.visible; });
    this.embers=this.embers.filter(e=>f.sceneTime-e.at<.36);
    for(const e of this.embers) {
      const age=f.sceneTime-e.at,t=this.reduced?.065:age;
      const opacity=1-ease(age,this.reduced?.21:.13,.36);
      if(e.blast&&this.flareArt) {
        const r=(47+ease(t,0,.27)*29)*2*e.size;
        this.flareArt.stamp(0,e.x,e.y-3*e.size*px,r,r,t*7,opacity);
        this.flareArt.stamp(1,e.x,e.y-25*e.size*px,130*e.size,68*e.size,0,.93*opacity);
        continue;
      }
      art.stamp(0,e.x,e.y-(13-54*t)*e.size*px,59*e.size,53*e.size,.33,opacity);
      glint(g,e.x,e.y-(19-54*t)*e.size*px,14*e.size*px,gold,0,opacity);
    }
    art.finish();
    this.flareArt?.finish();
  }

  /** @param kind 禁术名。@returns 无，同帧多个命中共用一张背景。 */
  private flash(kind: string): void {
    if (this.reduced || this.clock - this.stamp < 0.55) return;
    this.realm?.node.destroy();
    this.realm = this.art.pic(this.artLayer, kind, 0, this.field.middle + 90, 390, 805).node.addComponent(UIOpacity);
    this.stamp = this.clock;
  }

  /** @param unit 战斗角色。@returns 角色身体中心。 */
  private point(f: Fight, unit: Unit) {
    const { x, y } = this.field.foot(f, unit);
    return { x, y: y + 55 * this.field.scale(unit) };
  }

  /** @param f 战场事件。@returns 本帧短促的水平镜头偏移，减动时固定为零。 */
  render(f: Fight): number {
    const current = f.awake?.elapsed || 0;
    this.clock += Math.max(0, f.sceneTime - this.last) + Math.max(0, current - this.awake);
    this.awake = current;
    this.last = f.sceneTime;
    for (const e of f.events) {
      if (e.type === 'tome' && e.key === 'moon') this.flash('moon');
      if (e.type !== 'hit' && e.type !== 'heal') continue;
      const heal = e.type === 'heal';
      const u = heal ? e.u : e.target;
      const type = heal ? 'heal' : e.kind;
      if (!heal && (e.tome === 'star' || e.tome === 'sun')) this.flash(e.tome);
      if (type === 'awakening' || (!heal && e.crit)) this.impact = this.clock;
      if(type==='enemy'||type==='bolt'||type==='storm') {
        this.contacts.push({...this.point(f,u),at:f.sceneTime,kind:type,id:e.u.id,
          size:this.field.scale(u)/px,angle:type==='enemy'?(Math.random()-.5)*2.7:0});
        continue;
      }
      const blast=type==='flame'&&e.tome!=='sun'&&!!this.flareArt;
      if((type==='burn'||blast)&&this.fireArt) {
        this.embers.push({...this.point(f,u),at:f.sceneTime,blast,size:Math.min(1.12,Math.max(.8,this.field.scale(u)/px))});
        continue;
      }
      const color = heal ? jade : type === 'shadow' || type === 'link' ? violet : type === 'burn' || type === 'flame' ? fire : gold;
      this.strokes.push({ ...this.point(f, u), type, at: this.clock, color, direction: u.enemy ? 1 : -1 });
    }
    if (this.realm) {
      const t = (this.clock - this.stamp) / 0.6;
      this.realm.opacity = Math.max(0, Math.round(128 * (1 - t)));
      if (t >= 1) { this.realm.node.destroy(); this.realm = undefined; }
    }
    const g = this.pen;
    g.clear();
    this.drawFire(f);
    if(f.awake) this.contacts.length=0;
    this.contacts=this.contacts.filter(s=>f.sceneTime-s.at<.36);
    for(const hit of this.contacts)
      tomeHit(this.sparks??g,hit,f.sceneTime-hit.at,f.scrolls.includes('guard'),f.guard>f.time,this.reduced,glint);
    // 普攻只显示出招者脚下的蓄力圈，群攻另由 BattleCues 给出重击提示。
    this.strokes = this.strokes.filter(s => this.clock - s.at < 0.32);
    if (this.reduced||f.awake) return 0;
    for (const s of this.strokes) this.draw(s);
    const t = (this.clock - this.impact) / 0.18;
    return t < 1 ? Math.sin(t * 12) * (1 - t) * 4 : 0;
  }

  /** @param s 一次治疗、落雷、火雨或斩击。@returns 无，使用场景秒数保证暂停时画面冻结。 */
  private draw(s: Stroke): void {
    const g = this.pen, t = (this.clock - s.at) / 0.32;
    const { x, y, color, direction: d, type } = s;
    g.lineWidth = 1 + (1 - t) * 4;
    g.strokeColor = color;
    if (type === 'heal') {
      g.moveTo(x - 13, y + t * 32); g.lineTo(x + 13, y + t * 32);
      g.moveTo(x, y + t * 32 - 13); g.lineTo(x, y + t * 32 + 13);
    } else if (type === 'flame' || type === 'burn') {
      for (const dx of [-24, 0, 24]) {
        g.moveTo(x + dx + 22, y + 140 * (1 - t)); g.lineTo(x + dx, y - 12 * t);
      }
    } else {
      const r = (type === 'awakening' ? 88 : 48) * (0.55 + t);
      g.moveTo(x - d * r, y - r); g.quadraticCurveTo(x + d * r / 2, y - 6, x + d * r, y + r);
    }
    g.stroke();
    g.strokeColor = paper;
    g.lineWidth = 1;
    g.circle(x, y, 4 + 15 * t);
    g.stroke();
  }
}
