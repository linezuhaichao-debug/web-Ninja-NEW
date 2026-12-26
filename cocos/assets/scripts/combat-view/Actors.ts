import { ease } from './Field';
import { clanShade, clanTime, closeShot, poseTime, realmFraction, spiritPlace, thunderCharge } from './Shot';
import { awakeningTiming, hasBossArmor } from '../domain/battle/BattleConfig';
import type { Field } from './Field';
import { Color, Graphics, Label, Mask, Node, Rect, sp, Sprite, SpriteFrame, UIOpacity, UITransform } from 'cc';
import type { Rigs } from '../arena/ArenaAssets';
import { actor } from '../arena/Squad';
import { gold, ink, label, node } from '../arena/Controls';
import type { Fight, Unit } from '../domain/battle/Model';
import { Curtain } from './Curtain';
import { lotusShade } from './LotusImpact';
import { Contact } from './Contact';

interface Body {
  root: Node; opacity:UIOpacity; sk: sp.Skeleton; ground:Graphics; state: Label;
  motion:string; elapsed:number; depth:number;
}

/** @param sk 骨架。@param dt 单次规则步长。@returns 无。只由本局时钟推进骨骼，暂停不走引擎默认时间。 */
function move(sk: sp.Skeleton, dt: number): void {
  sk.paused = false;
  sk.updateAnimation(Math.max(0, dt));
  sk.paused = true;
}

/** @param g 战场墨幕。@param height 视口高度。@param alpha 当帧实际墨色透明度，范围 0～255。
 * @returns 无。Graphics 自绘顶点需要直接写入填充透明度，单独挂 UIOpacity 会让桥面整片变成实色。
 */
function shade(g:Graphics,height:number,alpha:number):void {
  const a=Math.round(alpha);
  if(g.fillColor.a===a&&g.node.active===(a>0)&&g.node.getComponent(UITransform)!.height===height) return;
  g.clear();
  g.node.active=a>0;
  g.node.getComponent(UITransform)!.setContentSize(420,height);
  g.fillColor=new Color(ink.r,ink.g,ink.b,a);
  if(!a) return;
  g.rect(-210,-height/2,420,height);
  g.fill();
}

// 原作由独立图层绘制这些附件。每次推进轨道后解绑，避免短动作的原始效果叠入分镜。
const detached=[['cloud','arc'],['blossom','arc'],['ridge','ridgeL','ridgeR','burst','arc'],
  ['butterfly','arc'],['drumL','drum','drumR','arc'],['mirrorL','mirrorR','mirror','arc']];

/** 固定侧视战场。每个敌人以规则对象为键，避免同编号增援复用阵亡者状态。 */
export class Actors {
  private readonly contact:Contact;
  private readonly bodies = new Map<Unit, Body>();
  private readonly plane: Node;
  private readonly front: Node;
  private pet?: sp.Skeleton;
  private petAt = 0;
  private finish?: Node;
  private finisher?: sp.Skeleton;
  private charge?:sp.Skeleton;
  private realm?:UIOpacity;
  private moonCut?:Graphics;
  private setting?:Node;
  private filter?:Graphics;
  private curtain?:Curtain;
  private scene?:SpriteFrame;
  private veil?:Graphics;
  private fade?:UIOpacity;
  private rear?:Graphics;
  private stamp = 0;

  /** @param parent 战场。@param rigs 战斗分包。@param field 桥面投影。 */
  constructor(parent: Node, private readonly rigs: Rigs, private readonly field: Field) {
    this.plane = node(parent, 'Actors');
    this.front = node(parent, 'Effects');
    this.contact=new Contact(this.front,field);
  }

  /** @param u 刚入场的角色。@returns 骨架、血条和状态标签。 */
  private create(u: Unit): Body {
    const root = node(this.plane, (u.enemy ? 'Enemy' + u.wave + '-' : 'Ally') + u.slot);
    const k = this.field.scale(u);
    const ground=node(root,'Ground').addComponent(Graphics);
    const sk = actor(root, this.rigs.get('combat-' + u.id)!, 'Rig', 0, 0, k);
    if (u.enemy) sk.node.setScale(-k, k, 1);
    const state=label(root,'State','',119*k+11,16,gold);
    state.enableOutline=true; state.outlineColor=ink;
    const body={root,opacity:root.addComponent(UIOpacity),sk,ground,state,motion:'',elapsed:0,depth:0};
    this.bodies.set(u, body);
    return body;
  }

  /** @param f 本局。@param u 单位。@param b 显示节点。@returns 无。Spine 实秒由战场采样器给出，转身跑动按步幅循环。 */
  private animate(f: Fight, u: Unit, b: Body): void {
    const p=this.field.sample(f,u);
    const a=f.awake,id=a?.cast.id??0;
    // 觉醒受击只改变当次采样，不推进时停中的普攻时钟。通灵兽直接显示受击姿势，忍者有 40ms 过渡。
    if(a&&id>=1&&u.enemy&&!this.field.reduced&&!hasBossArmor(u,f.time)&&a.cast.targets?.includes(u)) {
      const age=a.elapsed-awakeningTiming(id).hit;
      if(age>=0&&age<.28) {p.clip='hurt';p.seconds=age;}
    }
    const clip=p.clip;
    const repeat=clip==='idle'||clip==='run'||clip==='win';
    if (b.motion!==clip||(!repeat&&p.seconds<b.elapsed)) {
      if (b.motion&&b.motion!==clip) b.sk.setMix(b.motion,clip,a&&u.enemy&&clip==='hurt'?(id>=7?0:.04):.095);
      b.motion=clip;
      b.sk.setAnimation(0,clip,repeat);
      b.elapsed=0;
    }
    let dt=p.seconds-b.elapsed;
    if (dt<0&&clip==='run') dt+=0.52;
    move(b.sk,dt);
    b.elapsed=p.seconds;
    b.root.setPosition(p.x,p.y);
    b.root.angle=0;
    const caster=f.awake?.cast.u===u&&f.awake.cast.slot!==3;
    let visible=f.awake&&caster&&f.awake.elapsed>.25?
      1-ease(awakeningTiming(f.awake.cast.id).duration-f.awake.elapsed,.02,.25):1;
    if(f.awake?.cast.slot===3) {
      const {elapsed:t,cast}=f.awake;
      const veil=ease(t,0,.26)*(1-ease(t,1.64,2));
      visible=1-veil*(u.enemy||cast.id===10?realmFraction(cast.id,t):1);
    }
    b.opacity.opacity=Math.round(255*p.opacity*visible);
    b.depth=p.y-(u.id===2&&clip==='attack'&&u.action?.basic==='close'?p.air+0.00975:0);
    this.contact.observe(f,u,p,b.ground,b.sk,b.state);
    if(f.awake&&!(u.enemy&&id>0&&id<6)) b.state.string='';
  }

  /** @param f 本局战斗。@returns 无。按队列消费表现，不从动画事件修改生命或库存。 */
  render(f: Fight): void {
    const units: Unit[] = [...f.units, ...f.enemies];
    this.bodies.forEach((b, u) => {
      if (units.includes(u)) return;
      b.root.destroy();
      this.bodies.delete(u);
    });
    const draw=units.map(u=>{
      const b=this.bodies.get(u)||this.create(u);
      this.animate(f,u,b);
      return b;
    });
    draw.sort((a,b)=>b.depth-a.depth).forEach((b,i)=>b.root.setSiblingIndex(i));
    this.contact.finish(f);
    for (const e of f.events) {
      if (e.type === 'summon') {
        this.pet?.node.destroy();
        const spot=spiritPlace(e.id,false,0,this.field.height/.975,this.field.reduced);
        this.pet = actor(this.front, this.rigs.get('combat-' + e.id)!, 'Spirit',
          (spot.x-200)*.975, this.field.top-spot.y*.975,spot.z*.975);
        this.pet.setAnimation(0, 'skill', false);
        this.petAt = e.at + f.extraTime;
        this.stamp=0;
      }
    }
    if (this.pet) {
      const age = f.sceneTime - this.petAt;
      this.pet.node.active=!f.awake;
      move(this.pet, age - this.stamp);
      this.stamp = age;
      if (age >= 1.28) { this.pet.node.destroy(); this.pet = undefined; this.stamp = 0; }
    }
    this.awaken(f);
  }

  /** @param id 觉醒者编号。@returns 无。共享同一张分包贴图，每场特写只持有当前格的矩形引用。 */
  private enter(id:number) {
    this.finish=node(this.front,'Awaken'+id);
    this.fade=this.finish.addComponent(UIOpacity);
    if(id<6) this.veil=node(this.plane,'Shade').addComponent(Graphics);
    if (this.rigs.realms) {
      this.scene=new SpriteFrame();
      this.scene.texture=this.rigs.realms.texture;
      this.scene.rect=new Rect(id%4*400+1,Math.floor(id/4)*600+1,398,598);
      const wide=Math.max(390,this.field.viewport*398/598);
      if (id>=7) {
        // 兽景绘在角色后面，阵线在命中之前显露。退回战场只裁掉桥外区域。
        this.setting=node(this.plane.parent!,'Backdrop');
        this.setting.setSiblingIndex(this.plane.getSiblingIndex());
        this.setting.addComponent(Mask).type=Mask.Type.GRAPHICS_RECT;
      }
      if(id>0&&id<6) this.setting=node(this.plane,'Landscape');
      let backdrop=this.setting??this.finish;
      if(id===0&&!this.field.reduced) {
        // 只让月景进入模板。演员、火焰、命中数字均为同级节点，独立交给 Curtain 合成。
        backdrop=node(this.finish,'MoonCut');
        backdrop.getComponent(UITransform)!.setContentSize(390,this.field.viewport);
        backdrop.addComponent(Mask).type=Mask.Type.GRAPHICS_STENCIL;
        this.moonCut=backdrop.getComponent(Graphics)!;
      }
      const sky=node(backdrop,'Realm');
      const sprite=sky.addComponent(Sprite);
      sprite.sizeMode=Sprite.SizeMode.CUSTOM;
      sprite.spriteFrame=this.scene;
      sky.getComponent(UITransform)!.setContentSize(wide,wide*598/398);
      this.realm=sky.addComponent(UIOpacity);
      if(id>=7&&this.setting) this.filter=node(this.setting,'Shade').addComponent(Graphics);
    }
    if(id>=7) {
      const behind=node(this.plane.parent!,'SpiritField');
      behind.setSiblingIndex(this.plane.getSiblingIndex());
      this.rear=behind.addComponent(Graphics);
    }
    this.finisher=actor(this.finish,this.rigs.get('awaken-'+id)!,'Finisher',0,0,1);
    this.finisher.setAnimation(0,'awaken',false);
    this.curtain=new Curtain(this.finish,this.field,id===0?this.rigs.lotus:undefined,id>0&&id<6?this.rigs.get('awaken-'+id):undefined,
      id>=7?this.rigs.elements:undefined,this.rear,id===1?this.rigs.sakura:undefined);
    this.pose=0;
  }

  /** @param fraction 尚未揭开的比例。@param top 战场上沿。@param h 原版 400 宽画幅高度。
   * @param t 觉醒实秒。@returns 无。
   * lotusScene 在 0.88～0.96 秒以斜边揭幕，保留区域不降透明度。减动时不创建模板。
   */
  private cutMoon(fraction:number,top:number,h:number,t:number):void {
    const g=this.moonCut!;
    g.node.active=fraction>0;
    if(!fraction) return;
    {
      // 切回桥面时画幅变短，按 lotusCloseUp 的退出段重新取景，让切口下缘露出屋脊。
      const exit=ease(t*1.28,1.085,1.245);
      const push=1-ease(t*1.28,.27,.56);
      const width=Math.max(410,h/1.5+10)+58*push+36*exit;
      const left=(400-width)*(.36+exit*.58);
      const y=Math.min(0,Math.max(h-width*1.5,h*.568-width*.675-13+15*push));
      const sky=this.realm!.node;
      sky.getComponent(UITransform)!.setContentSize(width*.975,width*1.5*.975);
      sky.setPosition((left+width/2-200)*.975,top-(y+width*.75)*.975);
    }
    const x=(-65+540*(1-fraction)-200)*.975;
    const bottom=top-h*.975;
    // 斜边越过右边界后截去不可见顶点，避免自交多边形在末帧翻出细缝。
    const half=53*.975;
    const right=195;
    g.clear();
    if(x-half>=right) { g.node.active=false; return; }
    if(x+half<right) {
      g.moveTo(x+half,top);
      g.lineTo(right,top);
    } else {
      g.moveTo(right,bottom+(top-bottom)*(right-x+half)/(2*half));
    }
    g.lineTo(right,bottom);
    g.lineTo(x-half,bottom);
    g.close();
    g.fill();
  }

  /** @param f 本局。@returns 无。独立实秒推进，近景冻结战场，揭幕后恢复原位置的敌人。 */
  private awaken(f:Fight):void {
    const a=f.awake;
    if (!a) {
      if(this.finish) {
        if(this.veil?.node.parent===this.plane) this.veil.node.destroy();
        this.veil=undefined;
        this.finish.destroy();
        this.charge=undefined;
        this.finish=undefined;
        this.scene?.destroy();
        this.scene=undefined;
        this.realm=undefined;
        this.moonCut=undefined;
        this.curtain=undefined;
        this.rear?.node.destroy();
        this.rear=undefined;
        this.setting?.destroy();
        this.setting=undefined;
        this.filter=undefined;
      }
      return;
    }
    const id=a.cast.id,t=a.elapsed, bigPet=id>=7;
    if(!this.finish) this.enter(id);
    const sk=this.finisher!,quiet=this.field.reduced;
    const fraction=realmFraction(id,t);
    const h=(fraction===1?this.field.viewport:this.field.height)/.975;
    const top=fraction===1?this.field.viewport/2:this.field.top;
    const {duration,hit}=awakeningTiming(id);
    const end=duration-t;
    const focus=id===0?ease(t,0,.082):bigPet?ease(t,0,.26):quiet?1:ease(t,0,.06);
    this.fade!.opacity=Math.round(255*focus*ease(end,0,bigPet?.17:.29));
    const clock=id>0&&!bigPet?clanTime(id,t):t;
    if(this.veil) shade(this.veil,this.field.viewport,
      id===0?lotusShade(t,quiet)*255:this.fade!.opacity*clanShade(id,t));
    if(this.realm) {
      this.realm.opacity=this.moonCut?255:Math.round(255*fraction);
      if(this.moonCut) this.cutMoon(fraction,top,h,t);
      if(!bigPet&&id>0) {
        // clanLandscape 近景与回场使用不同画幅，取景始终锚定原画各自的主体。
        const travel=quiet?0:ease(clock,.09,[0,1.28,.82,.61,.8,.86][id]);
        const zoom=1.015+.105*(quiet?0:1-ease(clock,.03,.28))+.024*travel;
        const wide=Math.max(390,h*.975*398/598)*zoom,tall=wide*598/398;
        const focusY=[0,.49,.61,.48,.54,.49][id]+[0,.098,-.21,.109,-.11,.11][id]*travel;
        this.realm.node.getComponent(UITransform)!.setContentSize(wide,tall);
        this.realm.node.setPosition((.02-.15*travel)*(wide-390),top-h*.975/2+(focusY-.5)*(tall-h*.975));
      }
    }
    if(bigPet&&this.setting&&this.realm) {
      // 原版收镜后只替换战场矩形，顶部安全区仍透出桥景。
      const height=h*.975;
      const age=t-hit;
      const alpha=id===8?ease(t,0,.42)*(1-ease(age,.08,.51)):ease(t,-.38,.36)*(1-ease(age,.15,.55));
      this.setting.setPosition(0,top-height/2);
      const area=this.setting.getComponent(UITransform)!;
      if(area.height!==height) area.setContentSize(390,height);
      this.fade!.opacity=Math.round(255*ease(end,0,.17));
      this.realm.opacity=Math.round(alpha*255);
      shade(this.filter!,height,alpha*[74,112,83,74,69][id-7]);
      const zoom=quiet?1:1+.038*(1-ease(t,-.32,.85));
      const wide=id===8?413.4:Math.max(390,height*398/598)*zoom;
      const tall=id===8?height*1.24:wide*598/398;
      this.realm.node.setScale(1,1,1);
      this.realm.node.getComponent(UITransform)!.setContentSize(wide,tall);
      this.realm.node.setPosition(id===8?0:(.5-[.67,0,.69,.72,.66][id-7])*(wide-390),
        id===8?height*.1:([.5,0,.34,.46,.40][id-7]-.5)*(tall-height));
    }
    const sample=poseTime(id,t,quiet),prev=this.pose;
    this.pose=sample;
    if(sample<prev) sk.setAnimation(0,'awaken',false);
    move(sk,sample<prev?sample:sample-prev);
    if(!bigPet) {
      sk._skeleton.updateWorldTransform();
      for(const name of detached[id]) sk.findSlot(name)?.setAttachment(null as unknown as sp.spine.Attachment);
    }
    if(id!==1) this.curtain!.render(f,this.rear);
    const head=sk.findBone('head');
    const targets=f.enemies.filter(u=>u.hp||a.cast.targets?.includes(u));
    let x=0,y=0;
    for(const u of targets) {
      const p=this.field.foot(f,u);
      x+=200+p.x/.975; y+=(top-p.y-50*this.field.scale(u))/.975;
    }
    const p=bigPet?spiritPlace(id,true,t,h,quiet):closeShot(id,t,h,quiet,head!,
      targets.length?x/targets.length:251,targets.length?y/targets.length:h*.69);
    if(id===1||id===5) {
      const alpha=id===1?(1-ease(t-hit,.526,.599))*(quiet?Math.abs(1-2*fraction):1):1-ease(clock,2.55,3);
      sk.color=new Color(255,255,255,Math.round(255*alpha));
    }
    if(id===3) {
      const pass=clock>=.73&&clock<=1.02,back=clock>=1.15&&clock<=1.44;
      const alpha=clock<.73?1-ease(clock,.465,.64):pass||back?1:ease(clock,1.34,1.49)*(1-ease(clock,2.26,2.54));
      sk.color=new Color(255,255,255,Math.round(255*alpha));
      sk.node.angle=quiet?0:pass?7.45:back?-7.45:0;
    }
    if(id===4) {
      const dive=fraction<1;
      // thunderScene 在切镜的 100 毫秒内同时画两种姿势。共用骨架资源，蓄力层不接收战斗事件。
      const overlap=dive&&fraction>0;
      if(overlap) {
        if(!this.charge) {
          this.charge=actor(this.finish!,this.rigs.get('awaken-4')!,'Charge',0,0,1);
          this.charge.node.setSiblingIndex(sk.node.getSiblingIndex());
        }
        const old=this.charge,at=poseTime(4,t,quiet,true),q=thunderCharge(clock,h,quiet);
        old.node.active=true;
        const previous=old.getCurrent(0)?.trackTime??-1;
        if(previous<0||at<previous) old.setAnimation(0,'awaken',false);
        move(old,previous<0||at<previous?at:at-previous);
        for(const name of detached[4]) old.findSlot(name)?.setAttachment(null as unknown as sp.spine.Attachment);
        old.node.setPosition((q.x-200)*.975,top-q.y*.975);
        old.node.setScale(q.z*.975,q.z*.975,1);
        old.color=new Color(255,255,255,Math.round(255*fraction));
      } else if(this.charge) this.charge.node.active=false;
      const alpha=dive?(1-fraction)*(1-ease(clock,1.5,1.64)):fraction;
      sk.color=new Color(255,255,255,Math.round(255*alpha));
      if(dive) {
        // 取刚推进过的骨位。原站位在 400 宽、Y 向下的画布里，Spine 局部 Y 向上。
        const edge=sk.findBone('edge')!;
        const angle=quiet?0:Math.atan2(h*.395,(targets.length?x/targets.length:251)+47);
        const ex=edge.worldX+55*edge.a,ey=-edge.worldY-55*edge.c;
        p.x-=p.z*(ex*Math.cos(angle)-ey*Math.sin(angle));
        p.y-=p.z*(ex*Math.sin(angle)+ey*Math.cos(angle));
        sk.node.angle=-angle*180/Math.PI;
      }
    }
    sk.node.setPosition((p.x-200)*.975,top-p.y*.975);
    sk.node.setScale(p.z*.975*(id===3&&clock>=1.15&&clock<=1.44?-1:1),p.z*.975,1);
    // 扇面以骨架插槽中的顶部中心发出花流。局部原点、半高取自 edge 的 attachment。
    const edge=id===1?sk.findBone('edge'):null;
    if(id===1) this.curtain!.render(f,this.rear,edge?[
      sk.node.position.x+(edge.worldX+22.935*edge.b)*p.z*.975,
      sk.node.position.y+(edge.worldY+22.935*edge.d)*p.z*.975
    ]:undefined);
    if(!bigPet) {
      // 原作先绘暗场，再画受击者。沿用当帧的深度排序，把敌人移到遮罩前，退场后恢复混排。
      if(t>.25||quiet) {
        const enemies=targets.map(u=>this.bodies.get(u)!).filter(Boolean).sort((a,b)=>b.depth-a.depth);
        const age=t-hit;
        for(const body of enemies) {
          const target=targets.find(u=>this.bodies.get(u)===body)!;
          if(id&&!quiet&&!hasBossArmor(target,f.time)) {
            const q=body.root.position,dx=q.x-x/targets.length*.975+195;
            const burst=(span:number,n=3)=>1-(1-Math.max(0,Math.min(1,age/span)))**n;
            if(id===1) {
              const wind=ease(age,-.41,.04)-ease(age,.04,.39);
              const k=this.field.scale(target),pivot=50*k;
              const depth=Math.max(0,Math.min(1,.5+(top-q.y-pivot-y*.975/targets.length)/(172*.975)));
              const lift=(1-(1-Math.max(0,Math.min(1,(age+.055)/(.2+depth*.084))))**3)*
                (1-ease(age,.21,.52+depth*.09))/Math.max(1,k/.975);
              const spin=lift*.23-.1*wind;
              body.root.angle=-spin*180/Math.PI;
              body.root.setPosition(q.x-dx*wind*.33+lift*15.6-pivot*Math.sin(spin),
                q.y+(8*wind+lift*(17+depth*19))*.975+pivot*(1-Math.cos(spin)));
            } else {
              const pulse=id===2?burst(.17)*(1-ease(t,1.99,2.36)):id===3?burst(.126,4)-ease(clock,2,2.32):
                id===4?burst(.085)-ease(clock,1.51,1.78):burst(.154)-ease(clock,2.22,2.54);
              body.root.setPosition(q.x+pulse*([0,0,8,-6,23,17][id]*.975+dx*[0,0,.15,.29,.14,0][id]),
                q.y+pulse*[0,0,42,11,-9,7][id]*.975);
            }
          }
          body.root.setSiblingIndex(this.plane.children.length-1);
          if(id) body.opacity.opacity=Math.round(body.opacity.opacity*(1-fraction));
        }
      }
    }
  }
  private pose=0;
}
