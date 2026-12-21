'use strict';
// node tools/pages/test.cjs .test/pages-site-xxxx 或 GitHub Pages URL
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const http = require('node:http');
const { chromium } = require(require.resolve('playwright-core', { paths: [process.cwd(), '.test'] }));
const target = process.argv[2];
const remote = /^https:\/\//.test(target);
const base = '/web-Ninja-NEW/';
const requests = [];
const server = http.createServer((req, res) => {
  const name = req.url.slice(base.length) || 'index.html';
  if (!req.url.startsWith(base) || !/^(index\.html|packs\/[\w-]+\.(bin|json))$/.test(name))
    return res.writeHead(404).end();
  requests.push(name);
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', name === 'index.html' ? 'text/html' : 'application/octet-stream');
  fs.createReadStream(path.join(target, name)).on('error', () => res.writeHead(404).end()).pipe(res);
});

async function visit(profile, width, height, expected) {
  const context = await chromium.launchPersistentContext(profile, {
    channel: 'chrome', headless: true, viewport: { width, height }, hasTouch: true, isMobile: true,
    reducedMotion: width === 360 ? 'reduce' : 'no-preference',
  });
  try {
    const page = context.pages()[0];
    const errors = [], fetches = [];
    page.on('pageerror', error => { errors.push(error.message); console.error(error.message); });
    page.on('request', r => { if (r.url().startsWith('http') && !r.isNavigationRequest()) fetches.push(r.url()); });
    page.on('console', message => { if (message.type() === 'warning') console.log(message.text().slice(0, 150)); });
    requests.length = 0;
    const start = Date.now();
    await page.goto(remote ? target : 'http://127.0.0.1:' + server.address().port + base);
    assert.equal(await page.title(), '转个忍者');
    const icon = await page.locator('link[rel=icon]').getAttribute('href');
    assert.ok(icon === 'data:image/png;base64,' + fs.readFileSync('output/wechat-avatar-144.png', 'base64'));
    await page.locator('#opening').waitFor({ state: 'detached', timeout: remote ? 240000 : 12000 });
    const stats = await page.evaluate(async () => {
      const store = await caches.open('ninja-wars:' + new URL('.', document.baseURI).pathname);
      return {
        images: Array.from(gameImages.values()).filter(i => i.complete && i.naturalWidth).length,
        ui: Object.keys(moonriseImages).length,
        fonts: Array.from(document.fonts, f => f.status),
        cached: (await store.keys()).length,
        bytes: performance.getEntriesByType('resource').reduce((n, r) => n + r.transferSize, 0),
      };
    });
    console.log(width, Date.now() - start, 'ms', fetches.length, 'requests', stats);
    assert.equal(stats.images, 392);
    assert.equal(stats.ui, 374);
    assert.deepEqual(stats.fonts, ['loaded', 'loaded']);
    const count = expected === 'cold' ? stats.cached : expected;
    assert.equal(new Set(fetches).size, count);
    if (!remote) assert.equal(requests.length, count + 1);
    const loaded = fetches.length;
    for (const action of ['nav:0', 'select:0', 'viewFigure', 'pose', 'backProfile', 'backProfile',
      'nav:3', 'bag:1', 'nav:1', 'nav:2', 'pool', 'close', 'daily', 'close', 'nav:4', 'stage:0', 'start']) {
      await page.locator('button[data-do="' + action + '"]').last().tap({ timeout: 5000 });
    }
    await page.locator('.duel canvas').waitFor({ timeout: 5000 });
    await page.evaluate(() => Promise.all(Array.from(document.images, image => image.decode())));
    assert.deepEqual(errors, []);
    assert.deepEqual(fetches.slice(loaded), []);
    console.log('17 次操作新增请求为 0');
    if (!remote && expected === 0) await page.evaluate(async () => {
      const store = await caches.open('ninja-wars:' + new URL('.', document.baseURI).pathname);
      const keys = await store.keys();
      await store.delete(keys[0]);
      await store.put(keys[1], new Response('bad'));
    });
  } finally {
    await context.close();
  }
}

(async () => {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'ninja-pages-test-'));
  try {
    if (!remote) await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    await visit(profile, 390, 844, 'cold');
    await visit(profile, 360, 640, 0);
    if (!remote) await visit(profile, 390, 844, 2);
  } finally {
    if (!remote) server.close();
    fs.rmSync(profile, { recursive: true, maxRetries: 5 });
  }
})();
