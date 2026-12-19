'use strict';

// 使用隔离的浏览器新档复现三件穿戴、六件闲置和同级堆。可传入 NinjaWars.html 离线复测。
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(
  require.resolve('playwright-core', { paths: [__dirname, path.join(__dirname, '.test')] }),
);

/**
 * @param {import('playwright-core').Page} page 当前测试页面。
 * @returns {Promise<void>} 检查可见卡片完整，货架不与页签、导航及组名重叠。
 */
async function checkShelves(page) {
  const issues = await page.evaluate(() => {
    const errors = [];
    const rect = (node) => node.getBoundingClientRect();
    const bottom = rect(document.querySelector('.stockFilters')).bottom;
    const nav = rect(document.querySelector('nav')).top;
    for (const rack of document.querySelectorAll('.rack')) {
      const bounds = rect(rack);
      const track = rack.querySelector('.rackTrack');
      const view = rect(track);
      const label = rect(rack.querySelector('h3'));
      if (bounds.top < bottom || bounds.bottom > nav) errors.push('货架越界');
      if (track.scrollHeight > track.clientHeight + 1) errors.push('内容超出货架');
      const rows = [...track.children];
      const row = rows[Math.round(track.scrollLeft / track.clientWidth)];
      for (const tile of row.querySelectorAll('button')) {
        const card = rect(tile);
        const img = rect(tile.querySelector('.gearSquare'));
        const name = rect(tile.querySelector('strong'));
        const stars = rect(tile.querySelector('.starBar'));
        const copies = tile.querySelector('.copies');
        if (
          Math.abs(img.width - img.height) > 1 ||
          card.left < view.left - 1 ||
          card.right > view.right + 1 ||
          card.top < label.bottom ||
          card.bottom > bounds.bottom - 2 ||
          name.bottom > view.bottom + 1 ||
          name.bottom > nav ||
          stars.bottom > name.top ||
          tile.querySelectorAll('.starBar img').length !== 5 ||
          (copies && rect(copies).left < stars.right && rect(copies).bottom > stars.top)
        )
          errors.push([tile.getAttribute('aria-label'), card.top, card.bottom, view.bottom]);
        for (const part of [img, name])
          if (!tile.contains(document.elementFromPoint(part.x + part.width / 2, part.y + part.height / 2)))
            errors.push('卡片热区被遮挡');
      }
      for (const button of rack.querySelectorAll('.shelfArrow')) {
        if (rect(button).height < 44 || rect(button).width < 44 || rect(button).bottom > view.top + 1)
          errors.push('翻页热区');
      }
    }
    return errors;
  });
  assert.deepEqual(issues, []);
}

/**
 * 从忍具图标上起手滑动，确认滚动不会误触详情。
 * @param {import('playwright-core').Page} page 初始位于第一页的背包。
 * @returns {Promise<void>} 等待闲置栏吸附至第二页。
 */
async function swipeIdle(page) {
  const row = page.locator('.rackTrack').last();
  const { x, y, width, height } = await row.boundingBox();
  const session = await page.context().newCDPSession(page);
  try {
    for (let i = 0; i <= 8; i++) {
      await session.send('Input.dispatchTouchEvent', {
        type: i ? 'touchMove' : 'touchStart',
        touchPoints: [{ x: x + width * (0.86 - i * 0.09), y: y + height * 0.44 }],
      });
    }
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.waitForFunction(() => {
      const el = document.querySelector('.rack:last-child .rackTrack');
      return Math.abs(el.scrollLeft - el.clientWidth) <= 1;
    });
    assert.equal(await page.locator('.sheet').count(), 0);
  } finally {
    await session.detach();
  }
}

/**
 * @param {import('playwright-core').Browser} browser 测试浏览器。
 * @param {number} width CSS 宽度。@param {number} height CSS 高度。
 * @returns {Promise<void>} 验证堆叠、独立翻页、强化重排、碎片分栏及长页滚动。
 */
async function exerciseBag(browser, width, height) {
  const page = await browser.newPage({
    viewport: { width, height },
    isMobile: true,
    hasTouch: true,
    offline: true,
    reducedMotion: 'reduce',
  });
  try {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('requestfailed', (req) => errors.push(req.url().slice(0, 100)));
    page.setDefaultTimeout(4000);
    await page.goto(pathToFileURL(path.resolve(__dirname, process.argv[2] || 'index.html')).href);
    const tap = async (name) =>
      page
        .locator('button[data-do="' + name + '"]')
        .last()
        .tap();
    await page.evaluate(() => {
      s.equips[15].owner = 0;
      for (const k of [20, 15, 15, 12, 13]) addGear(s, k);
      s.rubies = 780;
      s.tickets = 13;
      render();
    });
    await tap('nav:3');
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await page.locator('.rack').count(), 2);
    assert.equal(await page.locator('.rack:first-child .coinFace').count(), 3);
    assert.equal(await page.locator('.rack:last-child .stockTile').count(), 5);
    assert.equal(await page.locator('.copies').textContent(), '×2');
    // 两把鸣雷刀同名同级，只有星级不同时也必须拆开。恢复后继续验证翻页和选材。
    await page.evaluate(() => { s.equips[18].star = 2; render(); });
    assert.equal(await page.locator('.rack:last-child .stockTile').count(), 6);
    assert.equal(await page.locator('.copies').count(), 0);
    await page.evaluate(() => { s.equips[18].star = 1; render(); });
    await checkShelves(page);
    await swipeIdle(page);
    await checkShelves(page);
    await tap('select:19');
    await tap('close');
    const onSecond = () =>
      page
        .locator('.rackTrack')
        .last()
        .evaluate((el) => Math.round(el.scrollLeft / el.clientWidth));
    assert.equal(await onSecond(), 1);
    await tap('shelf:-1');
    assert.equal(await onSecond(), 0);
    await page.evaluate(() => {
      addGear(s, 12);
      s.equips[12].lv = 12;
      s.stones = 1;
      render();
    });
    await tap('shelf:1');
    await tap('select:19');
    await tap('upgrade:0');
    assert.equal(await page.evaluate(() => s.equips[21].lv), 1);
    await tap('forgeTab:1');
    await tap('upgrade:1');
    await tap('consume:21');
    await tap('close');
    assert.deepEqual(await page.evaluate(() => [s.equips[19].lv, s.equips[19].star, s.stones]), [2, 2, 0]);
    assert.equal(await page.locator('[data-do="select:19"] .starBar img:not(.unlit)').count(), 2);
    assert.equal(await onSecond(), 1);
    await checkShelves(page);
    await page.evaluate(() => {
      for (const id of [3, 4, 5]) s.roster[id] = newHero();
      for (const id of [7, 9, 10, 11]) s.pets[id] = newPet();
      s.scrolls = 12456;
      s.roster[3].shards = 9999;
      s.pets[7].shards = 18;
      for (const type of ids[2]) {
        const key = addGear(s, type);
        s.equips[key].lv = 12;
      }
      s.equips[14].owner = 1;
      render();
    });
    await checkShelves(page);
    await tap('shelf:1');
    await checkShelves(page);
    assert.equal(
      await page
        .locator('.rackTrack')
        .first()
        .evaluate((el) => el.scrollLeft),
      0,
    );
    await tap('bag:1');
    assert.equal(await page.locator('.shardCell').count(), 11);
    assert.equal(await page.locator('.supplyCell .stoneSquare').count(), 1);
    // 材料仅展示库存，点按任一图标不离开背包。大数保留可读的完整数量。
    assert.equal(await page.locator('.materialsBook :is(button,[data-do])').count(), 0);
    await page.locator('.supplyCell .scrollSquare').tap();
    await page.locator('.supplyCell .stoneSquare').tap();
    assert.deepEqual(await page.locator('.supplies .materialLabel b').allTextContents(), ['×12.4K', '×0']);
    assert.equal(await page.locator('.supplies .srOnly').first().textContent(), '持有 12,456');
    assert.equal(await page.locator('.shardCell:has([data-kind="3"]) .materialLabel b').textContent(), '×9999');
    assert.equal(await page.locator('.petShards .shardCell:has([data-kind="7"]) b').textContent(), '×18');
    assert.ok(await page.locator('.materialLabel').evaluateAll(labels =>
      labels.length === 13 && labels.every(el => el.scrollWidth <= el.clientWidth + 1)));
    await page.locator('.shardCell').last().scrollIntoViewIfNeeded();
    assert.ok(
      await page.evaluate(() => {
        const box = (node) => node.getBoundingClientRect();
        const bounds = box(document.querySelector('.collection'));
        return [...document.querySelectorAll('.shardCell')].every(
          (node) =>
            box(node).bottom <= bounds.bottom + 1 &&
            box(node).left >= bounds.left - 1 &&
            box(node).right <= bounds.right + 1,
        );
      }),
    );
    await tap('nav:0');
    assert.ok((await page.locator('.rosterCard').count()) === 6);
    assert.deepEqual(errors, []);
    console.log(width + ' × ' + height + ' 双层货架、翻页选材、强化重排和碎片布局通过');
  } finally {
    await page.close();
  }
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    for (const [w, h] of [
      [583, 924],
      [320, 568],
      [360, 640],
      [390, 844],
    ])
      await exerciseBag(browser, w, h);
  } finally {
    await browser.close();
  }
})();
