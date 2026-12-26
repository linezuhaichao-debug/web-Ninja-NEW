import { Color, Graphics, Mask, Node, Sprite, UITransform, view } from 'cc';
import { node, plate } from '../arena/Controls';
import { reelStops, SKILL_REVEAL } from '../domain/battle/BattleConfig';
import type { Fight, Spin } from '../domain/battle/Model';
import { slotId } from '../domain/battle/Reels';
import type { Artwork } from '../views/Artwork';
import { icon, skill } from '../views/Artwork';

const order = [2, 0, 1];
const dim = new Color(204, 204, 204);
const side = 258 * 0.29, cellSize = side * 0.89;

/** @param sprite 只在创建时对齐图像的四条边，翻面轴、点击和卷带高度保持原值。 */
export function snapBattleImage(sprite:Sprite) {
  const n=sprite.node, box=n.getComponent(UITransform)!;
  const {x,y}=n.worldPosition, {x:sx,y:sy}=n.worldScale;
  const scale=view.getScaleX()||1;
  const snap=(v:number)=>Math.round(v*scale)/scale;
  const l=snap(x-sx*box.width/2),r=snap(x+sx*box.width/2);
  const d=snap(y-sy*box.height/2),u=snap(y+sy*box.height/2);
  box.setContentSize((r-l)/sx,(u-d)/sy);
  n.setPosition(n.position.x+((r+l)/2-x)/sx,n.position.y+((u+d)/2-y)/sy);
}

/**
 * 原版 perspective(35rem) rotateX 翻面时，近边投影大于远边。
 * @param turn 从 0 到 1 的翻面进度。@param h 未翻面时的 CSS 逻辑高度。
 * @returns 两条边投影中点在 Cocos 纵轴的偏移，不改变切面时刻。
 */
export function flipOffset(turn:number,h:number):number {
  if (turn<=0||turn>=1) return 0;
  const angle=Math.PI*turn, depth=.5*h*Math.sin(angle)/(35*9.75);
  return .5*h*Math.cos(angle)*depth/(1-depth*depth);
}

/** @param id 战斗单位编号。@returns 战斗专用头像，保留新通灵兽在原网页上的映射。 */
export function portrait(id: number) {
  if (id === 7 || id === 10 || id === 11) return icon(id);
  return id > 11 ? 'face.night' : 'face.0' + id;
}

/** @param parent 翻面节点。@returns 只在当前技能或三连觉醒亮起的金色外晕。 */
function highlight(parent: Node) {
  const halo = node(parent, 'Lit');
  const g = halo.addComponent(Graphics);
  for (let i = 7; i >= 1; i--) {
    g.lineWidth = i * 3;
    g.strokeColor = new Color(255, 200, 40, Math.max(3,47-i*7));
    g.roundRect(-36, -36, 72, 72, 11);
    g.stroke();
  }
  return halo;
}

/** 每格只需要两个循环移动的精灵。翻面、指针和停轮音一起采样战斗时钟。 */
export class ReelWindow {
  private readonly frame: Sprite;
  private readonly tape: { tile: Node; star: Node; sprite: Sprite }[];
  private readonly cursor: Node;
  private readonly spent: Node;
  private readonly plane: Node;
  private readonly lit: Node;
  private readonly reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  private lastSpin: Spin | null = null;
  private stopped = false;
  private revealed = false;

  /** @param root 固定热区。@param art 共用图集。@param i 左起列号。@param sound 沿用页面静音设置。 */
  constructor(root: Node, private readonly art: Artwork, private readonly i: number,
    private readonly sound: (index: number) => void) {
    // 原网页窗口边长为底板高度的 29%。短屏横向同步缩放，保留方形和三列中心间距。
    root.setScale(root.parent!.scale.y, 1, 1);
    this.plane = node(root, 'Flip');
    this.lit = highlight(this.plane);
    plate(this.plane, 'Inside', side * 0.9, side * 0.9, 0, new Color(18, 29, 60), 11);
    const mask = node(this.plane, 'Mask');
    mask.getComponent(UITransform)!.setContentSize(cellSize, cellSize);
    // 与 reelMask、skillFace 的 13% 圆角一致，滚带和停轮仍共用原窗口高度。
    mask.addComponent(Mask).type = Mask.Type.GRAPHICS_STENCIL;
    const clip = mask.getComponent(Graphics)!;
    clip.clear();
    clip.roundRect(-cellSize/2,-cellSize/2,cellSize,cellSize,cellSize*.13);
    clip.fill();
    this.tape = [0, 1].map(n => {
      const tile = node(mask, 'Face' + n);
      const star = plate(tile, 'Star', cellSize, cellSize, 0, new Color(255, 237, 176));
      const sprite = art.pic(tile, 'symbol.star', 0, 0, cellSize, cellSize);
      return { tile, star, sprite };
    });
    this.frame = art.pic(this.plane, 'art.slot', 0, 0, side, side);
    // 长屏底板按原尺寸渲染。短屏底板经过一次整体缩放，保留内部纹理的分数像素。
    if (root.scale.x>=1) snapBattleImage(this.frame);
    this.spent = art.pic(this.plane, 'road.spent', 0, 0, side * 0.96).node;
    this.cursor = art.pic(this.plane, 'road.cursor', 0, cellSize * 0.41, cellSize * 0.34).node;
  }

  /** @param r 当前轮次。@param rolling 仍在滚动。@param reveal 已显示技能面。@returns 无。重复渲染同一帧不重放声音。 */
  private cues(r: Spin | null, rolling: boolean, reveal: boolean) {
    if (r !== this.lastSpin) {
      this.lastSpin = r;
      this.stopped = this.revealed = false;
      if (r && !this.i) this.sound(2);
    }
    if (r && !rolling && !this.stopped) { this.stopped = true; this.sound(0); }
    if (reveal && !this.revealed) { this.revealed = true; this.sound(3); }
  }

  /** @param f 实际对局。@returns 无。始终保留原来抽出的星号，翻至背面才按替代结果显示招式。 */
  render(f: Fight) {
    const r = f.spin, i = this.i;
    const elapsed = r ? f.activeTime - r.start : 0;
    const rolling = !!r && elapsed < reelStops[i];
    const last = 8 + 3 * i;
    const step = rolling && !this.reduced ? last * (1 - (1 - Math.max(0, elapsed / reelStops[i])) ** 1.65) : 0;
    const flip = r && !r.triple ? Math.max(0, Math.min(1, ((elapsed - reelStops[2]) / SKILL_REVEAL - 0.18 - i * 0.09) / 0.48)) : 0;
    this.cues(r, rolling, flip >= 0.5);
    const zoom=this.plane.parent!.scale.x;
    this.plane.setPosition(0,this.reduced?0:flipOffset(flip,side*zoom)/zoom);
    this.plane.setScale(1, this.reduced ? 1 : Math.max(0.001, Math.abs(Math.cos(flip * Math.PI))), 1);
    const spent = !!r && !r.triple && r.slot > i;
    this.lit.active = !!r?.index && (r.triple || r.slot === i);
    this.cursor.active = this.lit.active && !r!.triple && flip >= 0.5;
    this.spent.active = spent;
    this.frame.grayscale = spent;
    this.frame.color = spent ? dim : Color.WHITE;
    this.tape.forEach(({ tile, star, sprite }, n) => {
      tile.active = !n || rolling;
      if (!tile.active) return;
      const cell = Math.floor(step) + n;
      const previous = f.result?.raw[i] ?? order[i];
      const slot = !r ? previous : !rolling || cell >= last ? r.raw[i] :
        cell === 0 ? previous : ((cell - 1) * 3 + i + f.spins) % 5;
      const awake = !rolling && (r || f.result)?.triple;
      const face = slot === 4 ? 'symbol.star' : awake && slotId(f, slot) === 0 ?
        'battle.fightingface' : portrait(slotId(f, slot));
      star.active = slot === 4 && flip < 0.5;
      sprite.spriteFrame = this.art.get(flip >= 0.5 && r ? skill(slotId(f, r.icons[i])) : face);
      tile.setPosition(0, (step - cell) * cellSize);
      sprite.grayscale = spent;
      sprite.color = spent ? dim : Color.WHITE;
    });
  }
}
