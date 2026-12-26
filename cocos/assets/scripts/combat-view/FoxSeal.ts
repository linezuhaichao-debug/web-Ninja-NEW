import { Color, Graphics } from 'cc';
import { gold, ink, night, paper } from '../arena/Controls';

const wine = new Color(152,29,56), red = new Color(255,80,61);
const tau = Math.PI*2;
// 原版 foxFire.js 的月牙外缘是半径 64 的大圆弧，两端分别为 (-44,-46) 与 (54,-34)。
const offset = Math.sqrt((64*64-49*49-6*6)/(98*98+12*12));
const ox=5-12*offset,oy=-40+98*offset;
const start=Math.atan2(-46-oy,-44-ox),end=Math.atan2(-34-oy,54-ox)-tau;

/**
 * @param g 狐火后景的画笔。@param cx,cy 召唤点或月心，使用战场坐标。
 * @param radius 原版契印缩放后的半径。@param angle 外圈相对竖直方向旋转的弧度。
 * @param alpha 整体不透明度。@param ground 贴地时只画压扁的环和九枚朱印。
 * @returns 无。按原版内外圈的不同转向和缺口绘制，转换画布的向下纵轴。
 */
export function foxSeal(g:Graphics,cx:number,cy:number,radius:number,angle:number,alpha:number,ground=false):void {
  if(alpha<=0 || radius<1) return;
  const k=radius/80,sy=ground?.19:1,opacity=Math.round(255*alpha);
  const tint=(c:Color)=>new Color(c.r,c.g,c.b,opacity);
  const x=(u:number)=>cx+u*k,y=(v:number)=>cy-v*k*sy;
  // 先描边再填黄，保留月牙外侧一半墨线。内缘沿用原稿三次贝塞尔控制点。
  if(!ground) {
    for(const stroke of [true,false]) {
      g.moveTo(x(-44),y(-46));
      for(let i=1;i<=48;i++) {
        const a=start+(end-start)*i/48;
        g.lineTo(x(ox+64*Math.cos(a)),y(oy+64*Math.sin(a)));
      }
      g.bezierCurveTo(x(93),y(75),x(-73),y(80),x(-44),y(-46));
      g.close();
      if(stroke) { g.lineWidth=3*k;g.strokeColor=tint(ink);g.stroke(); }
      else { g.fillColor=tint(gold);g.fill(); }
    }
  }
  // 用内外边界围成弧带。这样贴地后线宽也随纵向压缩，不会在上下两端留下粗边。
  for(const [r,width,from,span,c] of [[79,6,angle,5.72,wine],[80,2,angle,5.49,red],
    [72,2.5,-angle,4.79,gold],[69,1,-angle-2,1.79,paper]] as const) {
    const n=Math.ceil(span*10);
    for(let i=0;i<=2*n+1;i++) {
      const a=from+span*(i<=n?i:2*n+1-i)/n,d=r+(i<=n?.5:-.5)*width;
      const px=x(d*Math.cos(a)),py=y(d*Math.sin(a));
      if(!i)g.moveTo(px,py);else g.lineTo(px,py);
    }
    g.close();g.fillColor=tint(c);g.fill();
  }
  for(let j=0;j<9;j++) {
    const a=angle+tau*j/9,cos=Math.cos(a),sin=Math.sin(a);
    const point=(u:number,v:number,move=false)=>{
      const px=x(u*cos-v*sin),py=y(u*sin+v*cos);
      if(move)g.moveTo(px,py);else g.lineTo(px,py);
    };
    for(const [w,h,c] of [[7,11.6,gold],[5,8.4,night]] as const) {
      point(-w,-79,true);point(0,-79-h);point(w,-79);point(0,-79+h);
      g.close();g.fillColor=tint(c);g.fill();
    }
    point(-1.5,-82,true);point(1.5,-82);point(1.5,-76);point(-1.5,-76);
    g.close();g.fillColor=tint(red);g.fill();
  }
}
