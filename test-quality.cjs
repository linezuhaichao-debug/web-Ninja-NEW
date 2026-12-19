'use strict';
// node test-quality.cjs [NinjaWars.html] [--preview]。仅使用临时存档，不接触玩家数据。
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(require.resolve('playwright-core', { paths: [__dirname, '.test'] }));
const file = process.argv.slice(2).find(arg => arg !== '--preview') || 'index.html';

/**
 * @param {string} selector 所在列表。@returns {number[]} 实际展示的图鉴编号，包括堆叠和翻页后的条目。
 * 以游戏配置和概率图例为基准，分别检查实例映射、底色、有效星数和星托宽度。
 */
function inspectFrames(selector) {
  const frames = [...document.querySelectorAll(selector + ' .gearSquare')];
  return frames.map(frame => {
    const button = frame.closest('.checkItem,.stockTile');
    const item = button && s.equips[Number(button.dataset.do.split(':')[1])];
    const kind = item ? item.kind : Number(frame.dataset.kind);
    const tier = quality[kind];
    const style = getComputedStyle(frame);
    if (style.boxShadow !== 'none' || style.backgroundColor !== 'rgba(0, 0, 0, 0)')
      throw Error(selector + ' 切角外有多余底色或阴影 ' + names[kind]);
    const ink = style.getPropertyValue('--tier');
    if (Number(frame.dataset.kind) !== kind || Number(frame.dataset.tier) !== tier || ink !== window.testPalette[tier])
      throw Error(selector + ' 品质不一致 ' + names[kind]);
    if (frame.querySelectorAll('.starBar img').length !== 5 ||
        frame.querySelectorAll('.starBar img:not(.unlit)').length !== (item?.star ?? 1))
      throw Error(selector + ' 星数不一致 ' + names[kind]);
    const rect = el => el.getBoundingClientRect();
    const stars = rect(frame.querySelector('.starBar'));
    const icon = rect(frame);
    if (!icon.width || Math.abs(icon.height - icon.width) > 1 || stars.bottom > icon.bottom ||
        stars.left < icon.left || stars.right > icon.right)
      throw Error(selector + ' 框体越界 ' + names[kind]);
    const copies = frame.querySelector('.copies');
    const level = frame.querySelector('.levelTag');
    if (copies && level && rect(copies).right > rect(level).left)
      throw Error(selector + ' 数量与强化等级重叠 ' + names[kind]);
    if (button == null) {
      const title = frame.nextElementSibling;
      const clip = rect(document.querySelector('.chances'));
      if (icon.top < clip.top - 1 || icon.bottom > clip.bottom + 1 || title.scrollWidth > title.clientWidth + 1)
        throw Error('奖池图标或名称被截断 ' + names[kind]);
    }
    return kind;
  });
}

/** @param {object} page 临时游戏页。@returns {Promise<string>} 保留原始画面的双倍像素截图。 */
async function capture(page) {
  await page.evaluate(async () => {
    await Promise.all([...document.images].map(image => image.decode()));
    await document.fonts.ready;
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
  return (await page.screenshot({ animations: 'disabled' })).toString('base64');
}

/**
 * @param {object} browser 浏览器。@param {number} width CSS 像素宽度。@param {number} height CSS 像素高度。
 * @returns {Promise<void>} 先用同一批忍具截图，再补全十种忍具同时核对两个槽位和背包。
 */
async function check(browser, width, height) {
  const page = await browser.newPage({
    viewport: { width, height }, deviceScaleFactor: 2, offline: true, reducedMotion: 'reduce',
    hasTouch: true, isMobile: true,
  });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('requestfailed', r => errors.push(r.url().slice(0, 100)));
  const tap = async (...actions) => {
    for (const action of actions) await page.locator('button[data-do="' + action + '"]').last().tap({ timeout: 4500 });
  };
  await page.goto(pathToFileURL(path.resolve(file)).href);
  const catalog = await page.evaluate(() => {
    s.roster[3] = newHero();
    Object.assign(s.equips[12], { lv: 2, star: 4, owner: 2 });
    Object.assign(s.equips[13], { lv: 3, star: 5 });
    s.equips[15].owner = 0;
    for (const kind of [20, 15, 15, 12, 13]) addGear(s, kind);
    render();
    return ids[2];
  });
  const preview = width === 390 && process.argv.includes('--preview');
  const shots = [];
  await tap('pool');
  const colors = await page.evaluate(() => {
    const list = document.querySelector('.chances');
    list.scrollTop = list.scrollHeight;
    window.testPalette = [...document.querySelectorAll('.rarityList span')].map(el => getComputedStyle(el).getPropertyValue('--tier'));
    return window.testPalette;
  });
  assert.equal(new Set(colors).size, 5);
  // 忍具与道具保留琥珀橙，角色专用的金色框不应覆盖这一档。
  assert.equal(colors[4].trim().toLowerCase(), require('./art.js').pigment.amber.toLowerCase());
  assert.deepEqual(await page.evaluate(inspectFrames, '.gearChances'), catalog);
  if (preview) shots.push(await capture(page));
  await tap('close', 'nav:0', 'select:3', 'profile:3', 'slot:0');
  if (preview) shots.push(await capture(page));
  await tap('close', 'backProfile', 'nav:3');
  if (preview) shots.push(await capture(page));
  await page.evaluate(() => {
    for (const kind of ids[2].slice().reverse()) s.equips[addGear(s, kind)].lv = 12;
    // 额外补齐一个三位数堆叠，验证同一图标上的数量和最高强化等级。
    for (let i = 1; i < 120; i++) s.equips[addGear(s, 17)].lv = 12;
    render();
  });
  assert.equal(await page.locator('.shelves .copies.many').textContent(), '×120');
  const kinds = list => [...new Set(list)].sort((a, b) => a - b);
  assert.deepEqual(kinds(await page.evaluate(inspectFrames, '.shelves')), kinds(catalog));
  await tap('nav:0', 'select:3', 'profile:3', 'slot:0');
  const weapons = await page.evaluate(inspectFrames, '.candidates');
  await tap('close', 'slot:1');
  const armor = await page.evaluate(inspectFrames, '.candidates');
  assert.deepEqual(kinds([...weapons, ...armor]), kinds(catalog));
  assert.deepEqual(errors, []);
  await page.close();
  if (preview) await savePreview(browser, shots);
  console.log(width, height, '五档品质、十件忍具的奖池、装配和背包核对通过');
}

/** @param {object} browser 浏览器。@param {string[]} shots 三屏截图。@returns {Promise<void>} 输出并排对照图。 */
async function savePreview(browser, shots) {
  const sheet = await browser.newPage({ viewport: { width: 1218, height: 918 }, deviceScaleFactor: 1.5 });
  await sheet.setContent(`<style>
    body{margin:0;background:#101328;color:#fff2cf;display:flex;gap:12px;padding:0 12px}
    section{width:390px;text-align:center;font:700 20px/60px "Microsoft YaHei",sans-serif}
    img{display:block;width:100%;height:844px}
  </style>` + shots.map((src, i) =>
    `<section>${['忍具奖池','选择武器','背包'][i]}<img src="data:image/png;base64,${src}"></section>`
  ).join(''));
  await sheet.screenshot({ path: 'output/Moonrise-Quality.jpg', quality: 96 });
  await sheet.close();
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    for (const [w, h] of [[320, 568], [360, 640], [390, 844], [583, 924]]) await check(browser, w, h);
  } finally {
    await browser.close();
  }
})();
