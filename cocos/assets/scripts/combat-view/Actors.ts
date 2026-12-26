import { ease } from './Field';
import { clanTime, closeShot, realmFraction, spiritPlace } from './Shot';
import { awakeningTiming } from '../domain/battle/BattleConfig';
import type { Field } from './Field';
import { Color, Graphics, Label, Mask, Node, Rect, sp, Sprite, SpriteFrame, UIOpacity, UITransform } from 'cc';
import type { Rigs } from '../arena/ArenaAssets';
import { actor } from '../arena/Squad';
import { gold, ink, label, node, plate } from '../arena/Controls';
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

const drums=['drumL','drum','drumR'];
const mirrors=['mirrorL','mirrorR','mirror'];

/** @param sk 当前特写骨架。@param id 雷牙或空山。@param clock 原版分镜秒。@returns 无。
 * clanScene 跳过骨架内的三件附件，再按分镜逐个绘制。这里沿用原插槽，只接管显隐。
 * 轨道会在推进时重新挂回附件，因此必须在 move 之后处理，命中刀光仍由原轨道控制。
 */
function chargeSlots(sk:sp.Skeleton,id:number,clock:number):void {
  const thunder=id===4;
  const names=thunder?drums:mirrors;
  const remain=1-(thunder?ease(clock,.83,1.03):ease(clock,1.86,1.985));
  for(let i=0;i<names.length;i++) {
    const slot=sk.findSlot(names[i]);
    if(!slot) continue;
    const start=thunder ? .09+i*.17 : .19+i*.19;
    // 入场前保持挂接，以便蓄力首帧正常点亮。退场后解除挂接，避免后续动画键写回。
    if(remain>0) slot.color.a=remain*ease(clock,start,start+(thunder ? .125 : .33));
    else slot.setAttachment(null as unknown as sp.spine.Attachment);
  }
}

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
  private realm?:UIOpacity;
  private moonCut?:Graphics;
  private setting?:Node;
  private filter?:UIOpacity;
  private curtain?:Curtain;
  private scene?:SpriteFrame;
  private veil?:UIOpacity;
  private fade?:UIOpacity;
  private sign?: sp.Skeleton;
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
    const p=this.field.sample(f,u), clip=p.clip;
    const repeat=clip==='idle'||clip==='run'||clip==='win';
    if (b.motion!==clip||(!repeat&&p.seconds<b.elapsed)) {
      if (b.motion&&b.motion!==clip) b.sk.setMix(b.motion,clip,0.095);
      b.motion=clip;
      b.sk.setAnimation(0,clip,repeat);
      b.elapsed=0;
    }
    let dt=p.seconds-b.elapsed;
    if (dt<0&&clip==='run') dt+=0.52;
    move(b.sk,dt);
    b.elapsed=p.seconds;
    b.root.setPosition(p.x,p.y);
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
    this.veil=plate(id===0?this.plane:this.finish,'Shade',400,this.field.viewport,0,new Color(16,19,40,id===0?255:150)).addComponent(UIOpacity);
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
      if(this.setting) this.filter=plate(this.setting,'Shade',420,this.field.viewport,0,new Color(16,19,40,id===8?112:id===9?83:74)).addComponent(UIOpacity);
    }
    this.sign=actor(this.finish,this.rigs.get('signs')!,'Seal',0,this.field.middle+80,1);
    this.sign.setAnimation(0,'awaken-'+id,false);
    this.finisher=actor(this.finish,this.rigs.get('awaken-'+id)!,'Finisher',0,0,1);
    this.finisher.setAnimation(0,'awaken',false);
    this.curtain=new Curtain(this.finish,this.field,id===0?this.rigs.lotus:undefined);
    this.elapsed=0;
  }

  /** @param fraction 尚未揭开的比例。@param top 战场上沿。@param h 原版 400 宽画幅高度。
   * @param t 觉醒实秒。@returns 无。
   * lotusScene 在 0.88～0.96 秒以斜边揭幕，保留区域不降透明度。减动时不创建模板。
   */
  private cutMoon(fraction:number,top:number,h:number,t:number):void {
    const g=this.moonCut!;
    g.node.active=fraction>0;
    if(!fraction) return;
    if(fraction===1&&this.elapsed>0) return;
    if(fraction<1) {
      // 切回桥面时画幅变短，按 lotusCloseUp 的退出段重新取景，让切口下缘露出屋脊。
      const exit=ease(t*1.28,1.085,1.245);
      const width=Math.max(410,h/1.5+10)+36*exit;
      const left=(400-width)*(.36+exit*.58);
      const y=Math.min(0,Math.max(h-width*1.5,h*.568-width*.675-13));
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
        this.finish=undefined;
        this.scene?.destroy();
        this.scene=undefined;
        this.realm=undefined;
        this.moonCut=undefined;
        this.curtain=undefined;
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
    this.veil!.opacity=Math.round(255*(1-fraction));
    if(this.realm) {
      this.realm.opacity=this.moonCut?255:Math.round(255*fraction);
      if(this.moonCut) this.cutMoon(fraction,top,h,t);
      const k=quiet?1:1+.10*(1-ease(t,.03,.28));
      this.realm.node.setScale(k,k,1);
    }
    if(bigPet&&this.setting&&this.realm) {
      // 场景需覆盖刘海区背后的整段天际线。角色脚底仍按原战斗视口投影。
      const extendedTop=this.field.viewport/2;
      const height=h*.975+extendedTop-top;
      const age=t-hit;
      const alpha=id===8?ease(t,0,.42)*(1-ease(age,.08,.51)):ease(t,-.38,.36)*(1-ease(age,.15,.55));
      this.setting.setPosition(0,extendedTop-height/2);
      const area=this.setting.getComponent(UITransform)!;
      if(area.height!==height) area.setContentSize(390,height);
      this.veil!.opacity=0;
      this.fade!.opacity=Math.round(255*ease(end,0,.17));
      this.filter!.opacity=this.realm.opacity=Math.round(alpha*255);
      const zoom=quiet?1:1+.038*(1-ease(t,-.32,.85));
      const wide=id===8?413.4:Math.max(390,height*398/598)*zoom;
      const tall=id===8?height*1.24:wide*598/398;
      this.realm.node.setScale(1,1,1);
      this.realm.node.getComponent(UITransform)!.setContentSize(wide,tall);
      this.realm.node.setPosition(id===8?0:(.5-[.67,0,.69,.72,.66][id-7])*(wide-390),
        id===8?height*.1:([.5,0,.34,.46,.40][id-7]-.5)*(tall-height));
    }
    move(this.sign!,t-this.elapsed);
    move(sk,t-this.elapsed);
    if(id===4||id===5) chargeSlots(sk,id,clanTime(id,t));
    this.elapsed=t;
    this.curtain!.render(f);
    if(id===0) {
      // lotusScene 的 skip 同时传给特写和突进。刀光与飞瓣由前景单独合成，避免穿过切口。
      const empty=null as unknown as sp.spine.Attachment;
      sk.findSlot('cloud')?.setAttachment(empty);
      sk.findSlot('arc')?.setAttachment(empty);
    }
    this.sign!.node.active=fraction<1&&t<hit;
    const head=sk.findBone('head');
    const targets=f.enemies.filter(u=>u.hp||a.cast.targets?.includes(u));
    let x=0,y=0;
    for(const u of targets) {
      const p=this.field.foot(f,u);
      x+=200+p.x/.975; y+=(top-p.y-50*this.field.scale(u))/.975;
    }
    const p=bigPet?spiritPlace(id,true,t,h,quiet):closeShot(id,t,h,quiet,head!,
      targets.length?x/targets.length:251,targets.length?y/targets.length:h*.69);
    if(id===4) {
      const clock=clanTime(id,t);
      const dive=clock>=1.125;
      const alpha=dive?(1-fraction)*(1-ease(clock,1.5,1.64)):fraction;
      sk.color=new Color(255,255,255,Math.round(255*alpha));
      if(dive) {
        // 取刚推进过的骨位。原站位在 400 宽、Y 向下的画布里，Spine 局部 Y 向上。
        sk._skeleton.updateWorldTransform();
        const edge=sk.findBone('edge')!;
        const angle=quiet?0:Math.atan2(h*.395,(targets.length?x/targets.length:251)+47);
        const ex=edge.worldX+55*edge.a,ey=-edge.worldY-55*edge.c;
        p.x-=p.z*(ex*Math.cos(angle)-ey*Math.sin(angle));
        p.y-=p.z*(ex*Math.sin(angle)+ey*Math.cos(angle));
        sk.node.angle=-angle*180/Math.PI;
      }
    }
    sk.node.setPosition((p.x-200)*.975,top-p.y*.975);
    sk.node.setScale(p.z*.975,p.z*.975,1);
    if(id===0) {
      // 原作先绘暗场，再画受击者。沿用当帧的深度排序，把敌人移到遮罩前，退场后恢复混排。
      this.veil!.opacity=Math.round(lotusShade(t,quiet)*255);
      if(this.veil!.opacity) {
        const enemies=targets.map(u=>this.bodies.get(u)!).filter(Boolean).sort((a,b)=>b.depth-a.depth);
        for(const body of enemies) body.root.setSiblingIndex(this.plane.children.length-1);
      }
      this.sign!.node.active=false;
    }
  }
  private elapsed=0;
}
