'use strict';
// node tests/cocos/watch.cjs。两档尺寸使用独立存储，测试广告只在各自的 localhost 页面注册。
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { check, player } = require('./player.cjs');
const build = path.resolve(process.env.COCOS_WEB_MOBILE || 'cocos/build/web-mobile');
const output = path.resolve('cocos/local/agentWallet');
const wallet = 'Game/WalletDialog/Border/Sheet/';
const mockUnit = 'adunit-localCallbackOnly';

/** @param unit 仅本次页面接受的占位广告编号。@returns 无。模拟微信组件信号，落账仍由正式钱包完成。 */
function registerVideo(unit) {
  const state = window.localVideo = { created: 0, loads: 0, shows: 0, closes: [] };
  window.wx = {
    createRewardedVideoAd(options) {
      if (options.adUnitId !== unit || !options.disableFallbackSharePage) throw Error('广告回调配置不符');
      state.created++;
      const callbacks = {};
      const ad = {
        async load() { state.loads++; callbacks.Load?.({ useFallbackSharePage: false }); },
        async show() { state.shows++; },
      };
      for (const event of ['Load', 'Close', 'Error']) {
        ad['on' + event] = fn => { callbacks[event] = fn; };
        ad['off' + event] = fn => { if (callbacks[event] === fn) delete callbacks[event]; };
      }
      state.close = isEnded => { state.closes.push(isEnded); callbacks.Close({ isEnded }); };
      return ad;
    },
  };
}

/** @param page 隔离的 Web Mobile 标签页。@returns 无。只重写序列化的 deployment 广告字段，不改硬盘产物。 */
async function intercept(page) {
  await page.route('http://localhost/assets/resources/import/**/*.json', async route => {
    const file = path.resolve(build, '.' + new URL(route.request().url()).pathname);
    if (!file.startsWith(build + path.sep) || !fs.existsSync(file)) return route.fallback();
    let found = false;
    const data = JSON.parse(fs.readFileSync(file, 'utf8'), (k, value) => {
      if (value && typeof value === 'object' && 'bridgeUrl' in value && 'adUnitId' in value) {
        value.adUnitId = mockUnit;
        found = true;
      }
      return value;
    });
    if (!found) return route.fallback();
    await page.evaluate(registerVideo, mockUnit);
    await route.fulfill({ contentType: 'application/json', body: JSON.stringify(data) });
  });
}

/** @param html 原版页面。@param ui Cocos 操作器。@param action 网页指令。@param key Cocos 热区。
 * @returns 两端屏幕中心与命中路径。点按只用原版的控件中心，不向 Cocos 的位置纠偏。 */
async function tapBoth(html, ui, action, key) {
  const button = html.locator('button[data-do="' + action + '"]:visible:not([inert] *)').last();
  await Promise.all([button.waitFor(), ui.wait(key)]);
  const rect = await button.boundingBox();
  const point = [rect.x + rect.width / 2, rect.y + rect.height / 2];
  const center = await ui.page.evaluate(path => {
    const cc = window.ccGame, target = window.find(path), pos = target.worldPosition;
    const size = cc.view.getVisibleSize();
    window.hitVideoKey = false;
    cc.find('Canvas').once(cc.Node.EventType.TOUCH_START, e => {
      window.hitVideoKey = e.target === target;
    }, undefined, true);
    return [pos.x * innerWidth / size.width, innerHeight - pos.y * innerHeight / size.height];
  }, key);
  await Promise.all([html.touchscreen.tap(...point), ui.page.touchscreen.tap(...point)]);
  assert(await ui.page.evaluate(() => window.hitVideoKey), action + ' 未命中 ' + key);
  return { action, target: key, html: point.map(Math.round), cocos: center.map(Math.round) };
}

/** @param page Cocos 页面。@returns 当前活动存档的奖励序号、版本与真实余额，不包含广告位标识。 */
async function ledger(page) {
  return page.evaluate(() => {
    const head = JSON.parse(localStorage.getItem('ninjaWars.v2.active'));
    let raw = '';
    for (let i = 0; i < head.count; i++) raw += localStorage.getItem('ninjaWars.v2.' + head.slot + '.' + i);
    const { lastAd, revision, progress } = JSON.parse(raw);
    return { lastAd, revision, rubies: progress.rubies };
  });
}

/** @param browser 测试浏览器。@param width,height CSS 视口尺寸。
 * @returns 实际测得的倒计时、触摸和存档记录。网页走原计时器，Cocos 仅由 onClose 决定结算。 */
async function exercise(browser, width, height) {
  const html = await browser.newPage({ viewport: { width, height }, isMobile: true, hasTouch: true, offline: true });
  const ui = await player(browser, width, height);
  const { page } = ui, touches = [], errors = [];
  html.setDefaultTimeout(15000);
  html.on('pageerror', error => errors.push(error.message));
  const tap = async (action, key) => touches.push(await tapBoth(html, ui, action, key));
  const open = () => tap('wallet:1', 'Game/Header/ruby');
  const close = () => tap('close', wallet + 'Close');
  const source = pathToFileURL(path.resolve('index.html')).href;
  const start = async () => {
    await Promise.all([html.goto(source), ui.start()]);
    await html.locator('#opening').waitFor({ state: 'detached' });
    await html.bringToFront();
  };
  const verify = async amount => {
    const displayed = amount.toLocaleString('en-US');
    await ui.wait(wallet + 'Watch');
    assert.equal(await html.locator('[data-modal="wallet"] .holding b').textContent(), displayed);
    assert.equal(await page.evaluate(k => window.textAt(k), wallet + 'Balance'), displayed);
  };
  // 只观察真实 DOM 变化。计时过程中不覆写 delay、系统时钟或前后台标志。
  const play = async n => {
    await html.evaluate(() => {
      window.ticks = [];
      window.observer = new MutationObserver(() => {
        const el = document.querySelector('[data-modal="rubyAd"] [role="timer"] span');
        if (el && window.ticks.at(-1)?.remaining !== Number(el.textContent)) {
          window.ticks.push({ remaining: Number(el.textContent), at: performance.now() });
        }
      });
      window.observer.observe(document.querySelector('#overlay'), { childList: true, subtree: true, characterData: true });
    });
    await tap('watchAd', wallet + 'Watch');
    await page.waitForFunction(count => window.localVideo.shows === count, n);
    await html.waitForFunction(() => window.ticks[0]?.remaining === 5);
    assert.equal((await ledger(page)).rubies, initial, '仅成功展示不得结算');
  };
  const finish = async ended => {
    await page.evaluate(ok => window.localVideo.close(ok), ended);
    await ui.wait(wallet + 'Watch');
    return html.evaluate(() => {
      window.observer.disconnect();
      return { seconds: window.ticks.map(t => t.remaining), elapsedMs: Math.round(performance.now() - window.ticks[0].at) };
    });
  };
  await intercept(page);
  await start();
  await open();
  const initial = await html.evaluate(() => s.rubies);
  await verify(initial);
  await play(1);
  await html.waitForFunction(() => window.ticks.at(-1)?.remaining === 4);
  await html.locator('[data-modal="rubyAd"] [data-do="close"]').tap();
  const early = await finish(false);
  await verify(initial);
  const cancelled = await ledger(page);
  assert.deepEqual(early.seconds, [5, 4]);
  assert.equal(cancelled.rubies, initial);
  await play(2);
  await html.locator('[data-modal="wallet"] [data-do="watchAd"]').waitFor();
  const expected = await html.evaluate(() => JSON.parse(localStorage.getItem('ninjaWars.v2')).rubies);
  assert.equal(expected, initial + 1000);
  assert.equal((await ledger(page)).rubies, initial, '网页完播不能替代 Cocos 完播信号');
  const complete = await finish(true);
  assert.deepEqual(complete.seconds, [5, 4, 3, 2, 1]);
  assert(complete.elapsedMs >= 4900, '原版倒计时异常');
  await verify(expected);
  const paid = await ledger(page);
  assert.equal(paid.lastAd, cancelled.lastAd + 1);
  assert.equal(paid.rubies, expected);
  await page.evaluate(() => window.localVideo.close(true));
  const duplicate = await ledger(page);
  assert.deepEqual(duplicate, paid, '重复关闭不应写第二次存档');
  const signals = await page.evaluate(() => {
    const { created, loads, shows, closes } = window.localVideo;
    return { created, loads, shows, closes };
  });
  assert.equal(signals.created, 1);
  assert.equal(signals.shows, 2);
  assert.deepEqual(signals.closes, [false, true, true]);
  await close();
  const header = await html.locator('header .balance').nth(1).textContent();
  assert.equal(await page.evaluate(() => window.textAt('Game/Header/ruby/Amount')), header);
  await open();
  await verify(expected);
  await close();
  await start();
  await open();
  await verify(expected);
  const restored = await ledger(page);
  assert.equal(restored.lastAd, paid.lastAd);
  assert.equal(restored.rubies, paid.rubies);
  assert.deepEqual(errors, []);
  await html.close();
  await ui.close();
  return { width, height, initial, early, complete, cancelled, paid, duplicate, restored, signals, header, touches };
}

check(async browser => {
  fs.mkdirSync(output, { recursive: true });
  for (const width of [390, 360]) {
    const result = await exercise(browser, width, width === 390 ? 844 : 640);
    fs.writeFileSync(path.join(output, 'watch-' + width + '.json'), JSON.stringify(result, null, 2) + '\n');
    console.log(width, '隔离广告回调通过', result.complete.elapsedMs, 'ms', result.initial, '→', result.restored.rubies);
  }
}).catch(error => { console.error(error); process.exitCode = 1; });
