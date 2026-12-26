'use strict';
const assert = require('node:assert/strict');
const { check, player } = require('./player.cjs');

/**
 * @param page 已打开的发布版。@returns 无。在浏览器测试进程中固定战斗随机源，保持发布包无测试入口。
 */
async function seedRaid(page) {
  await page.evaluate(() => {
    const root = window.ccGame.find('Canvas').components.find(c => c.play?.session).play;
    let seed = 810;
    root.session.random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
    window.rootGame = root;
  });
}

/**
 * @param page 页面。@returns 当前波次。复用正式时钟和视图回调，跳过测试进程中相邻帧间的等待。
 */
async function fast(page) {
  return page.evaluate(() => {
    const live = window.rootGame.encounter;
    for (let i = 0; i < 100 && !live.dialog && !live.ended; i++) live.tick(1 / 15);
    const f = live.raid.fight;
    return [f.phase, f.wave, f.over, f.total];
  });
}

/**
 * @param browser 无头 Chrome。@param width 宽。@param height 高。
 * @param prepare 可选的资源路由，在第一次加载前安装。@returns 无。主页到五波首通再到重启。
 */
async function play(browser, width, height, prepare) {
  const { page, tap, drag, shot, wait, read, start, close } = await player(browser, width, height);
  if (prepare) await prepare(page);
  await start();
  await shot('home');
  await drag(15);
  await drag(95, true);
  assert.equal(await read(), null);
  await drag();
  await wait('Game/Result');
  await shot('result');
  assert.equal((await read()).tickets, 25);
  await tap('Game/Result/Border/Sheet/Done');
  await tap('Game/Cabinet/pool');
  await tap('Game/Odds/Border/Sheet/Log');
  await shot('odds');
  await tap('Game/History/Border/Sheet/Close');
  await tap('Game/Dock/Tab4');
  await shot('stages');
  await tap('Game/Stage0');
  await shot('formation');
  await tap('Game/Formation/Border/Sheet/Slot0');
  await tap('Game/Swap/Border/Sheet/Grid/List/Choose2');
  await tap('Game/Swap/Border/Sheet/Confirm');
  await seedRaid(page);
  await tap('Game/Formation/Border/Sheet/Start');
  await wait('Battle/Deck/Spin');
  await tap('Battle/Hud/Speed');
  await tap('Battle/Hud/Auto');
  await page.waitForTimeout(1100);
  await shot('battle');
  await tap('Battle/Hud/Pause');
  await tap('Battle/Pause/Border/Sheet/Info2');
  await shot('team');
  await tap('Battle/Pause/Border/Sheet/Resume');
  let drafts = 0, state;
  for (let i = 0; i < 145; i++) {
    state = await fast(page);
    if (state[0] === 'draft') {
      await wait('Battle/Draft/Pick0');
      await shot('draft' + state[1]);
      await tap('Battle/Draft/Pick0/Learn');
      drafts++;
    }
    if (state[2]) break;
  }
  console.log(width, height, '选卷', drafts, state);
  await shot('report');
  assert.equal(drafts, 4);
  assert.equal(state[2], '胜利');
  const won = await read();
  assert.deepEqual([won.tickets, won.scrolls, won.gold, won.stones, won.count, won.wins], [31, 15, 13400, 3, 1, 1]);
  await tap('Battle/Report/Return');
  await tap('Game/Dock/Tab2');
  await tap('Game/Cabinet/Rates/Rate2');
  await drag();
  await wait('Game/Result');
  const before = await read();
  assert.equal(before.tickets, 29);
  await start();
  assert.deepEqual(await read(), before);
  assert.equal(await page.evaluate(() => window.textAt('Game/Cabinet/Fare')), '×1');
  await close();
}

if (require.main === module) check(async b => {
  await play(b, 390, 844);
  await play(b, 360, 640);
}).catch(e => { console.error(e); process.exitCode = 1; });
module.exports = { seedRaid, fast, play };
