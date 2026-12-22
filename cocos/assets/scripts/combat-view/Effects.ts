import type { Field } from './Field';
import { Color, Graphics, Node, UIOpacity } from 'cc';
import { gold, jade, node, paper } from '../arena/Controls';
import type { Fight, Unit } from '../domain/battle/Model';
import type { Artwork } from '../views/Artwork';

const blue = new Color(101, 207, 255);
const fire = new Color(255, 80, 61);
const violet = new Color(211, 154, 255);
interface Stroke { x: number; y: number; at: number; type: string; color: Color; direction: number }

/** 独立的原生绘制层。只读规则派发的事件与前摇，不参与数值、随机抽取或战斗时钟。 */
export class Effects {
  private readonly artLayer: Node;
  private readonly pen: Graphics;
  private readonly reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  private strokes: Stroke[] = [];
  private stamp = -10;
  private realm?: UIOpacity;
  private impact = -10;
  private clock = 0;
  private last = 0;
  private awake = 0;

  /** @param parent 战斗场景。@param art 图集引用。@param field 桥面投影。 */
  constructor(parent: Node, private readonly art: Artwork, private readonly field: Field) {
    this.artLayer = node(parent, 'Realms');
    this.pen = node(parent, 'Slashes').addComponent(Graphics);
  }

  /** @param kind 禁术名。@returns 无，同帧多个命中共用一张背景。 */
  private flash(kind: string): void {
    if (this.reduced || this.clock - this.stamp < 0.55) return;
    this.realm?.node.destroy();
    this.realm = this.art.pic(this.artLayer, kind, 0, this.field.middle + 90, 390, 805).node.addComponent(UIOpacity);
    this.stamp = this.clock;
  }

  /** @param unit 战斗角色。@returns 角色身体中心。 */
  private point(f: Fight, unit: Unit) {
    const { x, y } = this.field.foot(f, unit);
    return { x, y: y + 52 * this.field.size };
  }

  /** @param f 战场事件。@returns 本帧短促的水平镜头偏移，减动时固定为零。 */
  render(f: Fight): number {
    const current = f.awake?.elapsed || 0;
    this.clock += Math.max(0, f.sceneTime - this.last) + Math.max(0, current - this.awake);
    this.awake = current;
    this.last = f.sceneTime;
    for (const e of f.events) {
      if (e.type === 'tome' && e.key === 'moon') this.flash('moon');
      if (e.type !== 'hit' && e.type !== 'heal') continue;
      const heal = e.type === 'heal';
      const u = heal ? e.u : e.target;
      const type = heal ? 'heal' : e.kind;
      if (!heal && (e.tome === 'star' || e.tome === 'sun')) this.flash(e.tome);
      if (type === 'awakening' || (!heal && e.crit)) this.impact = this.clock;
      const color = heal ? jade : type === 'bolt' || type === 'storm' ? blue :
        type === 'shadow' || type === 'link' ? violet : type === 'enemy' || type === 'burn' || type === 'flame' ? fire : gold;
      this.strokes.push({ ...this.point(f, u), type, at: this.clock, color, direction: u.enemy ? 1 : -1 });
    }
    if (this.realm) {
      const t = (this.clock - this.stamp) / 0.6;
      this.realm.opacity = Math.max(0, Math.round(128 * (1 - t)));
      if (t >= 1) { this.realm.node.destroy(); this.realm = undefined; }
    }
    const g = this.pen;
    g.clear();
    for (const foe of f.enemies) {
      const a = foe.action;
      if (!a?.target || a.done || a.ult) continue;
      const target = this.point(f, a.target);
      const { x, y } = this.point(f, foe);
      g.lineWidth = a.all ? 4 : 2;
      g.strokeColor = a.all ? fire : gold;
      const reach = this.reduced ? 1 : Math.min(1, (f.time - a.start) / (a.hit - a.start));
      g.moveTo(x, y);
      g.lineTo(x + (target.x - x) * reach, y + (target.y - y) * reach);
      g.stroke();
      g.circle(target.x, target.y, a.all ? 23 : 11);
      g.stroke();
    }
    this.strokes = this.strokes.filter(s => this.clock - s.at < 0.32);
    if (this.reduced) return 0;
    for (const s of this.strokes) this.draw(s);
    const t = (this.clock - this.impact) / 0.18;
    return t < 1 ? Math.sin(t * 12) * (1 - t) * 4 : 0;
  }

  /** @param s 一次治疗、落雷、火雨或斩击。@returns 无，使用场景秒数保证暂停时画面冻结。 */
  private draw(s: Stroke): void {
    const g = this.pen, t = (this.clock - s.at) / 0.32;
    const { x, y, color, direction: d, type } = s;
    g.lineWidth = 1 + (1 - t) * 4;
    g.strokeColor = color;
    if (type === 'heal') {
      g.moveTo(x - 13, y + t * 32); g.lineTo(x + 13, y + t * 32);
      g.moveTo(x, y + t * 32 - 13); g.lineTo(x, y + t * 32 + 13);
    } else if (type === 'bolt' || type === 'storm') {
      g.moveTo(x + 25, y + 160); g.lineTo(x - 10, y + 56); g.lineTo(x + 16, y + 61); g.lineTo(x, y);
    } else if (type === 'flame' || type === 'burn') {
      for (const dx of [-24, 0, 24]) {
        g.moveTo(x + dx + 22, y + 140 * (1 - t)); g.lineTo(x + dx, y - 12 * t);
      }
    } else {
      const r = (type === 'awakening' ? 88 : 48) * (0.55 + t);
      g.moveTo(x - d * r, y - r); g.quadraticCurveTo(x + d * r / 2, y - 6, x + d * r, y + r);
    }
    g.stroke();
    g.strokeColor = paper;
    g.lineWidth = 1;
    g.circle(x, y, 4 + 15 * t);
    g.stroke();
  }
}
