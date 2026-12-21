import { Effects } from './Effects';
import { Color, Node, Sprite, SpriteFrame, UITransform } from 'cc';
import { action, gold, ink, jade, label, night, node, plate } from '../arena/Controls';
import type { Rigs } from '../arena/ArenaAssets';
import type { Raid } from '../app/Raid';
import { names, stages } from '../domain/Catalog';
import { scrollBook, waveName } from '../domain/battle/BattleConfig';
import { finisher, slotSkill } from '../domain/battle/Reels';
import { seal, skill } from '../views/Artwork';
import { bounds, panel, tap, textAt } from '../views/Layout';
import type { Page } from '../views/Layout';
import { Actors } from './Actors';
import { BattleHud } from './BattleHud';

/** 分片按原规则执行，屏幕仅消费当前帧的事件。战报与撤退都交由上级释放分包。 */
export class Encounter {
  private readonly actors: Actors;
  private readonly effects: Effects;
  private readonly hud: BattleHud;
  private dialog?: Node;
  private ended = false;
  private clock = 1;

  /** @param p 画面。@param raid 单场会话。@param rigs 骨架。@param bridge 场景背景。@param leave 返回页签或指定下一关。 */
  constructor(private readonly p: Page, readonly raid: Raid, rigs: Rigs, bridge: SpriteFrame,
    private readonly leave: (tab: number, next?: number) => void) {
    const { root, width, height, bottom, top } = p;
    const room = top - bottom;
    const horizon = bottom + 304 + (room - 620) * 0.34;
    plate(root, 'Floor', width, height, 0, ink);
    const field = node(root, 'Bridge', 0, horizon + height * 0.188);
    const bg = field.addComponent(Sprite);
    bg.sizeMode = Sprite.SizeMode.CUSTOM;
    bg.spriteFrame = bridge;
    field.getComponent(UITransform)!.setContentSize(width, height);
    this.actors = new Actors(root, rigs, horizon, Math.min(1.18, (room - 260) / 437));
    this.effects = new Effects(root, p.art, horizon, Math.min(1.18, (room - 260) / 437));
    this.hud = new BattleHud(root, p.art, raid, section => this.inspect(section));
    this.tick(0);
  }

  /** @param seconds 当前帧真实秒数。@returns 无。选卷、暂停和结算均冻结战场。 */
  tick(seconds: number): void {
    if (this.ended || this.dialog) return;
    const f = this.raid.fight;
    this.raid.frame(this.clock += seconds * 1000);
    this.actors.render(f);
    this.p.root.setPosition(this.effects.render(f), 0);
    this.hud.render();
    if (f.events.some(e => e.type === 'hit')) this.p.sound(2);
    else if (f.events.some(e => e.type === 'awaken' || e.type === 'summon' || e.type === 'heal')) this.p.sound(3);
    f.events.length = 0;
    if (f.phase === 'draft') this.draft();
    if (f.over) {
      this.ended = true;
      this.report();
    }
  }

  /** @returns 无。后台切回需确认后再推进，选卷和战报保持原状。 */
  hide(): void {
    if (!this.dialog && !this.ended && !this.raid.fight.outro) this.inspect(0);
  }

  /** @param section 0 暂停，1 卷印，2 队员与技能。@returns 无。返回时恢复原状态。 */
  private inspect(section: number): void {
    const f = this.raid.fight;
    if (this.ended || f.outro) return;
    this.raid.pause(true);
    const { body, mask, dismiss } = panel(this.p.root, 'Pause', ['战斗暂停', '本局秘卷', '小队招式', '战斗说明'][section], 486, () => {
      this.dialog = undefined;
      this.raid.pause(false);
    });
    this.dialog = mask;
    if (!section) {
      textAt(body, 'Rules', '普攻攒满 100 查克拉可转一次。三格依次出招，万能星替代首个非星头像。三连触发觉醒，全队阵亡则败北。', 0, 113, 17, undefined, 306);
      for (const id of [1, 2]) action(body, 'Info' + id, id === 1 ? '本局秘卷' : '小队招式',
        id === 1 ? -79 : 79, 4, 145, () => { dismiss(); this.inspect(id); });
      label(body, 'Stats', '伤害 ' + f.total + '   最高 ' + f.record + ' 连击   转动 ' + f.spins, -61, 15, jade);
      action(body, 'Retreat', '撤退', -79, -124, 145, () => this.leave(4));
      action(body, 'Rules', '战斗说明', 79, -124, 145, () => { dismiss(); this.inspect(3); });
    } else if (section === 3) {
      textAt(body, 'Help', '优先攻击同路敌人，同路无人时转向人数最多的一路。\n\n普攻每次命中增加 12.5 点查克拉。战斗转盘不消耗抽卡券。三颗万能星触发中路忍者觉醒。\n\n前三波结束各选一枚秘卷，第四波后选禁术。破防可打断首领蓄力。全队阵亡或撤退没有通关奖励。', 0, 15, 16, undefined, 307);
    } else for (let i = 0; i < 4; i++) {
      const y = 141 - 82 * i;
      const id = i === 3 ? f.pet : f.units[i].id;
      const key = f.scrolls[i];
      this.p.art.pic(body, section === 1 ? seal(key) : skill(id), -129, y, 54, 54);
      const text = section === 1 ? key ? scrollBook[key][1] + ' · ' + scrollBook[key][2] : '通过第 ' + (i + 1) + ' 波后习得' :
        names[id] + ' · ' + slotSkill(id) + ' / ' + finisher(id) + '\n' +
        (i === 3 ? '威力 ' + f.value : '生命 ' + f.units[i].hp + '/' + f.units[i].max + '  攻击 ' + f.units[i].atk);
      textAt(body, 'Description' + i, text, 32, y, 15, undefined, 244);
    }
    action(body, 'Resume', '继续战斗', 0, -188, 220, dismiss, true);
  }

  /** @returns 无。三次秘卷和一次禁术选择，重叠点击由规则层再次检查。 */
  private draft(): void {
    const { root, art } = this.p;
    const f = this.raid.fight;
    const mask = this.dialog = plate(root, 'Draft', 410, 1400, 0, new Color(16, 19, 40, 230));
    mask.on(Node.EventType.TOUCH_START, () => {});
    label(mask, 'Title', f.wave === 4 ? '禁术现世' : '秘卷三选一', 212, 27, gold);
    label(mask, 'Wave', '下一波 · ' + waveName(f.index, f.wave + 1), 170, 17, jade);
    f.options.forEach((key, i) => {
      const card = plate(mask, 'Pick' + i, 346, 104, 93 - i * 118, night, 14);
      art.pic(card, seal(key), -127, 0, 65, 65);
      const [kind, title, description] = scrollBook[key];
      textAt(card, 'Title', kind + ' · ' + title, 33, 28, 18, gold);
      textAt(card, 'Description', description, 33, -13, 14, undefined, 235);
      tap(card, 'Learn', 0, 0, 346, 104, () => {
        if (!this.raid.choose(key)) return;
        mask.destroy();
        this.dialog = undefined;
      });
    });
    action(mask, 'Owned', '查看本局秘卷', 0, -237, 181, () => {
      const info = panel(mask, 'Scrolls', '本局秘卷', 372);
      textAt(info.body, 'Summary', f.scrolls.map(k => scrollBook[k].slice(1).join(' · ')).join('\n\n') ||
        '尚未习得秘卷', 0, -29, 15, undefined, 310);
    });
  }

  /** @returns 无。失败保留当前战报重试，战利品仅显示实际入账数。 */
  private report(): void {
    const f = this.raid.fight;
    const mask = plate(this.p.root, 'Report', 410, 1400, 0, new Color(16, 19, 40, 230));
    mask.on(Node.EventType.TOUCH_START, () => {});
    const won = f.over === '胜利';
    this.p.art.pic(mask, won ? 'recap.victoryMark' : 'recap.defeatMark', 0, 202, 238, 95);
    label(mask, 'Title', stages[f.index].name + ' · 战斗' + f.over, 124, 22, gold);
    const box = plate(mask, 'Summary', 335, 208, -11, ink, 17);
    label(box, 'Stats', '最高 ' + f.record + ' 连击   累计伤害 ' + f.total, 69, 17);
    label(box, 'Totals', '转动 ' + f.spins + '   觉醒 ' + f.awakenings + '   秘卷 ' + f.scrolls.length, 32, 16, jade);
    let next = f.index;
    if (won) {
      try {
        const r = this.raid.claim();
        if (!r) throw new Error('进度已变更');
        this.p.sound(1);
        if (r.first) next = Math.min(f.index + 1, stages.length - 1);
        label(box, 'Loot', (r.first ? '首通  抽卡券 +6' : '通关奖励') + '\n铜钱 +' + r.gold +
          '  强化石 +' + r.stones + '  卷轴 +' + r.scrolls, -43, 17, gold);
      } catch {
        label(box, 'Error', '保存失败，请检查空间后重试', -31, 16);
        action(mask, 'Retry', '重试保存', 0, -165, 220, () => { mask.destroy(); this.report(); }, true);
        action(mask, 'Leave', '返回检查进度', 0, -224, 220, () => this.leave(2));
        return;
      }
    } else label(box, 'Failure', '第 ' + f.wave + ' 波阵亡 · 未获得通关奖励', -44, 16);
    action(mask, 'Next', next !== f.index ? '挑战下一关' : '再战一次', 0, -167, 220, () => this.leave(4, next), true);
    action(mask, 'Return', '返回主页', 0, -227, 210, () => this.leave(2));
  }
}
