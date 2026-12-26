import type { Fight, Unit } from '../domain/battle/Model';
import { BREAK_DURATION, DOWN_DURATION, DOWN_HOLD, hasBossArmor, skillTiming } from '../domain/battle/BattleConfig';
import { stages } from '../domain/Catalog';
import type { Page } from '../views/Layout';

/** @param t 动作时间。@param start,end 区间。@returns 原版 easePhase 的平滑步进。 */
export function ease(t:number,start:number,end:number) {
  const v=Math.max(0,Math.min(1,(t-start)/(end-start)));
  return v*v*(3-2*v);
}

export interface Pose {
  x:number; y:number; air:number; clip:string; seconds:number; opacity:number;
}
interface Previous extends Pose { mix?:{ at:number; dx:number; dy:number } }

/** 同一套透视给角色脚底、预警、刀光和浮字使用，战斗规则始终在原来的 400 单位空间内运行。 */
export class Field {
  private readonly previous = new WeakMap<Unit,Previous>();
  readonly reduced = typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  readonly dock: number;
  readonly height: number;
  readonly viewport:number;
  readonly top:number;
  readonly horizon: number;
  readonly size: number;
  readonly middle: number;

  /** @param p 画布及安全区。比例取自 field.css 与 battleView.js。 */
  constructor(p: Page) {
    this.viewport=p.height;
    this.top=p.top;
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
  foot(f:Fight,u:Unit):Pose {
    const pos:Pose={...this.standing(f,u),clip:'idle',seconds:f.sceneTime+u.slot*0.58,air:0,opacity:1};
    if (f.transition&&u.hp) return pos;
    const side=u.enemy?-1:1;
    const now=f.time+(u.action?.hitOffset==null?0:f.extraTime-u.action.hitOffset);
    const a=u.action&&now<u.action.end?u.action:null;
    const hurt=hasBossArmor(u,f.time)||u.hurt==null?Infinity:f.sceneTime-u.hurt;
    if (u.hp&&a?.ult) this.skill(pos,now-a.start,a.hit-a.start,a.end-a.start,u.id);
    else if (!u.hp) {
      pos.clip='down';
      pos.seconds=f.sceneTime-u.dead!;
      pos.opacity=1-ease(pos.seconds,DOWN_HOLD,DOWN_DURATION);
    } else if (u.enemy&&u.broken>f.time) {
      pos.clip='break';
      pos.seconds=BREAK_DURATION-(u.broken-f.time);
    } else if (a) {
      if (a.all&&u.enemy) this.skill(pos,now-a.start,a.hit-a.start,a.end-a.start,u.id);
      else {
        const until=a.hit-now;
        const t=until>0.17?0.12*(now-a.start)/(a.hit-a.start-0.17):0.29-until;
        pos.clip='attack';
        // 只冻结命中姿势两帧，脚底移动和伤害仍跟随战斗时间。
        pos.seconds=t<0.29?t:0.29+0.37*Math.min(1,Math.max(0,(t-0.29-2/60)/(0.37-2/60)));
      }
    } else if (hurt<0.25) {
      pos.clip='hurt'; pos.seconds=hurt;
    } else if (f.outro&&!u.enemy&&!f.lost&&f.time>=f.outro.titleAt) {
      pos.clip='win'; pos.seconds=f.time-f.outro.titleAt;
    } else if (u.moving&&!this.reduced) {
      pos.clip='run'; pos.seconds=now+u.slot*0.12;
    }
    const duel=f.wave===5&&stages[f.index].boss===6;
    const unit=0.975;
    if (!u.hp) {
      const dt=f.sceneTime-u.dead!;
      const room=83*this.scale(u);
      const end=Math.min(195-room,Math.max(room-195,pos.x-side*(this.reduced?0:31*unit)));
      pos.x+=(end-pos.x)*ease(dt,0,0.42);
      if (!this.reduced) pos.air=Math.sin(Math.min(1,dt/0.47)*Math.PI)*24*unit;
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
          pos.air+=Math.min(21*unit,Math.abs(dx)*0.22+7*unit)*4*retreat*(1-retreat);
        }
        pos.air+=4*jump*(1-jump)*[5,3,6,13,7,0][u.id]*unit;
      } else if (!a.ult&&a.basic==='close') {
        const travel=until>0?ease(-until,-0.26,-0.08):1-ease(-until,0.105,0.363);
        const reach=duel?(u.boss?122:110):(a.target.boss||u.boss?88:u.enemy?65:80)*Math.min(1,this.height/(490*unit));
        const step=Math.max(0,side*(target.x-pos.x)-reach*unit);
        pos.x+=side*(u.enemy?step:Math.min(58*unit,step))*travel;
        pos.y+=(target.y-pos.y)*travel*(u.enemy||target.y<pos.y?1:0.72)*(duel?0.22:1);
        pos.air+=Math.sin(travel*Math.PI)*6*unit;
      }
    }
    if (this.reduced) return pos;
    if (!hasBossArmor(u,f.time)) {
      if (u.enemy&&u.hp&&u.slam!=null&&f.sceneTime-u.slam<0.34)
        pos.air+=18*unit*Math.sin(Math.PI*(f.sceneTime-u.slam)/0.34);
      if (u.hurt!=null&&f.sceneTime-u.hurt<0.19)
        pos.x-=side*10*unit*Math.sin(Math.PI*(f.sceneTime-u.hurt)/0.19);
    }
    pos.y+=pos.air;
    if (u.enemy&&u.spawn>0&&u.hp&&!u.hurt&&!a&&!f.outro) {
      const entered=Math.min(1,Math.max(0,(now-u.spawn)/0.24));
      pos.x+=(u.boss?113:58)*unit*(1-entered)**2;
    }
    return pos;
  }

  /** @param p 本帧姿势。@param t 已经过的秒数。@param hit,end 规则命中与结束。
   * @param id 单位编号。@returns 无，将网页 castTime 相位反解为原始 Spine 轨道秒数。 */
  private skill(p:Pose,t:number,hit:number,end:number,id:number) {
    const track=id>=6?{hit:1.18,duration:1.55}:skillTiming(id);
    p.clip='skill';
    p.seconds=t<hit?t*track.hit/hit:track.hit+(track.duration-track.hit)*ease(t,hit+2/60,end);
  }

  /** @param f 战斗时钟。@param u 当前单位。@returns 连续帧姿势。只供角色每帧采样一次，特效锚点仍使用 foot。 */
  sample(f:Fight,u:Unit):Pose {
    const p=this.foot(f,u), prev=this.previous.get(u);
    if (prev) {
      if (p.clip==='run') {
        const delta=(p.x-prev.x)*(u.enemy?-1:1)/(256*this.scale(u));
        p.seconds=prev.clip==='run'?(prev.seconds+delta+0.52)%0.52:0;
      }
      if (u.enemy&&u.frozenUntil>f.time&&p.clip==='idle') p.seconds=prev.clip==='idle'?prev.seconds:0;
      if (prev.clip!==p.clip) prev.mix={at:f.sceneTime,dx:prev.x-p.x,dy:prev.y-p.y};
      if (prev.mix) {
        const weight=1-ease(f.sceneTime-prev.mix.at,0,0.095);
        p.x+=prev.mix.dx*weight;
        p.y+=prev.mix.dy*weight;
        if (!weight) prev.mix=undefined;
      }
      Object.assign(prev,p);
    } else this.previous.set(u,{...p});
    return p;
  }
}
