'use strict';
// 用一次性浏览器上下文跑真实按钮，所有夹具只存在于该上下文。可传 NinjaWars.html 验证离线包。
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(
  require.resolve('playwright-core', { paths: [__dirname, path.join(__dirname, '.test')] }),
);
const file = process.argv[2] || 'index.html';

/** @param {import('playwright-core').Page} page 当前测试页。
 * @param {string} step 最近的操作。@returns {Promise<void>} 检查当前层、滚动区和热区。 */
async function inspectUI(page, step) {
  await page.evaluate(() =>
    Promise.all((document.querySelector('.profile')?.getAnimations() ?? []).map((a) => a.finished)),
  );
  const errors = await page.evaluate(() => {
    const root =
      document.querySelector('.sheet') ||
      document.querySelector('.profile') ||
      document.querySelector('#app');
    const issues = [];
    for (const el of root.querySelectorAll(
      'button,.scrollPaper,.sheetInside,.abilityInfo,.infoPaper,.quest,.cardLine,.materialCosts > div,p',
    )) {
      const { width, height, left, right, top, bottom } = el.getBoundingClientRect();
      if (!width || !height) continue;
      if (el.matches('button') && (width < 43.99 || height < 43.99 || left < -1 || right > innerWidth + 1))
        issues.push([el.dataset.do || el.className, width, height, left]);
      if (
        el.matches(
          '.scrollPaper,.sheetInside,.abilityInfo,.infoPaper,.quest,.cardLine,.materialCosts > div,p',
        ) &&
        el.scrollWidth > el.clientWidth + 1
      )
        issues.push([el.className, 'horizontal', el.scrollWidth, el.clientWidth]);
      if (el.matches('.sheetInside,.infoPaper') && el.scrollHeight > el.clientHeight + 1)
        issues.push([el.className, 'vertical', el.scrollHeight, el.clientHeight]);
      if (el.matches('p') && parseFloat(getComputedStyle(el).fontSize) < 14)
        issues.push(['text', el.textContent]);
      if (el.matches('button') && !el.closest('.scrollPaper') && (top < -1 || bottom > innerHeight + 1))
        issues.push([el.dataset.do, top, bottom]);
    }
    return issues;
  });
  assert.deepEqual(errors, [], step);
}

/** @param {import('playwright-core').Browser} browser 临时浏览器。@param {number} width CSS 宽。
 * @param {number} height CSS 高。@returns {Promise<void>} 校验操作、存档和实际渲染。 */
async function checkUI(browser, width, height) {
  const page = await browser.newPage({
    viewport: { width, height },
    offline: true,
    hasTouch: true,
    isMobile: true,
    reducedMotion: width === 360 ? 'reduce' : 'no-preference',
  });
  const errors = [];
  page.setDefaultTimeout(4500);
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('requestfailed', (r) => errors.push(r.url().slice(0, 120)));
  if (file.endsWith('NinjaWars.html'))
    page.on('request', (r) => {
      if (!r.isNavigationRequest() && !/^(blob|data):/.test(r.url())) errors.push(r.url().slice(0, 120));
    });
  await page.goto(pathToFileURL(path.resolve(__dirname, file)).href);
  await page.evaluate(() => document.fonts.ready);
  if (width === 360) await page.addStyleTag({ content: '#app{filter:grayscale(1)}' });
  const button = (a) => page.locator('button[data-do="' + a + '"]').last();
  const tap = async (...actions) => {
    for (const name of actions) {
      await button(name).tap();
      await inspectUI(page, name);
    }
  };
  const data = () => page.evaluate(() => JSON.parse(localStorage.getItem('ninjaWars.v2')));
  await inspectUI(page, 'home');
  // 用同一笔余额核对顶栏缩写和资源窗的整数，关闭后恢复真实新档。
  await page.evaluate(() => {
    s.rubies = 12800000000000;
    header();
  });
  assert.equal(await button('wallet:1').locator('.balance').textContent(), '12.8T');
  await tap('wallet:1');
  assert.equal(await page.locator('.holding b').textContent(), '12,800,000,000,000');
  await tap('close', 'wallet:2', 'ticketMax');
  assert.equal(await page.locator('.ticketTotal').textContent(), '12,800,000,000,000');
  assert.equal(await page.getByLabel('兑换张数').inputValue(), '128000000000');
  await tap('close');
  await page.evaluate(() => {
    s.rubies = initial().rubies;
    header();
  });
  await tap('settings', 'sound', 'close', 'daily', 'claim');
  assert.equal(await button('claim').isDisabled(), true);
  await tap('close', 'wallet:1');
  assert.equal(await button('buy').count(), 0);
  assert.equal(await button('watchAd').textContent(), '看广告');
  assert.match(await page.locator('.walletSheet p').innerText(), /看完 5 秒广告可得 1,000 红玉/);
  // 提前关闭后立刻重看，旧倒计时不能给新一轮补发奖励。
  const beforeAd = await data();
  await tap('watchAd', 'close');
  assert.deepEqual(await data(), beforeAd);
  for (const rubies of [1780, 2780]) {
    const beforeWatch = await data();
    await tap('watchAd');
    assert.match(await page.getByRole('timer').innerText(), /秒后获得 1,000 红玉/);
    assert.deepEqual(await data(), beforeWatch);
    await button('watchAd').waitFor({ timeout: 8000 });
    assert.deepEqual(await data(), { ...beforeAd, rubies });
    assert.equal(await page.locator('#toast').textContent(), '红玉 +1,000');
    assert.equal(await page.locator('.holding b').textContent(), rubies.toLocaleString('en-US'));
    assert.equal(await button('wallet:1').locator('.balance').textContent(), Math.floor(rubies / 100) / 10 + 'K');
  }
  await tap('close', 'wallet:2', 'buy', 'close', 'wallet:0', 'close');
  const stock = await data();
  assert.deepEqual([stock.sound, stock.gold, stock.rubies, stock.tickets], [false, 14800, 2680, 36]);

  // 已拥有、未获得、满级和材料不足均走真实的 improvement / gearUpgrade 分支。
  await tap('nav:0', 'select:0', 'ability:0');
  assert.match(await page.locator('.abilityEffect').innerText(), /一行敌人.*200%/);
  await tap('ability:1');
  assert.match(await page.locator('.abilityEffect').innerText(), /三连[\s\S]*全体敌人.*400%/);
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(() => document.activeElement.dataset.do), 'ability:1');
  assert.deepEqual(await data(), stock);
  await tap('profile:1', 'upgrade:0', 'profile:2', 'upgrade:1');
  assert.equal((await data()).roster[0].lv, 2);
  assert.equal((await data()).roster[0].star, 1);
  assert.equal((await data()).scrolls, 11);
  await tap('viewFigure', 'pose');
  assert.equal(await page.locator('.portraitScene canvas').count(), 1);
  await tap('pose', 'backProfile');
  assert.equal(await page.locator('.portraitScene canvas').count(), 0);
  assert.equal(await page.locator('.profile').getAttribute('data-tab'), '2');
  await tap('backProfile', 'select:3', 'nav:2');
  await page.evaluate(() => {
    s.roster[0].shards = 3;
    s.pets[9] = { rank: 7, shards: 4 };
    addGear(s, 12);
    s.equips[addGear(s, 12)].lv = 3;
    s.equips[12].lv = 11;
    s.stones = 11;
    save();
    render();
  });
  await tap('nav:1', 'select:9', 'ability:1');
  assert.match(await page.locator('.abilityEffect').innerText(), /冰封全体敌人 4\.5 秒/);
  await tap('ability:0');
  assert.match(await page.locator('.abilityEffect').innerText(), /一行敌人.*冰封 3 秒/);
  await page.touchscreen.tap(8, 8);
  await tap('pet:9', 'profile:2', 'upgrade:1');
  assert.equal((await data()).pet, 9);
  assert.equal((await data()).pets[9].rank, 8);
  assert.equal(await button('upgrade:1').count(), 0);
  // 动态通灵兽和手册原画都会进入全屏，详情区不能继续占用立绘高度。
  await tap('viewFigure');
  assert.equal(await page.locator('.dossier').isVisible(), false);
  await tap('backProfile');
  assert.equal(await page.locator('.profile').getAttribute('data-tab'), '2');
  await tap('backProfile', 'select:8', 'viewFigure');
  assert.equal(await page.locator('.fullFox').isVisible(), true);
  assert.equal(await page.locator('.dossier').isVisible(), false);
  await tap('pose');
  assert.equal(await page.locator('.portraitScene canvas').isVisible(), true);
  await tap('backProfile');
  assert.equal(await page.locator('.dossier').isVisible(), true);
  assert.equal(await page.locator('.portraitScene canvas').count(), 0);
  await tap('backProfile', 'select:7', 'backProfile', 'nav:0', 'select:0', 'profile:2', 'upgrade:1');
  assert.equal((await data()).roster[0].star, 2);
  await tap('profile:3', 'slot:1', 'wear:15', 'slot:0', 'copy:12', 'forgeTab:1', 'upgrade:1');
  assert.equal(await page.locator('.trainArt .levelTag').textContent(), '+11');
  assert.equal(await button('material:17').locator('.levelTag').textContent(), '+3');
  assert.equal(await button('material:17').locator('strong').textContent(), '风魔手里剑');
  assert.equal(await button('material:16').getAttribute('aria-pressed'), 'true');
  await tap('material:17');
  assert.equal(await page.locator('.lossWarning').isVisible(), true);
  const before = await data();
  await tap('close');
  assert.deepEqual(await data(), before);
  await tap('upgrade:1', 'material:17', 'consume:17');
  const ranked = await data();
  assert.equal(ranked.equips[12].star, 2);
  assert.equal(ranked.equips[12].lv, 11);
  assert.equal(ranked.gold, before.gold);
  assert.equal(ranked.stones, before.stones);
  await tap('forgeTab:0', 'upgrade:0');
  const after = await data();
  assert.equal(before.gold - after.gold, 2200);
  assert.equal(after.stones, 0);
  assert.equal(after.equips[12].star, 2);
  assert.equal(after.equips[15].owner, 0);
  assert.equal(after.equips[12].lv, 12);
  assert.equal(await page.locator('.trainArt .levelTag').textContent(), '+12');
  assert.equal(await page.locator('#toast.forgeNotice').textContent(), '强化成功 +12');
  assert.equal(await page.locator('.trainName').textContent(), '风魔手里剑');
  assert.ok(!after.equips[17] && after.equips[16]);
  assert.equal(await button('upgrade:0').isDisabled(), true);
  assert.equal(await page.locator('.trainStat strong').count(), 0);
  await tap('forgeTab:1');
  assert.equal(await button('upgrade:1').isDisabled(), false);
  assert.equal(await page.locator('.trainStat strong').count(), 1);
  await tap('close', 'close');
  assert.equal(await button('slot:0').locator('.levelTag').textContent(), '+12');
  assert.equal(await button('slot:0').locator('strong').textContent(), '风魔手里剑');
  await tap('backProfile', 'select:1', 'profile:3', 'slot:0', 'transfer:12');
  assert.equal(await page.locator('.moveArt .levelTag').textContent(), '+12');
  assert.equal(await page.locator('.moveTitle').textContent(), '风魔手里剑');
  await tap('close');
  assert.equal((await data()).equips[12].owner, 0);
  await tap(
    'transfer:12',
    'wear:12',
    'slot:0',
    'wear:12',
    'backProfile',
    'nav:3',
    'select:12',
    'close',
    'bag:1',
  );
  assert.equal((await data()).equips[12].owner, null);
  await page.reload();
  assert.equal(await page.evaluate(() => s.rubies), stock.rubies);
  assert.equal(await page.evaluate(() => s.pets[9].rank), 8);
  assert.deepEqual(await page.evaluate(() => [s.equips[12].lv, s.equips[12].star, s.stones]), [12, 2, 0]);

  // 用实际 draw 构造八线、空盘与满 60 条历史。不能在回看时再次发奖或扣券。
  await page.evaluate(() => {
    s.tickets = 1000;
    for (let i = 0; i < 60; i++) draw(s, 10, () => 0);
    s.tickets = 0;
    save();
    render();
  });
  await page.locator('.lever').press('ArrowDown');
  assert.equal(await page.locator('#toast').textContent(), '抽卡券不足');
  assert.equal((await data()).count, 60);
  // 领取补给后，只让已领取的按钮变灰，任务入口和红点保持原色。
  await tap('daily');
  assert.equal(await button('claim').isDisabled(), true);
  assert.equal(await button('tasks').locator('.growthDot').count(), 1);
  assert.equal(await button('tasks').evaluate(el => getComputedStyle(el).filter), 'none');
  await tap('tasks', 'close', 'player', 'tasks', 'task:0');
  assert.equal((await data()).tickets, 5);
  assert.equal(await button('task:0').isDisabled(), true);
  await tap('close', 'pool');
  assert.equal(await page.locator('.chances p').count(), 0);
  assert.doesNotMatch(await page.locator('.chances').innerText(), /无保底/);
  assert.deepEqual(await page.locator('.itemChances b').allTextContents(),
    await page.evaluate(() => itemOdds.flat().map(n => n + '%')));
  await tap('guide');
  assert.ok(await page.locator('.chances').evaluate(el => el.scrollTop >= el.clientHeight - 1));
  assert.equal(await page.locator('.spinExample b').innerText(), '2 抽');
  await tap('guide');
  assert.equal(await page.locator('.chances').evaluate(el => el.scrollTop), 0);
  await tap('history');
  assert.equal(await page.locator('.historyCard').count(), 60);
  await button('record:55').scrollIntoViewIfNeeded();
  const offset = await page.locator('.entryList').evaluate((el) => el.scrollTop);
  const saved = await data();
  await tap('record:55');
  assert.equal(await page.locator('.prizePick').count(), 80);
  assert.equal(await page.locator('.mini .marks path').count(), 16);
  assert.deepEqual(await page.locator('.prizeLine h3').allTextContents(), Array(8).fill('忍者 ×10'));
  assert.equal(await page.locator('.sheetHeading b').evaluate(el => getComputedStyle(el).backgroundImage), 'none');
  assert.ok(await page.locator('.prizeLine h3 b').first().evaluate(el =>
    getComputedStyle(el).color !== getComputedStyle(el.parentElement).color));
  await page.locator('.prizePick').last().scrollIntoViewIfNeeded();
  await tap('close');
  assert.ok(Math.abs((await page.locator('.entryList').evaluate((el) => el.scrollTop)) - offset) < 2);
  assert.deepEqual(await data(), saved);
  await tap('close');
  // 复现下横、两条竖线和斜线同时命中的单倍转盘。每条线单独展示，方向留给九宫格。
  await page.evaluate(() => {
    const board = [1, 1, 2, 1, 1, 0, 1, 1, 1];
    const rewards = [2, 3, 4, 6].map(line => ({ line, group: 1, picks: [{ id: 9, first: false }] }));
    showResult({ board, rewards, multiple: 1 });
  });
  assert.deepEqual(await page.locator('.prizeLine h3').allTextContents(), Array(4).fill('通灵兽 ×1'));
  assert.equal(await page.locator('.sheetHeading b').textContent(), '4');
  await tap('close');
  await page.evaluate(() => {
    // 固定无三连盘面，验证实际扣券与空盘窗口。
    const board = [0, 0, 1, 1, 2, 2, 2, 1, 0];
    if (lines.some((line) => matchLine(board, line) !== -1)) throw Error('未命中测试盘错误');
    const values = board.map((n) => [0.1, 0.5, 0.8][n]);
    Math.random = () => values.shift() ?? 0.5;
  });
  await page.locator('.lever').press('ArrowDown');
  await page.locator('[data-modal="result"]').waitFor();
  assert.equal(await page.locator('.sheetHeading').textContent(), '未连线');
  assert.equal((await data()).tickets, 4);
  await tap('close');
  // 从旧上限连续进阶，核对图鉴更新、满星状态和刷新后的两种成长字段。
  await page.evaluate(() => {
    Object.assign(s.roster[0], { lv: 20, star: 5, shards: 18 });
    s.gold = 9000;
    save();
  });
  await tap('nav:0', 'select:0', 'profile:2');
  for (const star of [6, 7, 8]) {
    await tap('upgrade:1');
    assert.equal((await data()).roster[0].star, star);
    assert.equal(await page.locator('.heroLabels .starBar img').count(), star);
  }
  assert.equal(await button('upgrade:1').count(), 0);
  assert.equal((await data()).gold, 0);
  assert.equal((await data()).roster[0].shards, 0);
  await page.reload();
  for (const [tab, id] of [[0, 0], [1, 9]]) {
    await tap('nav:' + tab);
    const card = button('select:' + id);
    assert.equal(await card.locator('.starBar img:not(.unlit)').count(), 8);
    assert.equal(await card.locator('.cardLine strong').innerText(), await page.evaluate(i => names[i], id));
    assert.ok(await card.locator('.emaBorder').isVisible());
  }
  await page.evaluate(async () => {
    await Promise.all([...document.images].map((img) => img.decode()));
  });
  assert.deepEqual(errors, []);
  console.log(width + ' × ' + height + ' 养成、装备、奖励与记录回看通过');
  await page.close();
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    for (const [w, h] of [
      [360, 640],
      [390, 844],
    ])
      await checkUI(browser, w, h);
  } finally {
    await browser.close();
  }
})();
