import type { Field } from './Field';
import { Color, Label, Node, sp, tween, UIOpacity, Vec3 } from 'cc';
import type { Rigs } from '../arena/ArenaAssets';
import { actor } from '../arena/Squad';
import { gold, ink, jade, label, node, paper, plate } from '../arena/Controls';
import type { Fight, Unit } from '../domain/battle/Model';
import { DOWN_HOLD, DOWN_DURATION, hasBossArmor } from '../domain/battle/BattleConfig';

const red = new Color(255, 80, 61);
interface Body {
  root: Node; opacity:UIOpacity; sk: sp.Skeleton; life: Node; state: Label; motion: string;
  since: number; key: number; elapsed: number;
}

/** @param sk 骨架。@param dt 单次规则步长。@returns 无。只由本局时钟推进骨骼，暂停不走引擎默认时间。 */
function move(sk: sp.Skeleton, dt: number): void {
  sk.paused = false;
  sk.updateAnimation(Math.max(0, dt));
  sk.paused = true;
}

/** 固定侧视战场。每个敌人以规则对象为键，避免同编号增援复用阵亡者状态。 */
export class Actors {
  private readonly bodies = new Map<Unit, Body>();
  private readonly plane: Node;
  private readonly front: Node;
  private pet?: sp.Skeleton;
  private petAt = 0;
  private finish?: Node;
  private finisher?: sp.Skeleton;
  private sign?: sp.Skeleton;
  private stamp = 0;

  /** @param parent 战场。@param rigs 战斗分包。@param field 桥面投影。 */
  constructor(parent: Node, private readonly rigs: Rigs, private readonly field: Field) {
    this.plane = node(parent, 'Actors');
    this.front = node(parent, 'Effects');
  }

  /** @param u 刚入场的角色。@returns 骨架、血条和状态标签。 */
  private create(u: Unit): Body {
    const root = node(this.plane, (u.enemy ? 'Enemy' + u.wave + '-' : 'Ally') + u.slot);
    const k = this.field.scale(u);
    const sk = actor(root, this.rigs.get('combat-' + u.id)!, 'Rig', 0, 0, k);
    if (u.enemy) sk.node.setScale(-k, k, 1);
    const track = plate(root, 'Track', 54, 7, 119 * k, ink, 2);
    const life = plate(track, 'Life', 52, 5, 0, u.enemy ? red : jade, 2);
    const state = label(root, 'State', '', 119 * k + 16, 14, gold);
    state.enableOutline = true;
    state.outlineColor = ink;
    const body = { root, opacity:root.addComponent(UIOpacity), sk, life, state, motion: '', key: -1, since: 0, elapsed: 0 };
    this.bodies.set(u, body);
    return body;
  }

  /** @param f 本局。@param u 单位。@param b 显示节点。@returns 无。相同动作按起始时间判断是否重新起手。 */
  private animate(f: Fight, u: Unit, b: Body): void {
    const a = u.action;
    const broken = u.enemy && u.broken > f.time;
    const hit = u.hurt != null && f.sceneTime - u.hurt < 0.25 && !hasBossArmor(u, f.time);
    const motion = !u.hp ? 'down' : f.over === '胜利' ? 'win' : broken ? 'break' :
      a ? a.ult || a.all ? 'skill' : 'attack' : hit ? 'hurt' : u.moving && !this.field.reduced ? 'run' : 'idle';
    const key = !u.hp ? u.dead! : broken && u.enemy ? u.broken : a?.start ?? (hit ? u.hurt! : 0);
    if (motion !== b.motion || key !== b.key) {
      b.motion = motion;
      b.key = key;
      b.sk.setAnimation(0, motion, motion === 'idle' || motion === 'run' || motion === 'win');
      b.since = !u.hp ? u.dead! : a ? a.start + (a.hitOffset ?? f.extraTime) : f.sceneTime;
      b.elapsed = 0;
    }
    const age = f.sceneTime - b.since;
    // 命中前 170ms 起按原骨骼速度播放。蓄力长度变化只拉伸准备段。
    const windup=a?a.hit-a.start-0.17:0;
    const at = a && motion==='attack' && windup>0 ? (age<windup ? age*0.12/windup : age-windup+0.12) : age;
    move(b.sk, at - b.elapsed);
    b.elapsed = at;
    const foot = this.field.foot(f, u);
    b.root.setPosition(foot.x, foot.y);
    const fade=u.hp?0:Math.max(0,Math.min(1,(f.sceneTime-u.dead!-DOWN_HOLD)/(DOWN_DURATION-DOWN_HOLD)));
    b.opacity.opacity=Math.round(255*(1-fade*fade*(3-2*fade)));
    b.life.parent!.active=!!u.hp;
    const pct = u.hp / u.max;
    b.life.setScale(pct, 1, 1);
    b.life.setPosition((pct - 1) * 26, 0);
    b.state.string = !u.hp ? '' : broken ? '破防' : u.enemy && u.frozenUntil > f.time ? '冰封' :
      a?.all && !a.done ? '！重击' : u.enemy && u.burn > f.time ? '燃烧' : '';
  }

  /** @param f 本局战斗。@returns 无。按队列消费表现，不从动画事件修改生命或库存。 */
  render(f: Fight): void {
    const units: Unit[] = [...f.units, ...f.enemies];
    this.bodies.forEach((b, u) => {
      if (units.includes(u)) return;
      b.root.destroy();
      this.bodies.delete(u);
    });
    units.sort((a, b) => a.lane - b.lane).forEach((u, i) => {
      const b = this.bodies.get(u) || this.create(u);
      this.animate(f, u, b);
      b.root.setSiblingIndex(i);
    });
    for (const e of f.events) {
      if (e.type === 'hit' || e.type === 'heal') {
        const b = this.bodies.get(e.type === 'hit' ? e.target : e.u);
        if (!b) continue;
        const heal = e.type === 'heal';
        const n = node(this.front, 'Float', b.root.position.x, b.root.position.y + 99 * this.field.size);
        const l = label(n, 'Number', (heal ? '+' : '−') + e.amount, 0, !heal && e.crit ? 22 : 17,
          heal ? jade : e.target.enemy ? gold : paper);
        l.enableOutline = true; l.outlineColor = ink;
        tween(n).by(0.55, { position: new Vec3(0, 48) }).call(() => n.destroy()).start();
      }
      if (e.type === 'summon') {
        this.pet?.node.destroy();
        this.pet = actor(this.front, this.rigs.get('combat-' + e.id)!, 'Spirit', -86, this.field.middle - 29, this.field.size);
        this.pet.setAnimation(0, 'skill', false);
        this.petAt = e.at + f.extraTime;
      }
    }
    if (this.pet) {
      const age = f.sceneTime - this.petAt;
      move(this.pet, age - this.stamp);
      this.stamp = age;
      if (age >= 1.28) { this.pet.node.destroy(); this.pet = undefined; this.stamp = 0; }
    }
    this.awaken(f);
  }

  /** @param f 本局。@returns 无。横幅后独立按实秒播放专属骨架，结束立即恢复战场。 */
  private awaken(f: Fight): void {
    const a = f.awake;
    if (!a) {
      if (this.finish) { this.finish.destroy(); this.finish = undefined; }
      return;
    }
    if (!this.finish) {
      this.finish = plate(this.front, 'Awaken', 420, 1400, 0, new Color(16, 19, 40, 188));
      const id = a.cast.id;
      this.sign = actor(this.finish, this.rigs.get('signs')!, 'Seal', 0, this.field.middle + 80, 1);
      this.sign.setAnimation(0, 'awaken-' + id, false);
      this.finisher = actor(this.finish, this.rigs.get('awaken-' + id)!, 'Finisher', -54, this.field.middle - 28, 1.2 * this.field.size);
      this.finisher.setAnimation(0, 'awaken', false);
      this.finish.name = 'Awaken' + id;
      this.elapsed = 0;
    }
    move(this.sign!, a.elapsed - this.elapsed);
    move(this.finisher!, a.elapsed - this.elapsed);
    this.elapsed = a.elapsed;
  }
  private elapsed = 0;
}
