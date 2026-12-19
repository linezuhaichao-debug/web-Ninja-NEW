'use strict';
// 在项目根目录运行 node tools/ui-review/capture.cjs。只读取手册，原始截图保留在 .test 下。
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(require.resolve('playwright-core', { paths: [process.cwd(), '.test'] }));
const visitBattle = require('./battle.cjs');
const visitScene = require('./scenes.cjs');
const auditScene = require('./audit.cjs');
const { root: manual, ids, history } = require('./manual.cjs');
const file = name => pathToFileURL(path.resolve(name)).href;

/**
 * @param {object} browser Chrome 实例。@param {number} width CSS 宽度。
 * @param {string} name 输出子目录前缀。@returns {Promise<void>} 按每屏实际画面记录截图。
 */
async function capture(browser, width, name) {
  const reference = name === 'manual';
  const dir = '.test/' + name + width;
  if (!/^[a-z0-9-]+$/i.test(name)) throw Error('截图目录名称无效');
  fs.mkdirSync(dir, { recursive: true });
  const page = await browser.newPage({
    viewport: { width, height: width === 390 ? 844 : 640 }, deviceScaleFactor: 2,
    offline: true, reducedMotion: 'reduce', isMobile: true, hasTouch: true,
  });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('requestfailed', request => errors.push(request.url().slice(0, 150)));
  // 仅暂停启动画面在 load 后的移除，游戏本身不增加等待时间。
  if (!reference) await page.addInitScript(spins => {
    window.reviewSpins = spins;
    const original = Element.prototype.remove;
    Element.prototype.remove = function () {
      if (this.id === 'opening') Element.prototype.remove = original;
      else original.call(this);
    };
  }, history);
  await page.goto(file(reference ? manual + '/index.html' : process.env.GAME || 'index.html') +
    (reference ? '?embed&' + width + '#01' : ''));
  await page.evaluate(() => document.fonts.ready);
  if (reference) await page.waitForFunction(() => typeof current !== 'undefined' && current?.canvas);
  else await page.touchscreen.tap(1, 1);
  if (!reference && !ids.includes('14L')) await page.evaluate(() => document.querySelector('#opening')?.remove());
  for (const id of [...ids.filter(k => k === '14L'), ...ids.filter(k => k !== '14L')]) {
    // 04R 保留动态收藏。纹理由画布自行加载，不在 document.images 内，先等解码再进入首帧。
    if (!reference && id === '04R') await page.evaluate(async () => {
      const image = new Image();
      image.src = portraitSheets.moonspirits;
      await image.decode();
    });
    if (reference) await page.evaluate(key => openPage(key), id);
    else if (/^(08|09|10)/.test(id)) await page.evaluate(visitBattle, id);
    else if (id !== '14L') await page.evaluate(visitScene, id);
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].map(i => i.decode()));
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });
    await page.screenshot({ path: dir + '/' + id + '.png', animations: 'disabled' });
    if (!reference && name !== 'before') await page.evaluate(auditScene, id);
    // 补拍手册没有的交互状态。与原稿一一对应的截图仍只使用上方的首屏。
    if (!reference && name !== 'before' && (id === '13L' || id === '13C')) {
      if (id === '13L') await page.locator('[data-do="guide"]').tap();
      else await page.evaluate(() => {
        s.daily = day();
        s.count = 10;
        daily();
      });
      await page.evaluate(async () => {
        await Promise.all([...document.images].map(img => img.decode()));
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      });
      await page.screenshot({ path: dir + '/' + id + '-extra.jpg', animations: 'disabled', quality: 96 });
    }
    if (!reference && id === '14L') await page.evaluate(() => document.querySelector('#opening')?.remove());
    if (errors.length) throw Error(id + ' ' + errors.join(', '));
  }
  await page.close();
  console.log(dir, ids.length, '屏');
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    for (const name of process.argv.length > 2 ? process.argv.slice(2) : ['manual', 'game'])
      await Promise.all([360, 390].map(width => capture(browser, width, name)));
  } finally {
    await browser.close();
  }
})();
