import { ease } from './Field';
import type { Stamps } from './LotusImpact';

const px=.975;
const crown=[[-84,0,.72,54,1],[-55,1,.86,70,5],[-4,0,.96,49,3],[36,1,.88,71,7],[80,2,.81,50,4]];
const rim=[[-82,0,.72,39,2],[-40,1,.65,24,0],[21,2,.65,17,1],[76,2,.78,39,3]];
// 对应 inariFire.curl 的主焰与末端余焰。局部时间各自从生长过渡到燃尽。
const cores=[[-13.75,75.5,42],[-.5,59,62],[11.25,76.5,42]];
const curves=[[-.12,-.011,.001,.152,.181],[-.102,.009,.021,.199,.21],[-.095,.009,.033,.19,.206]];

/** @param age 命中时差。@param z,k 半深和焰高比例。@param x,y 敌阵中心。@param quiet 减动状态。
 * @param back,front 前后景共用元素图集。@returns 无。阵型沿椭圆展开，各层与受击人数无关。
 */
export function inariField(age:number,z:number,k:number,x:number,y:number,quiet:boolean,back:Stamps,front:Stamps):void {
  if(age<=-.39 || age>=(quiet?.17:.52)) return;
  const open=ease(age,-.39,-.1), radius=quiet?1:.64+.36*open, depth=z/104, unit=px*radius;
  if(age<.29){
    const heat=ease(age,-.25,-.08)*(1-ease(age,.012,.14));
    const turn=quiet?0:1.63*ease(age,-.39,.22)+.93*age;
    const visible=quiet?heat:ease(age,-.445,-.21)*(1-ease(age,.05,.287));
    back.stamp(11,x,y,232*radius,232*radius*depth,-turn,open*visible);
    back.stamp(11,x,y,137*radius,137*radius*depth,quiet?0:.81+age*10-turn,open*heat*.45);
  }
  for(let layer=0;layer<2;layer++){
    const row=layer?rim:crown, out=layer?front:back;
    for(let i=0;i<row.length;i++){
      const [dx,shape,width,length,beat]=row[i];
      const dy=(layer?100:-78)*depth*Math.sqrt(1-(dx/108)**2), h=length*k;
      const t=quiet?.02:age/(age<0?2.15-i*.19:1.1+beat*.129);
      if(t>-.12&&t<.21&&(!quiet||age>-.2)){
        const [start,full,split,end,tail]=curves[shape];
        const rise=ease(t,start,full), fade=ease(t,split,end), last=1-ease(t,split,tail);
        const angle=(layer?-1:1)*dx*.0022+(quiet?0:.091*Math.sin(age*13+i*2.3));
        const light=quiet?.84*ease(age,-.2,-.04)*(1-ease(age,.03,.17)):.99;
        // surge 的三段原画按焰芯 [-54,0,56] 对齐。沿各自轴心旋转，燃尽时火根向焰尖缩退。
        const [offset,span,sourceHeight]=cores[shape];
        const growth=rise*(1-.87*fade), sx=offset*width, sy=-(30*growth+54*fade)*h/sourceHeight;
        const cx=dx+sx*Math.cos(angle)-sy*Math.sin(angle), cy=dy+sx*Math.sin(angle)+sy*Math.cos(angle);
        out.stamp(13+shape,x+cx*unit,y-cy*unit,span*width*radius*rise*(1-.75*fade),
          65*h/sourceHeight*radius*growth,-angle,open*light*last);
      }
      if(quiet) continue;
      // inariFire.spark 的四枚火星逐个脱离。起点和冲量沿用各束火焰自己的序号。
      for(let j=0;j<4;j++){
        const id=i*4+j, birth=-.069+j*.056+beat*.011;
        const u=(age-birth)/(.165+.038*(id*7%5));
        if(u<=0||u>=1) continue;
        const offset=id*17%27-13, vx=.17*dx+offset, lift=(25+id*13%36)*k;
        const sx=dx+offset+vx*u*(2-u), sy=dy-h*(.29+j*.16)-lift*u;
        const angle=Math.atan2(vx*2*(1-u),lift)-.4+.29*Math.sin(id+5*u);
        const s=(.44+.14*(id%4))*ease(u,0,.14)*(1-ease(u,.26,1))*radius;
        out.stamp(8,x+sx*unit,y-sy*unit,(id%2?7:-4.55)*s,13*s,-angle,open);
      }
    }
  }
  if(age<.2){
    const start=quiet?0:ease(age,.004,.195), end=quiet?1:ease(age,-.24,-.02);
    const light=quiet?ease(age,-.29,-.12)*(1-ease(age,.02,.14)):1;
    const w=.91*227;
    front.stamp(10,x+w*(start+end-1)*unit/2,y-(99-13*1.85)*depth*unit,
      w*radius*(end-start),39*1.85*depth*radius,.017,open*light);
  }
}

/** @param x,y 单个目标胸口的场景坐标。@param size 角色原版比例 field.scale(target)/.975。@param age 命中时差。
 * @param quiet 减动时只熄灭亮芯。@param front 前景画笔。@returns 无。瞬时火花不跟随阵型缩放。
 */
export function inariHit(x:number,y:number,size:number,age:number,quiet:boolean,front:Stamps):void {
  if(age<0||age>=.18) return;
  const t=ease(age,0,.18), shift=quiet?0:8*t*px;
  const d=Math.max(.6,Math.min(1.1,size))*(quiet?53:62);
  front.stamp(12,x+shift,y+shift*.77,d*1.24,d*.76,.08,1-t);
}
