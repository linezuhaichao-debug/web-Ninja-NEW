import { action, gold, ink, jade, label, plate } from '../arena/Controls';
import { dailyGrant, ready, tasks } from '../domain/Economy';
import { power } from '../domain/Growth';
import type { Page } from './Layout';
import { panel, textAt } from './Layout';
import { history } from './Records';

/** @param p 当前页。@returns 无。累计任务仅在目标达到且尚未领取时允许提交。 */
export function quests(p: Page): void {
  const { body, dismiss } = panel(p.root, 'Tasks', '任务奖励', 495, () => p.navigate(p.tab));
  tasks.forEach(([name, desc, get, max, count], i) => {
    const y = 141 - i * 81;
    const row = plate(body, 'Quest' + i, 328, 75, y, ink, 12);
    textAt(row, 'Title', name + ' · 券 ×' + count, -53, 17, 16, gold);
    textAt(row, 'Goal', desc + '  ' + Math.min(max, get(p.s)) + '/' + max, -53, -14, 14);
    const available = ready(p.s, i);
    action(row, 'Claim', p.s.tasks.includes(i) ? '已领取' : available ? '领取' : '未完成', 107, 0, 87, () => {
      if (!ready(p.s, i) || !p.confirm({ type: 'task', id: i })) return;
      dismiss();
      p.toast('获得抽卡券 ×' + count);
    }, available);
  });
}

/** @param p 当前主页。@returns 无。补给每次点按都按本地当天重新判断。 */
export function supplies(p: Page): void {
  const { body, dismiss, mask } = panel(p.root, 'Supplies', '每日补给', 392, () => p.navigate(p.tab));
  dailyGrant.forEach((n, i) => {
    p.art.pic(body, 'money.' + ['coin', 'ruby', 'ticket'][i], (i - 1) * 100, 63, 54, 54);
    textAt(body, 'Reward' + i, '×' + n, (i - 1) * 100, 12, 17, gold);
  });
  const done = p.s.daily === p.session.date();
  action(body, 'Daily', done ? '今日已领取' : '领取补给', 0, -55, 230, () => {
    if (p.s.daily === p.session.date() || !p.confirm({ type: 'daily' })) return;
    dismiss(); p.toast('补给已到账');
  }, !done);
  action(body, 'Tasks', '任务奖励' + (tasks.some((_, i) => ready(p.s, i)) ? ' ！' : ''), 0, -124, 212, () => {
    mask.destroy(); quests(p);
  });
}

/** @param p 当前页面。@returns 无。玩家等级沿用最高通关数加一。 */
export function profile(p: Page): void {
  const { body, mask } = panel(p.root, 'Player', '个人资料', 398);
  p.art.pic(body, 'avatar', 0, 78, 79, 79);
  label(body, 'Rank', '影无月    等级 ' + (p.s.cleared + 1) + '    战力 ' + power(p.s), 6, 17, gold);
  label(body, 'Stats', '召集 ' + p.s.count + ' 盘     获胜 ' + p.s.wins + ' 次', -39, 16, jade);
  action(body, 'History', '转盘记录', -77, -119, 141, () => { mask.destroy(); history(p); });
  action(body, 'Tasks', '任务奖励', 77, -119, 141, () => { mask.destroy(); quests(p); }, true);
}
