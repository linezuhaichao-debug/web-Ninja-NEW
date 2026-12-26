'use strict';
const assert = require('node:assert/strict');
const { check, player } = require('./player.cjs');

/** @param browser Chromium。@param width 视口宽。@param height 视口高。
 * @returns 无。用正式首页的真实热区走完领取、兑换、保存、重新启动与重复领取保护。
 */
async function exercise(browser,width,height) {
  const { tap, page, wait, start, read, close } = await player(browser,width,height);
  const wallet='Game/WalletDialog/Border/Sheet/';
  const supplies='Game/Supplies/Border/Sheet/';
  await start();
  await tap('Game/Header/ruby');
  await wait(wallet+'Daily');
  assert.equal(await page.evaluate(key=>window.find(key)?.activeInHierarchy,wallet+'Watch'),false);
  await tap(wallet+'Daily');
  await tap(supplies+'Daily');
  const first=await read();
  assert.deepEqual([first.gold,first.rubies,first.tickets],[14800,780,35]);
  await wait(supplies+'Claimed');
  await tap(supplies+'Close');
  await tap('Game/Cabinet/daily');
  await tap(supplies+'Claimed');
  assert.deepEqual(await read(),first);
  await tap(supplies+'Close');
  await tap('Game/Header/ticket');
  await tap(wallet+'Plus');
  await tap(wallet+'Exchange');
  const after=await read();
  assert.deepEqual([after.gold,after.rubies,after.tickets],[14800,580,37]);
  assert.equal(await page.evaluate(path=>window.textAt(path+'Balance'),wallet),'37');
  assert.equal(await page.evaluate(path=>window.textAt(path+'Exchange/Title'),wallet),'兑换 1 张');
  await tap(wallet+'Close');
  await start();
  assert.deepEqual(await read(),after);
  await tap('Game/Header/coin');
  await tap(wallet+'Go');
  await wait('Game/Stage0');
  await close();
  console.log(width,'钱包、每日补给、禁止重复领取、双券兑换、持久化与关卡跳转通过');
}
check(async browser=>{
  await exercise(browser,390,844);
  await exercise(browser,360,640);
}).catch(error=>{console.error(error);process.exitCode=1;});
