import { Color, Graphics, Label, Node, sp, UIOpacity } from 'cc';
import type { Fight, Unit } from '../domain/battle/Model';
import { bossOpening } from '../domain/battle/BattleConfig';
import { gold, ink, jade, label, node, paper } from '../arena/Controls';
import { ease } from './Field';
import type { Field, Pose } from './Field';

const red=new Color(255,80,61), amber=new Color(255,156,88), friendly=new Color(103,229,122);
const warning=new Color(255,80,61,69), shade=new Color(16,19,40,170);
const headClearance=[40,39,49,46,40,45];
const unit=0.975;
interface Bar { x:number; y:number; u:Unit }
interface Rise { text:Label; alpha:UIOpacity; at:number; size:number; x:number; y:number; u:Unit }

/** 战场地面、血条与跳字分别绘制。所有动画读战斗时间，暂停、选卷和觉醒冻结时不消耗真实秒数。 */
export class Contact {
  private readonly bars:Bar[]=[];
  private readonly rising:Rise[]=[];
  private readonly events:{ at:number }[]=[];
  private readonly over:Graphics;
  private readonly front:Node;

  /** @param root 人物层上方的节点。@param field 战场投影。 */
  constructor(root:Node,private readonly field:Field) {
    this.over=node(root,'Health').addComponent(Graphics);
    this.front=node(root,'Feedback');
  }

  /** @param f 战斗。@param u 单位。@param p 当帧姿势。@param g 脚下画笔。@param sk 骨骼。@param state 敌方状态。@returns 无。 */
  observe(f:Fight,u:Unit,p:Pose,g:Graphics,sk:sp.Skeleton,state:Label):void {
    const k=this.field.scale(u), shadow=k*(1-0.38*Math.min(1,p.air/(70*unit)));
    g.clear();
    g.fillColor=shade;
    g.ellipse(0,-p.air-unit,37*shadow,7*shadow);
    g.fill();
    const a=u.action;
    if (u.enemy&&a&&!a.done) {
      g.fillColor=warning;
      g.ellipse(0,0,44*k,10*k); g.fill();
      const fraction=Math.min(1,Math.max(0,(f.time-a.start)/(a.hit-a.start)));
      for (const [width,color] of [[6,ink],[5,red],[1.6,paper]] as const) {
        g.strokeColor=color; g.lineWidth=width*unit;
        g.moveTo(44*k,0);
        for (let i=1;i<=Math.ceil(fraction*48);i++) {
          const angle=Math.min(i/48,fraction)*Math.PI*2;
          g.lineTo(44*k*Math.cos(angle),-10*k*Math.sin(angle));
        }
        if (fraction) g.stroke();
      }
    }
    state.string='';
    if (!u.hp) return;
    let x=p.x,y=p.y+119*k;
    if (u.enemy) {
      if (f.phase==='fall') return;
      const opening=bossOpening(u,f.time);
      state.string=u.broken>f.time?'破防':u.frozenUntil>f.time?'冰封':opening?'◇ '+opening.cue:'';
      state.color=opening&&u.frozenUntil<=f.time?gold:paper;
      state.node.setPosition(opening?Math.min(0,124*unit-x):0,119*k+11);
    } else if(!f.awake&&f.phase==='battle') {
      // 手动推进 Spine 后，默认要到渲染阶段才刷新世界矩阵。先刷新再读取头骨，
      // 让同一帧的血条跟随腾空、俯身和进攻姿势。此处不推进轨道时间。
      sk._skeleton.updateWorldTransform();
      const head=sk.findBone('head');
      if (head) {
        x+=head.worldX*k;
        y=p.y+(head.worldY+headClearance[u.id]*Math.hypot(head.a,head.c))*k;
      }
    }
    if (!u.boss&&!f.awake&&f.phase==='battle') this.bars.push({x,y,u});
  }

  /** @param f 本帧战斗。@returns 无。所有单位绘制后统一避让血条，不改变角色站位。 */
  finish(f:Fight):void {
    const g=this.over;
    g.clear();
    this.bars.sort((a,b)=>a.y-b.y);
    for (let i=0;i<this.bars.length;i++) {
      const b=this.bars[i];
      b.x=Math.max(-179*unit,Math.min(179*unit,b.x));
      for (let j=0;j<i;j++) {
        const other=this.bars[j];
        if (Math.abs(b.x-other.x)<42*unit) b.y=Math.max(b.y,other.y+7*unit);
      }
      g.fillColor=ink;
      g.rect(b.x-20*unit,b.y-5*unit,40*unit,5*unit); g.fill();
      g.fillColor=b.u.enemy?red:friendly;
      g.rect(b.x-19*unit,b.y-4*unit,38*unit*b.u.hp/b.u.max,3*unit); g.fill();
    }
    this.bars.length=0;
    if (f.awake) {
      this.rising.forEach(r=>r.text.node.destroy());
      this.rising.length=this.events.length=0;
      return;
    }
    const now=f.sceneTime;
    for (const e of f.events) {
      if (e.type==='reels'||e.type==='tome'||e.type==='awaken') continue;
      if ((e.type==='hit'||e.type==='heal')&&e.amount) {
        const heal=e.type==='heal', bad=e.u.enemy;
        const strong=!heal&&(e.crit||['link','ult','pet','storm','shadow','flame','awakening'].includes(e.kind));
        const u=heal?e.u:e.target,p=this.field.foot(f,u);
        const line=this.rising.filter(r=>r.u===u&&now-r.at<0.16).length%3;
        const x=Math.max(-169*unit,Math.min(165*unit,p.x+unit*(this.events.length*37%86-43)));
        const y=p.y+55*this.field.scale(u)+(29+27*line)*unit;
        const text=label(this.front,'Float',(heal?'+':bad?'−':'')+e.amount,0,21,heal?jade:bad?amber:strong?gold:paper);
        text.enableOutline=true; text.outlineColor=ink; text.fontFamily='Georgia,serif';
        this.rising.push({text,alpha:text.node.addComponent(UIOpacity),x,y,u,size:(strong?21:16)*unit,at:now});
      }
      this.events.push({at:now});
    }
    while (this.events.length&&now-this.events[0].at>=1) this.events.shift();
    for (let i=this.rising.length-1;i>=0;i--) {
      const r=this.rising[i], t=now-r.at;
      if (t>=0.62) {r.text.node.destroy(); this.rising.splice(i,1); continue;}
      r.alpha.opacity=Math.round(255*Math.min(1,(0.62-t)*5)*(this.field.reduced?1:ease(t,2/60,0.08)));
      // 统一 Georgia 描边字的视觉中线与原 Canvas 文本基线，不改变跳字曲线和消失时刻。
      r.text.node.setPosition(r.x,r.y+unit*(1.7+64*Math.sqrt(t)));
      const scale=r.size*(1+0.2*Math.max(0,1-7*t))/21;
      r.text.node.setScale(scale,scale,1);
    }
  }
}
