import { Color, Sprite } from 'cc';
import { plate } from '../arena/Controls';
import { dailyGrant, ready, tasks } from '../domain/Economy';
import { power } from '../domain/Growth';
import type { Page } from './Layout';
import { tap, textAt } from './Layout';
import { brown, crimson, dot, key, part, sheet, title } from './Skin';
import { history } from './Records';

/** @param p 主页。@returns 无。领取后按最新存档刷新五个进度条，不退出任务列表。 */
export function quests(p: Page): void {
  // 关闭时原页仍在，保留背包材料页、货架分页和滚动位置。余额已由 confirm 刷新。
  const { body, mask, cy } = sheet(p, p.root, 'Tasks', 'tasks');
  tasks.forEach(([, , get, max, count], i) => {
    const y = cy - 310 - i * 93;
    const progress = Math.min(max, get(p.s));
    const meter = plate(body, 'Track', 101, 18, y - 21, brown, 8);
    meter.setPosition(-30, y - 21);
    const width = 96 * progress / max;
    if (width > 0) plate(meter, 'Value', width, 14, 0, new Color(47,178,94), 5).setPosition((width-96)/2, 0);
    const value = textAt(meter, 'Progress', progress + '/' + max, 0, 0, 13, Color.WHITE);
    value.enableOutline = true; value.outlineColor = brown; value.outlineWidth = 1;
    const available = ready(p.s, i);
    const btn = key(p, body, 'Claim' + i, p.s.tasks.includes(i) ? '已领取' : available ? '领取' : '未完成',
      120, y, 72, 44, () => {
        if (!ready(p.s, i) || !p.confirm({ type:'task', id:i })) return;
        mask.active = false; mask.destroy(); quests(p); p.toast('获得抽卡券 ×' + count);
      }, 'mini.sun');
    if (!available) btn.node.parent!.children[0].getComponent(Sprite)!.grayscale = true;
  });
}

/** @param p 主页。@returns 无。先写入每日奖励，再按领取状态重绘按钮。 */
export function supplies(p: Page): void {
  const { body, dismiss, cy } = sheet(p, p.root, 'Supplies', 'daily');
  const done = p.s.daily === p.session.date();
  [dailyGrant[2],dailyGrant[1],dailyGrant[0]].forEach((n,i) =>
    textAt(body,'Reward' + i, '×' + n, (i-1)*108, cy - 670, 22, crimson));
  part(p, body, 'dailyKeys', 4, cy - 741);
  if (done) key(p,body,'Claimed','今日已领取',63,cy-741,201,62,() => {},'mid.sky');
  else tap(body,'Daily',63,cy-741,192,59,() => {
    if (p.s.daily === p.session.date() || !p.confirm({ type:'daily' })) return;
    dismiss(); supplies(p); p.toast('补给已领取');
  });
  if (tasks.some((_, i) => ready(p.s,i))) dot(p,body,-41,cy-717);
  tap(body,'Tasks',-95,cy-741,112,50,() => { dismiss(); quests(p); });
}

/** @param p 主页。@returns 无。等级和战力按当前出战阵容计算。 */
export function profile(p: Page): void {
  const { body, dismiss } = sheet(p, p.root, 'Player', 'player');
  ['等级','战力'].forEach((label,i) => {
    const row = plate(body,'Value' + i,143,39,24-50*i,new Color(235,211,174),18);
    row.setPosition(58,24-50*i);
    const badge = plate(row,'Badge',56,37,0,new Color(105,52,33),18);
    badge.setPosition(-43,0);
    title(badge,'Label',label,0,0,16,Color.WHITE);
    textAt(row,'Amount', (i ? power(p.s) : p.s.cleared + 1).toLocaleString('en-US'),27,0,18,brown);
  });
  tap(body,'History',-80,-94,157,53,() => { dismiss(); history(p); });
  tap(body,'Tasks',82,-94,157,53,() => { dismiss(); quests(p); });
}
