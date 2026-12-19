'use strict';
// node test-forge.cjs [index.html|NinjaWars.html] [--preview]，所有存档都在独立离线上下文中。
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { chromium } = require(require.resolve('playwright-core', { paths: [__dirname, '.test'] }));
const audit = require('./tools/ui-review/audit.cjs');
const file = process.argv.slice(2).find(arg => !arg.startsWith('--')) || 'index.html';

/** @param {object} browser 测试浏览器。@param {string[]} images 实机截图。@returns {Promise<void>} 导出养成和掉落六屏对照。 */
async function preview(browser, images) {
  const sheet = await browser.newPage({ viewport: { width: 1096, height: 1288 }, deviceScaleFactor: 1.5 });
  await sheet.setContent('<style>body{margin:0;display:grid;gap:8px;grid-template-columns:repeat(3,360px);background:#101328}img{width:360px}</style>'
    + images.map(src => '<img src="data:image/png;base64,' + src + '">').join(''));
  await sheet.screenshot({ path: 'output/Moonrise-Forge.jpg', quality: 95 });
  await sheet.close();
}

/**
 * @param {object} browser 浏览器。@param {number} width 屏宽。@param {number} height 屏高。
 * @returns {Promise<void>} 从无星级字段的旧存档开始，依次验证通关、复刷、升星、强化和重新载入。
 */
async function check(browser, width, height) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 2,
    hasTouch: true, isMobile: true, offline: true, reducedMotion: 'reduce' });
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  const button = action => page.locator('button[data-do="' + action + '"]').last();
  const tap = async (...actions) => {
    for (const action of actions) await button(action).tap();
    await page.evaluate(audit, actions.at(-1));
  };
  const shots = {};
  const capture = async name => {
    if (width !== 360 || !process.argv.includes('--preview')) return;
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].map(el => el.decode()));
    });
    shots[name] = (await page.screenshot({ animations: 'disabled' })).toString('base64');
  };
  const state = () => page.evaluate(() => [s.equips[16].star, s.equips[16].lv, s.stones, s.gold, s.tickets, s.rubies]);
  await page.goto(pathToFileURL(file).href);
  await page.evaluate(() => {
    const id = addGear(s, 15);
    s.equips[id].lv = 2;
    setEquipment(s, 0, 0, id);
    for (let i = 0; i < 4; i++) addGear(s, 15);
    s.equips[20].lv = 3;
    setEquipment(s, 1, 0, addGear(s, 15));
    delete s.stones;
    for (const item of Object.values(s.equips)) delete item.star;
    save();
  });
  await page.reload();
  await tap('nav:3', 'select:16', 'upgrade:0');
  assert.match(await page.locator('#toast').innerText(), /强化石不足/);
  assert.deepEqual(await state(), [1, 2, 0, 12800, 30, 680]);
  await tap('close', 'bag:1');
  assert.equal(await page.locator('.supplyCell:has(.stoneSquare) .materialLabel b').textContent(), '×0');
  await tap('nav:4');
  // 通过真实结算入口发奖。关卡内的击杀和退场由 test-art.cjs 覆盖。
  for (const name of ['first', 'repeat']) {
    await tap('stage:0');
    await page.evaluate(() => {
      const f = startFight(s, stage);
      endRaid(Object.assign(f, { wave: FINAL_WAVE, over: '胜利', record: 36, total: 12800, spins: 8, awakenings: 2, scrolls: Array(4) }));
    });
    await capture(name);
    await tap('close');
  }
  assert.deepEqual(await state(), [1, 2, 6, 14000, 36, 680]);
  await tap('nav:3', 'select:16', 'forgeTab:1');
  for (const id of [17, 18]) await tap('upgrade:1', 'consume:' + id);
  await tap('close');
  await tap('select:16');
  assert.equal(await button('forgeTab:0').getAttribute('aria-pressed'), 'true');
  assert.equal(await page.locator('.forgeCosts .quantity').count(), 2);
  assert.equal(await button('upgrade:1').count(), 0);
  await capture('train');
  await tap('forgeTab:1');
  assert.equal(await page.locator('.forgeCosts .quantity').count(), 1);
  assert.match(await page.locator('.forgeCosts').innerText(), /闲置同名忍具/);
  assert.equal(await button('upgrade:0').count(), 0);
  await capture('rank');
  await tap('upgrade:1');
  await capture('confirm');
  assert.equal(await page.locator('.sacrifice').count(), 2);
  assert.equal(await button('material:19').getAttribute('aria-pressed'), 'true');
  await tap('material:20');
  assert.ok(await page.locator('.lossWarning').isVisible());
  await tap('close');
  assert.equal(await button('forgeTab:1').getAttribute('aria-pressed'), 'true');
  assert.deepEqual(await state(), [3, 2, 6, 14000, 36, 680]);
  for (const id of [19, 20]) await tap('upgrade:1', 'consume:' + id);
  assert.ok(await button('upgrade:1').isDisabled());
  assert.equal(await page.locator('.trainStat strong').count(), 0);
  await tap('forgeTab:0', 'upgrade:0');
  await page.reload();
  await tap('nav:3');
  await capture('bag');
  assert.deepEqual(await state(), [5, 3, 4, 13600, 36, 680]);
  assert.deepEqual(await page.evaluate(() => [s.equips[16].owner, s.equips[21].owner, gearValue(s, 16)]), [0, 1, 112]);
  assert.deepEqual(errors, []);
  await page.close();
  if (shots.bag) await preview(browser, [shots.train, shots.rank, shots.confirm, shots.bag, shots.first, shots.repeat]);
  console.log(width, height, '旧档鸣雷刀、首通复刷、同名消耗与满星强化通过');
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    for (const [w, h] of [[360, 640], [390, 844], [320, 568], [583, 924]]) await check(browser, w, h);
  } finally {
    await browser.close();
  }
})();
