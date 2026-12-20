'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { fileURLToPath, pathToFileURL } = require('node:url');
const root = path.resolve(__dirname, '../..');
const { chromium } = require(require.resolve('playwright-core', { paths: [root, path.join(root, '.test')] }));
const wiki = pathToFileURL(path.join(root, 'DesignWiki.html')).href;
const checkSpine = require('./test-spine.cjs');
const checkKit = require('./test-kit.cjs');

/**
 * 在惰性模板里逐篇渲染，防止所有图集、录像和动作播放器同时启动。
 * @returns {string[]} 站内文档、原图、附件与正文引用的本地文件地址。
 */
function references() {
  const targets = new Set();
  const template = document.createElement('template');
  // 图解的每个角色和原制作记录分别有专属附件，默认页面只呈现一个角色。
  for (const doc of library.values()) {
    const pages = doc.roles ? [...doc.roles.map(r => ({ role: r.id })), { notes: 1 }] : [{}];
    template.innerHTML = pages.map(query => reader(doc, new URLSearchParams(query))).join('');
    for (const node of template.content.querySelectorAll('[src],[href]')) {
      const ref = node.getAttribute('href') || node.getAttribute('src');
      if (ref.startsWith('#')) {
        const id = ref.slice(1).split('?')[0];
        if (!(library.has(id) || Object.hasOwn(groups, id))) throw Error(doc.id + ' 指向未收录条目 ' + id);
      } else {
        const url = new URL(ref, location.href);
        if (url.protocol === 'file:') targets.add(url.href);
      }
    }
  }
  return [...targets];
}

/**
 * @param {import('playwright-core').Browser} browser 临时无网络 Chrome。
 * @returns {Promise<void>} 验证桌面入口、站内导航、搜索、复制内容、图像放大与手册加载。
 */
async function check(browser) {
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, offline: true });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('requestfailed', req => {
    if (!req.failure()?.errorText.includes('ERR_ABORTED')) errors.push(req.url().slice(0, 120));
  });
  // 拦截写入，只核对内容，不接触用户的系统剪贴板。
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', {
    value: { writeText: async text => { window.copied = text; } },
  }));
  page.setDefaultTimeout(10000);
  await page.goto(wiki);
  const links = await page.evaluate(references);
  const missing = links.filter(link => !fs.existsSync(fileURLToPath(link)));
  assert.deepEqual(missing, []);
  for (const width of [1024, 1366, 1920]) {
    await page.setViewportSize({ width, height: 820 });
    assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
  }
  await page.locator('#trail [href="#state"]').click();
  await page.locator('.paper table').waitFor();
  await page.locator('.paper a[href="#compare?screen=08C"]').click();
  const frame = page.frameLocator('iframe');
  await frame.locator('#page08C[aria-current]').waitFor();
  const compare = page.frames().find(f => f.url().includes('Moonrise-Review/index.html'));
  const checked = await compare.evaluate(async () => {
    let count = 0;
    for (const size of document.querySelectorAll('button[data-width]')) {
      size.click();
      for (const id of ids) {
        history.replaceState(null, '', '#' + id);
        render();
        const img = document.querySelector('#after img');
        await img.decode();
        if (img.naturalWidth !== Number(size.dataset.width) * 2 ||
            img.naturalHeight !== (size.dataset.width === '390' ? 844 : 640) * 2)
          throw Error('实机图尺寸异常 ' + img.src);
        count++;
      }
    }
    return count;
  });
  assert.equal(checked, 96);
  await page.locator('#expand').click();
  assert.ok(await page.locator('body.focus').count());
  await page.locator('#expand').click();
  assert.equal(await page.locator('body.focus').count(), 0);
  await page.locator('#catalog a[href="#home"]').click();
  await page.locator('.book.motion-book').click();
  await frame.locator('canvas').first().waitFor({ state: 'attached' });
  await page.locator('#catalog a[href="#home"]').click();
  await page.locator('.book.art-book').click();
  await frame.locator('#moves tbody tr').first().waitFor({ state: 'attached' });
  const book = page.frames().find(f => f.url().includes('ArtBible.html'));
  await book.evaluate(() => readyForPrint);
  assert.equal(await frame.locator('#moves tbody tr').count(), 11);
  assert.equal(await frame.locator('#moves img').count(), 22);
  assert.equal(await frame.locator('.screen img').count(), 4);
  const input = page.locator('#find input');
  await input.pressSequentially('红莲一闪', { delay: 45 });
  await page.locator('.row[href^="#prompt-lotus?"]').click();
  await page.locator('mark').waitFor();
  await page.goto(wiki + '#prompt-ui');
  await page.locator('#chapters').selectOption('asset1');
  assert.equal(await page.locator('.prompt img').count(), 17);
  await page.locator('#asset1 [data-copy]').click();
  assert.equal(await page.evaluate(() => window.copied), await page.locator('#asset1 pre').textContent());
  await page.locator('#asset1 .thumbnail').click();
  await page.locator('dialog[open]').waitFor();
  await page.keyboard.press('Escape');
  await page.goto(wiki + '#screens');
  assert.equal(await page.locator('.gallery figure').count(), 48);
  await page.goto(wiki + '#world-guide');
  await page.locator('#chapters').waitFor();
  assert.ok(await page.locator('#chapters option').count() >= 18);
  await checkKit(page, wiki);
  await checkSpine(page, wiki);
  assert.deepEqual(errors, []);
  console.log('离线目录、桌面布局、三册、96 张实机图、搜索、复制、放大通过。已核对本地链接', links.length);
}

(async () => {
  execFileSync(process.execPath, [path.join(__dirname, 'build.cjs'), '--check'], { stdio: 'inherit' });
  execFileSync(process.execPath, [path.join(root, 'design/ui-kit/src/catalog.cjs'), '--check'], { stdio: 'inherit' });
  const browser = await chromium.launch({ channel: 'chrome' });
  try { await check(browser); }
  finally { await browser.close(); }
})();
