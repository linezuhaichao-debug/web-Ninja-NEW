'use strict';
// 在临时、离线的浏览器中取样，复用 48 屏手册的真实存档与战斗场景，不触碰玩家页面。
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const root = path.resolve(__dirname, '../..');
const { chromium } = require(require.resolve('playwright-core', { paths: [root, path.join(root, '.test')] }));
const { history } = require('./manual.cjs');
const scene = require('./scenes.cjs');
const battle = require('./battle.cjs');
const groups = require('../../design/ui-kit/src/dialogs.cjs');
const out = path.join(root, 'design/ui-kit/Proof/Dialogs');

/**
 * @param {string} skin 当前弹窗的底框类。
 * @returns {Promise<object>} 返回取景与实际底图名。纸卷和顶部插画一起取景，排除后方未关闭的布阵页。
 */
async function bounds(skin) {
  await document.fonts.ready;
  await Promise.all(Array.from(document.images, img => img.decode()));
  await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  const sheet = document.querySelector('.sheet:not([inert]).' + skin + ',.raidSheet.' + skin);
  if (!sheet || sheet.closest('[inert]')) throw Error('未打开弹窗 ' + skin);
  const rect = sheet.getBoundingClientRect();
  const crown = sheet.querySelector('.ledgerTop')?.getBoundingClientRect();
  const x = Math.max(0, Math.floor(rect.left) - 8);
  const y = Math.max(0, Math.floor(Math.min(rect.top, crown?.top ?? rect.top)) - 8);
  const width = Math.min(innerWidth, Math.ceil(rect.right) + 8) - x;
  const height = Math.min(innerHeight, Math.ceil(rect.bottom) + 8) - y;
  if (width < 150 || height < 80) throw Error('弹窗取景异常 ' + skin);
  const style = getComputedStyle(sheet);
  const image = style.borderImageSource === 'none' ? style.backgroundImage : style.borderImageSource;
  const frame = image.match(/\/assets\/ui\/([\w.-]+\.webp)/)?.[1];
  if (!frame) throw Error('底图未识别 ' + image);
  return { clip: { x, y, width, height }, frame };
}

/** @returns {Promise<void>} 每种状态单独渲染，按组件目录的稳定编号输出二倍实机图。 */
async function capture() {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 }, offline: true, deviceScaleFactor: 2,
      reducedMotion: 'reduce', isMobile: true, hasTouch: true,
    });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(spins => { window.reviewSpins = spins; }, history);
    await page.goto(pathToFileURL(path.join(root, 'index.html')).href);
    await page.locator('#opening').waitFor({ state: 'detached' });
    fs.mkdirSync(out, { recursive: true });
    const frames = {};
    for (const [key, title, skin, prepare] of Object.values(groups).flat()) {
      const id = key.split('-')[0];
      await page.evaluate(/^(09|10)/.test(id) ? battle : scene, id);
      if (prepare) await page.evaluate(prepare);
      const { clip, frame } = await page.evaluate(bounds, skin);
      frames[key] = frame;
      await page.screenshot({ path: path.join(out, key + '.jpg'), clip, quality: 86, animations: 'disabled' });
      if (errors.length) throw Error(title + ' ' + errors.join(', '));
    }
    fs.writeFileSync(path.join(out, 'frames.json'), JSON.stringify(frames, null, 2) + '\n');
    console.log('弹窗实机图', Object.keys(frames).length, '张');
  } finally { await browser.close(); }
}
capture();
