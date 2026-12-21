import { action, gold, ink, jade, label, plate } from '../arena/Controls';
import { ids, names, stages } from '../domain/Catalog';
import { stageRewards, unlocked } from '../domain/Economy';
import { bossTraits, FINAL_WAVE, waveHealth } from '../domain/battle/BattleConfig';
import { power, stats, petValue } from '../domain/Growth';
import { icon } from './Artwork';
import { panel, shade, tap, textAt } from './Layout';
import type { Page } from './Layout';

/** @param p 当前页面。@param slot 队伍位置，3 为通灵兽。@param done 换人后刷新阵容。@returns 无。 */
function swap(p: Page, slot: number, done: () => void): void {
  const pet = slot === 3;
  const { body, dismiss } = panel(p.root, 'Swap', pet ? '选择通灵兽' : '调整阵容', 435);
  const targets = ids[pet ? 1 : 0].filter(id => pet ? p.s.pets[id] : p.s.roster[id]);
  targets.forEach((id, i) => {
    const x = (i % 3 - 1) * 106, y = 77 - Math.floor(i / 3) * 136;
    const box = tap(body, 'Choose' + id, x, y, 100, 127, () => {
      if (!p.confirm({ type: 'deploy', id, slot })) return;
      dismiss(); done();
    });
    p.art.pic(box, icon(id), 0, 15, 80, 80);
    label(box, 'Name', names[id], -39, 16, gold);
    label(box, 'Stats', pet ? '威力 ' + petValue(p.s, id) : '攻 ' + stats(p.s, id).atk + '  体 ' + stats(p.s, id).hp, -59, 13);
  });
  label(body, 'Hint', pet ? '选择已契约的通灵兽' : '选择已上阵忍者可交换槽位', -179, 15, jade);
}

/** @param p 关卡页。@param index 关卡编号。@returns 无，进入战斗前允许反复换位。 */
export function formation(p: Page, index: number): void {
  const { body, dismiss } = panel(p.root, 'Formation', stages[index].name, 508);
  const { boss } = stages[index];
  const info = bossTraits[boss];
  const reward = stageRewards(p.s, index);
  label(body, 'Boss', names[boss] + ' · ' + info.move + '    生命 ' + waveHealth(index, FINAL_WAVE), 166, 17, gold);
  textAt(body, 'Hint', info.hint, 0, 119, 15, undefined, 308);
  label(body, 'Team', '出战小队     战力 ' + power(p.s), 62, 18, jade);
  [...p.s.team, p.s.pet].forEach((id, slot) => {
    const item = tap(body, 'Slot' + slot, (slot - 1.5) * 82, -15, 80, 126,
      () => swap(p, slot, () => { dismiss(); formation(p, index); }));
    p.art.pic(item, icon(id), 0, 10, 74, 74);
    label(item, 'Slot', ['中路', '下路', '上路', '通灵'][slot], -37, 14, gold);
    label(item, 'Name', names[id], -56, 15);
  });
  label(body, 'Edit', '轻触头像调整阵容', -102, 15);
  label(body, 'Loot', '铜钱 ' + reward.gold + '    卷轴 ' + reward.scrolls + '    强化石 ' + reward.stones, -135, 16);
  label(body, 'First', reward.tickets ? '首次通关额外获得 6 张抽卡券' : '已领取首次通关奖励', -164, 15, gold);
  action(body, 'Start', '出战', 0, -211, 227, () => p.fight(index), true);
}

/** @param p 页面。@returns 无，六关入口与首通标志从本地进度派生。 */
export function journey(p: Page): void {
  const { root, art, top, bottom, s } = p;
  const gap = Math.min(103, (top - bottom - 204) / 6);
  label(root, 'Chapter', '忍道征途', top - 90, 23, gold);
  stages.forEach((stage, i) => {
    const open = unlocked(s, i);
    const y = top - 113 - gap * (i + 0.5);
    const row = tap(root, 'Stage' + i, 0, y, 344, gap - 5, () =>
      open ? formation(p, i) : p.toast('先通关上一关'));
    plate(row, 'Frame', 344, gap - 7, 0, i === s.cleared ? gold : ink, 12);
    art.pic(row, 'road.scene' + (i + 1), 0, 0, 334, gap - 14);
    plate(row, 'Shade', 334, gap - 14, 0, shade);
    textAt(row, 'Name', (i + 1) + '  ' + stage.name, -76, 0, 19);
    textAt(row, 'Status', i < s.cleared ? '已通关 ›' : open ? '挑战 ›' : '未解锁', 105, 0, 16, open ? gold : jade);
  });
}
