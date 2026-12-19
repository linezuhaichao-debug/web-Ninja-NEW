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
    for (const layer of ['sunField', 'sunGlints']) {
      if (!!frame.querySelector('use[href="#' + layer + '"]') !== (tier === 4))
        throw Error(selector + ' 金橙切面或高光不符 ' + names[kind]);
    }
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
    if (item && (level?.textContent !== '+' + item.lv || rect(level).right > icon.right ||
        rect(level).left < icon.left + icon.width / 2 || rect(level).bottom > icon.top + icon.height / 2))
      throw Error(selector + ' 未在图标右上角显示实际强化等级 ' + names[kind]);
    if (copies && level && rect(copies).right > rect(level).left)
      throw Error(selector + ' 数量与强化等级重叠 ' + names[kind]);
    const row = frame.closest('.slotChoice');
    if (row) {
      const title = row.querySelector('.choiceTitle');
      const [train, equip] = [...row.querySelectorAll('.uiButton')].map(rect);
      if (title.textContent !== names[kind] || title.scrollWidth > title.clientWidth + 1 ||
          rect(title).right > train.left || rect(row.querySelector('.choiceValue')).right > equip.left)
        throw Error('名称或属性挤入操作区 ' + names[kind]);
      if (Math.abs(train.left - equip.left) > 1 || train.bottom > equip.top ||
          train.height < 44 || equip.height < 44 || train.left < icon.right || equip.right > rect(row).right)
        throw Error('养成与换装按钮未完整上下排列 ' + names[kind]);
    }
    if (button == null) {
      if (level) throw Error('奖池预览不应显示玩家的强化等级');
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
  // 按最终 sRGB 像素检查色相，避免依赖浏览器对 color-mix 的序列化方式。
  const [red, green, blue] = await page.evaluate(() => {
    const ctx = document.createElement('canvas').getContext('2d');
    ctx.fillStyle = getComputedStyle(document.querySelector('.rarityList .q4')).backgroundColor;
    ctx.fillRect(0, 0, 1, 1);
    return Array.from(ctx.getImageData(0, 0, 1, 1).data);
  });
  assert.ok(red === 255 && green >= 145 && green <= 170 && blue < 75, '橙档应为高饱和金橙色');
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
  if (preview) {
    await savePreview(browser, shots, ['忍具奖池', '选择武器', '背包'], 'Quality');
    // 用同一份演示库存并排检查橙、紫忍具和货币。仅重置当前临时页面。
    await tap('close', 'backProfile', 'nav:2');
    await page.evaluate(() => {
      s = initial();
      s.roster[5] = newHero();
      s.pets[7] = newPet();
      s.equips[12].owner = s.equips[13].owner = null;
      [16, 17, 21].forEach((kind, i) => Object.assign(s.equips[addGear(s, kind)], { owner: i, lv: 3, star: 4 }));
      for (const kind of [16, 17, 20, 21]) addGear(s, kind);
      render();
    });
    const items = [await capture(page)];
    await tap('nav:3');
    items.push(await capture(page));
    await tap('bag:1');
    items.push(await capture(page));
    await savePreview(browser, items, ['顶栏与转盘扣券', '紫色与金橙色忍具', '养成材料与碎片'], 'ItemQuality');
  }
  assert.deepEqual(errors, []);
  await page.close();
  console.log(width, height, '五档品质、十件忍具的奖池、装配和背包核对通过');
}

/**
 * @param {object} browser 浏览器。@param {string[]} shots 三屏截图。
 * @param {string[]} titles 对应页面标题。@param {string} name 文件名后缀。
 * @returns {Promise<void>} 输出并排对照图。
 */
async function savePreview(browser, shots, titles, name) {
  const sheet = await browser.newPage({ viewport: { width: 1218, height: 918 }, deviceScaleFactor: 1.5 });
  await sheet.setContent(`<style>
    body{margin:0;background:#101328;color:#fff2cf;display:flex;gap:12px;padding:0 12px}
    section{width:390px;text-align:center;font:700 20px/60px "Microsoft YaHei",sans-serif}
    img{display:block;width:100%;height:844px}
  </style>` + shots.map((src, i) =>
    `<section>${titles[i]}<img src="data:image/png;base64,${src}"></section>`
  ).join(''));
  await sheet.screenshot({ path: 'output/Moonrise-' + name + '.jpg', quality: 96 });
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
