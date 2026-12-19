'use strict';
// node test-currency.cjs [index.html|NinjaWars.html]，按图鉴色板对照所有货币展示位置。
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { chromium } = require(require.resolve('playwright-core', { paths: [__dirname, '.test'] }));

/**
 * 使用游戏真实入口和独立的预期品质，检查各界面图标、包角、色值及尺寸。
 * @returns {void} 错误带上界面选择器和货币名，便于定位。
 */
function checkCurrencies() {
  const expected = { gold: [0, 'money.coin'], rubies: [4, 'money.ruby'], tickets: [4, 'money.ticket'] };
  const order = Object.keys(expected);
  pool();
  const palette = [...document.querySelectorAll('.rarityList span')].map(el => getComputedStyle(el).getPropertyValue('--tier'));
  /** @param {string} selector 界面容器。@param {string[]} keys 按显示顺序列出无框货币。@returns {void} */
  const raw = (selector, keys) => {
    const images = [...document.querySelectorAll(selector + ' .currencyArt')];
    if (!document.querySelector(selector) || document.querySelector(selector + ' .moneySquare') || images.length !== keys.length)
      throw Error(selector + ' 应使用无框货币图标');
    images.forEach((image, i) => {
      if (image.closest('.itemFrame') || image.getAttribute('src') !== uiSource(expected[keys[i]][1]) || image.clientWidth < 14)
        throw Error(selector + ' ' + keys[i] + ' 无框图标错误或过小');
    });
  };
  /** @param {string} selector 界面容器。@param {string[]} keys 按显示顺序列出有框货币。@returns {void} */
  const inspect = (selector, keys) => {
    const frames = [...document.querySelectorAll(selector + ' .moneySquare')];
    if (frames.length !== keys.length) throw Error(selector + ' 货币图标数量错误');
    frames.forEach((frame, i) => {
      const key = keys[i];
      const [tier, asset] = expected[key];
      const rect = frame.getBoundingClientRect();
      if (frame.dataset.currency !== key || Number(frame.dataset.tier) !== tier ||
          getComputedStyle(frame).getPropertyValue('--tier') !== palette[tier] ||
          !!frame.querySelector('use[href="#sunGlints"]') !== (tier === 4) ||
          !frame.querySelector('use[href="#itemRim"]') || frame.querySelector('.starBar') ||
          frame.querySelector('img').getAttribute('src') !== uiSource(asset))
        throw Error(selector + ' ' + key + ' 图标或品质框错误');
      if (rect.width < 18 || Math.abs(rect.height - rect.width) > 1)
        throw Error(selector + ' ' + key + ' 图标过小或变形 ' + rect.width + ' × ' + rect.height);
    });
  };
  raw('.spinExample', ['tickets']);
  closeModal();
  raw('.cost', ['tickets']);
  raw('.resources', order);
  for (const [i, key] of order.entries()) {
    wallet(i);
    raw('.holding', []);
    if (document.querySelector('.treasure').getAttribute('src') !== uiSource(['scene.pile', 'art.ruby', 'art.voucher'][i]))
      throw Error(key + ' 钱包主图错误');
    closeModal();
  }
  daily();
  raw('.grantList', ['tickets', 'rubies', 'gold']);
  taskList();
  raw('.questList', tasks.map(() => 'tickets'));
  navigate(3);
  bag = 1;
  render();
  raw('.resources', order);
  // 背包只通过顶栏打开钱包，材料列表里不重复显示任何货币。
  raw('.materialsBook', []);
  if (document.querySelectorAll('[data-do^="wallet:"]').length !== order.length)
    throw Error('背包内有重复的钱包入口');
  for (const [i, key] of order.entries()) {
    const button = document.querySelector('.resources [data-do="wallet:' + i + '"]');
    if (button.querySelector('.balance').textContent !== resourceAmount(s[key]))
      throw Error(key + ' 背包顶栏余额错误');
    button.click();
    raw('.holding', []);
    if (document.querySelector('.holding b').textContent !== fmt(s[key]))
      throw Error(key + ' 详情余额错误');
    closeModal();
  }
  bag = 0;
  render();
  showGear(12);
  inspect('.forgeCosts', ['gold']);
  showGear(12, true);
  inspect('.forgeCosts', []);
  for (const [tab, id, sections] of [[0, 0, [1, 2]], [1, 8, [2]]]) {
    navigate(tab);
    selected = id;
    for (const section of sections) {
      profileTab = section;
      showDetail();
      inspect('.materialCosts', ['gold']);
      closeModal();
    }
  }
  navigate(4);
  for (const keys of [['gold', 'tickets'], ['gold']]) {
    showFormation(0);
    inspect('.partyLoot', keys);
    endRaid(Object.assign(startFight(s, 0), { over: '胜利', wave: 5 }));
    inspect('.stageLoot', keys);
    closeModal();
  }
  if (s.rubies !== initial().rubies) throw Error('首通或复刷多发红玉');
}

/**
 * @param {import('playwright-core').Page} page 临时游戏页。
 * @returns {Promise<void>} 核对手输、步进、最大兑换和持久化，验证余额不足时不会扣款。
 */
async function checkExchange(page) {
  await page.evaluate(() => {
    s = initial();
    s.rubies = 2780;
    save();
    navigate(2);
  });
  const action = id => page.locator('button[data-do="' + id + '"]');
  const input = page.getByLabel('兑换张数');
  const total = page.locator('.ticketTotal');
  const balance = () => page.evaluate(() => [s.rubies, s.tickets]);
  await action('wallet:2').tap();
  assert.equal(await input.inputValue(), '1');
  assert.equal(await action('ticketStep:-1').isDisabled(), true);
  await action('ticketStep:1').tap();
  assert.equal(await total.textContent(), '200');
  await action('ticketStep:-1').tap();
  assert.equal(await input.inputValue(), '1');
  for (const invalid of ['', '0', '-1', '1.5', '1e1', '28']) {
    await input.fill(invalid);
    assert.equal(await action('buy').isDisabled(), true);
    assert.equal(await page.evaluate(() => exchangeTickets(s, ticketCount())), false);
  }
  await input.fill('12');
  assert.equal(await total.textContent(), '1,200');
  assert.deepEqual(await balance(), [2780, 30]);
  await action('buy').tap();
  assert.deepEqual(await balance(), [1580, 42]);
  await action('ticketMax').tap();
  assert.equal(await input.inputValue(), '15');
  assert.equal(await action('ticketStep:1').isDisabled(), true);
  assert.equal(await total.textContent(), '1,500');
  await action('buy').tap();
  assert.equal(await action('buy').isDisabled(), true);
  assert.equal(await input.isDisabled(), true);
  assert.deepEqual(await balance(), [80, 57]);
  await page.reload();
  assert.deepEqual(await balance(), [80, 57]);
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    for (const [width, height] of [[320, 568], [360, 640], [390, 844], [583, 924]]) {
      const page = await browser.newPage({ viewport: { width, height }, isMobile: true, hasTouch: true, offline: true });
      const errors = [];
      page.on('pageerror', err => errors.push(err.message));
      page.on('requestfailed', req => errors.push(req.url().slice(0, 80)));
      await page.goto(pathToFileURL(process.argv[2] || 'index.html').href);
      await page.evaluate(() => document.fonts.ready);
      await page.evaluate(checkCurrencies);
      await checkExchange(page);
      assert.deepEqual(errors, []);
      await page.close();
      console.log(width, height, '货币显示、背包详情、批量换券与余额持久化通过');
    }
  } finally {
    await browser.close();
  }
})();
