import { Effects } from './Effects';
import { Node, Sprite, SpriteFrame, UITransform } from 'cc';
import { ink, node, plate } from '../arena/Controls';
import type { Rigs } from '../arena/ArenaAssets';
import type { Raid } from '../app/Raid';
import type { Page } from '../views/Layout';
import { Actors } from './Actors';
import { BattleHud } from './BattleHud';
import { Field } from './Field';
import { draft, learned, pause } from './BattleSheets';
import { tome } from './Tome';
import { report } from './Report';

/** 分片按原规则执行，屏幕仅消费当前帧的事件。战报与撤退都交由上级释放分包。 */
export class Encounter {
  private readonly actors: Actors;
  private readonly camera:Node;
  private readonly preview:(show:boolean)=>void;
  private readonly effects: Effects;
  private readonly hud: BattleHud;
  private dialog?: Node;
  private ended = false;
  private clock = 1;

  /** @param p 画面。@param raid 单场会话。@param rigs 骨架。@param bridge 场景背景。@param leave 返回页签或指定下一关。 */
  constructor(private readonly p: Page, readonly raid: Raid, rigs: Rigs, bridge: SpriteFrame,
    private readonly leave: (tab: number, next?: number, retry?: boolean) => void) {
    const { root, width, height } = p;
    const layout = new Field(p);
    const bgHeight = Math.max(692.25, (height/2-layout.horizon)/0.616);
    plate(root, 'Floor', width, height, 0, ink);
    const field = node(root, 'Bridge', 0, layout.horizon + bgHeight * 0.116);
    const bg = field.addComponent(Sprite);
    bg.sizeMode = Sprite.SizeMode.CUSTOM;
    bg.spriteFrame = bridge;
    field.getComponent(UITransform)!.setContentSize(width, bgHeight);
    this.camera=node(root,'Camera');
    this.actors = new Actors(this.camera, rigs, layout);
    this.effects = new Effects(this.camera, p.art, layout, rigs.elements, rigs.ember);
    this.hud = new BattleHud(p, layout, raid, section => this.inspect(section));
    // 选卷和空卷册使用同一块真实战场。以原网页左上角为缩放原点，桥面与人物脚底共用地平线。
    this.preview=(show:boolean)=>{
      const glance=p.bottom+Math.min(572.03,(p.top-p.bottom)*.843)+15.6+layout.height*.07;
      this.camera.setScale(show?.75:1,show?.75:1,1);
      this.camera.setPosition(show?-width/8:0,show?glance-layout.horizon*.75:0);
      const h=show?Math.max(692.25,(height/2-glance)/.616):bgHeight;
      field.getComponent(UITransform)!.height=h;
      field.setPosition(0,(show?glance:layout.horizon)+h*.116);
      const hud=root.getChildByName('Hud')!;
      if(show) {
        hud.getChildByName('WaveInfo')!.active=false;
        hud.getChildByName('Combo')!.active=false;
        root.getChildByName('WaveClip')!.active=false;
      } else this.hud.render();
    };
    this.tick(0);
  }

  /** @param seconds 当前帧真实秒数。@returns 无。选卷、暂停和结算均冻结战场。 */
  tick(seconds: number): void {
    if (this.ended || this.dialog) return;
    const f = this.raid.fight;
    this.raid.frame(this.clock += seconds * 1000);
    this.actors.render(f);
    const shake = this.effects.render(f);
    this.camera.setPosition(f.over || f.phase === 'draft' ? 0 : shake, 0);
    this.hud.render();
    if (f.events.some(e => e.type === 'hit')) this.p.sound(2);
    else if (f.events.some(e => e.type === 'awaken' || e.type === 'summon' || e.type === 'heal')) this.p.sound(3);
    f.events.length = 0;
    if (f.phase === 'draft') {
      this.preview(true);
      this.dialog = draft(this.p, f, k => {
        if (!this.raid.choose(k)) return;
        this.preview(false);
        this.p.sound(3);
        this.dialog?.destroy();
        this.dialog = undefined;
      });
    }
    if (f.over) {
      this.ended = true;
      report(this.p, this.raid, this.leave);
    }
  }

  /** @returns 无。后台切回需确认后再推进，选卷和战报保持原状。 */
  hide(): void {
    if (!this.dialog && !this.ended && !this.raid.fight.outro) this.inspect(0);
  }

  /** @param section 0 暂停，1 已习得列表，3 说明，4–7 各枚卷印。@returns 无，合上面板时恢复本局时钟。 */
  private inspect(section: number): void {
    const f = this.raid.fight;
    if (this.ended || this.dialog || f.outro) return;
    this.raid.pause(true);
    const empty=section===1&&!f.scrolls.length;
    if(empty) this.preview(true);
    const resume = () => {
      this.dialog = undefined;
      this.raid.pause(false);
      if(empty) this.preview(false);
    };
    this.dialog = section>=4 ? tome(this.p,f,section-4,resume) : section === 1 ? learned(this.p,this.p.root,'Pause',f,resume) :
      pause(this.p,f,section===3,resume,()=>this.leave(4));
  }
}
