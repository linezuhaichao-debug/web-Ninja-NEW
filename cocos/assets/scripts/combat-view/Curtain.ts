import { Color, Graphics, Node, sp, SpriteFrame, UIOpacity, UITransform } from 'cc';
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
// duskWings 的两条轮廓沿左翼尖到右翼尖展开。分成上下两片实心幕，避免依赖 Canvas 的奇偶填充规则。
const wings=[
  [[-169,-146,-68,-104,0,-33],[56,-83,163,-149,214,-141]],
  [[-211,-74,-200,-15,-149,9],[-188,21,-165,61,-134,65],[-153,97,-108,130,-130,161],
    [-48,133,-24,91,0,43],[32,88,44,117,115,143],[91,99,148,94,129,57],
    [178,57,177,16,142,9],[187,-16,196,-74,214,-141]]
];

/** @param t 实秒。@param release 揭幕进度。@param side 上、下边。@returns 按原画旋转和展翅后的三次曲线采样点。 */
function wingEdge(t:number,release:number,side:number) {
  const spread=.04+.96*ease(t,.006,.163)-.092*ease(t,.25,.33);
  const k=1+release*3.4,c=Math.cos(.112)*k,s=Math.sin(.112)*k;
  const project=(x:number,y:number)=>[218+c*spread*x+s*y,c*y-s*spread*x];
  let x=-228,y=-134;
  const path=[project(x,y)];
  for(const [a,b,d,e,u,v] of wings[side<0?0:1]) {
    for(let j=1;j<=8;j++) {
      const q=j/8,r=1-q;
      path.push(project(r**3*x+3*r*q*(r*a+q*d)+q**3*u,r**3*y+3*r*q*(r*b+q*e)+q**3*v));
    }
    x=u;y=v;
  }
  return path;
}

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
  if(id===3) return wingEdge(t,release,side);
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
    } else {
      const angle=(i+20)*Math.PI/40;
      path.push([200-radius*Math.cos(angle),side*radius*Math.sin(angle)]);
      continue;
    }
    path.push([x+200,height]);
  }
  return path;
}

/** 眼部揭幕和切镜期间的命中数字独立使用觉醒实秒，不占用战场的普通跳字队列。 */
export class Curtain {
  private readonly g:Graphics;
  private readonly lotus?:LotusImpact;
  private readonly marks?:Stamps;
  private readonly trim?:Stamps;
  private readonly backArt?:Stamps;
  private readonly frontArt?:Stamps;
  private readonly petals?:Stamps;
  private contactAt?:number;
  private readonly digits:{x:number;y:number;radius:number;alpha:UIOpacity;rim?:ReturnType<typeof label>}[]=[];
  /** @param root 觉醒演员前景。@param field 战斗投影。@param sheet 赤影图集。@param rig 其他忍者的分镜骨架。
   * @param elements 原版通灵兽九格与狐火图集。@param rear 角色背后的阵法层，跟随本次演出释放。 */
  constructor(private readonly root:Node,private readonly field:Field,sheet?:SpriteFrame,rig?:sp.SkeletonData,
    elements?:SpriteFrame,rear?:Graphics,sakura?:SpriteFrame) {
    const brushes=rig?node(root,'Brushes'):undefined;
    this.g=node(root,'Iris').addComponent(Graphics);
    if(sakura) {
      // sakuraArt.js 的绢风、薄纱、单瓣、整花，按实际分包尺寸采样。
      const cells=[[32,0,580,620],[770,28,424,536],[59,632,498,596],[631,632,618,580]];
      const tex=sakura.texture;
      this.petals=new Stamps(node(root,'Flowers'),tex,cells.map(row=>row.map((v,i)=>v*(i%2?tex.height:tex.width)/1254)));
    }
    // 赤影的两道火焰覆盖在墨幕外侧，复用后半段斩击所用的红莲图集。
    if(sheet) this.lotus=new LotusImpact(node(root,'RedLotus'),field,sheet);
    if(elements&&rear) {
      const d=elements.texture.width/3;
      const cells=Array.from({length:9},(_,i)=>[i%3*d,Math.floor(i/3)*d,d,d]);
      // 第四行按 inariFire 的 surge、edge、wheel、cut 顺序排布。
      cells.push([0,576,192,72],[0,650,192,46],[192,576,192,176],[384,576,192,146]);
      // 同一束原画由左、中、右三股焰芯构成。用独立取样框保留九尾逐股燃尽的次序。
      cells.push([0,576,69,72],[69,576,53,72],[122,576,70,72]);
      this.backArt=new Stamps(node(rear.node,'SpiritBack'),elements.texture,cells);
      this.frontArt=new Stamps(node(root,'SpiritFront'),elements.texture,cells);
    }
    if(rig&&brushes) {
      // 导入器只输出未旋转的矩形。按名称读取实际图集，重新排版后仍跟随原插槽取图。
      const parts=['crowns5','rites-fx0','2-quake-fx0','2-quake-fx1','2-quake-fx2','rites-fx5',
        'rites-fx2','crowns6','rites-fx3','crowns7','rites-fx4','2-quake-fx3'];
      const rects:number[][]=[];
      for(const name of parts) {
        const at=rig.atlasText.indexOf('clan_'+name);
        if(at<0) continue;
        const m=rig.atlasText.slice(at,at+104).match(/xy: *(\d+), *(\d+)\s+size: *(\d+), *(\d+)/);
        if(m) rects[parts.indexOf(name)]=m.slice(1).map(Number);
      }
      this.marks=new Stamps(brushes,rig.textures[0],rects);
      if(rects[5]||rects[8]||rects[10]) this.trim=new Stamps(node(root,'Rim'),rig.textures[0],rects);
    }
  }

  /** @param t 原版红莲近景时钟。@param h 画幅高度。@param center 场景中心纵坐标。
   * @param side 上下幕方向。@param stamps 红莲原画。@returns 无。按 lotusCloseUp 先旋转再镜像两侧切口。 */
  private lotusEdge(t:number,h:number,center:number,side:number,stamps:LotusImpact) {
    const g=this.g,gap=15+52*ease(t,0,.145)+h*ease(t,.31,.67);
    const c=Math.cos(.156),s=Math.sin(.156),k=.975*side;
    const at=(x:number,y:number)=>[k*(c*x+s*y),center-k*(gap+c*y-s*x)] as const;
    g.moveTo(...at(-260,-8));
    g.lineTo(...at(252,4));
    g.lineTo(...at(265,h));
    g.lineTo(...at(-260,h));
    g.close();g.fillColor=ink;g.fill();
    stamps.stamp(2,...at(0,3),-570*side,59*side,.156-.027);
    stamps.stamp(1,...at(-52-57*ease(t,.27,.56),-2),550*side,31*side,.156+.013,.83);
    if(side<0) return;
    // 火星在两片墨幕成形后绘制，按原版绝对时钟采样，不消耗战斗随机数。
    for(let i=0;i<36;i++) {
      const d=(i*.733+t*(.38+(i%7)*.055))%1;
      const x=266-d*555,y=h*(((i*.3277)%1)-.42)-62*d+13*Math.sin(7*t+i);
      const size=.35+(i%5)*.4,length=i%3?6:14;
      g.fillColor=i%5?(i%2?color[0]:color[2]):gold;
      g.moveTo(x*.975,center-y*.975);
      g.lineTo((x+length*.43)*.975,center-(y-size)*.975);
      g.lineTo((x+length)*.975,center-(y-4)*.975);
      g.lineTo((x+3)*.975,center-(y+size)*.975);
      g.close();g.fill();
    }
  }

  /** @param f 仍处于觉醒中的战斗。@param rear 兽景与人物之间的画笔。@returns 无。只读当前命中事件，不再次触发伤害或治疗。 */
  render(f:Fight,rear?:Graphics,tip?:[number,number]) {
    const {cast,elapsed:t}=f.awake!, id=cast.id, g=this.g;
    const h=this.field.viewport/.975;
    const center=this.field.viewport*(id===0?-.068:-.066);
    g.clear();rear?.clear();
    if(id<6&&t<[.524,.66,.72,.63,.43,.69][id]&&!(id===0&&this.field.reduced)) {
      for(const side of [-1,1]) {
        if(id===0&&this.lotus) {
          this.lotusEdge(t*1.28,h,center,side,this.lotus);
          continue;
        }
        const frame=this.field.reduced?[0,.23,.24,.21,.14,.31][id]:t;
        const path=edge(id,h,frame,side);
        const line=()=>{
          g.moveTo((path[0][0]-200)*.975,center-path[0][1]*.975);
          for(let j=1;j<path.length;j++) g.lineTo((path[j][0]-200)*.975,center-path[j][1]*.975);
        };
        line();
        const first=path[0],last=path[path.length-1];
        const right=first[0]<last[0]?1:-1;
        const x1=-right*Math.max(210,Math.abs(first[0]-200)*.975);
        const x2=right*Math.max(210,Math.abs(last[0]-200)*.975);
        g.lineTo(x2,center-last[1]*.975);
        g.lineTo(x2,-side*h);
        g.lineTo(x1,-side*h);
        g.lineTo(x1,center-first[1]*.975);
        g.close();g.fillColor=ink;g.fill();
        const rim=id===4?8:id===3?4:5;
        for(const [width,tint] of [[id===0?11:rim*2.29,ink],[id===0?6:rim*1.326,color[id]],[1.3,paper]] as const) {
          line();g.strokeColor=tint;g.lineWidth=width;g.stroke();
        }
        if(id===4) {
          const snap=ease(frame,.005,.068),gap=side*(9+72*snap+h*.83*ease(frame,.17,.43));
          this.trim?.stamp(8,(-2+(frame-.16)*248*side)*.975,center-gap*.975,50,512,-1.25-(side>0?.056:0),snap);
          for(let j=0;j<13;j++) {
            const x=(j*97+913-frame*778)%508,y=gap+side*(12+j*5)+(194-x)*.335;
            g.strokeColor=j%3?color[4]:paper;g.lineWidth=(1+j%4)*ease(frame,.036,.166);
            if(g.lineWidth<.05) continue;
            g.moveTo((x-310)*.975,center-(y+41)*.975);g.lineTo((x-200)*.975,center-y*.975);g.stroke();
          }
        }
        if(id===5) {
          const turn=ease(frame,.006,.236),release=ease(frame,.34,.69);
          this.trim?.stamp(10,side*(111+105*turn+.72*h*release-16*frame)*.975,
            center-side*(54+release*108)*.975,179*side,48,.18,turn);
        }
      }
      if(id===3) for(let j=0;j<13;j++) {
        const at=this.field.reduced?.21:t,d=18+(j*7)%28,s=j%2?-1:1;
        const r=.37+((j*.731+at*.42)%1)*1.02;
        const x=18+s*(r*211+ease(at,.32,.63)*74),y=(j%4<2?1:-1)*(76+r*92)+Math.sin(j*7+at*8)*14;
        this.trim?.stamp(5,x*.975,center-y*.975,d*(.22+.78*Math.abs(Math.sin(j+at*9))),d*.85,s*.4,ease(at,.01,.12));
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
      else if(id>=7) {
        // 范围效果沿用觉醒时钟。受击笔锋从首次收到结算事件的帧起算，低帧率也保留起笔。
        if(this.contactAt==null&&f.events.some(e=>e.type==='hit'&&e.kind==='awakening')) this.contactAt=t;
        spiritImpact(g,f,this.field,x,y,rear,this.backArt,this.frontArt,this.contactAt);
      }
      else if(this.marks) clanImpact(g,f,this.field,x,y,this.marks,this.petals,tip,this.trim);
    } else this.lotus?.finish();
    this.trim?.finish();
    this.marks?.finish();
    this.petals?.finish();
    this.backArt?.finish();
    this.frontArt?.finish();
    for (const e of f.events) {
      if(e.type!=='heal'&&(e.type!=='hit'||e.kind!=='awakening')) continue;
      const heal=e.type==='heal',u=heal?e.u:e.target;
      const p=this.field.foot(f,u);
      const ninja=!heal&&id<6;
      const size=(heal?19:ninja?e.crit?34:28:23)*.975;
      const text=label(this.root,'Impact',(heal?'+':'')+e.amount,0,size,heal?jade:ninja&&!e.crit?paper:gold);
      text.enableOutline=true;text.outlineWidth=ninja?2.68:1.66;text.outlineColor=ink;
      text.node.angle=ninja?6:0;
      text.fontFamily=ninja?'Impact,Arial Black,sans-serif':'Brush,KaiTi,serif';
      const rim=ninja?label(text.node,'Rim',text.string,-1,size,text.color):undefined;
      if(rim) {
        rim.fontFamily=text.fontFamily;
        rim.isItalic=text.isItalic=true;
        rim.isBold=text.isBold=true;
        rim.enableOutline=true;rim.outlineWidth=.9;
      }
      // awakeningDamage 按战场深度交错安放数字。同列第二个目标向左，避免两段伤害合成一列。
      let x=p.x,y=p.y+(ninja?105:98)*this.field.scale(u),radius=31.2;
      if(ninja) {
        const order=targets.map(v=>this.field.foot(f,v)).sort((a,b)=>b.y-a.y);
        const i=order.findIndex(v=>v.x===p.x&&v.y===p.y);
        const left=p.x>103.35||(i>0&&i%2===1&&p.x>-97.5&&p.x<=order[i-1].x);
        x+=(left?-46:41)*.975;
        y+=(this.field.reduced?21:15)*.975;
        text.updateRenderData(true);
        radius=text.node.getComponent(UITransform)!.width*.5+7.8;
      }
      x=Math.max(radius-195,Math.min(195-radius,x));
      if(ninja) for(const other of this.digits) {
        if(Math.abs(x-other.x)<radius+other.radius&&Math.abs(y-other.y)<36.075) y=other.y-37.05;
      }
      this.digits.push({x,y,radius,alpha:text.node.addComponent(UIOpacity),rim});
    }
    const age=Math.max(0,t-awakeningTiming(id).hit);
    for(const digit of this.digits) {
      if(digit.rim) digit.rim.outlineColor=age<.18?color[0]:new Color(152,29,56);
      const ninja=digit.alpha.node.angle===6;
      digit.alpha.opacity=Math.round(255*(1-(ninja?ease(age,.44,.66):ease(age,.4,.65))));
      const k=this.field.reduced||!ninja?1:1+.36*(1-ease(age,.016,.122));
      digit.alpha.node.setScale(k,k,1);
      digit.alpha.node.setPosition(digit.x,digit.y+(this.field.reduced?0:35.1*(ninja?Math.sqrt(age):age)));
    }
  }
}
