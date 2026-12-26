import { Label, Mask, Node, Sprite, UITransform } from 'cc';
import { gold, ink, node, paper, plate } from '../arena/Controls';
import { names } from '../domain/Catalog';
import { breakBonus, hasBossArmor, laneNames } from '../domain/battle/BattleConfig';
import type { Fight, Cast, Enemy } from '../domain/battle/Model';
import { slotSkill, finisher } from '../domain/battle/Reels';
import { textAt, wine } from '../views/Layout';
import type { Page } from '../views/Layout';
import { title } from '../views/Skin';
import { portrait } from './ReelWindow';

/** @param cast 本次施法。@returns 与 HTML 的 ui/battleCues.js 相同的目标、时长与效果。 */
export function castSummary(cast:Cast) {
  const {id,target,super:big}=cast;
  if (id===1||id===10) return big?'群攻＋全队治疗':'全队治疗';
  const aim=big?'全体':target?.boss?names[target.id]:laneNames[target?.lane??-1]||'敌方';
  switch(id) {
    case 2:return '全队减伤 '+(big?5:3)+'秒';
    case 3:return aim+'易伤 '+(big?6:4)+'秒';
    case 4:return '对残血目标增伤';
    case 5:return '全队增攻 '+(big?6:4)+'秒';
    case 9:return aim+'冰封 '+(big?4.5:3)+'秒';
    case 11:return '查克拉 +'+(big?55:35);
    default:return '攻击'+aim;
  }
}

/** @param p 当前画面。@param root 父节点。@param x,y 中点。@param size 淡金圆框宽。@returns 圆形裁切的头像。 */
export function roundPortrait(p:Page,root:Node,x:number,y:number,size:number) {
  p.art.pic(root,'hud.avatar',x,y,size,size);
  const area=node(root,'Face',x,y+1);
  area.getComponent(UITransform)!.setContentSize(size*.82,size*.82);
  area.addComponent(Mask).type=Mask.Type.GRAPHICS_ELLIPSE;
  return p.art.pic(area,portrait(0),0,0,size*.82,size*.82);
}

/** 同一帧刷新首领与我方提示。命中后只保留当前招式到收势，不能按真实时间自动清除。 */
export class BattleCues {
  private readonly poise:Node;
  private readonly guard:Node;
  private readonly rage:Node;
  private readonly bonus:Node;
  private readonly amount:Label;
  private readonly state:Label;
  private readonly warning:Node;
  private readonly charge:Node;
  private readonly cue:Node;
  private readonly face:Sprite;
  private readonly move:Label;
  private readonly detail:Label;
  private current?:Cast;

  /** @param p 当前画布。@param info 目标名一行。@param bar 顶部操作栏。@param height 战场高度。 */
  constructor(private readonly p:Page, info:Node, bar:Node, height:number) {
    this.poise=p.art.pic(info,'bar.enemy.track',25,-63,288,8).node;
    this.guard=plate(this.poise,'Poise',286,5,0,gold,2);
    this.rage=plate(info,'Rage',46,18,-65,wine,2);
    this.rage.setPosition(-151,-65);
    textAt(this.rage,'Caption','狂暴',0,0,14);
    this.state=textAt(info,'State','',-46,-29,15);
    this.state.enableOutline=true;this.state.outlineColor=ink;
    this.bonus=plate(info,'Break',79,19,-29,gold,4);
    this.bonus.setPosition(65,-29);
    this.amount=textAt(this.bonus,'Damage','',0,0,14,ink);

    const y=2-Math.max(102.18,height*.23);
    this.cue=node(bar,'Cast',-106,y);
    p.art.pic(this.cue,'road.brush',0,0,176,52);
    this.face=roundPortrait(p,this.cue,-57,0,50);
    this.move=title(this.cue,'Skill','',7,10,22,gold,98);
    this.detail=title(this.cue,'Aim','',17,-10,14,paper,112);
    this.warning=node(bar,'Forecast',118,y);
    p.art.pic(this.warning,'detail.skillBrush',-13,0,190,57).node.setScale(-1,-1,1);
    title(this.warning,'Alert','!',-49,1,29,gold);
    title(this.warning,'Danger','全体重击',10,1,23,paper);
    this.charge=plate(plate(this.warning,'Rail',112,3,-15,ink),'Charge',112,3,0,gold);
  }

  /** @param f 战斗。@param boss 首领。@param covered 入场或横幅已占用提示区。@returns 无。 */
  refresh(f:Fight,boss:Enemy|null|undefined,covered:boolean) {
    this.poise.active=!!boss;
    this.rage.active=!!boss?.hp&&!!f.enraged;
    const broken=!!boss?.hp&&!hasBossArmor(boss,f.time);
    this.bonus.active=broken;
    this.state.string='';
    if (boss?.hp) {
      const ratio=broken?0:Math.max(0,1-boss.poise/boss.breakMax);
      this.guard.setScale(ratio,1,1);
      this.guard.setPosition((ratio-1)*143,0);
      const start=-119+names[boss.id].length*19;
      this.state.node.setPosition(start+(broken?55:29),-29);
      this.state.string=broken?'│ 破防 '+(Math.ceil((boss.broken-f.time)*10)/10).toFixed(1)+'秒':'│ 霸体';
      this.amount.string='增伤 '+breakBonus(f)+'%';
    }
    const a=boss?.action;
    this.warning.active=!covered&&f.phase==='battle'&&!!boss?.hp&&!!a?.all&&!a.done&&f.time>=a.start&&f.time<a.hit;
    if (this.warning.active&&a) {
      const t=(f.time-a.start)/(a.hit-a.start);
      this.charge.setScale(t,1,1);
      this.charge.setPosition((t-1)*56,0);
    }
    const cast=f.phase==='battle'&&f.spin?.index&&!f.banner?f.awake?.cast??f.pending??this.current:undefined;
    this.cue.active=!!cast;
    if (cast) {
      if (cast!==this.current) {
        this.move.string=cast.super?finisher(cast.id):slotSkill(cast.id);
        this.face.spriteFrame=this.p.art.get(portrait(cast.id));
      }
      this.detail.string=castSummary(cast);
    }
    this.current=cast;
  }
}
