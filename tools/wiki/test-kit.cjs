'use strict';
const assert = require('node:assert/strict');
const groups = require('../../design/ui-kit/src/dialogs.cjs');
const frames = require('../../design/ui-kit/Proof/Dialogs/frames.json');
const { sprites } = require('../../design/ui-kit/Manifest/sprites.json');

/**
 * @param {import('playwright-core').Page} page 已打开的离线 Wiki。
 * @param {string} wiki 本地入口。@returns {Promise<void>} 检查隐藏条目、缩略图、弹窗底图和原位返回。
 */
module.exports = async function checkKit(page, wiki) {
  await page.goto(wiki + '#home');
  assert.ok(await page.evaluate(() => ['changes', 'kit-notes', 'timing'].every(id =>
    !library.has(id) && !document.querySelector('a[href="#' + id + '"]'))));
  await page.locator('#catalog [href="#interface"]').click();
  await page.locator('.row[href="#kit"]').click();
  const f = page.frameLocator('iframe');
  await f.locator('[data-category="Common"]').waitFor();
  assert.equal(await f.locator('a[href$=".csv"],img[src$="phones.png"],[href$="reuse.png"]').count(), 0);
  assert.equal(await f.locator('article:not([data-frame])').count(), sprites.length);
  await f.locator('button[data-bg="grid"]').click();
  await f.locator('nav a[href="#Dialogs"]').click();
  const dialogs = f.locator('article[data-frame]:visible');
  await dialogs.first().waitFor();
  assert.equal(await dialogs.count(), Object.values(groups).flat().length);
  const frame = page.frames().find(item => item.url().includes('/ui-kit/index.html'));
  // 限制并发解码，防止循环等候当前选项卡外的懒加载图片。
  await frame.evaluate(async () => {
    for (const img of document.querySelectorAll('article img')) {
      img.loading = 'eager';
      await img.decode();
      if (!img.naturalWidth || !img.naturalHeight) throw Error('无法解码 ' + img.src);
    }
  });
  for (const [group, entries] of Object.entries(groups)) {
    await f.locator('[data-filter="' + group + '"]').click();
    assert.deepEqual(await dialogs.locator('strong').allTextContents(), entries.map(row => row[1]));
    for (const [key, title] of entries) {
      const button = dialogs.locator('button[aria-label="放大' + title + '"]');
      await button.scrollIntoViewIfNeeded();
      const before = await frame.evaluate(() => scrollY);
      await button.click();
      await f.locator('dialog[open]').waitFor();
      assert.equal(await f.locator('#caption').textContent(), title);
      assert.equal(await f.locator('#large').getAttribute('alt'), title);
      assert.ok((await f.locator('#common').textContent()).includes(frames[key]));
      if (key === '14C') assert.match(await f.locator('#common').textContent(), /游戏设置、招式说明/);
      if (key === '05R') await page.keyboard.press('Escape');
      else await f.locator('#close').click();
      await f.locator('dialog').waitFor({ state: 'hidden' });
      assert.equal(await frame.evaluate(() => scrollY), before);
      assert.ok(frame.url().endsWith('#Dialogs') && page.url().endsWith('#kit'));
    }
  }
  await f.locator('[href="#Icons"]').click();
  await f.locator('[data-category="Icons"]').waitFor();
  assert.equal(await f.locator('body').getAttribute('data-bg'), 'grid');
  await page.locator('#find input').fill('确认升星');
  await page.locator('.row[href^="#kit?find="]').click();
  await f.locator('button[aria-label="放大确认升星"]').waitFor();
  assert.deepEqual(await dialogs.locator('strong').allTextContents(), ['确认升星']);
  console.log('组件原图、弹窗分组、共用底图、关闭回位与搜索直达通过。');
};
