import { Color, Sprite, UITransform } from 'cc';
import { node, plate } from '../arena/Controls';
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
  // 原版 --pitch 决定列表各行的间距，文字、图标和按钮保持按宽度缩放。
  const squeeze=body.parent!.scale.y;
  const pitch=((p.top-p.bottom)*.858-12.63*9.75)/1412;
  const top=cy-p.art.boxes.tasks[1];
  tasks.forEach(([, , get, max, count], i) => {
    const y=top-(10.15*9.75+(180+247*i)*pitch)/squeeze;
    const progress = Math.min(max, get(p.s));
    const meter=node(body,'Track',-30.5+Math.min(0,207*pitch-75.075)/2,y-21/squeeze);
    meter.setScale(1,1/squeeze,1);
    p.art.pic(meter,'bar.ally.track',0,0,101,18);
    const width = 101 * progress / max;
    if (width > 0) p.art.pic(meter,'bar.ally.hp',(width-101)/2,0,width,18);
    const value = textAt(meter, 'Progress', progress + '/' + max, 0, 0, 15.5, Color.WHITE);
    value.enableOutline = true; value.outlineColor = brown; value.outlineWidth = 1.5;
    const available = ready(p.s, i);
    const btn = key(p, body, 'Claim' + i, p.s.tasks.includes(i) ? '已领取' : available ? '领取' : '未完成',
      120.5, y, 69, 37, () => {
        if (!ready(p.s, i) || !p.confirm({ type:'task', id:i })) return;
        mask.active = false; mask.destroy(); quests(p); p.toast('获得抽卡券 ×' + count);
      }, available?'mini.sun':'mini.sky');
    // 原版底图按 contain 显示，整行右栏均可点按。
    btn.node.parent!.setScale(1,1/squeeze,1);
    btn.node.parent!.getComponent(UITransform)!.height=Math.max(44,228*pitch-6);
    btn.fontSize=available?18:17;
    if (!available) { btn.enableOutline=true; btn.outlineWidth=1; btn.outlineColor=brown; }
    if (!available) btn.node.parent!.children[0].getComponent(Sprite)!.grayscale = true;
  });
}

/** @param p 主页。@returns 无。先写入每日奖励，再按领取状态重绘按钮。 */
export function supplies(p: Page): void {
  const { body, dismiss, cy } = sheet(p, p.root, 'Supplies', 'daily');
  const done = p.s.daily === p.session.date();
  const squeeze=body.parent!.scale.y;
  const pitch=((p.top-p.bottom)*.858-12.63*9.75)/1412;
  const top=cy-p.art.boxes.daily[1];
  const rewardY=top-(10.15*9.75+1137*pitch)/squeeze;
  const keysY=top-(10.15*9.75+1324*pitch)/squeeze;
  [dailyGrant[2],dailyGrant[1],dailyGrant[0]].forEach((n,i) =>
    textAt(body,'Reward' + i, '×' + n, (i-1)*108, rewardY,23,crimson).node.setScale(1,1/squeeze,1));
  part(p, body, 'dailyKeys', 4, keysY).node.setScale(1,1/squeeze,1);
  if (done) {
    const claimed=key(p,body,'Claimed','今日已领取',63,keysY,193,59,() => {},'art.sun');
    claimed.node.parent!.setScale(1,1/squeeze,1);
    claimed.node.parent!.children[0].getComponent(Sprite)!.grayscale=true;
  }
  else tap(body,'Daily',63,keysY,192,59/squeeze,() => {
    if (p.s.daily === p.session.date() || !p.confirm({ type:'daily' })) return;
    dismiss(); supplies(p); p.toast('补给已领取');
  });
  if (tasks.some((_, i) => ready(p.s,i))) dot(p,body,-41,keysY+24/squeeze);
  tap(body,'Tasks',-95,keysY,112,50/squeeze,() => { dismiss(); quests(p); });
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
