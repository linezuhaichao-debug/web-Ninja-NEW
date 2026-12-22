import { Color, Mask, Node, Sprite, UITransform } from 'cc';
import { node } from '../arena/Controls';
import { reelStops, SKILL_REVEAL } from '../domain/battle/BattleConfig';
import type { Fight } from '../domain/battle/Model';
import { slotId } from '../domain/battle/Reels';
import type { Artwork } from '../views/Artwork';
import { icon, skill } from '../views/Artwork';

const order = [2,0,1];
const dim = new Color(186,186,186);

/** @param id 战斗单位编号。@returns 战斗专用头像，保留新通灵兽在原网页上的映射。 */
export function portrait(id:number) {
  if (id===7||id===10||id===11) return icon(id);
  return id>11?'face.night':'face.0'+id;
}

/** 单格使用两个循环复用的精灵。采样战斗时钟，不另开动画定时器。 */
export class ReelWindow {
  private readonly frame:Sprite;
  private readonly tape:Sprite[];
  private readonly cursor:Node;
  private readonly spent:Node;
  private readonly plane:Node;
  private readonly reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;

  /** @param root 固定的可点击窗口。@param art 共用图集。@param i 由左至右的列号。 */
  constructor(root:Node,private readonly art:Artwork,private readonly i:number) {
    this.plane=node(root,'Flip');
    const mask=node(this.plane,'Mask');
    mask.getComponent(UITransform)!.setContentSize(67,67);
    mask.addComponent(Mask).type=Mask.Type.GRAPHICS_RECT;
    this.tape=[0,1].map(()=>art.pic(mask,'symbol.star',0,0,67,67));
    this.frame=art.pic(this.plane,'art.slot',0,0,75,75);
    this.spent=art.pic(this.plane,'road.spent',0,0,72,72).node;
    this.cursor=art.pic(this.plane,'road.cursor',0,28,24,24).node;
  }

  /** @param f 实际对局。@returns 无。保留原来抽出的星号，只有翻面后才把它当作对应招式显示。 */
  render(f:Fight) {
    const r=f.spin, i=this.i;
    const elapsed=r?f.activeTime-r.start:0;
    const rolling=r&&elapsed<reelStops[i];
    const last=8+3*i;
    const step=rolling&&!this.reduced?last*(1-Math.pow(1-Math.max(0,elapsed/reelStops[i]),1.65)):0;
    const flip=r&&!r.triple?Math.max(0,Math.min(1,((elapsed-reelStops[2])/SKILL_REVEAL-0.18-i*0.09)/0.48)):0;
    this.plane.setScale(1,this.reduced?1:Math.max(0.01,Math.abs(Math.cos(flip*Math.PI))),1);
    const spent=!!r&&!r.triple&&r.slot>i;
    this.cursor.active=!!r&&!r.triple&&r.slot===i;
    this.spent.active=spent;
    this.frame.grayscale=spent;
    this.tape.forEach((sp,n)=>{
      sp.node.active=!n||!!rolling;
      if (!sp.node.active) return;
      const cell=Math.floor(step)+n;
      const slot=!r?(f.result?.raw[i]??order[i]):!rolling||cell>=last?r.raw[i]:
        cell===0?(f.result?.raw[i]??order[i]):((cell-1)*3+i+f.spins)%5;
      const face=slot===4?'symbol.star':r?.triple&&!rolling&&slotId(f,slot)===0?
        'battle.fightingface':portrait(slotId(f,slot));
      sp.spriteFrame=this.art.get(flip>=0.5&&r?skill(slotId(f,r.icons[i])):face);
      sp.node.setPosition(0,(step-cell)*67);
      sp.grayscale=spent;
      sp.color=spent?dim:Color.WHITE;
    });
  }
}
