import { Color, Graphics } from 'cc';
import { gold, ink, jade, night, paper } from '../arena/Controls';
import { awakeningTiming } from '../domain/battle/BattleConfig';
import type { Fight } from '../domain/battle/Model';
import { ease, Field } from './Field';
import { foxSeal } from './FoxSeal';
import { realmFraction, spiritPlace } from './Shot';
import { inariField, inariHit } from './InariField';
import { taikoField, taikoContact, taikoRings } from './TaikoField';
import { stampSpell } from './SpiritStamps';
import type { Stamps } from './LotusImpact';

const red=new Color(255,80,61), wine=new Color(152,29,56), amber=new Color(255,156,88);
const sky=new Color(101,207,255), blue=new Color(72,92,134);
const iceRows=[[-78,100],[-47,139],[0,167],[55,130],[81,92],[-79,38],[-30,20],[32,30],[76,42]];
const tails=[[-84,54,1],[-55,70,5],[-4,49,3],[36,71,7],[80,50,4],[-82,39,2],[-40,24,0],[21,17,1],[76,39,3]];
const unit=.975;

/** 原版敌阵局部坐标向下为正。只在落笔时变换，避免创建附加节点和逐帧贴图。 */
class Brush {
  /** @param g 觉醒前景。@param x,y 阵心或角色挂点。@param scale 局部缩放。@param alpha 总透明度。 */
  constructor(readonly g:Graphics,public x:number,public y:number,public scale:number,public alpha:number) {}

  /** @param color 色板颜色。@param opacity 笔触强度。@returns 是否可见，原色不做修改。 */
  paint(color:Color,opacity:number) {
    const a=Math.round(255*this.alpha*opacity);
    if(a<1) return false;
    this.g.fillColor=new Color(color.r,color.g,color.b,Math.min(255,a));
    return true;
  }

  /** @param c,a 色彩、强度。@param xy 局部轮廓坐标对。@returns 无。 */
  shape(c:Color,a:number,...xy:number[]) {
    if(!this.paint(c,a)) return;
    const g=this.g;
    g.moveTo(this.x+xy[0]*this.scale,this.y-xy[1]*this.scale);
    for(let i=2;i<xy.length;i+=2) g.lineTo(this.x+xy[i]*this.scale,this.y-xy[i+1]*this.scale);
    g.close();g.fill();
  }

  /** @param c,a 色彩、强度。@param w 最大笔宽。@param x,y,m,n,u,v 起点、控制点、终点。
   * @param from,to 沿曲线裁去首尾的进度。@returns 无。每笔固定十二个顶点，两端收尖。
   */
  sweep(c:Color,a:number,w:number,x:number,y:number,m:number,n:number,u:number,v:number,from=0,to=1) {
    if(to-from<.01||!this.paint(c,a)) return;
    const g=this.g;
    for(let i=0;i<12;i++) {
      const q=(i<=6?i:12-i)/6,t=from+(to-from)*q,r=1-t;
      const dx=r*(m-x)+t*(u-m),dy=r*(n-y)+t*(v-n);
      const k=(i<=6?1:-1)*2*w*q*(1-q)/Math.max(1,Math.hypot(dx,dy));
      const px=this.x+this.scale*(r*r*x+2*r*t*m+t*t*u-dy*k);
      const py=this.y-this.scale*(r*r*y+2*r*t*n+t*t*v+dx*k);
      if(i===0) g.moveTo(px,py); else g.lineTo(px,py);
    }
    g.close();g.fill();
  }
}

/** @param b 阵后画笔。@param near 贴近前排的画笔。@param a 命中时差。@param z 三路半深。@param k 高度比例。@param fox 狐火或祭鼓。@returns 无。 */
function flames(b:Brush,near:Brush,a:number,z:number,k:number,fox:boolean) {
  const open=ease(a,-.39,fox?-.1:-.015),out=ease(a,fox?.022:.07,fox?.255:.345);
  const power=open*(1-out),r=fox?112*(.64+.36*open):52+54*open+13*out;
  const h=fox?z*2:100*k+2*z;
  for(const s of [-1,1]) {
    // 狐火沿地面旋转，祭鼓在后排竖起日轮，中央保留受击者的剪影。
    const cy=fox?0:-h*.33;
    b.sweep(wine,power,32,-r,cy,0,cy+s*h,r,cy);
    b.sweep(red,power,21,-r,cy,0,cy+s*h,r,cy);
    b.sweep(gold,power,7,-r,cy,0,cy+s*h,r,cy);
    b.sweep(paper,power,3,-r,cy,0,cy+s*h,r,cy);
  }
  const edge=fox?ease(a,-.24,-.02):open,trim=fox?ease(a,.004,.195):out;
  b.sweep(amber,power,13,-119,z-23,4,z+39,116,z-35,trim,edge);
  b.sweep(paper,power,4,-119,z-23,4,z+39,116,z-35,trim,edge);
  for(let i=0;i<(fox?9:8);i++) {
    if(i===5) b=near;
    const front=i>=5,p=front?i-6:i*.5-1;
    const [dx,length,beat]=tails[i];
    const t=fox?a/(a<0?2.15-i*.19:1.1+beat*.129):a-Math.abs(p)*.048-(front?.011:0);
    const rise=ease(t,fox?-.12:-.185,fox?-.024:-.014);
    const fade=ease(t,fox ? .011 : front ? .023 : .065,fox ? .21 : front ? .215 : .32);
    if(!rise||fade===1) continue;
    const x=fox?dx:p*(65+13*fade);
    const y=fox?(front?100:-78)*z/104*Math.sqrt(1-(x/108)**2):(front?1:-1)*z-Math.abs(p)*z*.14;
    const high=k*(fox?length:front?28+13*Math.abs(p):118-i%2*30)*rise;
    const dir=(i%2?1:-1)*(fox?24:36),v=rise*(1-fade);
    b.sweep(wine,v,fox?29:43,x-dir,y,x+dir*2,y-high*.62,x-dir*.3,y-high,fade);
    b.sweep(red,v,fox?21:33,x-dir,y,x+dir*2,y-high*.62,x-dir*.3,y-high,fade);
    b.sweep(gold,v,13,x-dir,y,x+dir*1.7,y-high*.6,x-dir*.3,y-high,fade);
    b.sweep(paper,v,5,x-dir,y,x+dir*1.7,y-high*.6,x-dir*.3,y-high,fade);
  }
}

/** @param b 阵后画笔。@param near 贴近前排的画笔。@param a 命中时差。@param z,k 三路半深和高度比例。@returns 无。@param stamped 已载入冰峰图集时只补底环。前排冰沿比后排晚 30 毫秒。 */
function frost(b:Brush,near:Brush,a:number,z:number,k:number,stamped:boolean) {
  const v=ease(a,-.44,-.061)*(1-ease(a,.09,.33));
  const opacity=b.alpha;
  b.alpha*=v;
  ripple(b,102,a*1.9,sky,8,(z+15)/100,6);
  ripple(b,90,-a,paper,5,(z+15)/100);
  b.alpha=opacity;
  if(stamped) return;
  for(let i=0;i<iceRows.length;i++) {
    if(i===5) b=near;
    const [x,span]=iceRows[i],front=i>=5;
    const t=a-(front?i-5:i)*.018-(front ? .03 : 0);
    const rise=ease(t,-.19,-.022),split=ease(t,.047,.235);
    if(!rise||split===1) continue;
    const y=(front?z+7:-z+2)-(front?1:-1)*Math.abs(x)*.0015*z;
    const h=span*k*rise*(1-.78*split),tip=x+x*.003*h,w=front?23:33;
    const light=1-split;
    b.shape(blue,light,x-w,y,tip,y-h,x+w,y);
    b.shape(sky,light,x-w,y,tip,y-h,x+4,y-h*.34,x+w,y);
    b.shape(paper,light,x-w,y,tip,y-h,x-6,y-h*.24);
    b.shape(night,light*.8,x-7,y,x+4,y-h*.34,x+w,y);
    b.sweep(paper,light,5,x-w,y,x,y-12,x+w,y);
  }
}

/** @param b 局部画笔。@param r,turn 半径与转角。@param c,w 颜色与笔宽。@param sy 纵深压缩。
 * @param count 环形笔锋分段数。@returns 无。蛙仙用三段水纹，雪狛用六段冰裂与三段亮边。 */
function ripple(b:Brush,r:number,turn:number,c:Color,w:number,sy:number,count=3) {
  if(w<=.04||!b.paint(c,1)) return;
  const g=b.g;
  for(let j=0;j<count;j++) {
    for(let i=0;i<40;i++) {
      const t=(i<=20?i:40-i)/20,a=turn+(j+t*.925)*2*Math.PI/count;
      const d=b.scale*(r+(i<=20?w*(1-t)*Math.sin(Math.PI*t):0));
      const x=b.x+d*Math.cos(a),y=b.y-d*Math.sin(a)*sy;
      if(i) g.lineTo(x,y); else g.moveTo(x,y);
    }
    g.close();g.fill();
  }
}

/** @param b 阵后画笔。@param art 共用图集。@param t,age 演出时间和命中时差。@param h 画布高度。@param quiet 减动开关。
 * @returns 无。三路中央的药雨在敌阵涌浪之前展开。 */
function charge(b:Brush,art:Stamps,t:number,age:number,h:number,quiet:boolean) {
  const v=ease(age,-.59,-.12)*(1-ease(age,.07,.37)),sy=.13*h/98;
  if(!v) return;
  b.alpha=v*.83;
  art.stamp(6,b.x,b.y,210,216*sy,.11,b.alpha*.36);
  ripple(b,92,quiet?0:t*1.6,jade,7,sy);
  ripple(b,104,quiet?0:-t*1.1,paper,4,sy);
  if(quiet) return;
  b.alpha=v;
  for(let i=0;i<19;i++) {
    const x=13+i*59%184-101,p=(i*.261+t*1.69)%1;
    const y=-(1-p)*144+i%3*.104*h-.105*h,d=15+i%4*4;
    b.sweep(jade,.95*Math.sin(p*Math.PI),3.2,x+5,y-d,x+1,y-d/2,x,y);
    if(i%3===0) b.shape(paper,.76,x-4.7,y,x,y-3.4,x+4.7,y,x,y+3.4);
  }
}

/** @param b 阵后画笔。@param near 贴近前排的画笔。@param a 命中时差。@param z,k 三路半深和高度比例。
 * @param quiet 减动开关。@param backArt,frontArt 敌阵后方及前方的契约图集。@returns 无。双浪向内卷，近景只画贴地浪白。 */
function tide(b:Brush,near:Brush,a:number,z:number,k:number,quiet:boolean,backArt?:Stamps,frontArt?:Stamps) {
  const up=ease(a,-.36,-.019),back=ease(a,.046,.355);
  if(!up||back===1) return;
  if(backArt&&frontArt) {
    ripple(b,111,a*3,jade,up*(1-back)*14,(z+15)/96);
    ripple(b,95,-a*3,paper,up*(1-back)*7,(z+15)/96);
    for(const s of [-1,1]) {
      const phase=ease(a-s*.026,-.29,-.01),x=s*(98-phase*47+34*back);
      for(const front of [false,true]) {
        const h=(front?42:s===1?179:130)*k,w=(front?154:184)*(1-.25*back);
        const y=(front?z+9:-z*.54)+h*(.44-phase*.85+back*.92);
        (front?frontArt:backArt).stamp(6,b.x+x*unit,b.y-y*unit,w*s,h,
          -s*(.14-phase*.12+back*.3),b.alpha*phase*(1-back));
      }
    }
    const roll=ease(a,-.136,.19);
    for(let i=0;i<2;i++) {
      const y=z*(.52+.35*roll)-i*12;
      near.sweep(i?paper:sky,.79*(1-back),i?4:9,-103,y-31+13*i,-37+roll*80,y+13,114,y-36,back,up);
    }
    for(let i=0;i<3;i++) {
      const y=z-i*5;
      near.sweep(i?paper:jade,1-back,i?4:13,-116,y-27,21,y+32,120,y-37,back,up);
    }
    if(!quiet) for(let i=0;i<21;i++) {
      const u=(a+.1-i%5*.025)/.48;
      if(u<0||u>1) continue;
      const x=(i*59%182-90)*(.74+u*.67),y=-z-Math.sin(u*Math.PI)*(32+i*15%97)*k+u*47;
      const r=(4+i%4)*(1-u);
      b.shape(jade,1,x-r,y,x,y-r*.72,x+r,y,x,y+r*.72);
    }
    return;
  }
  for(const s of [-1,1]) {
    const phase=ease(a-s*.026,-.29,-.01),v=phase*(1-back);
    const x=s*(98-phase*47+34*back),h=(s===1?179:130)*k*phase*(1-back);
    const y=-z*.54,top=y-h*.87;
    b.sweep(night,v,54,x-66*s,y,x+69*s,y,x+19*s,top);
    b.sweep(jade,v,42,x-66*s,y,x+69*s,y,x+19*s,top);
    b.sweep(paper,v,7,x-76*s,y,x+67*s,y,x+19*s,top);
    b.sweep(paper,v,15,x+27*s,top+26,x-11*s,top-24,x-37*s,top+21);
    b.sweep(jade,v,13,x+19*s,top+29,x-15*s,top-10,x-28*s,top+23);
    b.sweep(paper,v,9,x-36*s,top+21,x-18*s,top+6,x-15*s,top+27);
    b.sweep(paper,v,6,x+30*s,top+30,x+54*s,top+8,x+67*s,top+26);
    // 潮尖分成三股短沫，尖端朝向阵中，留出水面和近景白浪之间的空隙。
    for(let j=0;j<3;j++) {
      const dx=x+s*(19-j*19),dy=top+4+j*9;
      b.sweep(paper,v,7-j,dx,dy,dx-13*s,dy-22,dx-24*s,dy-3);
    }
  }
  b=near;
  const roll=ease(a,-.136,.19),y=z*(.52+.35*roll);
  b.sweep(sky,.8,9,-103,y-31,-37+roll*80,y+13,114,y-36,back,up);
  b.sweep(jade,1,15,-116,z-27,21,z+32,120,z-37,back,up);
  b.sweep(paper,1,6,-116,z-30,21,z+29,120,z-40,back,up);
  b.sweep(paper,1,4,-116,z-38,21,z+19,120,z-47,back,up);
}

/** @param b 角色画笔。@param a 命中时差。@param quiet 减动时固定波纹与十字高度。@param art 契约图集。@returns 无。 */
function lotus(b:Brush,a:number,quiet:boolean,art?:Stamps) {
  const open=ease(a,-.16,.04),out=ease(a,.13,.49),wave=quiet?1:ease(a,-.14,.31);
  const v=open*(1-out),r=25+27*wave,y=-9-10*out;
  if(art) {
    b.alpha=v;
    ripple(b,r,wave*2,jade,8,.265);
    ripple(b,34+10*wave,-.9-wave,paper,3,.265);
    const d=55*(quiet?1:.56+.44*open)*b.scale/unit;
    art.stamp(7,b.x,b.y-y*b.scale,d,d*.87,0,v);
    b.alpha=1;
  } else {
  for(const s of [-1,1]) b.sweep(jade,v,4,-r,0,0,s*r*.53,r,0);
  const size=b.scale;
  if(!quiet) b.scale*=.56+.44*open;
  for(let i=-2;i<=2;i++) {
    const x=i*14,tip=y-29+Math.abs(i)*10;
    b.sweep(wine,v,18,0,3,x*.36,tip*.4,x,tip);
    b.sweep(red,v,13,0,2,x*.36,tip*.4,x,tip);
    b.sweep(paper,v,4,-3,0,x*.36-4,tip*.4,x,tip);
  }
  b.sweep(gold,v,9,-13,-4,0,-12,13,-4);
  b.scale=size;
  }
  if(a<0) return;
  const cy=-49-(quiet?0:19*wave);
  for(const w of [5,3]) {
    const d=w+8;
    b.shape(w===5?night:jade,v,-w,cy-d,w,cy-d,w,cy-w,d,cy-w,d,cy+w,w,cy+w,
      w,cy+d,-w,cy+d,-w,cy+w,-d,cy+w,-d,cy-w,-w,cy-w);
  }
}

/** @param b 阵后画笔。@param near 贴近前排的画笔。@param a 命中时差。@param z,k 三路半深和高度比例。@param quiet 减动时省去飞叶。@param stamped 图集已绘镰风和叶片。
 * @returns 无。双镰错开 49 毫秒，刃尖沿阵前扫出。
 */
function maple(b:Brush,near:Brush,a:number,z:number,k:number,quiet:boolean,stamped:boolean) {
  const high=z+92*k,reach=z+43*k;
  for(const s of [-1,1]) {
    const end=ease(a,-.203+s*.02,.002+s*.02),start=ease(a,.026+s*.025,.247);
    b.sweep(red,.64*(1-start),16*k,-115,-22+s*reach,17,-31-46*s,111,-21-s*reach,start,end);
    b.sweep(gold,1-start,7*k,-115,-22+s*reach,17,-31-46*s,111,-21-s*reach,start,end);
    const t=a-(s===1?0:.049),open=ease(t,-.34,-.025),fade=ease(t,.037,.245);
    const v=open*(1-fade),y=-z*.72;
    if(!stamped) {
      b.sweep(red,v,29,-99*s,y-high*.8,-134*s,y+29,99*s,y+16,fade,open);
      b.sweep(amber,v,22,-99*s,y-high*.8,-134*s,y+29,99*s,y+16,fade,open);
      b.sweep(paper,v,7,-99*s,y-high*.8,-134*s,y+29,99*s,y+16,fade,open);
    }
    b.sweep(gold,v,7,-93*s,y-high*.8,-61*s,y-high*1.3,92*s,y+16,fade,open);
    near.sweep(amber,v,17,-105*s,z-24,12*s,z+45,100*s,z-31-high*.28,fade,open);
    near.sweep(paper,v,5,-97*s,z-13,29*s,z+31,106*s,z-25-high*.39,fade,open);
  }
  if(quiet||stamped) return;
  for(let i=0;i<8;i++) {
    const u=(a+.205-(i*7%13)*.014)/(.45+i%5*.029);
    if(u<=0||u>=1) continue;
    const angle=i*2.4+4.1*u,x=Math.cos(angle)*(55+54*u);
    const y=(i%2?z-7:-z*.72-high*.45)+Math.sin(angle)*(i%2?19:high*.48)-23*Math.sin(u*Math.PI)+39*u*u;
    const v=Math.min(1,u*6)*(1-ease(u,.59,1));
    b.shape(red,v,x,y-9,x+2,y-2,x+7,y-5,x+4,y,x+8,y+2,x,y+5,x-7,y+1,x-4,y,x-6,y-6,x-2,y-2);
    b.sweep(gold,v,2,x,y-7,x,y+2,x+1,y+7);
  }
}

/** @param g 前景画笔。@param f 当前对局。@param field 战场投影。@param x,y 受击者中心。@param rear 受击者身后的画笔。
 * @param backArt,frontArt 受击者前后景共用的契约图集，分别由调用方在当帧结束后回收贴片。
 * @param contactAt 该次觉醒首次结算命中的演出时间，未命中时留空。
 * @returns 无。范围纹样锚定原版三路半场，接触闪光单独跟随受击者。仅表现，不改变伤害或治疗。
 */
export function spiritImpact(g:Graphics,f:Fight,field:Field,x:number,y:number,rear?:Graphics,backArt?:Stamps,frontArt?:Stamps,contactAt?:number):void {
  if(!f.awake) return;
  const {cast,elapsed}=f.awake,id=cast.id,age=elapsed-awakeningTiming(id).hit;
  const contact=contactAt==null?-1:elapsed-contactAt;
  // contracts.js 在场景和人物之间画契印。随召唤点缩放，独立于敌阵中心。
  if(rear) {
    const full=realmFraction(id,elapsed)===1,h=(full?field.viewport:field.height)/unit;
    const p=spiritPlace(id,true,elapsed,h,field.reduced);
    const x0=(p.x-200)*unit,y0=(full?field.viewport/2:field.top)-p.y*unit;
    const size=p.z*unit,fade=1-ease(elapsed,1.83,2);
    const pulse=ease(age,-.11,.02)-ease(age,.02,.24);
    if(id===8) {
      // inariShow.back 的月轮在后方，under 的影子和贴地火印随后绘制。
      const q=ease(elapsed,0,.42)*(1-ease(age,.08,.51));
      const radius=size*(field.reduced?87:56+44*ease(elapsed,.14,.85));
      foxSeal(rear,x0-7*unit,y0+84*size,radius,field.reduced?0:elapsed*1.53,q);
      const lift=field.reduced?0:ease(elapsed,.38,.85)-ease(elapsed,1.36,1.6);
      const r=(62-33*lift)*size;
      rear.fillColor=new Color(ink.r,ink.g,ink.b,Math.round(138*fade));
      rear.ellipse(x0,y0,r,r*.19);rear.fill();
      foxSeal(rear,x0,y0,68*size,field.reduced?0:-elapsed*2.2,.87*fade*(1-ease(age,.1,.44)),true);
    } else {
      const r=(59+(field.reduced?0:6*pulse))*size;
      rear.fillColor=new Color(ink.r,ink.g,ink.b,Math.round(178*fade));
      rear.ellipse(x0,y0,r,r*.19);rear.fill();
      const marks=[5,9,6,4,2][id-7],tone=[amber,gold,sky,jade,gold][id-7];
      const turn=field.reduced?0:elapsed*.91+pulse*.4;
      const ring=new Brush(rear,x0,y0,r/59,fade);
      for(let j=0;j<marks;j++) {
        const a=turn+j*2*Math.PI/marks,b=a+Math.PI/marks,c=b+Math.PI/marks;
        const d=57/Math.cos(Math.PI/(marks*1.8));
        ring.sweep(tone,.95,1.7,57*Math.cos(a),11*Math.sin(a),d*Math.cos(b),d*.19*Math.sin(b),57*Math.cos(c),11*Math.sin(c));
      }
    }
  }
  if(id===10&&backArt&&age>=-.59&&age<.37)
    charge(new Brush(rear??g,-99*unit,field.top-field.height*.82,unit,1),backArt,elapsed,age,field.height/unit,field.reduced);
  const stamped=!!(backArt&&frontArt);
  if((id===9||id===11)&&backArt&&frontArt) {
    const height=field.height/unit;
    stampSpell(id,elapsed,age,height*.13,Math.min(1,height/475),86*unit,field.top-field.height*.81,
      field.reduced,backArt,frontArt);
  }
  // 祭鼓与狐火阵型分开计算。受击焰芯只跟随真实目标，阵沿不随击退距离漂移。
  if((id===7||id===8)&&backArt&&frontArt) {
    if(age<-.55||age>=.58) return;
    const fox=id===8,h=field.height/unit,quiet=field.reduced;
    const cx=(fox?83:86)*unit,cy=field.top-field.height*(fox?.812:.81);
    if(fox) inariField(age,h*.132,Math.min(.96,h/520),cx,cy,quiet,backArt,frontArt);
    else {
      taikoField(age,h*.13,Math.min(1,h/475),cx,cy,quiet,backArt,frontArt);
      taikoRings(age,h*.13,cx,cy,quiet,rear??g,g);
    }
    if(contact>=0) for(const u of cast.targets??f.enemies) {
      const p=field.foot(f,u),scale=field.scale(u),hitY=p.y+55*scale;
      if(fox) inariHit(p.x,hitY,scale/unit,contact,quiet,frontArt);
      else taikoContact(contact,p.x,hitY,scale/unit,quiet,frontArt,g);
    }
    return;
  }
  if(age<-.44||age>=.49) return;
  const quiet=field.reduced,fox=id===8,h=field.height/unit;
  const alpha=quiet?ease(age,fox ? -.2 : -.21,fox ? -.04 : -.09)*(1-ease(age,fox ? .03 : .08,fox ? .17 : .27)):1;
  if(!alpha&&id!==10) return;
  const a=quiet ? .015 : age,z=h*(fox ? .132 : .13),k=fox?Math.min(.96,h/520):Math.min(1,h/475);
  const b=new Brush(g,(fox?83:86)*unit,field.top-field.height*(fox ? .812 : .81),unit,alpha);
  const far=rear?new Brush(rear,b.x,b.y,unit,alpha):b;
  if(id===7||fox) flames(far,b,a,z,k,fox);
  if(id===9) frost(far,b,a,z,k,stamped);
  if(id===11) maple(far,b,a,z,k,quiet,stamped);
  if(id===10) {
    if(alpha) tide(far,b,a,z,k,quiet,backArt,frontArt);
    if(age>-.16) for(const u of f.units) {
      if(!u.hp) continue;
      const p=field.foot(f,u);
      b.x=p.x;b.y=p.y;b.scale=Math.max(.71*unit,field.scale(u));
      lotus(b,age,quiet,frontArt);
    }
  }
  if(frontArt&&id>=9) {
      if(contact<0||contact>=.275) return;
      const q=contact/.275,v=quiet?.65:.51+.52*ease(q,0,.22),fade=1-ease(q,.33,1);
      const particle=id===9?4:id===10?6:2;
      for(const u of cast.targets??f.enemies) {
        const p=field.foot(f,u),k=field.scale(u),size=Math.max(.72,k/unit)*1.15;
        const cy=p.y+55*k,phase=quiet?.25:q,d=v*(20+13*phase)*size;
        if(!quiet) for(let j=0;j<5;j++) {
          const theta=j*2.4-.61,r=(14+j*4)*(1-(1-q)**3)*size*unit;
          const w=(j===1?16:10)*(1-q*.68)*size;
          frontArt.stamp(particle,p.x+r*Math.cos(theta),cy-r*Math.sin(theta),w,w,-theta-q*2,fade);
        }
        if(id===10) frontArt.stamp(6,p.x,cy-(6-phase*7)*size*unit,d*1.25,d,.34,fade);
        else if(id===9) for(let i=1;i<=6;i++) {
          const turn=i*Math.PI/3,r=(6+10*phase)*size*unit;
          frontArt.stamp(4,p.x+r*Math.sin(turn),cy+r*Math.cos(turn),9*v*size,18*v*size,-turn,fade);
        } else {
          const mark=new Brush(g,p.x,cy,size*unit,fade);
          for(const s of [-1,1]) mark.sweep(s>0?gold:red,1,7*v,-17,19*s,2,-5*s,20,-14*s,phase*.82);
        }
      }
      return;
  }
  if(age<0||age>=.23) return;
  b.x=x;b.y=y;b.scale=unit;
  const light=1-ease(age,.035,.23);
  for(const u of cast.targets??f.enemies) {
    const p=field.foot(f,u),cx=(p.x-x)/unit,cy=(y-p.y-50*field.scale(u))/unit;
    for(const s of [-1,1]) b.sweep(s===1?paper:gold,light,6,cx-17,cy+19*s,cx+2,cy-5*s,cx+20,cy-14*s);
  }
}
