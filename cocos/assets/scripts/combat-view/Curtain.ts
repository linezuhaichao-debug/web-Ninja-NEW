import { Color, Graphics, Node, sp, SpriteFrame, UIOpacity } from 'cc';
import { gold, ink, jade, label, node, paper } from '../arena/Controls';
import { awakeningTiming } from '../domain/battle/BattleConfig';
import type { Fight } from '../domain/battle/Model';
import { spiritImpact } from './SpiritImpact';
import { clanImpact } from './ClanImpact';
import { LotusImpact, Stamps } from './LotusImpact';
import { ease, Field } from './Field';

const color=[new Color(255,80,61),jade,new Color(255,156,88),new Color(211,154,255),new Color(101,207,255),gold];
const ledges=[[-22,-26],[68,-22],[93,-6],[124,-17],[204,0],[241,3],[226,11],[306,16],[346,3],[422,29]];
const lightning=[[-48,89],[114,20],[85,51],[239,-8],[217,10],[450,-92]];

/** @param id 忍者。@param h 400 宽画布高度。@param t 实秒。@param side 上下幕。@returns 原版切口在当前时间的折线。 */
function edge(id:number,h:number,t:number,side:number) {
  if(id===0) {
    const gap=15+52*ease(t*1.28,0,.145)+h*ease(t*1.28,.31,.67);
    return [[-52,side*gap+39],[454,side*gap-39]];
  }
  const release=ease(t,[0,.26,.32,.32,.17,.34][id],[0,.66,.72,.63,.43,.69][id]);
  if(id===2) {
    const snap=ease(t,.028,.124);
    const gap=7+92*snap+5*Math.sin(t*81)*(snap-ease(t,.13,.25))+release*h*.91;
    return ledges.map(([x,y])=>[side>0?400-x:x,side*(gap+y*snap)]);
  }
  if(id===4) {
    const gap=6+67*ease(t,.005,.068)+h*.83*release;
    return lightning.map(([x,y])=>[side>0?400-x:x,side*(gap-y)]);
  }
  const path:number[][]=[];
  const radius=7+105*ease(t,.006,.236)+.72*h*release;
  for(let i=-20;i<=20;i++) {
    const x=10*i;
    let height:number;
    if(id===1) {
      const spread=.02+ease(t,0,.186)*1.27+.24*release;
      const base=119+h*.77*release,r=base+103+h*.84*release;
      const top=base-Math.sqrt(Math.max(0,r*r-(x-2)**2));
      const bottom=base-Math.abs(x-2)/Math.tan(spread+(x>2?-.069:.069));
      height=side<0?top:Math.max(top,bottom);
    } else if(id===3) {
      const spread=.04+.96*ease(t,.006,.163)-.092*ease(t,.25,.33);
      const gap=(32+Math.min(100,Math.abs(x-18)*.75))*spread+h*release;
      height=side*gap-x*.112;
    } else height=side*Math.sqrt(Math.max(0,radius*radius-x*x));
    path.push([x+200,height]);
  }
  return path;
}

/** 眼部揭幕和切镜期间的命中数字独立使用觉醒实秒，不占用战场的普通跳字队列。 */
export class Curtain {
  private readonly g:Graphics;
  private readonly lotus?:LotusImpact;
  private readonly marks?:Stamps;
  private readonly digits:{x:number;y:number;alpha:UIOpacity}[]=[];
  /** @param root 觉醒演员前景。@param field 战斗投影。@param sheet 赤影图集。@param rig 其他忍者的分镜骨架。 */
  constructor(private readonly root:Node,private readonly field:Field,sheet?:SpriteFrame,rig?:sp.SkeletonData) {
    if(sheet) this.lotus=new LotusImpact(node(root,'RedLotus'),field,sheet);
    if(rig) {
      // 导入器只输出未旋转的矩形。按名称读取实际图集，重新排版后仍跟随原插槽取图。
      const parts=['crowns5','rites-fx0','2-quake-fx0','2-quake-fx1','2-quake-fx2','rites-fx5',
        'rites-fx2','crowns6','rites-fx3','crowns7','rites-fx4'];
      const rects:number[][]=[];
      for(const name of parts) {
        const at=rig.atlasText.indexOf('clan_'+name);
        if(at<0) continue;
        const m=rig.atlasText.slice(at,at+104).match(/xy: *(\d+), *(\d+)\s+size: *(\d+), *(\d+)/);
        if(m) rects[parts.indexOf(name)]=m.slice(1).map(Number);
      }
      this.marks=new Stamps(node(root,'Brushes'),rig.textures[0],rects);
    }
    this.g=node(root,'Iris').addComponent(Graphics);
  }

  /** @param f 仍处于觉醒中的战斗。@param rear 兽景与人物之间的画笔。@returns 无。只读当前命中事件，不再次触发伤害或治疗。 */
  render(f:Fight,rear?:Graphics) {
    const {cast,elapsed:t}=f.awake!, id=cast.id, g=this.g;
    const h=this.field.viewport/.975;
    const center=this.field.viewport*(id===0?-.068:-.066);
    g.clear();rear?.clear();
    if(id<6&&t<[.524,.66,.72,.63,.43,.69][id]&&!(id===0&&this.field.reduced)) {
      for(const side of [-1,1]) {
        const path=edge(id,h,t,side);
        const line=()=>{
          g.moveTo((path[0][0]-200)*.975,center-path[0][1]*.975);
          for(let j=1;j<path.length;j++) g.lineTo((path[j][0]-200)*.975,center-path[j][1]*.975);
        };
        line();
        const x1=path[0][0],x2=path[path.length-1][0];
        g.lineTo(x2-200,-side*h);
        g.lineTo(x1-200,-side*h);
        g.close();g.fillColor=ink;g.fill();
        for(const [width,tint] of [[11,ink],[6,color[id]],[1.3,paper]] as const) {
          line();g.strokeColor=tint;g.lineWidth=width;g.stroke();
        }
      }
    }
    // 以实际受击行胸口的平均位置为施术中心，击倒时保留本次施法的目标。
    const targets=f.enemies.filter(u=>u.hp||f.awake!.cast.targets?.includes(u));
    if(targets.length) {
      let x=0,y=0;
      for(const target of targets) {
        const p=this.field.foot(f,target);
        x+=p.x;
        y+=p.y+50*this.field.scale(target);
      }
      x/=targets.length;
      y/=targets.length;
      if(id===0) this.lotus?.render(f,x,y);
      else if(id>=7) spiritImpact(g,f,this.field,x,y,rear);
      else if(this.marks) clanImpact(g,f,this.field,x,y,this.marks);
    }
    this.marks?.finish();
    for (const e of f.events) {
      if(e.type!=='heal'&&(e.type!=='hit'||e.kind!=='awakening')) continue;
      const heal=e.type==='heal',u=heal?e.u:e.target;
      const p=this.field.foot(f,u);
      const ninja=!heal&&id<6;
      const text=label(this.root,'Impact',(heal?'+':'')+e.amount,0,heal?19:ninja?e.crit?34:28:23,heal?jade:ninja&&!e.crit?paper:gold);
      text.enableOutline=true;text.outlineWidth=3;text.outlineColor=ink;
      text.node.angle=ninja?6:0;
      text.fontFamily='Impact,Arial Black,sans-serif';
      const x=ninja?p.x+(p.x>103?-45:40):p.x;
      this.digits.push({x:Math.max(-164,Math.min(164,x)),y:p.y+(ninja?105:98)*this.field.scale(u)+(ninja?15:0),alpha:text.node.addComponent(UIOpacity)});
    }
    const age=Math.max(0,t-awakeningTiming(id).hit);
    for(const digit of this.digits) {
      digit.alpha.opacity=Math.round(255*(1-ease(age,.4,.65)));
      const ninja=digit.alpha.node.angle===6;
      const k=this.field.reduced||!ninja?1:1+.36*(1-ease(age,.016,.122));
      digit.alpha.node.setScale(k,k,1);
      digit.alpha.node.setPosition(digit.x,digit.y+(this.field.reduced?0:36*(ninja?Math.sqrt(age):age)));
    }
  }
}
