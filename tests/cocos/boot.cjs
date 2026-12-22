'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { chromium } = require(require.resolve('playwright-core', { paths: [process.cwd(), '.test'] }));
const dir = path.resolve(process.argv[2] || 'cocos/build/web-mobile');

/**
 * 用本地 Creator Web 发布包执行相同启动场景，避免连接外部服务器。
 * @param {object} browser Playwright Chrome。
 * @param {number} width 设备逻辑宽度。
 * @param {number} height 设备逻辑高度。
 * @param {boolean} offline 首次网络检查是否断网。
 * @returns {Promise<void>} 验证加载顺序、断网重试、贴图与安全区。
 */
async function verify(browser, width, height, offline) {
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: true, isMobile: true });
  const errors = [];
  const requests = [];
  page.on('pageerror', e => { console.error(e); errors.push(e.message); });
  page.on('console', msg => {
    if (msg.type() === 'error' || msg.type() === 'warning') console.warn(msg.text().slice(0, 280));
  });
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    const file = path.resolve(dir, '.' + url.pathname);
    if (url.hostname !== 'localhost' || !file.startsWith(dir + path.sep) || !fs.existsSync(file)) return route.abort();
    requests.push(url.pathname);
    return route.fulfill({ path: file });
  });
  await page.addInitScript(lost => {
    window.offline = lost;
    Object.defineProperty(navigator, 'onLine', { get: () => !window.offline });
  }, offline);
  await page.goto('http://localhost/index.html');
  await page.evaluate(async () => { window.engine = await window.System.import('cc'); });
  await page.waitForFunction(() => {
    const engine = window.engine;
    const canvas = engine.director.getScene()?.getChildByName('Canvas')?.getChildByName('Opening');
    if (!canvas?.getChildByName('Status')) return false;
    window.root = canvas;
    window.statusText = () => canvas.getChildByName('Status').getComponent(engine.Label).string;
    return true;
  }, undefined, { timeout: 15000 });
  if (offline) {
    await page.waitForFunction(() => window.statusText().includes('断开'));
    assert(!requests.some(s => s.startsWith('/assets/home/')));
    // 在第一个未完成的查询期间切后台，返回后让第二个请求成功，再送达旧的断网结果。
    await page.evaluate(() => {
      window.offline = false;
      window.wx = {
        getWindowInfo: () => ({ windowHeight: innerHeight }),
        getMenuButtonBoundingClientRect: () => ({ bottom: 56 }),
        getNetworkType({ success }) {
          if (!window.stale) window.stale = success;
          else success({ networkType: 'wifi' });
        },
      };
    });
    await page.touchscreen.tap(width / 2, height - 30);
    await page.waitForFunction(() => !!window.stale);
    await page.evaluate(() => {
      const { game, Game } = window.engine;
      game.emit(Game.EVENT_HIDE);
      game.emit(Game.EVENT_SHOW);
      window.stale({ networkType: 'none' });
    });
  }
  await page.waitForFunction(() => window.statusText().includes('100%') && !window.root.active && window.engine.find('Canvas/Game/Cabinet/Lever')?.activeInHierarchy, undefined, { timeout: 12000 });
  if (offline) await page.evaluate(() => { delete window.wx; });
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  assert(requests.some(s => s.startsWith('/assets/home/')));
  const data = await page.evaluate(() => {
    const e = window.engine, canvas = window.root;
    const get = name => canvas.getChildByName(name);
    const images = ['Logo', 'Track', 'Progress', 'Background', 'Palm'];
    const status = get('Status').getComponent(e.UITransform).getBoundingBoxToWorld();
    return {
      inBounds: status.xMin >= 0 && status.yMin >= 0 && status.xMax <= e.view.getVisibleSize().width,
      ready: images.every(name => !!get(name).getComponent(e.Sprite).spriteFrame?.texture),
      ratio: get('Progress').getComponent(e.Sprite).fillRange,
      retry: get('Retry').active,
      text: window.statusText(),
    };
  });
  assert.deepEqual(errors, []);
  assert(data.inBounds && data.ready && data.ratio === 1 && !data.retry);
  await page.screenshot({ path: 'cocos/local/boot-' + width + '.png' });
  console.log(width, height, data);
  await page.close();
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  try {
    await verify(browser, 390, 844, false);
    await verify(browser, 360, 640, true);
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
