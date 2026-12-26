import { Color, Label, Node, UITransform } from 'cc';
import { paper, plate } from '../arena/Controls';
import { FORBIDDEN_WAVE, scrollBook } from '../domain/battle/BattleConfig';
import type { Fight } from '../domain/battle/Model';
import { seal } from '../views/Artwork';
import { tap, textAt } from '../views/Layout';
import type { Page } from '../views/Layout';
import { brown, crimson, part, title, veil } from '../views/Skin';

/** @param f 暂停时的战场。@param key 已习得的卷轴。@returns 与 HTML tomeProgress 一致的动态说明。 */
export function progress(f: Fight, key: string): string {
  if (key === 'fortune') return f.misses === 3 ? '下次必出三连' : '连续未中 ' + f.misses + ' / 3';
  if (key === 'rebound') return f.waveAwoke ? '本波已返还' : '本波可返还';
  return '';
}

/**
 * @param p 当前战场。@param f 本局数据。@param index 玩家触摸的槽位。@param resume 关闭浮层后恢复战斗。
 * @returns 浮层遮罩。沿用 HTML 的独立印章详情，空槽显示解锁波次，四印切换时保持暂停。
 */
export function tome(p: Page, f: Fight, index: number, resume: () => void): Node {
  const mask = plate(p.root, 'Tome', p.width, p.height, 0, veil);
  const cy = (p.top + p.bottom) / 2;
  const close = () => {
    if (!mask.active) return;
    mask.active = false;
    mask.destroy();
    resume();
  };
  mask.on(Node.EventType.TOUCH_START, () => {});
  mask.on(Node.EventType.TOUCH_END, (event: { target: Node }) => { if (event.target === mask) close(); });
  // HTML 中的弹窗 36rem 见方，四枚印章均分去掉两侧 3rem 内边距的区域。
  const sheet = tap(mask, 'Page', 0, cy, 351, 351);
  part(p, sheet, 'tomeDetail', 0, 0);
  const titleText = title(mask, 'Title', '', 0, cy + 26.08, 31.69, paper, 292.5);
  titleText.enableOutline = true;
  titleText.outlineColor = new Color(16, 19, 40);
  titleText.outlineWidth = 1.5;
  const effect = textAt(mask, 'Effect', '', 0, cy - 42.19, 17.745, brown, 292.5);
  effect.horizontalAlign = Label.HorizontalAlign.CENTER;
  effect.lineHeight = 25.73;
  const status = textAt(mask, 'Progress', '', 0, cy - 68, 17.7, crimson, 293);
  const cursor = part(p, mask, 'cursor', 0, 0).node;
  const x = (i: number) => (i - 1.5) * 73.125;
  const select = (i: number) => {
    const key = f.scrolls[i], wave = i + 1;
    const type = wave === FORBIDDEN_WAVE ? '禁术' : '秘卷';
    titleText.string = key ? type + '·' + scrollBook[key][1] : '未习得' + type;
    effect.string = key ? scrollBook[key][2] : '通过第 ' + wave + ' 波后，可选择' + type + '。';
    status.string = progress(f, key);
    // 让 Label 根据实际宽度自动换行，保留与 HTML 相同的说明字符串和标点。
    effect.updateRenderData(true);
    const lines=Math.max(1,Math.round(effect.node.getComponent(UITransform)!.height/effect.lineHeight));
    effect.node.setPosition(0, cy - 42.19 + (status.string ? 12.865 : 0));
    status.node.setPosition(0, cy - 42.19 - 12.865*lines);
    cursor.setPosition(x(i), cy + 68);
  };
  for (let i = 0; i < FORBIDDEN_WAVE; i++) {
    const key = f.scrolls[i];
    const cell = tap(mask, 'Tome' + i, x(i), cy + 100.92, 73.125, 51.67, () => select(i));
    part(p, cell, (key ? 'active' : 'vacant') + (i + 1 === FORBIDDEN_WAVE ? 'Rare' : 'Seal'), 0, -1);
    if (key) p.art.pic(cell, seal(key), 0, 0, 42, 42);
  }
  tap(mask, 'Resume', 0, cy - 109.46, 224.25, 54.08, close);
  select(index);
  return mask;
}
