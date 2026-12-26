import { Color, Graphics } from 'cc';
import { gold, paper } from '../arena/Controls';
import { ease } from './Field';
import type { Stamps } from './LotusImpact';

const px=.975,red=new Color(255,80,61),amber=new Color(255,156,88);

/** @param age 命中前后实秒。@param quiet 减动开关。@returns 按 contractArt.field 固定减动姿势，仅随实秒淡入淡出。 */
function phase(age:number,quiet:boolean) {
  const a=quiet?.015:age;
  const alpha=quiet?ease(age,-.21,-.09)*(1-ease(age,.08,.27)):1;
  const open=ease(a,-.39,-.015),decay=ease(a,.07,.345);
  return {a,alpha,power:alpha*open*(1-decay),radius:52+54*open+13*decay};
}

/** @param age 真实命中时差。@param z,k 三路半深和屏高系数。@param x,y 敌阵中心。
 * @param quiet 减动。@param back,front 角色后方与前方的九格图集。@returns 无。日轮和两排错拍祭火读取同一时钟。
 */
export function taikoField(age:number,z:number,k:number,x:number,y:number,quiet:boolean,back:Stamps,front:Stamps):void {
  const {a,alpha,power,radius}=phase(age,quiet);
  if(!alpha||a<-.39||a>=.58) return;
  const d=100*k+2*z;
  back.stamp(1,x,y,radius*2.2,radius*2.2*(z+17)/103,-a*3,power);
  back.stamp(1,x+3*px,y+d*.33*px,d,d,a*3,.89*power);
  for(const near of [false,true]) {
    const count=near?3:5;
    for(let i=0;i<count;i++) {
      const p=i/(count-1)*2-1,t=a-Math.abs(p)*.048-(near?.011:0);
      const rise=ease(t,-.185,-.014),out=ease(t,near?.023:.065,near?.215:.32);
      if(!rise||out===1) continue;
      const h=(near?28+13*Math.abs(p):118-i%2*30)*k;
      const w=(near?96:78)*(1-out*.34);
      const dx=p*(65+13*out)+(p||.7)*out*16;
      const base=(near?z+6:2-z)-Math.abs(p)*z*.14;
      const high=h*(.44+.56*rise),mid=-h*(.31*rise+out*.18);
      // 火根在退潮时上移。只保留原版局部裁剪框内的高度，焰尖沿原轨迹移动。
      const cut=Math.max(0,mid+high/2-5+out*h*.74);
      if(cut>=high) continue;
      (near?front:back).stamp(0,x+dx*px,y-(base+mid-cut/2)*px,i%2?-w:w,
        high-cut,-p*.12-out*.26,alpha*rise*(1-out*out));
    }
  }
}

/** @param g 画笔。@param x,y 圆心。@param r,sy 半径与纵向压缩。@param angle,span 起角与笔锋长度。
 * @param w,c,alpha 笔宽、颜色与透明度。@returns 无。外缘渐细，内缘保持同一半径。
 */
function arc(g:Graphics,x:number,y:number,r:number,sy:number,angle:number,span:number,w:number,c:Color,alpha:number) {
  if(alpha<=.004||w<=.04) return;
  g.fillColor=new Color(c.r,c.g,c.b,Math.round(alpha*255));
  for(let i=0;i<40;i++) {
    const t=(i<=20?i:40-i)/20,a=angle+t*span;
    const d=px*(r+(i<=20?w*(1-t)*Math.sin(t*Math.PI):0));
    const u=x+Math.cos(a)*d,v=y-Math.sin(a)*d*sy;
    if(i) g.lineTo(u,v); else g.moveTo(u,v);
  }
  g.close();g.fill();
}

/** @param age 命中时差。@param z 三路半深。@param x,y 阵心。@param quiet 减动开关。
 * @param back,front 地面和近景画笔。@returns 无。地面双环与前缘鼓膜回声。
 */
export function taikoRings(age:number,z:number,x:number,y:number,quiet:boolean,back:Graphics,front:Graphics):void {
  const {a,alpha,power,radius}=phase(age,quiet);
  if(!alpha||a<-.39||a>.58) return;
  // 余烬按原版六组错拍抛出。每粒火星在目标阵后独立升起，减动时隐藏。
  if(!quiet) for(let i=0;i<26;i++) {
    const t=(a+.063-i%6*.028)/.46;
    if(t<=0||t>=1) continue;
    const vx=(i%7-3)*8,lift=(44+i%5*18)*Math.min(1,z/.13/475);
    const size=(.44+.14*(i%4))*ease(t,0,.14)*(1-ease(t,.26,1))*px;
    const angle=Math.atan2(vx*2*(1-t),lift)-.4+.29*Math.sin(i+5*t);
    const cx=x+(i*47%187-92+vx*t*(2-t))*px,cy=y+(z+6+lift*t)*px;
    const c=Math.cos(angle)*size,s=Math.sin(angle)*size;
    for(const d of [1,.65]) {
      const point=(u:number,v:number)=>[cx+d*((i%2?1:-.65)*u*c-v*s),cy-d*((i%2?1:-.65)*u*s+v*c)] as const;
      back.fillColor=d===1?(t<.45?amber:red):(t<.46?paper:gold);
      back.moveTo(cx,cy);
      back.quadraticCurveTo(...point(-3,-7),...point(6,-13));
      back.quadraticCurveTo(...point(3,-10),...point(4,-7));
      back.lineTo(...point(6,-8));
      back.quadraticCurveTo(...point(5,-3),cx,cy);
      back.close();back.fill();
    }
  }
  const turn=2*Math.PI/3,sy=(z+17)/103;
  for(let i=0;i<3;i++) {
    arc(back,x,y,radius,sy,i*turn-.6+a*3,turn*.925,7,gold,power);
    arc(back,x,y,radius*.76,sy,i*turn-a*3,turn*.925,10,red,power);
  }
  const start=ease(a,.03,.235),end=ease(a,-.19,-.015);
  if(end<=start) return;
  for(const [x0,y0,x1,y1,x2,y2,w] of [[-116,-17,4,28,112,-26,12],[-101,-9,21,24,116,-37,5]]) {
    const c=w===12?red:gold;
    front.fillColor=new Color(c.r,c.g,c.b,Math.round(alpha*(1-start)*255));
    for(let j=0;j<32;j++) {
      const q=(j<=16?j:32-j)/16,t=start+q*(end-start),r=1-t;
      const u=x+px*(r*r*x0+2*r*t*x1+t*t*x2);
      const v=y-px*(z+r*r*y0+2*r*t*y1+t*t*y2+(j<=16?1:-1)*2*w*q*(1-q));
      if(j) front.lineTo(u,v);else front.moveTo(u,v);
    }
    front.close();front.fill();
  }
}

/** @param age 命中后实秒。@param x,y 受击点。@param size 原版单位尺寸。@param quiet 减动。
 * @param front 火焰贴片。@param g 受击前景。@returns 无。受击者各自独立展开四瓣震圈与五粒焰芯。
 */
export function taikoContact(age:number,x:number,y:number,size:number,quiet:boolean,front:Stamps,g:Graphics):void {
  if(age<0||age>=.275) return;
  const q=age/.275,s=Math.max(.72,size)*1.15,fade=1-ease(q,.33,1);
  if(!quiet) for(let j=0;j<5;j++) {
    const a=j*2.4-.61,r=(14+j*4)*(1-(1-q)**3)*s*px;
    const d=(j===1?16:10)*(1-q*.68)*s;
    front.stamp(0,x+r*Math.cos(a),y-r*Math.sin(a),d,d,-a-q*2,fade);
  }
  const t=quiet?.25:q,v=quiet?.65:.51+.52*ease(q,0,.22);
  for(let i=0;i<4;i++) arc(g,x,y,(7+18*t)*s,1,t*2+i*Math.PI/2,Math.PI*.4625,7*(1-t)*s,amber,fade);
  for(const c of [gold,paper]) {
    const d=20*v*s*px*(c===paper?.81:1);
    g.fillColor=new Color(c.r,c.g,c.b,Math.round(fade*255));
    for(let j=0;j<8;j++) {
      const a=j*Math.PI/4,r=j%2?.13:j%4?.72:1;
      const u=x+d*r*Math.cos(a+.4),w=y+d*r*Math.sin(a+.4);
      if(j) g.lineTo(u,w); else g.moveTo(u,w);
    }
    g.close();g.fill();
  }
}
