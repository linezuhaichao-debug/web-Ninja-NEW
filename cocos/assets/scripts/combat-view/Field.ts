import type { Fight, Unit } from '../domain/battle/Model';
import { BREAK_DURATION, hasBossArmor } from '../domain/battle/BattleConfig';
import { stages } from '../domain/Catalog';
import type { Page } from '../views/Layout';

/** @param t 动作时间。@param start,end 区间。@returns 原版 easePhase 的平滑步进。 */
function ease(t:number,start:number,end:number) {
  const v=Math.max(0,Math.min(1,(t-start)/(end-start)));
  return v*v*(3-2*v);
}

/** 同一套透视给角色脚底、预警、刀光和浮字使用，战斗规则始终在原来的 400 单位空间内运行。 */
export class Field {
  readonly reduced = typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  readonly dock: number;
  readonly height: number;
  readonly horizon: number;
  readonly size: number;
  readonly middle: number;

  /** @param p 画布及安全区。比例取自 field.css 与 battleView.js。 */
  constructor(p: Page) {
    const room = p.top - p.bottom;
    this.dock = Math.min(258.375, Math.max(219.375, room * 0.35));
    this.height = room - this.dock - 7.8;
    this.horizon = p.top - this.height * 0.715;
    this.middle = this.horizon - this.height * 0.141;
    this.size = Math.min(1.12, this.height / (434 * 0.975)) * 0.975;
  }

  /** @param f 对局。@param u 场上单位。@returns 桥面坐标，赤鬼决战使用原版的两侧站位。 */
  private standing(f: Fight, u: Unit) {
    const duel = f.wave === 5 && stages[f.index].boss === 6;
    const offset = duel ? u.boss ? 73 : [-25, 0, 6][u.lane] : 0;
    const depth = duel ? u.boss ? 0.18 : [0.085, 0.068, 0.227][u.lane] : 0.055 + 0.086 * u.lane;
    return { x: (u.x + offset - 200) * 0.975, y: this.horizon - this.height * depth };
  }

  /** @param u 单位。@returns 同一纵深下角色、血条与追身距离共用的缩放。 */
  scale(u:Unit) {
    return (u.boss?1.44:u.enemy?0.76:u.id===2?1.01:0.94)*(0.94+u.lane*0.05)*this.size;
  }

  /** @param f 战斗。@param u 当前角色。@returns 含突进、回跳与击退的当帧落点，不回写 AI 坐标。 */
  foot(f:Fight,u:Unit) {
    const pos=this.standing(f,u);
    if (f.transition&&u.hp) return pos;
    const side=u.enemy?-1:1;
    const a=u.action;
    const now=f.time+(a?.hitOffset==null?0:f.extraTime-a.hitOffset);
    const duel=f.wave===5&&stages[f.index].boss===6;
    const unit=0.975;
    if (!u.hp) {
      const dt=f.sceneTime-u.dead!;
      const room=83*this.scale(u);
      const end=Math.min(195-room,Math.max(room-195,pos.x-side*(this.reduced?0:31*unit)));
      pos.x+=(end-pos.x)*ease(dt,0,0.42);
      if (!this.reduced) pos.y+=Math.sin(Math.min(1,dt/0.47)*Math.PI)*24*unit;
    } else if (u.enemy&&u.broken>f.time) {
      const dt=BREAK_DURATION-(u.broken-f.time);
      pos.y+=Math.sin(Math.min(1,dt/0.61)*Math.PI)*35*unit;
    } else if (a&&a.target&&now<a.end&&!this.reduced) {
      const target=this.standing(f,a.target);
      const until=a.hit-now;
      if (a.ult?u.id!==0&&u.id!==2:u.id===0) {
        const progress=(now-a.start)/(a.ult?a.hit-a.start:0.29);
        const follow=-until/(a.ult?a.end-a.hit:0.37);
        const close=u.id!==1&&u.id!==5;
        const dx=close?target.x-pos.x-[94,0,94,74,100,0][u.id]*this.scale(u):13*unit;
        const retreat=ease(follow,0.24,0.99);
        const travel=ease(progress,u.id===4?0.68:u.id===3?0.46:0.29,1)-retreat;
        const jump=Math.max(0,Math.min(1,(progress-0.22)/0.78));
        pos.x+=travel*dx;
        if (close) {
          pos.y+=(target.y-pos.y)*travel;
          pos.y+=Math.min(21*unit,Math.abs(dx)*0.22+7*unit)*4*retreat*(1-retreat);
        }
        pos.y+=4*jump*(1-jump)*[5,3,6,13,7,0][u.id]*unit;
      } else if (!a.ult&&a.basic==='close') {
        const travel=until>0?ease(-until,-0.26,-0.08):1-ease(-until,0.105,0.363);
        const reach=duel?(u.boss?122:110):(a.target.boss||u.boss?88:u.enemy?65:80);
        const step=Math.max(0,side*(target.x-pos.x)-reach*unit);
        pos.x+=side*(u.enemy?step:Math.min(58*unit,step))*travel;
        pos.y+=(target.y-pos.y)*travel*(u.enemy||target.y<pos.y?1:0.72)*(duel?0.22:1);
        pos.y+=Math.sin(travel*Math.PI)*6*unit;
      }
    }
    if (this.reduced) return pos;
    if (!hasBossArmor(u,f.time)) {
      if (u.enemy&&u.hp&&u.slam!=null&&f.sceneTime-u.slam<0.34)
        pos.y+=18*unit*Math.sin(Math.PI*(f.sceneTime-u.slam)/0.34);
      if (u.hurt!=null&&f.sceneTime-u.hurt<0.19)
        pos.x-=side*10*unit*Math.sin(Math.PI*(f.sceneTime-u.hurt)/0.19);
    }
    if (u.enemy&&u.spawn>0&&u.hp&&!u.hurt&&!a&&!f.outro) {
      const entered=Math.min(1,Math.max(0,(now-u.spawn)/0.24));
      pos.x+=(u.boss?113:58)*unit*(1-entered)**2;
    }
    return pos;
  }
}
