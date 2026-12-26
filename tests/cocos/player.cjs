'use strict';
const path = require('node:path');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const { chromium } = require(require.resolve('playwright-core', { paths: [process.cwd(), '.test'] }));
// 隔离构建可直接对照仓库的 index.html，无需复制 HTML 资源或改写编辑器正在使用的输出。
const dir = path.resolve(process.env.COCOS_WEB_MOBILE || 'cocos/build/web-mobile');

/** @param browser Chrome。@param width 宽度。@param height 高度。@param seed 可选 Web 档。
 * @param deviceScaleFactor 设备像素比，原有测试保持 1。@returns 独立页面与触摸操作。 */
async function player(browser, width, height, seed, deviceScaleFactor = 1) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor, hasTouch: true, isMobile: true });
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', error => {
    if (errors.length < 3) console.error(error.message.slice(0, 350), error.stack?.slice(0, 320));
    errors.push(error.message);
  });
  page.on('console', msg => {
    // CDP 主动发送的 touchCancel 不可取消，Creator 的 preventDefault 触发 Chromium 自身提示。
    if (msg.text().startsWith('Ignored attempt to cancel a touchcancel event with cancelable=false')) return;
    if (msg.type() === 'error') errors.push(msg.text());
    if (errors.length < 5 && ['error', 'warning'].includes(msg.type())) console.log(msg.text().slice(0, 240));
  });
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    const file = path.resolve(dir, '.' + url.pathname);
    if (url.hostname !== 'localhost' || !file.startsWith(dir + path.sep) || !fs.existsSync(file)) return route.abort();
    return route.fulfill({ path: file });
  });
  if (seed) await page.addInitScript(s => {
    if (!localStorage.getItem('ninjaWars.v2')) localStorage.setItem('ninjaWars.v2', JSON.stringify(s));
  }, seed);
  const touch = await page.context().newCDPSession(page);
  const wait = key => page.waitForFunction(k => window.find(k)?.activeInHierarchy, key);
  const at = async key => {
    await wait(key);
    return page.evaluate(k => {
      const cc = window.ccGame, p = window.find(k).getComponent(cc.UITransform).convertToWorldSpaceAR(new cc.Vec3());
      const size = cc.view.getVisibleSize();
      return { x: p.x * innerWidth / size.width, y: innerHeight - p.y * innerHeight / size.height };
    }, key);
  };
  const tap = async key => {
    const { x, y } = await at(key);
    assert(x > 0 && x < width && y > 0 && y < height, '按钮越界 ' + key + ' ' + [x, y]);
    await page.touchscreen.tap(x, y);
    await page.waitForTimeout(90);
  };
  const shot = async key => {
    await page.waitForTimeout(160);
    await page.screenshot({ path: 'cocos/local/game-' + width + '-' + key + '.png' });
  };
  const start = async () => {
    await page.goto('http://localhost/index.html');
    await page.evaluate(async () => {
      const cc = window.ccGame = await window.System.import('cc');
      window.find = key => cc.find('Canvas/' + key);
      window.textAt = key => window.find(key)?.getComponent(cc.Label)?.string;
      window.save = () => {
        const root = 'ninjaWars.v2';
        const head = JSON.parse(localStorage.getItem(root + '.active'));
        if (!head) return JSON.parse(localStorage.getItem(root));
        let data = '';
        for (let i = 0; i < head.count; i++) data += localStorage.getItem(root + '.' + head.slot + '.' + i);
        return JSON.parse(data).progress;
      };
    });
    await wait('Game/Cabinet/Lever');
  };
  const drag = async (distance = 111, cancel = false) => {
    const pos = await at('Game/Cabinet/Lever');
    const send = (type, touchPoints) => touch.send('Input.dispatchTouchEvent', { type, touchPoints });
    const finger = dy => ({ x: pos.x, y: pos.y + (dy - 54) * width / 390, id: 1 });
    await send('touchStart', [finger(0)]);
    for (let i = 1; i <= 6; i++) await send('touchMove', [finger(distance * i / 6)]);
    await send(cancel ? 'touchCancel' : 'touchEnd', []);
  };
  const read = () => page.evaluate(() => window.save());
  const close = async () => {
    await page.close();
    assert.deepEqual(errors.slice(0, 4), []);
  };
  return { page, tap, drag, wait, shot, start, close, read };
}

/** @param run 测试入口。@returns 无。即使失败也退出无头浏览器。 */
async function check(run) {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  try { await run(browser); } finally { await browser.close(); }
}
module.exports = { player, check };
