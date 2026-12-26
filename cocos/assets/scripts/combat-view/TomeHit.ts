import { Color, Graphics } from 'cc';
import { gold, ink, night, paper } from '../arena/Controls';
import { ease } from './Field';

const px=.975;
const red=new Color(255,80,61),sky=new Color(101,207,255),violet=new Color(211,154,255);
const amber=new Color(255,156,88),slate=new Color(72,92,134);
const flash=[[-48,16],[-17,-2],[-22,-25],[-4,-13],[9,-42],[11,-12],[48,-19],[18,1],[26,23],[6,11],[-9,38],[-12,10]];
const bolt=[[0,4],[24,-57],[9,-50],[47,-110],[28,-103],[70,-171],[9,-91],[24,-93],[-10,-32],[6,-39]];
const core=[[0,0],[17,-51],[0,-40],[35,-102],[17,-95],[69,-170],[25,-99],[40,-105],[5,-45],[20,-53]];
type Point=(u:number,v:number)=>readonly [number,number];
type Glint=(g:Graphics,x:number,y:number,r:number,c:Color,turn:number,a:number)=>void;
export interface TomeStrike {
  x:number; y:number; size:number; at:number; angle:number; id:number; kind:'enemy'|'storm'|'bolt';
}

/** @param x,y 命中点。@param scale 原画比例。@param angle 顺时针角度。@returns 将局部画布转为战场坐标的函数。 */
function axes(x:number,y:number,scale:number,angle:number):Point {
  const c=Math.cos(angle)*scale,s=Math.sin(angle)*scale;
  return (u,v)=>[x+u*c-v*s,y-u*s-v*c];
}

/** @param c 美术色值。@param a 淡出系数。@returns 适用于原生 Graphics 顶点的颜色。 */
function tint(c:Color,a:number) { return new Color(c.r,c.g,c.b,Math.round(255*a)); }

/** @param g 战场画笔。@param p 局部坐标。@param points 闭合轮廓。@param fill 填色。
 * @param border 墨线。@param width 线宽。@returns 无。先描边后填充，对应原作的双层色块。
 */
function shape(g:Graphics,p:Point,points:number[][],fill:Color,border?:Color,width=0) {
  g.moveTo(...p(points[0][0],points[0][1]));
  for(let i=1;i<points.length;i++) g.lineTo(...p(points[i][0],points[i][1]));
  g.close();
  if(border) {g.strokeColor=border;g.lineWidth=width;g.stroke();}
  g.fillColor=fill;g.fill();
}

/** @param g 画笔。@param hit 已结算的受击位置与敌人编号。@param age 实际命中后秒数。@returns 无。 */
function enemy(g:Graphics,hit:TomeStrike,age:number) {
  const {x,y,size,angle,id}=hit,a=1-age/.36;
  const color=tint(id===23?violet:id===12?amber:id===6?red:gold,a),white=tint(paper,a);
  if(age<.1) {
    const k=.55*px*Math.min(1,size);
    shape(g,axes(x,y,k,angle),flash,tint(ink,a));
    shape(g,axes(x,y,k*.75,angle),flash,white);
  }
  const r=31*Math.min(1,.45+age*11),p=axes(x,y,px,angle);
  g.moveTo(...p(-r,20));
  g.quadraticCurveTo(...p(0,-29),...p(r,-12));
  g.quadraticCurveTo(...p(4,-8),...p(-r,20));
  g.fillColor=color;g.fill();
  g.moveTo(...p(-r,20));g.quadraticCurveTo(...p(0,-20),...p(r,-12));
  g.strokeColor=white;g.lineWidth=3*px;g.stroke();
  for(let j=0;j<4;j++) {
    const d=(10+age*220)*(.42+j*.21),q=axes(x,y,px,angle+2.4*(j+1));
    for(let i=0;i<12;i++) {
      const theta=i*Math.PI/6,at=q(d+6*a*Math.cos(theta),1.5*Math.sin(theta));
      if(i) g.lineTo(...at);else g.moveTo(...at);
    }
    g.close();g.fillColor=j%2?color:tint(gold,a);g.fill();
  }
}

/** @param g 画笔。@param p 局部坐标。@param scale 缩放。@param t 局部秒数。@param a 透明度。
 * @param color 秘卷颜色。@param count 碎片数。@returns 无。碎片的角度、阻力与下坠仅依赖画面时钟。
 */
function burst(g:Graphics,p:Point,scale:number,t:number,a:number,color:Color,count:number,turn=0) {
  const spread=1-Math.exp(-11*t),edge=tint(ink,a),tone=tint(color,a),light=tint(paper,a);
  for(let i=0;i<count;i++) {
    const direction=i*2.4-.43,r=8+(26+10*(i%4))*spread;
    const s=scale*(1-ease(t,.08,.35))*(i%3+2);
    if(s<.03) continue;
    const center=p(Math.cos(direction)*r,Math.sin(direction)*r*.76+t*t*215);
    const q=axes(...center,s,direction+t*5+turn);
    shape(g,q,[[-2,0],[1,-1],[2,.1],[.2,.75]],tone,edge,.5*s);
    shape(g,q,[[-2,0],[1,-1],[.35,-.1]],light);
  }
}

/** @param g 命中画笔。@param hit 事件位置。@param age 经过秒数。@param guard 已习得护盾。
 * @param up 当前处于防护期。@param quiet 减动开关。@param glint 共享四尖笔锋。@returns 无。
 */
export function tomeHit(g:Graphics,hit:TomeStrike,age:number,guard:boolean,up:boolean,quiet:boolean,glint:Glint):void {
  if(age<0||age>=.36) return;
  if(hit.kind==='enemy'&&!guard) return enemy(g,hit,age);
  const {x,y}=hit,k=px*Math.max(.8,Math.min(1.12,hit.size)),t=quiet?.065:age;
  const a=1-ease(age,quiet?.21:.13,.36),dark=tint(ink,a),light=tint(paper,a);
  if(hit.kind==='enemy') {
    if(up) return glint(g,x+45*k,y,28*k,sky,-.35,a);
    const cx=x+k*(23+7*ease(t,0,.11)),cy=y-5*k;
    const p=axes(cx,cy,k,.16),q=axes(cx,cy,k*.72,.16);
    const edge=(point:Point,half=false)=>{
      g.moveTo(...point(0,-29));
      if(half) g.lineTo(...point(0,31));
      else {
        g.lineTo(...point(22,-19));g.lineTo(...point(19,5));
        g.quadraticCurveTo(...point(15,20),...point(0,31));
      }
      g.quadraticCurveTo(...point(-15,20),...point(-19,5));
      g.lineTo(...point(-22,-19));g.close();
    };
    edge(p);g.strokeColor=dark;g.lineWidth=5*k;g.stroke();g.fillColor=tint(slate,a);g.fill();
    edge(p,true);g.fillColor=tint(sky,a);g.fill();
    shape(g,p,[[0,-20],[13,-13],[9,4],[0,18],[4,-9]],tint(night,a));
    shape(g,p,[[-15,-13],[0,-20],[-6,-11],[-10,4]],tint(night,a));
    edge(p);g.strokeColor=light;g.lineWidth=2*k;g.stroke();
    edge(q);g.lineWidth=1.44*k;g.stroke();
    glint(g,...q(-15,-25),24*k*.72,sky,-.21,a);
    if(!quiet) burst(g,q,k*.72,t,a,sky,5,.16);
    return;
  }
  const storm=hit.kind==='storm',color=storm?violet:gold,tone=tint(color,a);
  const p:Point=(u,v)=>[x+k*(storm?-u:u),y-k*(storm?1.16:.94)*v];
  shape(g,p,bolt,tone,dark,4*k);shape(g,p,core,light);
  for(const side of [-1,1]) {
    const u=side>0?10:28,v=side>0?-43:-96;
    for(const [c,w] of [[dark,5],[tone,3.6],[light,1.4]] as const) {
      g.moveTo(...p(u,v));g.lineTo(...p(u+side*28,v-21));
      g.lineTo(...p(u+side*23,v-11));g.lineTo(...p(u+side*52,v-36));
      g.strokeColor=c;g.lineWidth=w*k;g.stroke();
    }
  }
  glint(g,x,y,33*k*(1-ease(t,.05,.19)),color,-.3,a);
  glint(g,x,y,27*k*(1-ease(t,.06,.14)),color,.5,a);
  if(!quiet) burst(g,axes(x,y,k,0),k,t,a,color,8);
}
