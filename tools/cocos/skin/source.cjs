'use strict';
const { chromium } = require(require.resolve('playwright-core', { paths: [process.cwd(), '.test'] }));
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const fs = require('node:fs');
const visit = require('../../ui-review/scenes.cjs');
const battle = require('../../ui-review/battle.cjs');
const { ids, history } = require('../../ui-review/manual.cjs');

/** @param browser Chrome 实例。@param width CSS 宽度。@param deviceScaleFactor 输出像素倍率。@param height CSS 高度。@returns 实际网页入口和独立的状态装载器。 */
async function open(browser, width, deviceScaleFactor = 1, height = width === 390 ? 844 : 640) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor,
    hasTouch: true, isMobile: true, reducedMotion: 'reduce', offline: true });
  page.on('pageerror', err => console.error(err.message));
  await page.addInitScript(history => {
    window.reviewSpins = history;
    const remove = Element.prototype.remove;
    Element.prototype.remove = function () {
      if (this.id !== 'opening') remove.call(this);
    };
  }, history);
  await page.goto(pathToFileURL(path.resolve('index.html')).href);
  await page.touchscreen.tap(1, 1);
  await page.evaluate(() => document.fonts.ready);
  const load = async id => {
    if (id !== '14L') {
      await page.evaluate(() => document.querySelector('#opening')?.parentNode?.removeChild(document.querySelector('#opening')));
      await page.evaluate(/^(08|09|10)/.test(id) ? battle : visit, id);
    }
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].map(i => i.decode()));
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });
  };
  return { page, load };
}

/** @param run 操作。@returns 验证结束后释放浏览器。 */
async function runChrome(run) {
  const browser = await chromium.launch({ channel: 'chrome' });
  try { await run(browser); } finally { await browser.close(); }
}
module.exports = { open, runChrome };
if (require.main === module) runChrome(browser => Promise.all([390, 360].map(async width => {
  const dir = 'cocos/local/original/' + width;
  fs.mkdirSync(dir, { recursive: true });
  const { page, load } = await open(browser, width);
  for (const id of ['14L', ...ids.filter(id => id !== '14L')]) {
    await load(id);
    const outline = await page.evaluate(() => {
      const tree = (elem, indent = '') => {
        const css = getComputedStyle(elem);
        if (css.display === 'none' || elem.matches('.srOnly, #motes, #scene, svg *')) return '';
        const { x, y, width, height } = elem.getBoundingClientRect();
        const name = elem.id || elem.className || elem.localName;
        return indent + name + (elem.dataset.do ? '@' + elem.dataset.do : '') + ' ' +
          [...elem.childNodes].filter(n => n.nodeType === 3).map(n => n.nodeValue.trim()).join('') +
          '[' + [x,y,width,height].map(Math.round) + ']\n' +
          [...elem.children].map(el => tree(el, indent + ' ')).join('');
      };
      return tree(document.querySelector('#app'));
    });
    fs.writeFileSync(dir + '/' + id + '.txt', outline);
    await page.screenshot({ path: dir + '/' + id + '.png', animations: 'disabled' });
  }
  await page.close();
}))).catch(e => { console.error(e); process.exitCode = 1; });
