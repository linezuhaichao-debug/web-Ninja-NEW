import { action, gold, ink, jade, label, plate } from '../arena/Controls';
import { ids, names, quality, qualityNames, qualityOdds, symbolOdds } from '../domain/Catalog';
import type { DrawResult, PickResult } from '../domain/Progress';
import { wheelOdds } from '../domain/Summon';
import type { Page } from './Layout';
import { panel, tap, textAt, tiers } from './Layout';
import { icon, symbolKeys } from './Artwork';

/** @param p 当前主页。@param r 已入账记录。@param offset 奖励页。@returns 无，查看不重复发奖。 */
export function showDraw(p: Page, r: DrawResult, offset = 0): void {
  const picks: { line: number; item: PickResult }[] = [];
  for (const { line, picks: row } of r.rewards) for (const item of row) picks.push({ line, item });
  const { body, dismiss } = panel(p.root, 'Result', picks.length ? '召集成功' : '本盘未连线', 466);
  label(body, 'Info', '第 ' + r.num + ' 盘   ×' + r.multiple + '   命中 ' + r.rewards.length + ' 线   获得 ' + picks.length + ' 件', 145, 16);
  r.board.forEach((v, i) => p.art.pic(body, symbolKeys[v], (i % 3 - 1) * 30, 106 - Math.floor(i / 3) * 30, 29, 29));
  if (!picks.length) label(body, 'Empty', '本次消耗 ' + r.multiple + ' 张券', -59, 18, gold);
  picks.slice(offset, offset + 10).forEach(({ line, item }, i) => {
    const x = (i % 5 - 2) * 65, y = -7 - Math.floor(i / 5) * 88;
    const tile = plate(body, 'Pick' + i, 59, 56, y, tiers[quality[item.id]!], 9);
    tile.setPosition(x, y);
    p.art.pic(tile, icon(item.id), 0, 0, 52, 52);
    const detail = 'copy' in item ? '#' + item.copy : item.first ? '新' : '碎片';
    textAt(body, 'Name' + i, names[item.id].slice(0, 4), x, y - 39, 13);
    tap(body, 'Inspect' + i, x, y, 60, 57, () => p.toast('第 ' + (line + 1) + ' 线 · ' + names[item.id] + ' ' + detail));
  });
  const turn = (i: number) => { dismiss(); showDraw(p, r, i); };
  if (offset) action(body, 'Prev', '上一页', -113, -193, 92, () => turn(offset - 10));
  if (offset + 10 < picks.length) action(body, 'Next', '下一页', 113, -193, 92, () => turn(offset + 10));
  action(body, 'Done', '确定', 0, -193, 112, dismiss, true);
}

/** @param p 当前主页。@returns 无，概率与奖池直接复用抽取配置。 */
function odds(p: Page): void {
  const { body } = panel(p.root, 'Odds', '概率说明', 492);
  const { hit, perLine } = wheelOdds();
  label(body, 'Hit', '至少命中一线  ' + (100 * hit).toFixed(4) + '%', 153, 20, gold);
  label(body, 'Symbols', '忍者 / 兽 / 忍具 / 万能星', 113);
  label(body, 'Weights', symbolOdds.join('%   /   ') + '%', 85, 16, jade);
  label(body, 'Tiers', qualityNames.map((name, i) => name + qualityOdds[i] + '%').join('   '), 42, 16);
  textAt(body, 'Rules', '九格独立抽取，横竖斜八线分别判定。万能星可替代任意图案，全星线随机选择一类。每条命中线按倍率抽取，同品质内等概率。未连线仍扣券。', 0, -38, 16, undefined, 305);
  textAt(body, 'Category', ids.map((pool, i) => ['忍者', '通灵兽', '忍具'][i] + ' ' + pool.length + ' 种 · 单线命中 ' +
    (100 * perLine[i]).toFixed(4) + '%').join('\n'), 0, -157, 15, jade);
}

/** @param p 当前主页。@param offset 历史页起点。@returns 无，按最新优先展示最多 60 盘。 */
export function history(p: Page, offset = 0): void {
  const { body, dismiss } = panel(p.root, 'History', '转盘记录', 500);
  action(body, 'Odds', '概率说明', 0, 152, 180, () => odds(p), true);
  if (!p.s.history.length) label(body, 'Empty', '还没有召集记录', 0);
  p.s.history.slice(offset, offset + 5).forEach((r, i) => {
    const item = plate(body, 'Draw' + i, 316, 51, 91 - 57 * i, ink, 9);
    label(item, 'Text', '第 ' + r.num + ' 盘     ×' + r.multiple + '      ' + r.rewards.length + ' 线    查看 ›', 0, 16);
    tap(item, 'Details', 0, 0, 310, 50, () => showDraw(p, r));
  });
  const turn = (i: number) => { dismiss(); history(p, i); };
  if (offset) action(body, 'Prev', '上一页', -100, -201, 119, () => turn(offset - 5));
  if (offset + 5 < p.s.history.length) action(body, 'Next', '下一页', 100, -201, 119, () => turn(offset + 5));
}
