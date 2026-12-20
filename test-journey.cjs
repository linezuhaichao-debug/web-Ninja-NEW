'use strict';
// 根目录下执行 node test-journey.cjs [NinjaWars.html]。存档只写到独立的测试上下文。
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(require.resolve('playwright-core', { paths: [__dirname, '.test'] }));
const audit = require('./tools/ui-review/audit.cjs');

/**
 * @param {number} cleared 测试存档预期通过的关卡数。
 * @returns {void} 检查题签、挑战旗和通关印是否随进度同步，六关应在首屏内可见。
 */
function inspectRoads(cleared) {
  const list = document.querySelector('.roadList');
  const cards = [...list.querySelectorAll('.roadCard')];
  if (document.querySelector('.journey .menuTitle small').textContent !== '已通关' + cleared + '/' + stages.length ||
      cards.length !== stages.length || list.scrollHeight > list.clientHeight + 1)
    throw Error('选关进度或首屏布局异常');
  for (const [i, card] of cards.entries()) {
    const badge = card.querySelector(i < cleared ? '.roadClear' : i === cleared ? '.roadChallenge' : '.roadLock');
    const name = card.querySelector('.roadName');
    if (!badge || card.disabled !== (i > cleared) || card.matches('[aria-current="step"]') !== (i === cleared) ||
        name.textContent !== String(i + 1).padStart(2, '0') + stages[i].name)
      throw Error(stages[i].name + ' 关印或挑战状态错误');
    const bounds = card.getBoundingClientRect();
    const mark = badge.getBoundingClientRect();
    if (name.getBoundingClientRect().right > mark.left || mark.right > bounds.right || mark.bottom > bounds.bottom + 1)
      throw Error(stages[i].name + ' 关名与徽记重叠或越界');
  }
}

/**
 * @param {object} browser 临时 Chrome。@param {number} width CSS 宽度。@param {number} height CSS 高度。
 * @returns {Promise<void>} 验证选择与确认分离、存档恢复、关卡解锁和首通与复刷奖励。
 */
async function checkJourney(browser, width, height) {
  const page = await browser.newPage({
    viewport: { width, height }, hasTouch: true, isMobile: true, offline: true, reducedMotion: 'reduce',
  });
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('requestfailed', request => errors.push(request.url().slice(0, 120)));
  const button = action => page.locator('button[data-do="' + action + '"]').last();
  const tap = async (...actions) => {
    for (const action of actions) {
      await button(action).tap();
      await page.evaluate(audit, action);
    }
  };
  const party = () => page.evaluate(() => [...s.team, s.pet]);
  const url = pathToFileURL(path.resolve(process.argv[2] || 'index.html'));
  await page.goto(url.href);
  await page.evaluate(() => document.fonts.ready);
  await tap('wallet:0', 'nav:4');
  await page.evaluate(inspectRoads, 0);
  assert.equal(await page.locator('.roadCard:disabled').count(), 5);
  await tap('stage:0', 'scout');
  assert.equal(await page.locator('.partyLoot > div').count(), 4);
  assert.equal(await page.locator('.partyLoot .firstDrop').count(), 1);
  assert.deepEqual(await page.locator('.partyLoot > div > span:not(.itemFrame)').allTextContents(), ['铜钱', '卷轴', '强化石', '抽卡券']);
  assert.match(await page.locator('.scoutInfo').innerText(), /崩山锤/);
  await tap('swap:0');
  assert.equal(await button('replace:3').isDisabled(), true);
  await tap('replace:2');
  assert.deepEqual(await party(), [2, 0, 1, 8]);
  await page.keyboard.press('Escape');
  assert.deepEqual(await party(), [2, 0, 1, 8]);
  await tap('swap:0', 'replace:2', 'confirmTeam');
  assert.deepEqual(await party(), [0, 2, 1, 8]);
  await tap('swap:8');
  assert.equal(await button('replace:9').isDisabled(), true);
  await tap('close');
  await page.evaluate(() => {
    s.roster[4] = newHero();
    for (const i of ids[1]) s.pets[i] = { rank: 8, shards: 0 };
  });
  await tap('swap:2', 'replace:4', 'confirmTeam', 'swap:8', 'replace:7');
  assert.deepEqual(await party(), [0, 4, 1, 8]);
  await tap('confirmTeam');
  await page.reload();
  assert.deepEqual(await party(), [0, 4, 1, 7]);
  await tap('nav:4', 'stage:0', 'swap:7');
  assert.ok(await page.locator('.pickGrid').evaluate(el => el.scrollTop > 0));
  await tap('close');

  // 在关卡结束回调注入战报，实际开战、退场时序与重试另由 test-art.cjs 检查。
  const finish = (won) => page.evaluate(success => {
    const fight = startFight(s, stage);
    Object.assign(fight, { over: success ? '胜利' : '败北', wave: success ? 5 : 1 });
    endRaid(fight);
  }, won);
  await finish(true);
  assert.equal(await page.locator('.stageLoot > div').count(), 4);
  assert.doesNotMatch(await page.locator('.stageLoot').innerText(), /红玉/);
  assert.deepEqual(await page.evaluate(() => [s.tickets, s.scrolls, s.gold, s.rubies, s.cleared, s.stones]),
    [36, 15, 13400, 680, 1, 3]);
  await tap('nextRaid', 'scout');
  assert.match(await page.locator('.scoutInfo').innerText(), /月牙挑/);
  assert.ok(await page.locator('.scoutInfo').evaluate(el => el.scrollHeight <= el.clientHeight + 1));
  await tap('close');
  await page.evaluate(inspectRoads, 1);
  await tap('stage:0');
  assert.equal(await page.locator('.partyLoot > div').count(), 3);
  await finish(true);
  assert.equal(await page.locator('.stageLoot > div').count(), 3);
  assert.deepEqual(await page.evaluate(() => [s.tickets, s.gold, s.rubies, s.cleared, s.stones, s.scrolls]),
    [36, 14000, 680, 1, 6, 18]);
  assert.equal(await page.locator('.stageLoot .firstDrop').count(), 0);
  await tap('nextRaid');
  assert.equal(await page.evaluate(() => stage), 0);
  assert.deepEqual(await page.locator('.partyLoot > div > span:not(.itemFrame)').allTextContents(), ['铜钱', '卷轴', '强化石']);
  await tap('close', 'stage:1');
  await finish(false);
  assert.ok(await page.locator('.foesLeft').isVisible());
  await tap('nav:0');
  assert.equal(await page.evaluate(() => s.wins), 2);
  // 仅在本次临时页内补齐通关进度。最后一关可重玩，不能出现第七关的挑战旗。
  const total = await page.evaluate(() => {
    s.cleared = stages.length;
    navigate(4);
    return stages.length;
  });
  await page.evaluate(inspectRoads, total);
  await tap('stage:' + (total - 1));
  assert.equal(await page.evaluate(() => stage), total - 1);
  assert.deepEqual(errors, []);
  await page.close();
  console.log(width, height, '关卡、换位、替补、选兽、存档与战报验证通过');
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    for (const [w, h] of [[360, 640], [390, 844], [583, 924]]) await checkJourney(browser, w, h);
  } finally {
    await browser.close();
  }
})();
