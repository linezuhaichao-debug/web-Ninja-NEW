'use strict';
const { check, player } = require('./player.cjs');
const { ts } = require('./domain.cjs');
const visit = require('../../tools/ui-review/scenes.cjs');
const { ids, history } = require('../../tools/ui-review/manual.cjs');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

/**
 * @param id 原 Web 对照屏编号。@returns 复用 Web 测试场景构造的临时存档，只替换展示层函数。
 * 手册中的示意历史不是合法玩家档，因此只供截图，不提交给存储服务。
 */
function snapshot(id) {
  const context = { ...ts, s: null, modal: '', multiple: 5, profileTab: 0, bag: 0, selected: 0,
    $: () => ({ replaceChildren() {}, classList: { remove() {} } }), reviewSpins: history };
  for (const k of 'navigate render showGear chooseMaterial toast showDetail toggleFigure openSlot confirmTransfer endRaid showFormation swap historyList showResult wallet pool daily taskList playerInfo settings'.split(' ')) {
    context[k] = () => {};
  }
  if (/^(08|09|10)/.test(id)) return { progress: { ...ts.initial(), sound: false }, multiple: 5 };
  vm.runInNewContext('(' + visit.toString() + ')("' + id + '")', context);
  return { progress: context.s, multiple: context.multiple };
}

/** @param ui 临时页面。@param id 对照屏。@returns 无。沿用原测试中的波次、队伍、选卷和战报条件。 */
async function battle(ui, id) {
  const { page, wait } = ui;
  const wave = id === '08C' ? 2 : id === '10C' ? 4 : /^(09|11|08R)/.test(id) ? 5 : 1;
  const f = ts.startFight(ts.initial(), 0, () => 0.75);
  if (wave > 1) {
    f.enemies = []; f.incoming = []; f.wave = wave - 1;
    ts.sendReinforcements(f);
  }
  // 原版在 battleUI 创建前就接管帧回调。同一调用里先冻结自动时钟，防止加载完成到
  // 等待按钮返回之间我方已跑过几帧。直接调用 hide 会额外打开暂停面板，改变对照状态。
  await page.evaluate(() => {
    window.appReview.hidden = true;
    window.appReview.page.fight(0);
  });
  await wait('Battle/Deck/Spin');
  // 波次和增援时刻必须一起传递，否则第二波会沿用第一波的空计时器，浮字和站位也随之改变。
  await page.evaluate(({ id, enemies, incoming, wave, nextSpawn, waveStart, waveAwoke }) => {
    const game = window.appReview;
    const view = game.encounter, raid = view.raid, f = raid.fight;
    if (f.time !== 0 || f.activeTime !== 0) throw Error(id + ' 手动推进前已经走过战斗帧');
    Object.assign(f, { enemies, incoming, wave, nextSpawn, waveStart, waveAwoke, time: 0, activeTime: 0, scrolls: ['fire', 'guard', 'fortune', 'sun'].slice(0, wave - 1),
      chances: id === '08C' || id === '08R' ? 2 : 1, chakra: 64, misses: 2, rng: () => 0.75 });
    for (let i = 0; i < 33; i++) view.tick(1 / 60);
    if (id === '08C' || id === '08R') {
      const rolls = id === '08R' ? [0.5, 0.5, 0.5] : [0.7, 0.3, 0.5];
      f.rng = () => rolls.shift() ?? 0.75;
      raid.spin();
      for (let i = 0; i < 350 && !(id === '08R' ? f.banner?.elapsed > 0.68 : f.spin?.slot === 1); i++) view.tick(1 / 60);
      if (id === '08C') {
        f.combo = 8; f.lastHit = f.time;
        f.enemies[0].action = { target: f.units[1], basic: 'close', start: f.time - 0.26, hit: f.time + 0.08, end: f.time + 0.39 };
        view.tick(1 / 60);
      }
    }
    if (/^09/.test(id) || id === '10R') view.inspect(id === '09L' ? 0 : id === '09C' ? 3 : 1);
    if (id === '10L' || id === '10C') {
      f.wave = wave; f.phase = 'draft'; f.options = id === '10C' ? ['sun', 'moon', 'star'] : ['fire', 'bolt', 'guard'];
      f.enemies = []; f.incoming = []; view.tick(0);
    }
    if (/^11/.test(id)) {
      const won = id === '11L';
      if (!won) f.enemies[0].hp = Math.round(f.enemies[0].max * .12);
      Object.assign(f, { phase: 'end', over: won ? '胜利' : '败北', record: won ? 36 : 18, total: won ? 12800 : 9200,
        spins: won ? 8 : 6, awakenings: won ? 2 : 1 });
      view.tick(0);
    }
  }, { id, enemies: f.enemies, incoming: f.incoming, wave,
    nextSpawn: f.nextSpawn, waveStart: f.waveStart, waveAwoke: f.waveAwoke });
}

/** @param ui 浏览器辅助方法。@param id 对照编号。@returns 无。使用实际按钮路径进入各页。 */
async function visitPage(ui, id) {
  const { page, tap, wait, drag } = ui;
  const tab = /^(02L|03|05|16C|17C)/.test(id) ? 0 : /^(02C|04|16R)/.test(id) ? 1 :
    /^(02R|06|17R)/.test(id) ? 3 : /^(07|08|09|10|11|16L)/.test(id) ? 4 : 2;
  await page.evaluate(({ snap, tab }) => {
    const app = window.appReview = window.ccGame.find('Canvas').components.find(c => c.play?.session).play;
    const original = app.session.read.bind(app.session);
    app.session.read = () => ({ ...original(), progress: snap.progress });
    app.multiple = snap.multiple;
    app.navigate(tab);
  }, { snap: snapshot(id), tab });
  const modal = (id, key) => 'Game/' + id + '/Border/Sheet/' + key;
  if (/^(03|04|05|16C|16R|17C)/.test(id)) {
    const who = tab === 0 ? 0 : id === '04R' ? 7 : 8;
    await tap('Game/Character' + who);
    await page.waitForFunction(() => !!window.find('Game/Profile/Portrait/Rig')?.getComponent(window.ccGame.sp.Skeleton)?.skeletonData);
    const base = 'Game/Profile/Controls/Info/' + (tab ? 'PetSheet/' : '');
    if (id === '03C' || id === '04C') await tap(base + 'Tab1');
    if (id === '03R') await tap(base + 'Tab2');
    if (/^05/.test(id) || id === '17C') await tap(base + 'Tab3');
    if (id === '05C' || id === '05R' || id === '17C') await tap(base + 'Slot' + Number(id === '17C'));
    if (id === '05R') await tap(modal('Profile/Equip','Items/List/Row14/Wear14'));
    if (id === '16C' || id === '16R') await tap('Game/Profile/Zoom');
  } else if (id === '06L') await tap('Game/Bag/Materials');
  else if (/^06/.test(id) || id === '17R') {
    await tap('Game/Bag/' + (id === '17R' ? 'Idle/Gear15' : 'Worn/Gear12'));
    if (id === '17R') await page.evaluate(() => window.appReview.page.toast('强化成功 +12'));
    if (id === '06R') {
      await tap(modal('Bag/Train','Star'));
      await tap(modal('Bag/Train','Upgrade'));
    }
  } else if (['07C', '07R', '16L'].includes(id)) {
    await tap('Game/Stage0');
    if (id !== '07C') await tap(modal('Formation', id === '16L' ? 'Slot3' : 'Slot1'));
  } else if (/^(08|09|10|11)/.test(id)) await battle(ui, id);
  else if (id === '12C' || id === '12L') {
    // HTML 样例直接显示本盘结果。从历史查看同一盘时底部应是“返回记录”，由操作测试单独覆盖。
    await page.evaluate(async()=>{
      const p=window.appReview.page;
      const {showDraw}=await window.System.import('chunks:///_virtual/Records.ts');
      showDraw(p,p.s.history[0]);
    });
    await wait('Game/Result');
  } else if (id === '12R' || id === '13L') {
    await tap('Game/Cabinet/pool');
    if (id !== '13L') await tap(modal('Odds','Log'));
  } else if (id === '13C' || id === '13R') {
    await tap('Game/Cabinet/daily');
    if (id === '13R') await tap(modal('Supplies', 'Tasks'));
  } else if (id === '14C' || id === '14R') await tap('Game/Header/' + (id === '14C' ? 'Profile' : 'Settings'));
  else if (id === '14L') await page.evaluate(() => {
    window.appReview.page.root.active = false;
    window.find('Opening').active = true;
    const boot = window.ccGame.find('Canvas').components.find(c => c.play?.session);
    boot.screen.show('正在载入 99%', .99);
  });
  else if (/^15/.test(id)) await tap('Game/Header/' + ['coin', 'ruby', 'ticket']['LCR'.indexOf(id.at(-1))]);
  else if (id === '17L') { await drag(); await wait('Toast'); }
}

/** @param browser 独立 Chrome。@param width 视口宽。@param height 视口高。@returns 无，输出两档尺寸的真实截图。 */
async function capture(browser, width, height) {
  const folder = path.resolve('docs/cocos-wechat/preview', String(width));
  const raw = path.resolve('cocos/local/actual', String(width));
  fs.mkdirSync(raw, { recursive: true });
  fs.mkdirSync(folder, { recursive: true });
  for (const id of ids) {
    const ui = await player(browser, width, height);
    await ui.page.emulateMedia({ reducedMotion: 'reduce' });
    await ui.start();
    try {
      await visitPage(ui, id);
      await ui.page.waitForTimeout(210);
      if (id==='14L') await ui.page.waitForFunction(() => window.find('Opening')?.activeInHierarchy &&
        !window.appReview.page.root.active && window.textAt('Opening/Status')==='正在载入 99%');
      // 保留同时刻的无损原始帧。仅预览图使用有损压缩。
      const png = await ui.page.screenshot({ path:path.join(raw, id + '.png') });
      execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', '-', '-c:v', 'libwebp', '-quality', '86',
        path.join(folder, id + '.webp')], { input: png, windowsHide: true });
      await ui.close();
      if (process.env.VERBOSE) console.log(width,id);
    } catch (err) { console.error(width, id); throw err; }
  }
  console.log(width, height, ids.length, '张对照截图通过');
}
module.exports = { visitPage };
if (require.main === module) check(async browser => {
  for (const w of (process.env.REVIEW_WIDTH ? [+process.env.REVIEW_WIDTH] : [390, 360])) await capture(browser, w, w === 390 ? 844 : 640);
}).catch(e => { console.error(e); process.exitCode = 1; });
