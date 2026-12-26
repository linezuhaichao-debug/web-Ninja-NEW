import { Color, Graphics } from 'cc';
import { gold, ink, jade, paper } from '../arena/Controls';
import { awakeningTiming } from '../domain/battle/BattleConfig';
import type { Fight } from '../domain/battle/Model';
import { ease, Field } from './Field';
import type { Stamps } from './LotusImpact';
import { clanTime } from './Shot';

const sky=new Color(101,207,255), violet=new Color(211,154,255), amber=new Color(255,156,88);
const red=new Color(255,80,61);
const slate=new Color(72,92,134);
const sides=[-1,1];
interface Stage {
  marks:Stamps; g:Graphics; x:number; y:number; floor:number; field:Field; quiet:boolean; t:number; age:number;
  petals?:Stamps;
  tip?:[number,number];
}

/** @param c 原色。@param a 不透明度。@returns 不改写公共色板的透明色。 */
function tint(c:Color,a:number) {
  return a>=1?c:new Color(c.r,c.g,c.b,Math.round(255*Math.max(0,a)));
}

/** @param t 命中后秒数。@param duration 展开时长。@returns 原版三次减速进度。 */
function burst(t:number,duration:number) {
  return 1-(1-Math.max(0,Math.min(1,t/duration)))**3;
}

/** @param g 画笔。@param x,y 起点。@param u,v 终点。@param w 笔腹宽度。@param c 色块。
 * @param a,b 笔尾、笔尖进度。@returns 无。直线只提交四个顶点，供放射光与碎片复用。
 */
function shard(g:Graphics,x:number,y:number,u:number,v:number,w:number,c:Color,a=0,b=1) {
  const dx=u-x,dy=v-y,len=Math.hypot(dx,dy);
  if(a>=b||len<.1||!c.a) return;
  const mx=x+dx*(a+b)*.5,my=y+dy*(a+b)*.5,k=w*.5/len;
  g.fillColor=c;
  g.moveTo(x+dx*a,y+dy*a);g.lineTo(mx-dy*k,my+dx*k);
  g.lineTo(x+dx*b,y+dy*b);g.lineTo(mx+dy*k,my-dx*k);g.close();g.fill();
}

/** @param g 画笔。@param x,y 起点。@param u,v 控制点。@param ex,ey 终点。@param w 宽度。
 * @param c 主色。@param a,b 抽取的曲线区间。@returns 无。按端点切线截出二次曲线，双边收尖并留纸白内沿。
 */
function stroke(g:Graphics,x:number,y:number,u:number,v:number,ex:number,ey:number,w:number,c:Color,a=0,b=1) {
  if(b-a<.001||!c.a) return;
  const dx=u-x,dy=v-y,kx=ex-u-dx,ky=ey-v-dy;
  const sx=x+a*(2*dx+a*kx),sy=y+a*(2*dy+a*ky);
  const tx=x+b*(2*dx+b*kx),ty=y+b*(2*dy+b*ky);
  const mx=sx+(b-a)*(dx+a*kx),my=sy+(b-a)*(dy+a*ky);
  const d=w/Math.max(1,Math.hypot(tx-sx,ty-sy)),nx=(sy-ty)*d,ny=(tx-sx)*d;
  for(let i=0;i<2;i++) {
    const l=i?.05:1,r=i?.53:1;
    g.fillColor=i?tint(paper,c.a/255):c;
    g.moveTo(sx,sy);g.quadraticCurveTo(mx+nx*l,my+ny*l,tx,ty);
    g.quadraticCurveTo(mx-nx*r,my-ny*r,sx,sy);g.close();g.fill();
  }
}

/** @param s 俯冲镜头。@returns 无。斩线与剑尖同轨，命中星芒之后才降下三道回雷。 */
function thunder({marks,g,x,y,field,t,age,quiet}:Stage) {
  if(t<1.03) for(let j=0;j<3;j++) {
    const start=.09+j*.17,appear=ease(t,start,start+.125)*(1-ease(t,.83,1.03));
    const size=73+22*appear;
    marks.stamp(7,[-143,43,122][j]*.975,field.viewport*(.5-[.57,.34,.54][j]),size,size,quiet?0:-1.67*appear,appear);
  }
  if(t<1.055||t>=2.12) return;
  const h=field.height,cut=ease(t,1.055,1.155),hit=burst(age,.085);
  const dive=quiet?1:Math.min(1,Math.max(0,(t-1.125)/.225))**2;
  const run=x+247*.975,slope=quiet?0:h*.395/run,contact=run/(517*.975);
  const lead=quiet?contact:dive*contact+(1-contact)*hit;
  const tail=ease(t,1.46,1.75);
  const mid=11.5*.975;
  stroke(g,x-run,y+run*slope,mid,y+(x-mid)*slope,270*.975,y-(270*.975-x)*slope,30,tint(sky,.88*cut),tail,lead);
  const follow=quiet?0:ease(t,1.41,1.58);
  const tx=x-run*(1-dive)+227*follow,ty=y+(1-dive)*h*.395-follow*h*.15;
  const flash=cut*(1-ease(t,1.48,1.69)),bolt=ease(t,1.441,1.502)*(1-ease(t,1.7,2.12));
  for(let i=-1;i<=2;i++) {
    const a=i===-1?flash:bolt*(i===0?1:.77);
    if(!a) continue;
    if(i>=0) {
      const side=i===2?-1:i;
      marks.stamp(8,x+side*83,y+h*(i===0?.32:.24),i?76:132,h*(i?.65:.84)/.975,i?-side*.24:-.05,a);
      continue;
    }
    const side=i===2?-1:i,px=i===-1?-195:x+side*91,py=i===-1?ty+(tx+195)*slope:y+h*(i===0?.74:.56);
    const ex=i===-1?tx:x+side*36,ey=i===-1?ty:y-24;
    for(let j=0;j<2;j++) {
      g.lineWidth=j?2:6;g.strokeColor=tint(j?paper:sky,a);g.moveTo(px,py);
      for(let k=1;k<=7;k++) {
        const d=k===7?0:Math.sin(33*k+(quiet?0:Math.floor(t*25)))*12;
        g.lineTo(px+(ex-px)*k/7+d,py+(ey-py)*k/7+d*.87);
      }
      g.stroke();
    }
  }
  if(age<0) return;
  const start=ease(t,1.35,1.72);
  for(let j=0;j<(quiet?6:16);j++) {
    const r=79+j%5*26,u=x+Math.cos(j*2.4)*r,v=y-Math.sin(j*2.4)*r;
    shard(g,x,y,u,v,5,j%2?paper:sky,start,hit);
    if(!(j%2)) shard(g,x,y,u,v,1.6,paper,start,hit);
    if(!quiet&&j<8) shard(g,x,y,x+(u-x)*.46,y+(v-y)*.46,10,tint(gold,1-ease(t,1.37,1.465)));
  }
}

/** @param s 折射镜头。@returns 无。三镜顺次引光至掌心，推掌只在敌阵中心展开一次。 */
function reflection({marks,g,x,y,floor,field,t,age,quiet}:Stage) {
  if(t<.19||t>=2.95) return;
  const focus=ease(t,1.57,1.98),hit=burst(age,.154),end=ease(t,2.36,2.95);
  const px=-74,py=floor+63,h=field.height;
  let sx=-139,sy=floor+98;
  if(t<1.985) for(let i=0;i<4;i++) {
    const appear=ease(t,.19+i*.19,.52+i*.19);
    const mx=i===0?-31:i===1?119:Math.min(117,x+29);
    const my=i===2?floor+5:field.top-h*(i===0?.31:.4);
    const u=i===3?px:mx+(px-mx)*focus,v=i===3?py:my+(py-my)*focus;
    const d=(74+15*Math.sin(appear*Math.PI))*(1-.6*focus);
    if(i<3) marks.stamp(9,u,v,d,d,quiet?0:(appear-1)*1.34,appear*(1-ease(t,1.86,1.985)));
    const at=.78+i*.213,lead=ease(t,at,at+.16),tail=ease(t,at+.22,at+.68);
    shard(g,sx,sy,u,v,5,tint(amber,1-focus),0,lead);
    stroke(g,sx,sy,(sx+u)/2,(sy+v)/2,u,v,13,tint(gold,1-focus),tail,lead);
    sx=u;sy=v;
  }
  marks.stamp(9,px,py,50+23*focus,50+23*focus,quiet?0:-2*focus,focus*(1-hit));
  stroke(g,px,py,(x+px)/2,y,x+27,y,34,gold,ease(t,2.19,2.44),ease(t,2.01,2.1));
  if(age<0) return;
  marks.stamp(9,x,y,48+158*hit,48+158*hit,quiet?0:-.13-hit*.43,.8*(1-ease(t,2.17,2.44)));
  const start=ease(t,2.121,2.39),rim=tint(gold,1-end),core=tint(paper,1-end);
  for(let j=0;j<(quiet?6:23);j++) {
    const angle=2.4*j,r=25+hit*(78+j%6*17),u=x+Math.cos(angle)*r,v=y-Math.sin(angle)*r;
    shard(g,x,y,u,v,12-j%5,rim,start);
    shard(g,x,y,u,v,3,core,start);
    if(!quiet) shard(g,u-6+24*end,v-4-36*end*end,u+8+24*end,v+5-36*end*end,8*hit,j%3?core:rim);
  }
  for(let i=-1;i<=1;i++) {
    const u=x-41+hit*57+i*17,v=y-i*42;
    marks.stamp(10,u,v,239,56,-i*.28,hit*(1-end));
  }
}

/** @param s 花风镜头。@param f 当前队伍。@returns 无。花流分岔后合拢，回流只取存活队友的实际脚底。 */
function sakura({marks,g,x,y,field,age,quiet,petals,tip}:Stage,f:Fight) {
  if(age<=-.517||age>=.96) return;
  const spread=Math.min(103,field.height*.227),r=Math.min(106,field.height*.256);
  const show=ease(age,-.517,-.39)-ease(age,.037,.266);
  const wind=ease(age,-.36,-.036)-ease(age,.18,.5);
  const [sx,sy]=tip??[-62,y+44];
  const tail=quiet?0:ease(age,-.19,.245);
  // 原画在瓣根或绢风一侧旋转，换算至精灵中心后再送入共用图集。
  const flower=(id:number,u:number,v:number,h:number,a:number,alpha:number,side=1)=>{
    if(!petals||alpha<=0||h<.4) return;
    const w=h*side*[580/620,424/536,498/596,618/580][id];
    const dx=w*[.21,.3,.071,.009][id],dy=h*[0,0,-.474,-.041][id];
    petals.stamp(id,u+dx*Math.cos(a)-dy*Math.sin(a),v-dx*Math.sin(a)-dy*Math.cos(a),w/.975,h/.975,-a,alpha);
  };
  for(const d of sides) {
    const lead=quiet?1:ease(age,-.5,-.065+d*.019);
    const ex=Math.min(174,x+98),ey=y+27*d+19,cy=y-spread*d*1.97+22;
    stroke(g,sx,sy,x-40,cy,ex,ey,d>0?14:11,tint(jade,show),tail,lead);
    stroke(g,sx,sy,x-40,cy-22*d,ex,ey,2.5,tint(gold,show),tail,lead);
    const turn=quiet?0:age*2.21;
    if(petals) {
      flower(d<0?0:1,x+d*4.875,y+18.525,r*1.76,turn+d*.26,wind,d);
      if(!quiet&&show>0) {
        const point=(q:number)=>{
          const m=1-q;
          return [sx*m*m+2*m*q*(x-40)+q*q*ex,sy*m*m+2*m*q*cy+q*q*ey] as const;
        };
        flower(1,...point(lead),94.575,1.23*d*(2*lead-1),show*.91);
        for(let i=0;i<21;i++) {
          const u=Math.max(0,Math.min(1,lead-.041*i+.51*tail)),a=i*13+d*3+age*8;
          if(u<=0||u>=1) continue;
          const [tx,ty]=point(u),alpha=show*Math.min(1,u*6)*Math.min(1,(1-u)*6);
          if(i%5===0) flower(3,tx+12.675*Math.cos(a),ty-16.575*Math.sin(a),(22-i/2)*.975,a*.27,alpha);
          else flower(2,tx+21.45*Math.cos(a),ty-20.475*Math.sin(a),(3+i%5)*1.82,a,alpha,.55+.45*Math.cos(a*.5));
        }
      }
      if(!quiet&&age>-.23) {
        const q=ease(age,-.23,.47),a=d*1.57+2.74*q,span=(29+48*q)*.975;
        flower(1,x+Math.sin(a)*span,y+Math.cos(a)*span,(103+78*q)*.975,a-1.16,.93*Math.sin(Math.PI*q));
      }
      continue;
    }
    const dx=Math.cos(turn)*r,dy=Math.sin(turn)*r;
    const u=x-d*dx,v=y+19+d*dy;
    stroke(g,u,v,x-d*dy*1.78,y+19-d*dx*1.78,x+d*dx,y+19-d*dy,17,tint(jade,wind*.74));
    stroke(g,u,v,x-d*dy*1.93,y+19-d*dx*1.93,x+d*dx,y+19-d*dy,3,tint(paper,wind));
  }
  if(age<0) return;
  if(!petals) marks.stamp(0,x-26,y+19,108,108,quiet?0:age*.87,.51*(1-ease(age,.2,.61)));
  for(let i=0;i<5;i++) {
    const phase=age-i*.023,open=quiet?1:burst(phase,.24),loose=quiet?0:ease(phase,.26,.76);
    const a=i*Math.PI*.4-.28+(quiet?0:age*.87-.5*(1-open));
    const dx=Math.sin(a)*r,dy=Math.cos(a)*r,u=x-26+dx*loose*.78,v=y+19+(dy*.78+48)*loose;
    if(petals) flower(2,u,v,r*open,a+loose*.8,.92*(1-ease(phase,.26,.65)));
    else if(open>0) stroke(g,u,v,u+dx*open*.45,v+dy*open*.45,u+dx*open*.92,v+dy*open*.92,
      53*open,tint(red,.52*(1-ease(phase,.26,.65))));
  }
  flower(3,x-26.325,y+18.525,r*.82,quiet?0:age,ease(age,0,.13)-ease(age,.24,.59));
  const rise=quiet?1:ease(age,0,.25),fade=1-ease(age,.61,.96);
  let i=0;
  for(const unit of f.units) {
    if(!unit.hp) continue;
    const p=field.foot(f,unit),delay=.054*i,light=ease(age,.19+delay,.44+delay)*fade;
    for(const d of sides) {
      stroke(g,p.x-33,p.y-1,p.x-11,p.y+d*14,p.x+37,p.y+5,3,tint(jade,fade),ease(age,.37,.7),rise);
    }
    if(!quiet) stroke(g,x,y,x-91,y+146-120*i,p.x,p.y+5,6,tint(jade,fade),
      ease(age,.285+delay,.67+delay),ease(age,delay,.434+delay));
    const cx=p.x+23,cy=p.y+48*field.scale(unit)+(quiet?21:32*ease(age,.22,.91));
    if(!quiet) for(const d of sides) flower(1,p.x+16.575*d,p.y+48*field.scale(unit),93.6,age*3+i,rise*fade*(d===1?.7:1),d);
    flower(3,cx,cy,21.45,quiet?0:age,light);
    if(!petals&&light>0) for(let j=0;j<5;j++) {
      const a=j*Math.PI*.4+(quiet?0:age);
      shard(g,cx,cy,cx+11*Math.cos(a),cy+11*Math.sin(a),6,tint(paper,light));
    }
    i++;
  }
  if(petals&&!quiet) for(let j=0;j<38;j++) {
    const q=Math.min(1,Math.max(0,(age-j%7*.027)/.94));
    const a=2*Math.PI*((j*.618)%1)+q*2.1,radius=(1-(1-q)**4)*(59+j%7*25);
    flower(2,x+.975*(Math.cos(a)*radius-87*q),y+.975*(124*Math.sin(q*2.84)-Math.sin(a)*radius*.59),
      (3+j%7)*1.8,a,Math.sin(q*Math.PI),.55+.45*Math.cos(j+q*9));
  }
}

/** @param s 山河崩镜头。@returns 无。先落锤，裂隙传至目标才依次破土，深靛背光与金色断面共享棱线。 */
function hammer({marks,g,x,floor,field,t,age,quiet}:Stage) {
  if(t<1.53||age>.86) return;
  const origin=Math.max(-47,Math.min(15,x-93)),split=ease(t,1.585,1.81);
  const crack=1-ease(age,.15,.55);
  for(let j=0;j<3;j++) {
    const start=origin+j*46,span=j===0?x+120-start:86;
    const end=quiet?1:ease(split,j*.23,1);
    if(!end||!crack) continue;
    for(let k=0;k<3;k++) {
      g.strokeColor=tint(k===0?ink:k===1?amber:paper,crack);
      g.lineWidth=(k===0?10:k===1?5:2)*(j===0?1:.55);
      g.moveTo(start,floor);
      for(let i=1;i<=7;i++) {
        const u=Math.min(i/7,end);
        g.lineTo(start+u*span,floor+Math.sin(i*2.5)*5+u*(j===0?7:j===1?40:-32));
        if(u===end) break;
      }
      g.stroke();
    }
  }
  if(age<0) return;
  const height=Math.min(217,field.height*.408);
  for(const [part,shift,delay,size,side] of [[2,-63,0,.73,-1],[2,68,.073,.84,1],[3,-2,.033,1,1]]) {
    const u=age-delay;
    if(u<=0) continue;
    const rise=burst(u,.166),a=(quiet?rise:1)*(1-ease(u,.32,.86));
    const h=height*size,visible=h*(quiet?1:rise-.08*ease(u,.18,.36)-.15*ease(u,.4,.9));
    marks.stamp(part,x+shift*.975,floor+visible*.5,side*h*(part===3?1.32:.82)/.975,visible/.975,0,a);
  }
  const blast=burst(age,.145),glow=1-ease(t,1.866,2.08);
  const size=144+151*blast;
  marks.stamp(4,x,floor+size*.265,size,size*.61,0,glow);
  const out=burst(age,.75),width=112+42*out;
  for(const side of sides) marks.stamp(11,x+side*(46+55*out)*.975,floor+(18+14*out)*.975,
    side*width,width*.49,0,ease(t,1.81,1.93)*(1-ease(t,2.13,2.81)));
  if(quiet) return;
  for(let i=0;i<18;i++) {
    const q=Math.max(0,Math.min(1,(age-.023*(i%4))/(.47+.061*(i%5))));
    const px=x+q*(i%2?-1:1)*(48+i*31%167)*.975,py=floor+Math.min(field.height*.46,(84+37*(i%6))*.975)*4*q*(1-q);
    const alpha=1-ease(q,.63,.96);
    const scale=.0975*(4+i*7%13),c=Math.cos(i+9*q)*scale,s=Math.sin(i+9*q)*scale;
    for(const [tone,xy] of [[ink,[-6,-1,-3,-7,4,-5,5,3,-2,6]],[slate,[-5,-1,1,-2,0,2,-2,5]],[gold,[-6,-1,-3,-7,4,-5,-1,-4]]] as const) {
      g.fillColor=tint(tone,alpha);
      for(let j=0;j<xy.length;j+=2){
        const u=px+xy[j]*c-xy[j+1]*s,v=py-xy[j]*s-xy[j+1]*c;
        if(j) g.lineTo(u,v); else g.moveTo(u,v);
      }
      g.close();g.fill();
    }
  }
}

/** @param s 夜蝶镜头。@returns 无。两次掠斩留痕，合翼时展成大蝶，减动时保留双刀方向与固定蝶形。 */
function moth({marks,g,x,y,t,age,quiet,field}:Stage,front=marks) {
  if(t<.35||t>=2.59) return;
  const hit=1-(1-burst(age,.126))**(4/3),release=ease(t,2.05,2.59);
  const spread=ease(t,.36,.71)*(1-ease(t,1.48,1.79));
  const shift=quiet?0:(1-ease(t,1.86,2.13))*Math.sin(age*57)*hit*5.85;
  x+=shift;y+=shift*.31;
  const hue=tint(violet,ease(t,.35,.55)*(1-release));
  for(let j=0;j<(quiet?5:23);j++) {
    const a=j*2.4+(quiet?0:t*1.39),r=12+spread*(66+5*(j%10))+hit*(90+6*j);
    const u=Math.max(0,Math.min(1,(t-.36-.007*j)/.54));
    const px=(-37.05+shift)*(1-u)+x*u+.975*Math.cos(a)*r;
    const py=(field.top-field.height*.54+shift*.31)*(1-u)+y*u-.975*(Math.sin(a)*r*.7+34*release);
    const d=14+j%6*3,wing=quiet?1:.23+.77*Math.abs(Math.cos(j+t*(8+j%5)));
    marks.stamp(5,px,py,d*wing,d*.85,-a-.8,hue.a/255);
  }
  for(const d of sides) {
    const at=d===1?.73:1.15,lead=ease(t,at,at+.24);
    const sx=x-d*226,sy=y-70,ux=x-d*12,uy=y-4,ex=x+d*225,ey=y+88;
    stroke(g,sx,sy,ux,uy,ex,ey,3+10*hit,tint(violet,1-ease(t,1.95,2.18)),0,lead);
    stroke(g,sx,sy,ux,uy,ex,ey,23,tint(violet,.94),ease(t,at+.036,at+.322),lead);
    marks.stamp(6,x+d*(514*(lead-.5)+53)*.975,y-(56-118*lead)*.975,d*111,91,d*.38,
      lead*(1-ease(t,at+.24,at+.334)));
    stroke(g,sx,sy,ux,uy,ex,ey,8,tint(paper,1-ease(t,1.89,2.04)),0,hit);
    if(age>=0) marks.stamp(6,x+d*(22+hit*61),y+d*16,d*168,136,-d*(hit-.56),1-release);
  }
  const close=ease(t,1.34,1.58),z=76+82*close+55*hit;
  const w=z*(quiet?1:1-.91*ease(t,1.55,1.8)+.91*hit);
  // 主蝶最后合翼，遮住两条斩线的交叉点。散蝶继续保持在斩线后。
  front.stamp(5,x,y,w,z*.77,.12,close*(1-ease(t,1.96,2.23)));
  if(!quiet) front.stamp(5,x,y,w*1.52,z*1.18,-.15,hit*(1-ease(t,1.89,2.1))*.36);
}

/** @param g 觉醒前景。@param f 对局。@param field 战场投影。@param x,y 敌阵中心，Y 轴向上。
 * @param marks 原生图集笔触。@param petals 雪樱花瓣。@param tip 刀尖挂点。@param front 斩线前方的合翼笔触。
 * @returns 无。雪樱、岩藏的命中演出按实秒采样，其余按分镜时钟，不写入战斗状态。
 */
export function clanImpact(g:Graphics,f:Fight,field:Field,x:number,y:number,marks:Stamps,petals?:Stamps,tip?:[number,number],front?:Stamps):void {
  const awake=f.awake;
  if(!awake||awake.cast.id<1||awake.cast.id>5) return;
  const {cast:{id},elapsed}=awake;
  const age=elapsed-awakeningTiming(id).hit;
  const floor=Math.max(field.top-.907*field.height,y-Math.min(66.3,.16*field.height));
  const s={g,marks,x,y,floor,field,petals,tip,quiet:field.reduced,t:id<3?elapsed:clanTime(id,elapsed),age};
  switch(id) {
    case 1: return sakura(s,f);
    case 2: return hammer(s);
    case 3: return moth(s,front);
    case 4: return thunder(s);
    case 5: return reflection(s);
  }
}
