'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { chromium } = require(require.resolve('playwright-core', { paths: [process.cwd(), '.test'] }));
const { testSite } = require('./https.cjs');
const dir = path.resolve('cocos/build/web-mobile');

/**
 * 见证真正的 Cocos Web 发布包在两档屏幕的点击、附件、原生 Spine 命中与复用。
 * @param {object} browser 独立 Chrome。
 * @param {object} site 测试 HTTPS 图片服务。传 null 时不注入任何测试配置。
 * @returns {Promise<void>} 失败保留异常，截图不进入游戏资源。
 */
async function exercise(browser, site) {
  const width = site ? 360 : 390;
  const height = site ? 640 : 844;
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: true, isMobile: true });
  const errors = [], files = [];
  page.setDefaultTimeout(10000);
  page.on('pageerror', e => { errors.push(e.message); console.error(e.message.slice(0, 220)); });
  page.on('requestfailed', r => errors.push(r.url().slice(0, 100) + ' ' + r.failure()?.errorText));
  page.on('console', msg => {
    if (!['error', 'warning'].includes(msg.type())) return;
    if (site?.fail && /503|4930/.test(msg.text())) return;
    if (msg.type() === 'error') errors.push(msg.text().slice(0, 180));
    else console.warn(msg.text().slice(0, 170));
  });
  // 仅拦截本地发布目录的文件。远端图片由 Chromium 通过 TLS 实际请求。
  const host = site ? new URL(site.url).origin : 'https://localhost';
  await page.route(host + '/**', async route => {
    const url = new URL(route.request().url());
    if (site && ['/index.html', '/m1/bridge.png'].includes(url.pathname)) return route.continue();
    const file = path.resolve(dir, '.' + url.pathname);
    if (!file.startsWith(dir + path.sep) || !fs.existsSync(file)) return route.abort();
    files.push(url.pathname);
    if (site && url.pathname.startsWith('/assets/resources/import/') && file.endsWith('.json')) {
      const body = fs.readFileSync(file, 'utf8').replace('{"bridgeUrl":"","adUnitId":""}',
        JSON.stringify({ bridgeUrl: site.url, adUnitId: 'adunit-test' }));
      return route.fulfill({ body, contentType: 'application/json' });
    }
    return route.fulfill({ path: file });
  });
  await page.goto(host + '/index.html');
  await page.evaluate(async () => {
    const cc = window.engine = await window.System.import('cc');
    window.find = path => cc.find('Canvas/' + path);
    window.textAt = path => window.find(path)?.getComponent(cc.Label)?.string;
    window.stage = 'Rehearsal/Arena/';
    window.events = [];
    // 旁路观察原生派发，仍让原监听处理。不创建、修改或手动推进骨架事件。
    const proto = cc.sp.Skeleton.prototype;
    const on = proto.setTrackEventListener;
    proto.setTrackEventListener = function (entry, listener) {
      return on.call(this, entry, (track, event) => {
        window.events.push([track.animation.name, event.data.name, +event.time.toFixed(2)]);
        listener(track, event);
      });
    };
  });
  if (site) await page.evaluate(() => {
    window.ad = { shows: 0, load: async () => {}, show: async () => { window.ad.shows++; },
      onLoad() {}, onError() {}, onClose(fn) { window.ad.close = fn; } };
    window.wx = { createRewardedVideoAd: () => window.ad };
  });
  await page.waitForFunction(() => window.textAt('Opening/Status')?.includes('就绪'));
  const shot = name => page.screenshot({ path: 'cocos/local/m1-' + width + '-' + name + '.png' });
  const wait = path => page.waitForFunction(p => !!window.find(p)?.activeInHierarchy, path);
  const tap = async path => {
    await wait(path);
    const { x, y } = await page.evaluate(p => {
      const box = window.find(p).getComponent(window.engine.UITransform).getBoundingBoxToWorld();
      const size = window.engine.view.getVisibleSize();
      return { x: box.center.x * innerWidth / size.width, y: innerHeight * (1 - box.center.y / size.height) };
    }, path);
    await page.touchscreen.tap(x, y);
  };
  const a = 'Rehearsal/Arena/';
  const wallet = 'Rehearsal/WalletDialog/Sheet/';
  const open = async () => {
    await tap('Game/Header/Settings');
    await tap('Game/Settings/Border/Sheet/Training');
  };
  await page.touchscreen.tap(width / 2, height / 2);
  await open();
  if (site) {
    await wait('Rehearsal/Loading/Retry');
    assert.deepEqual(site.history, [503]);
    await shot('retry');
    site.fail = false;
    await tap('Rehearsal/Loading/Retry');
  }
  await wait(a + 'Play');
  assert.equal(files.some(url => url.startsWith('/assets/scenery/')), !site);
  const actors = await page.evaluate(() => {
    const children = window.find(window.stage + 'Squad').children;
    return children.map(n => {
      const sk = n.getComponent(window.engine.sp.Skeleton);
      return [n.name, sk.skeletonData.textures[0].uuid, sk.skeletonData.name, !!sk.findBone('head'), !!sk.findBone('grip')];
    });
  });
  const fighters = actors.filter(([n]) => ['combat-0', 'combat-1', 'combat-2', 'combat-12'].includes(n));
  assert.equal(fighters.length, 4);
  assert.equal(new Set(fighters.map(f => f[1])).size, 1);
  assert(fighters.every(f => f[3] && f[4]));
  assert.equal(actors.find(f => f[0] === 'combat-8')[3], true);
  await page.waitForTimeout(320);
  await shot('team');
  await tap(a + 'Play');
  await tap(a + 'Action0');
  await page.waitForFunction(() => window.find(window.stage + 'Squad/signs').active);
  await page.waitForTimeout(820);
  await shot('lotus');
  await page.waitForFunction(() => window.textAt(window.stage + 'Status')?.includes('狐火 · 完成'));
  const hits = await page.evaluate(() => window.events);
  assert.deepEqual(hits, [['attack', 'hit', 0.29], ['awaken', 'hit', 1.41], ['skill', 'hit', 0.6]]);
  assert.equal(await page.evaluate(() => window.textAt(window.stage + 'Hits')), '命中 3 次');
  await tap(a + 'Mode');
  await wait(a + 'Portrait');
  const portraits = new Set();
  for (const id of [0, 1, 2]) {
    await tap(a + 'Action' + id);
    await tap(a + 'Play');
    await page.waitForTimeout(270);
    const portrait = await page.evaluate(() => {
      const sk = window.find(window.stage + 'Portrait').getComponent(window.engine.sp.Skeleton);
      const data = sk.skeletonData;
      return [data.name, data.textures[0].uuid, data.skeletonJson.skins[0].attachments.figure.figure.type, sk.getCurrent(0).animation.name];
    });
    assert.equal(portrait[0], 'hero-' + id);
    assert.deepEqual(portrait.slice(2), ['mesh', 'focus']);
    portraits.add(portrait[1]);
    await shot('portrait-' + id);
  }
  assert.equal(portraits.size, 1);
  await tap(a + 'Mode');
  await tap(a + 'Navbar/Wallet');
  await wait(wallet + 'Notice');
  if (site) {
    for (const done of [false, true]) {
      await tap(wallet + 'Watch');
      await page.evaluate(done => {
        window.ad.close({ isEnded: done });
        window.ad.close({ isEnded: true });
      }, done);
      const balance = await page.evaluate(p => window.textAt(p), wallet + 'Balance');
      assert.equal(balance, done ? '1,680 红玉' : '680 红玉');
    }
    assert.equal(await page.evaluate(() => window.ad.shows), 2);
  } else {
    assert.equal(await page.evaluate(p => window.find(p).active, wallet + 'Watch'), false);
    await shot('wallet');
  }
  await tap(wallet + 'Daily');
  await page.waitForTimeout(350);
  await tap(wallet + 'Exchange');
  assert.equal(await page.evaluate(p => window.textAt(p), wallet + 'Stock'), '铜钱 14800    抽卡券 36');
  await tap(wallet + 'Dismiss');
  const back = async () => {
    await tap(a + 'Navbar/Back');
    await wait('Game/Cabinet');
    await page.waitForFunction(() => !['gallery', 'scenery', 'arena'].some(k => window.engine.assetManager.getBundle(k)));
  };
  await back();
  await open();
  await wait(a + 'Play');
  await tap(a + 'Navbar/Wallet');
  await wait(wallet + 'Notice');
  assert.equal(await page.evaluate(p => window.textAt(p), wallet + 'Stock'), '铜钱 14800    抽卡券 36');
  await tap(wallet + 'Dismiss');
  await tap(a + 'Action0');
  await page.waitForFunction(() => window.events.length >= 4);
  assert.deepEqual(await page.evaluate(() => window.events[3]), hits[0]);
  await back();
  if (site) {
    assert.deepEqual(site.history, [503, 200, 200]);
    assert.equal(site.bytes, fs.statSync('cocos/assets/bundles/scenery/bridge.png').size * 2);
    site.fail = true;
    await open();
    await tap('Rehearsal/Loading/Local');
    await wait(a + 'Play');
    assert(files.some(url => url.startsWith('/assets/scenery/')));
    await back();
  }
  assert.deepEqual(errors, []);
  console.log(width, height, 'Spine', hits, site ? { https: site.history, bytes: site.bytes } : '本地分包', '重进、立绘与钱包通过');
  await page.close();
}

(async () => {
  const site = await testSite();
  const browser = await chromium.launch({ channel: 'chrome', args: [
    '--enable-unsafe-swiftshader', '--ignore-certificate-errors-spki-list=' + site.pin,
  ] });
  try {
    await exercise(browser, site);
    await exercise(browser, null);
  } finally {
    await browser.close();
    site.close();
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
