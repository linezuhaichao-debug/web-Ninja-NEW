import { Node, Rect, Sprite, SpriteFrame, UIOpacity, UITransform } from 'cc';
import { node } from '../arena/Controls';
import { awakeningTiming } from '../domain/battle/BattleConfig';
import type { Fight } from '../domain/battle/Model';
import { ease, Field } from './Field';

// 对应 tools/cocos/skin/lotus.cjs 的原画顺序。相邻行有 2 像素间隔。
const cells=[[0,0,336,180],[0,182,336,84],[0,268,336,60],[0,330,336,54],[0,386,336,69],
  [0,457,92,48],[92,457,70,48],[162,457,87,48],[249,457,87,48]];
const {hit,duration}=awakeningTiming(0);
const px=.975;
const rad=180/Math.PI;

/** @param elapsed 红莲命中后实秒。@returns 原片收势时钟，刀痕前 105 毫秒保持原速。 */
function impactAge(elapsed:number) {
  const span=duration-hit-.105;
  const u=Math.max(0,Math.min(1,(elapsed-.105)/span));
  return elapsed-(span-.585)*u*u*(2-u);
}

/** @param t 觉醒时钟。@param quiet 减少动态。@returns lotusFinish 的背景墨色浓度。 */
export function lotusShade(t:number,quiet:boolean) {
  if(t<.88) return 0;
  const age=impactAge(t-hit);
  const tension=quiet?0:ease(t,hit-20/60-.08,hit-20/60)-ease(age,.165,.42);
  return (.76+.2*tension)*(1-ease(age,.38,.69))*(quiet?ease(t,.88,.96):1);
}

/** 复用分包中的原画，矩形引用和精灵节点只存活到当次觉醒结束。 */
export class Stamps {
  private readonly cells:SpriteFrame[];
  private readonly tiles:Sprite[]=[];
  private used=0;

  /** @param root 本次觉醒的前景。@param texture 共用贴图。@param areas 各笔触的原图矩形。 */
  constructor(private root:Node,texture:SpriteFrame["texture"],areas:number[][]) {
    this.cells=areas.map(([x,y,w,h])=>{
      const frame=new SpriteFrame();
      frame.texture=texture;
      frame.rect=new Rect(x,y,w,h);
      return frame;
    });
    root.once(Node.EventType.NODE_DESTROYED,()=>this.cells.forEach(frame=>frame.destroy()));
  }

  /** @param part 图集序号。@param x,y 场景位置。@param w,h 画布尺寸。@param angle 逆时针弧度。@param alpha 可见度。 */
  stamp(part:number,x:number,y:number,w:number,h:number,angle:number,alpha=1) {
    if(alpha<=.004||Math.abs(h)<.1||Math.abs(w)<.1||!this.cells[part]) return;
    let tile=this.tiles[this.used++];
    if(!tile) {
      const n=node(this.root,'Stamp');
      n.addComponent(UIOpacity);
      tile=n.addComponent(Sprite);
      tile.sizeMode=Sprite.SizeMode.CUSTOM;
      this.tiles.push(tile);
    }
    tile.spriteFrame=this.cells[part];
    const n=tile.node;
    n.active=true;
    n.setPosition(x,y);
    n.angle=angle*rad;
    n.setScale(Math.sign(w),Math.sign(h),1);
    n.getComponent(UITransform)!.setContentSize(Math.abs(w)*px,Math.abs(h)*px);
    n.getComponent(UIOpacity)!.opacity=Math.round(255*alpha);
  }

  /** @returns 无。隐藏上一帧剩余节点并将复用游标归零。 */
  finish() {
    for(let i=this.used;i<this.tiles.length;i++) this.tiles[i].node.active=false;
    this.used=0;
  }
}

/** 独立的揭幕、停刀、斩痕及飞瓣。计时取自 lotusFinish.js。 */
export class LotusImpact extends Stamps {
  /** @param root 前景。@param field 角色投影。@param sheet 红莲图集。 */
  constructor(root:Node,private field:Field,sheet:SpriteFrame) {super(root,sheet.texture,cells);}

  /** @param f 当前战斗。@param x,y 敌阵中心。@returns 无。按战斗实秒求值，不积累帧差。 */
  render(f:Fight,x:number,y:number) {
    const t=f.awake!.elapsed,quiet=this.field.reduced;
    if(!quiet&&t>.88&&t<.96) {
      const edge=(-265+540*ease(t,.88,.96))*px;
      const h=this.field.height/px;
      const mid=this.field.top-this.field.height/2;
      this.stamp(2,edge-8,mid,h*1.6,91,-1.79);
      this.stamp(1,edge-12,mid,h*1.35,83,1.34);
    }
    if(t>.93&&t<hit) {
      const u=Math.min(1,(t-.93)/(hit-20/60-.93));
      const end=quiet?470:-235-x/px+627*u;
      const retract=quiet?0:1-ease(u,.78,1);
      const beam=(d:number)=>[x+d*px*Math.cos(.169),y+d*px*Math.sin(.169)] as const;
      this.stamp(1,...beam(end-277),497,125*retract,.049,retract);
      this.stamp(3,...beam((end-504)/2),end+504,6+18*retract,.169);
      if(!quiet&&u>.74) this.stamp(4,...beam(Math.min(end-14,112-x/px)+23),111,13,.199,.76);
    }
    if(t>=hit) this.bloom(f,x,y,t-hit,quiet);
    this.finish();
  }

  /** @param f 当前战斗。@param x,y 敌阵中心。@param elapsed 命中后实秒。@param quiet 减动时关闭飞散和闪光。 */
  private bloom(f:Fight,x:number,y:number,elapsed:number,quiet:boolean) {
    const span=duration-hit-.105;
    const u=Math.max(0,Math.min(1,(elapsed-.105)/span));
    const age=impactAge(elapsed);
    const petals=quiet||elapsed<=.105?age:.105+.585*(.2*(1-(1-u)**14)+u*(1.1-.3*u));
    const open=ease(age+.6*(petals-age),.025,.229),out=ease(age,.228,.586);
    const fade=1-ease(age,.085,.29);
    const travel=quiet?0:ease(age,.017,.266);
    const cx=Math.max(-64*px,Math.min(47*px,x-27*px));
    this.stamp(0,cx-17*out,y+23+39*out,366,246,.08+.083*out,open*(1-out)*(quiet?.67:1));
    if(!quiet) {
      const shift=(-36+185*travel)*px;
      this.stamp(2,x+shift-17,y+shift*.37-6,620,94*fade,.43,fade);
      this.stamp(1,x+shift,y+shift*.37+6,632,122*fade,.315,fade);
    }
    let i=0;
    for(const target of f.enemies) {
      if(!target.hp&&!f.awake!.cast.targets?.includes(target)) continue;
      const p=this.field.foot(f,target);
      const cy=p.y+50*this.field.scale(target);
      const angle=.43+.13*(i++%3),size=Math.min(1.33,Math.max(.83,this.field.scale(target)/px));
      const offset=(-25+141*(quiet?0:ease(age,.02,.28)))*size*px;
      this.stamp(3,p.x+offset*Math.cos(angle),cy+offset*Math.sin(angle),(quiet?181:370)*size,
        57*size*(.55+.45*fade),angle,fade);
      const light=1-ease(age,.038,.168);
      if(!quiet) this.stamp(4,p.x+30*size,cy+13*size,(233-86*light)*size,96*size,angle,light);
    }
    if(quiet||petals>.64) return;
    for(let id=31;id<42;id++) {
      const delay=.023+(id*.0671)%.165;
      const t=petals-delay;
      if(t<=0) continue;
      const a=-3.44+(id*2.39996)%4.05, launch=Math.min(t,Math.max(0,.105-delay));
      const radius=335*(.44+(id*.763)%.77)*(1-Math.exp(-6*launch));
      const range=245*(.63+.53*((id*.75488)%1));
      const reach=radius+(range-radius)*(1-Math.exp(-8*(t-launch)));
      const dx=reach*Math.cos(a)-57*t+19*ease(t,.12,.46)*Math.sin(id*2.4+8*t);
      const dy=reach*Math.sin(a)+185*t*t-18*t;
      const d=(17+(id%6)*4)*ease(t,0,.075)*(.65+t*2);
      const turn=id*6.92+t*(7+id%12);
      this.stamp(5+id%4,x+px*dx,y-px*dy,d,d*Math.cos(turn),-a-.57*Math.sin(turn*.64),1-ease(petals,.36,.64));
    }
  }
}
