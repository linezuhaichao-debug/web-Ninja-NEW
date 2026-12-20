'use strict';

// node test-dots.cjs [NinjaWars.html]。仅在临时浏览器存档内同时触发各类提示。
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { chromium } = require(require.resolve('playwright-core', { paths: [__dirname, '.test'] }));

/**
 * @param {string[]} actions 当前可操作层预期亮起的按钮，按 data-do 标识。
 * @returns {string[]} 检查红点与所属图标的位置、相邻文字、可见区域和实际点击对象。
 */
function inspectDots(actions) {
  const root = document.querySelector('.sheet:not([inert]),.profile:not([inert])') || document.querySelector('#app');
  const errors = [];
  const rect = el => el.getBoundingClientRect();
  const dots = [...root.querySelectorAll('.growthDot')];
  const found = dots.map(dot => dot.closest('button').dataset.do);
  if (found.sort().join() !== actions.sort().join()) errors.push('实际红点 ' + found.join());
  for (const dot of dots) {
    const button = dot.closest('button');
    const key = button.dataset.do;
    const anchor = rect(button.querySelector('.tabArt') || button);
    const r = rect(dot);
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    // 绘马顶部是挂扣，红点锚在左檐角。其他图标仍以右上角为基准。
    const ema = button.matches('.rosterCard');
    const dx = ema ? x - anchor.left : anchor.right - x;
    const dy = ema ? Math.abs(y - anchor.top - anchor.height * .18) : y - anchor.top;
    if (r.width < 13 || Math.abs(r.width - r.height) > .1 || dx < 0 || dy < 0 ||
        dx > r.width + 1 || dy > r.height + 1) errors.push(key + ' 偏离图标角落');
    if (getComputedStyle(dot).pointerEvents !== 'none' || !button.contains(document.elementFromPoint(x, y)))
      errors.push(key + ' 被遮挡或点击落在其他按钮');
    const clip = dot.closest('.rackTrack,.scrollPaper');
    if (clip) {
      const bounds = rect(clip);
      if (r.left < bounds.left - .5 || r.right > bounds.right + .5 ||
          r.top < bounds.top - .5 || r.bottom > bounds.bottom + .5) errors.push(key + ' 红点被裁切');
    }
    for (const label of button.querySelectorAll('.levelTag,.cardLevel,.teamSeal,.starBar,.coinFace,.tabTitle')) {
      const box = rect(label);
      if (r.left < box.right && r.right > box.left && r.top < box.bottom && r.bottom > box.top)
        errors.push(key + ' 遮挡 ' + label.className);
    }
  }
  return errors;
}

/**
 * @param {import('playwright-core').Browser} browser 隔离的 Chrome 实例。
 * @param {number} width 视口宽度。@param {number} height 视口高度。
 * @returns {Promise<void>} 用两位数等级、已穿戴和空槽、已领补给等状态检查红点。
 */
async function check(browser, width, height) {
  const page = await browser.newPage({ viewport: { width, height }, isMobile: true, hasTouch: true,
    reducedMotion: 'reduce', offline: true });
  page.setDefaultTimeout(5000);
  await page.goto(pathToFileURL(process.argv[2] || 'index.html').href);
  await page.evaluate(async () => {
    await document.fonts.ready;
    Object.assign(s, { gold: 999999, scrolls: 1000, stones: 100, count: 40, daily: day() });
    for (const id of ids[0]) s.roster[id] = { lv: 12, star: 3, shards: 100 };
    for (const id of ids[1]) s.pets[id] = { rank: 2, shards: 100 };
    addGear(s, 12);
    s.equips[14].owner = 1;
    for (const item of Object.values(s.equips)) item.lv = 11;
    render();
  });
  const nav = ['nav:0', 'nav:1', 'nav:3'];
  const tabs = ['profile:1', 'profile:2', 'profile:3'];
  const visit = async (steps, expected) => {
    for (const key of steps) await page.locator('button[data-do="' + key + '"]').last().tap();
    assert.deepEqual(await page.evaluate(inspectDots, expected), [], width + ' ' + steps.join(' '));
  };
  await visit([], nav);
  await visit(['daily'], ['tasks']);
  await visit(['close', 'nav:0'], [...nav, ...[0, 1, 2, 3, 4, 5].map(id => 'select:' + id)]);
  await visit(['select:0', 'profile:1'], [...tabs, 'upgrade:0']);
  await visit(['profile:2'], [...tabs, 'upgrade:1']);
  await visit(['profile:3'], [...tabs, 'slot:0', 'slot:1']);
  await visit(['slot:1'], ['copy:13', 'wear:15']);
  await visit(['close', 'backProfile', 'nav:1'], [...nav, ...[7, 8, 9, 10, 11].map(id => 'select:' + id)]);
  await visit(['select:8', 'profile:2'], ['profile:2', 'upgrade:1']);
  await visit(['backProfile', 'nav:3'], [...nav, 'bag:0', 'select:12', 'select:13', 'select:14']);
  await visit(['bag:1'], [...nav, 'bag:0']);
  await visit(['bag:0', 'select:12'], ['forgeTab:0', 'forgeTab:1']);
  await visit(['forgeTab:1'], ['forgeTab:0', 'forgeTab:1']);
  await page.close();
  console.log(width, height, '导航、补给、图鉴、养成、装配与背包红点通过');
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    for (const size of [[360, 640], [390, 844], [320, 568], [583, 924]]) await check(browser, ...size);
  } finally {
    await browser.close();
  }
})();
