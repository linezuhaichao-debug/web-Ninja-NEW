import { Graphics, Label, Node, Sprite } from 'cc';
import { action, gold, ink, jade, label, node, plate } from '../arena/Controls';
import { reelStops, scrollBook, waveStatus, bossOpening } from '../domain/battle/BattleConfig';
import { finisher, slotId, slotSkill } from '../domain/battle/Reels';
import { names } from '../domain/Catalog';
import { bounds, shade, tap, textAt, wine } from '../views/Layout';
import { Artwork, seal, skill } from '../views/Artwork';
import type { Raid } from '../app/Raid';

/** 战斗转盘只消费本局查克拉。格子的 0/1/2 映射编队顺序，3 表示兽。 */
export class BattleHud {
  private readonly stage: Label;
  private readonly life: Node;
  private readonly speed: Label;
  private readonly auto: Label;
  private readonly command: Label;
  private readonly charges: Label;
  private readonly chakra: Graphics;
  private readonly slots: Sprite[] = [];
  private readonly labels: Label[] = [];
  private readonly tomes: Sprite[] = [];
  private readonly notes: Label[] = [];
  private readonly alert: Label;
  private readonly combo: Label;
  private readonly banner: Node;
  private readonly title: Label;
  private readonly cue: Label;
  private until = 0;

  /** @param root 画布。@param art 贴图。@param raid 本局。@param inspect 查看暂停、卷印或技能。 */
  constructor(root: Node, private readonly art: Artwork, private readonly raid: Raid,
    inspect: (section: number) => void) {
    const { top, bottom } = bounds();
    const bar = node(root, 'Hud', 0, top - 32);
    action(bar, 'Pause', '暂停', -146, 0, 78, () => inspect(0));
    this.stage = label(bar, 'Stage', '', 0, 16, gold);
    this.stage.node.setPosition(-48, 0);
    this.stage.enableOutline = true; this.stage.outlineColor = ink;
    this.speed = action(bar, 'Speed', '1×', 51, 0, 66, () => { raid.speed = raid.speed === 1 ? 2 : 1; });
    this.auto = action(bar, 'Auto', '自动', 138, 0, 91, () => { raid.auto = !raid.auto; });
    const track = plate(bar, 'Track', 355, 15, -41, ink, 7);
    this.life = plate(track, 'Life', 350, 11, 0, wine, 5);
    this.alert = label(bar, 'Alert', '', -67, 16, gold);
    this.combo = textAt(bar, 'Combo', '', -125, -102, 19, gold);
    this.cue = textAt(bar, 'Cue', '', 81, -102, 17);
    for (const l of [this.alert, this.combo, this.cue]) { l.enableOutline = true; l.outlineColor = ink; }
    const deck = node(root, 'Deck', 0, bottom + 6);
    art.pic(deck, 'art.deck', 0, 122, 397, 263);
    art.pic(deck, 'v10.battleframe', 0, 41, 330, 79);
    const button = tap(deck, 'Spin', 0, 49, 251, 74, () => raid.spin());
    art.pic(button, 'art.spin', 0, 0, 237, 78);
    this.command = label(button, 'Command', '', 9, 20, ink);
    this.charges = label(button, 'Charges', '', -10, 14, ink);
    this.chakra = node(deck, 'Chakra', 0, 187).addComponent(Graphics);
    for (let i = 0; i < 3; i++) {
      const cell = tap(deck, 'Cell' + i, 105 * (i - 1), 129, 85, 90, () => inspect(2));
      this.slots.push(art.pic(cell, skill(raid.fight.units[i].id), 0, 5, 64, 64));
      const line = label(cell, 'Label', '', -33, 14);
      line.enableOutline = true; line.outlineColor = ink;
      this.labels.push(line);
    }
    for (let i = 0; i < 4; i++) {
      const key = tap(deck, 'Tome' + i, 73 * (i - 1.5), 242, 62, 61, () => inspect(1));
      plate(key, 'Rim', 48, 48, 0, i === 3 ? wine : ink, 23);
      this.tomes.push(art.pic(key, seal(), 0, 1, 41, 41));
      const l = label(key, 'Name', '', -20, 14);
      l.enableOutline = true; l.outlineColor = ink;
      this.notes.push(l);
    }
    this.banner = plate(root, 'Banner', 390, 61, top - 168, shade);
    this.title = label(this.banner, 'Title', '', 0, 25, gold);
  }

  /** @returns 无。每帧显示当前释放顺序，万能星保留到第三格落定。 */
  render(): void {
    const f = this.raid.fight;
    const w = waveStatus(f);
    const ratio = w.hp / w.max;
    this.life.setScale(ratio, 1, 1);
    this.life.setPosition((ratio - 1) * 175, 0);
    this.stage.string = w.wave + '/5 ' + w.name;
    this.auto.string = this.raid.auto ? '✓ 自动' : '自动';
    this.speed.string = this.raid.speed + '×';
    this.alert.string = w.boss ? (bossOpening(w.boss, f.time)?.cue || (f.enraged ? '首领狂暴' : '首领霸体')) +
      '    ' + w.hp + ' / ' + w.max : '';
    this.combo.string = f.combo > 1 ? f.combo + ' 连击' : '';
    const r = f.spin;
    const result = r || f.result;
    this.command.string = r ? '施放中' : f.chances ? '转动' : '积攒查克拉';
    this.charges.string = '×' + f.chances + '   气 ' + Math.floor(f.chakra) + '/100';
    const g = this.chakra;
    g.clear();
    const curve = (n: number) => {
      g.moveTo(-165, 0);
      for (let i = 1; i <= n; i++) g.lineTo(-165 + 330 * i / 100, 15 * Math.sin(Math.PI * i / 100));
      g.stroke();
    };
    g.lineWidth = 12; g.strokeColor = ink; curve(100);
    g.lineWidth = 8; g.strokeColor = jade; if (f.chakra > 0) curve(f.chakra);
    this.slots.forEach((sp, i) => {
      const t = r ? f.activeTime - r.start : 100;
      const slot = r && t < reelStops[i] ? (Math.floor(t * 16) + i) % 5 :
        r && t < reelStops[2] ? r.raw[i] : result?.icons[i] ?? i;
      const id = slot === 4 ? -1 : slotId(f, slot);
      sp.spriteFrame = this.art.get(id === -1 ? 'symbol.star' : skill(id, !!r?.triple && t >= reelStops[2]));
      const current = r && r.slot >= 0 && (r.slot === i || r.triple);
      sp.node.setScale(current ? 1.12 : 1, current ? 1.12 : 1, 1);
      this.labels[i].string = (current ? '▶ ' : (i + 1) + ' ') + (id < 0 ? '万能星' : names[id]);
      this.labels[i].color = current ? gold : jade;
    });
    this.tomes.forEach((sp, i) => {
      const key = f.scrolls[i];
      sp.spriteFrame = this.art.get(seal(key));
      this.notes[i].string = key ? scrollBook[key][1] : i === 3 ? '禁术' : '秘卷';
    });
    for (const e of f.events) if (e.type === 'cast' || e.type === 'summon') {
      this.cue.string = names[e.id] + ' · ' + slotSkill(e.id);
      this.until = f.sceneTime + 1.1;
    }
    if (f.sceneTime >= this.until) this.cue.string = '';
    const cut = f.banner || f.awake;
    this.banner.active = !!cut || !!f.transition || !!f.outro || f.sceneTime < 1.1;
    this.title.string = cut ? '三连觉醒 · ' + finisher(cut.cast.id) : f.outro ? f.lost ? '全队阵亡' : '击破首领' :
      '第 ' + (f.transition?.wave ?? f.wave) + ' 波';
  }
}
