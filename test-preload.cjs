'use strict';
// 用与 GitHub Pages 相同的子目录和缓存时间，统计真正到达服务器的请求。
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require(
  require.resolve('playwright-core', { paths: [__dirname, path.join(__dirname, '.test')] }),
);

const base = '/web-Ninja-NEW/';
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', webp: 'image/webp', ttf: 'font/ttf' };
const requests = [];
let hold;
let failures = 0;
const server = http.createServer((req, res) => {
  const file = req.url.slice(base.length) || 'index.html';
  const type = types[path.extname(file).slice(1)];
  if (!req.url.startsWith(base) || !type || !/^[\w./-]+$/.test(file) || file.includes('..'))
    return res.writeHead(404).end();
  requests.push(file);
  if (file === 'assets/ui/bg.bag.webp' && hold) {
    const release = hold;
    hold = null;
    release(() => res.writeHead(503).end());
    return;
  }
  if (file === 'assets/ui/bg.bag.webp' && failures > 0) {
    failures--;
    return res.writeHead(503).end();
  }
  res.setHeader('Content-Type', type);
  res.setHeader('Cache-Control', 'max-age=600');
  fs.createReadStream(path.join(__dirname, file)).on('error', () => res.writeHead(404).end()).pipe(res);
});

async function checkRetry(browser) {
  const page = await browser.newPage({ viewport: { width: 360, height: 640 } });
  page.setDefaultTimeout(5000);
  const held = new Promise(resolve => { hold = resolve; });
  failures = 1;
  await page.goto('http://127.0.0.1:' + server.address().port + base, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Number(document.querySelector('.loadTrack')?.ariaValueNow) >= 99);
  assert.ok(await page.locator('nav').evaluate(nav => nav.inert));
  const release = await held;
  release();
  await page.getByRole('button', { name: '重试' }).click();
  await page.locator('#opening').waitFor({ state: 'detached' });
  assert.equal(requests.filter(file => file === 'assets/ui/bg.bag.webp').length, 3);
  assert.equal(await page.locator('nav').evaluate(nav => nav.inert), false);
  console.log('慢网等待、自动重试、手动重试通过');
  await page.close();
}

async function check(browser, width, height) {
  const page = await browser.newPage({ viewport: { width, height }, isMobile: true, hasTouch: true });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => { if (!r.ok() && !r.url().endsWith('favicon.ico')) errors.push(r.url()); });
  requests.length = 0;
  await page.goto('http://127.0.0.1:' + server.address().port + base);
  await page.locator('#opening').waitFor({ state: 'detached' });
  const loaded = requests.splice(0);
  const tap = action => page.locator('button[data-do="' + action + '"]').last().tap({ timeout: 4000 });
  for (const action of ['pool', 'close', 'nav:0', 'select:0', 'viewFigure', 'pose', 'backProfile',
    'backProfile', 'nav:1', 'nav:3', 'bag:1', 'nav:4', 'stage:0', 'start']) await tap(action);
  await page.locator('.duel canvas').waitFor();
  await page.evaluate(() => Promise.all(Array.from(document.images, img => img.decode())));
  assert.deepEqual(errors, []);
  assert.deepEqual(requests, [], '进入游戏后仍发起资源请求');
  const pieces = fs.readdirSync(path.join(__dirname, 'assets/ui')).filter(f => f.endsWith('.webp'));
  for (const file of pieces) assert.ok(loaded.includes('assets/ui/' + file), file);
  console.log(width + ' × ' + height, pieces.length, '张界面图已加载，切换界面和开战新增请求为 0');
  await page.close();
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    await checkRetry(browser);
    await check(browser, 390, 844);
    await check(browser, 360, 640);
  } finally {
    server.close();
    await browser.close();
  }
})();
