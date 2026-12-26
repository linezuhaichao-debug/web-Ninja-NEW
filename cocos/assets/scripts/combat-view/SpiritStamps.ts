import { ease } from './Field';
import type { Stamps } from './LotusImpact';

const px=.975;
const farIce=[[-78,100],[-47,139],[0,167],[55,130],[81,92]];
const nearIce=[[-79,38],[-30,20],[32,30],[76,42]];

/** @param out 当前图层。@param near 是否在前排。@param a 相对命中时间。@param z,k 行间半深和高度比例。
 * @param x,y 场景阵心。@param alpha 减动时淡入淡出的强度。@param quiet 是否关闭碎冰。@returns 无。
 */
function frost(out:Stamps,near:boolean,a:number,z:number,k:number,x:number,y:number,alpha:number,quiet:boolean) {
  const land=near?z:-z, row=near?nearIce:farIce;
  if (!near) {
    const d=2*z+112*k;
    out.stamp(5,x+6*px,y+d*.29*px,d*1.24,d,.81-a*2,alpha*ease(a,-.44,-.061)*(1-ease(a,.09,.33)));
  }
  for(let i=0;i<row.length;i++){
    const [dx,span]=row[i], t=a-i*.018-(near?.03:0);
    const rise=ease(t,-.19,-.022), split=ease(t,.047,.235);
    const cx=x+dx*px, cy=y-(land+(near?7:2)-Math.abs(dx)*.0015*land)*px, h=span*k;
    if (rise && split<1) {
      // 原版以地平线裁出冰峰。精灵保持相同的峰顶与消退线，山脚只向下露出两像素。
      const top=h*Math.min(1.1-.78*split,.01+.95*rise), height=Math.min(h,top+2);
      out.stamp(3,cx,cy+(top-height/2)*px,(near?59:82)*(dx<0?-1:1),height,-dx*.001,alpha*(1-split));
    }
    if (quiet || t<.043 || t>=.45) continue;
    for(let j=0;j<3;j++){
      const u=(t-.043-.018*j)/(.31+.029*j);
      if(u<=0||u>=1) continue;
      const d=(near?12:25)*(1-u*.79);
      const sx=(j-1)*(8+26*u)+dx*.16*u;
      const sy=-(j===1?.79:.38)*h+21*u*u-35*Math.sin(Math.PI*u);
      out.stamp(4,cx+sx*px,cy-sy*px,d,d,-sx*.05-3*u,Math.min(1,u*7)*(1-u));
    }
  }
}

/** @param a 命中时差。@param z,k 行间半深和高度比例。@param x,y 场景阵心。@param alpha 减动透明度。
 * @param quiet 是否省略落叶。@param back,front 阵后、阵前画笔。@returns 无。双镰先镜像再按原版路径切出。
 */
function maple(a:number,z:number,k:number,x:number,y:number,alpha:number,quiet:boolean,back:Stamps,front:Stamps) {
  const speed=ease(a,-.46,.19), high=z+92*k;
  for(let sign=1;sign>=-1;sign-=2){
    const t=a-(sign===1?0:.049), open=ease(t,-.34,-.025), fade=ease(t,.037,.245);
    if (!open || fade===1) continue;
    const dx=.84*sign*(-28+98*speed), dy=-z*.72-high*.41-fade*14;
    back.stamp(8,x+dx*px,y-dy*px,209*.84*sign,Math.min(high*1.28,192),-sign*(speed-.5)*.93,alpha*open*(1-fade));
  }
  if(quiet) return;
  for(let i=0;i<22;i++){
    const u=(a+.205-(i*7%13)*.014)/(.45+(i%5)*.029);
    if(u<=0||u>=1) continue;
    const near=i%2===0, angle=i*2.4+4.1*u;
    const dx=Math.cos(angle)*(55+54*u);
    const dy=(near?z-7:-z*.72-high*.45)+Math.sin(angle)*(near?19:high*.48)-23*Math.sin(u*Math.PI)+39*u*u;
    const d=(near?14:11)*(.7+i%3*.3)*(1-u*.33);
    (near?front:back).stamp(2,x+dx*px,y-dy*px,d,d,-i-5*u,Math.min(u*6,1)*(1-ease(u,.59,1)));
  }
}

/** @param id 通灵兽编号。@param elapsed 觉醒实秒。@param age 命中时差。@param z,k 三路半深和高度比例。
 * @param x,y 敌阵中心世界坐标。@param quiet 减动。@param back,front 共用图集的前后景画笔。
 * @returns 无。按 elements.field 的时间范围绘制，复用游标由调用端统一清理。
 */
export function stampSpell(id:number,elapsed:number,age:number,z:number,k:number,x:number,y:number,quiet:boolean,back:Stamps,front:Stamps):void {
  if(elapsed<0 || age<-.55 || age>=.58) return;
  const a=quiet?.015:age, alpha=quiet?ease(age,-.21,-.09)*(1-ease(age,.08,.27)):1;
  if(!alpha) return;
  if(id===9) {
    frost(back,false,a,z,k,x,y,alpha,quiet);
    frost(front,true,a,z,k,x,y,alpha,quiet);
  } else if(id===11) maple(a,z,k,x,y,alpha,quiet,back,front);
}
