import { Node } from 'cc';
import { action, gold, ink, jade, label, night, plate } from '../arena/Controls';
import { gear, names, quality } from '../domain/Catalog';
import { gearGroups, gearSlots, gearStarUp, gearUpgrade, gearValue, slotCandidates } from '../domain/Growth';
import { icon } from './Artwork';
import { panel, tap, textAt, tiers, wine } from './Layout';
import type { Page } from './Layout';

/** @param p 页面。@param parent 父节点。@param key 独立实例键。@param x 横坐标。@param y 纵坐标。@param open 点击回调。@returns 可点击的忍具图块。 */
function tile(p: Page, parent: Node, key: number, x: number, y: number, open: () => void): Node {
  const item = p.s.equips[key];
  const el = tap(parent, 'Gear' + key, x, y, 72, 83, open);
  plate(el, 'Tier', 65, 65, 6, tiers[quality[item.kind]!], 11);
  plate(el, 'Card', 60, 60, 6, night, 10);
  p.art.pic(el, icon(item.kind), 0, 9, 55, 55);
  plate(el, 'Bar', 69, 21, -27, ink, 6);
  label(el, 'Level', '★' + item.star + '  +' + item.lv, -27, 14, gold);
  if (item.owner !== null) {
    const tag = plate(el, 'Owner', 40, 20, 28, wine, 6);
    label(tag, 'Name', names[item.owner], 0, 13);
  }
  return el;
}

/** @param p 页面。@param root 父节点。@param key 实例编号。@param done 完成养成后刷新来源页。@returns 无。 */
function train(p: Page, root: Node, key: number, done: () => void): void {
  const { s } = p;
  const item = s.equips[key];
  const plus = gearUpgrade(s, key), star = gearStarUp(s, key);
  const { body, dismiss } = panel(root, 'Train', names[item.kind] + '  #' + key, 490);
  p.art.pic(body, icon(item.kind), 0, 107, 113, 113);
  const stat = gear[item.kind - 12][1] === '武器' ? '攻击' : '生命';
  label(body, 'Status', '★' + item.star + '    +' + item.lv + '    ' + stat + ' +' + gearValue(s, key) +
    '    ' + (item.owner == null ? '闲置' : names[item.owner]), 26, 18, gold);
  label(body, 'Funds', '铜钱 ' + s.gold + '     强化石 ' + s.stones, -11, 16, jade);
  label(body, 'Price', plus.full ? '强化已满级' : '强化消耗 ' + plus.gold + ' 铜钱、' + plus.cost + ' 强化石', -48, 16);
  label(body, 'Spare', star.full ? '已满星' : '可消耗闲置同名忍具 ' + star.have + ' 件', -83, 16);
  if (!star.full || !plus.full) label(body, 'Next', '提升一次后 ' + stat + ' +' + gearValue(s, key, 1), -120, 16);
  const buy = (material?: number) => {
    if (!p.confirm({ type: 'grow', id: key, star: material != null, material })) return;
    dismiss(); done();
    p.toast(material == null ? '强化成功' : '升星成功');
  };
  action(body, 'Upgrade', plus.full ? '强化已满' : '强化', -80, -184, 144, () =>
    plus.missing ? p.toast(plus.missing) : buy(), !plus.missing);
  action(body, 'Star', star.full ? '星级已满' : '升星', 80, -184, 144, () => {
    if (star.missing) { p.toast(star.missing); return; }
    const candidates = star.candidates!;
    const choose = (start: number) => {
      const picker = panel(body, 'Copies', '选择同名材料', 446);
      label(picker.body, 'Note', '只列闲置件，消耗后无法找回', 133, 15, gold);
      candidates.slice(start, start + 12).forEach((copy, i) =>
        tile(p, picker.body, copy, (i % 4 - 1.5) * 81, 67 - Math.floor(i / 4) * 86, () => {
          const spare = s.equips[copy];
          const ask = panel(picker.body, 'Confirm', '确认升星', 306);
          label(ask.body, 'Cost', '消耗 #' + copy + '   ★' + spare.star + '  +' + spare.lv, 48, 17, gold);
          label(ask.body, 'Target', names[item.kind] + '  #' + key + '  升至 ' + (item.star + 1) + ' 星', 3);
          action(ask.body, 'Accept', '确认消耗', 0, -79, 195, () => buy(copy), true);
        }));
      pager(picker.body, start, 12, candidates.length, -184, value => { picker.dismiss(); choose(value); });
    };
    choose(0);
  }, !star.missing);
}

/** @param root 货架。@param start 首个索引。@param size 每页数量。@param count 总件数。@param y 行高。@param turn 翻页。@returns 无。 */
function pager(root: Node, start: number, size: number, count: number, y: number, turn: (value: number) => void): void {
  label(root, 'Page', (1 + Math.floor(start / size)) + '/' + Math.max(1, Math.ceil(count / size)), y, 15);
  if (start > 0) action(root, 'Prev', '‹ 上页', -100, y, 100, () => turn(start - size));
  if (start + size < count) action(root, 'Next', '下页 ›', 100, y, 100, () => turn(start + size));
}

/** @param p 页面。@param parent 忍者详情。@param hero 忍者编号。@param slot 装备槽。@param refresh 更新人物属性。@param start 当前页。@returns 无。 */
export function equip(p: Page, parent: Node, hero: number, slot: number, refresh: () => void, start = 0): void {
  const { s } = p;
  const { body, dismiss, mask } = panel(parent, 'Equip', names[hero] + ' · ' + gearSlots[slot].type, 505, refresh);
  const { current, equipped, idle } = slotCandidates(s, hero, slot);
  const keys = equipped.concat(idle);
  const offset = Math.max(0, Math.min(start, Math.floor((keys.length - 1) / 4) * 4));
  const turn = (n: number) => {
    mask.destroy();
    equip(p, parent, hero, slot, refresh, n);
  };
  const apply = (item: number | null) => {
    if (p.confirm({ type: 'equip', hero, slot, item })) dismiss();
  };
  label(body, 'Summary', '当前' + gearSlots[slot].stat + ' +' + (current == null ? 0 : gearValue(s, current)), 166, 17, jade);
  keys.slice(offset, offset + 4).forEach((key, i) => {
    const item = s.equips[key];
    const y = 101 - i * 83;
    tile(p, body, key, -124, y, () => train(p, body, key, () => turn(offset)));
    textAt(body, 'Info' + key, names[item.kind] + '\n' + gearSlots[slot].stat + ' +' + gearValue(s, key), -21, y, 16);
    const transfer = item.owner != null && item.owner !== hero;
    const caption = key === current ? '卸下' : transfer ? '转移' : current == null ? '装配' : '替换';
    action(body, 'Wear' + key, caption, 110, y, 84, () => {
      if (!transfer) return apply(key === current ? null : key);
      const ask = panel(body, 'Transfer', '确认转移', 265);
      label(ask.body, 'Gear', names[item.kind] + '  #' + key, 36, 19, gold);
      label(ask.body, 'Owners', names[item.owner!] + '  →  ' + names[hero], -4);
      action(ask.body, 'Accept', '确认转移', 0, -76, 182, () => apply(key), true);
    }, true);
  });
  if (!keys.length) label(body, 'Empty', '暂无可用忍具', 0);
  pager(body, offset, 4, keys.length, -211, turn);
}

/** @param p 背包页。@returns 无。两层分别翻页，养成后保留所在页并修正末页越界。 */
export function inventory(p: Page): void {
  let shelf: Node | undefined;
  const starts = [0, 0];
  const draw = (materials: boolean) => {
    shelf?.destroy();
    const available = p.top - p.bottom - 211;
    const compact = available < 540;
    const center = p.top - 116 - available / 2;
    const layer = shelf = plate(p.root, 'Bag', 360, available, center, ink, 18);
    const top = available / 2;
    action(layer, 'Gear', '忍具', -84, top - 34, 160, () => draw(false), !materials);
    action(layer, 'Materials', '养成道具', 84, top - 34, 160, () => draw(true), materials);
    if (materials) {
      const quantities = [['修行卷轴', p.s.scrolls], ['强化石', p.s.stones],
        ...Object.entries({ ...p.s.roster, ...p.s.pets }).filter(([, v]) => v.shards)
          .map(([k, v]) => [names[+k] + '碎片', v.shards])];
      quantities.forEach(([name, count], i) => textAt(layer, 'Material' + i, name + ' ×' + count,
        i % 2 ? 85 : -85, top - 101 - Math.floor(i / 2) * 47, 15, i < 2 ? gold : jade));
      return;
    }
    const groups = gearGroups(p.s);
    [groups.equipped, groups.idle].forEach((list, row) => {
      const h = (available - 69) / 2;
      const size = compact ? 4 : 8;
      const start = starts[row] = Math.max(0, Math.min(starts[row], Math.floor((list.length - 1) / size) * size));
      const box = plate(layer, row ? 'Idle' : 'Worn', 350, h - 5, top - 67 - row * h - h / 2, night, 15);
      label(box, 'Name', (row ? '闲置' : '装备中') + ' · ' + list.length, h / 2 - 21, 16, gold);
      if (!list.length) label(box, 'Empty', '暂无忍具', 0, 16);
      list.slice(start, start + size).forEach((key, i) => tile(p, box, key, (i % 4 - 1.5) * 84,
        h / 2 - 73 - Math.floor(i / 4) * 84, () => train(p, layer, key, () => draw(false))));
      pager(box, start, size, list.length, 29 - h / 2, n => { starts[row] = n; draw(false); });
    });
  };
  draw(false);
}
