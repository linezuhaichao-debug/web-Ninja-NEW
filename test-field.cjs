// Run after node bundle.cjs with Chrome and playwright-core installed.
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(
  require.resolve('playwright-core', { paths: [__dirname, path.join(__dirname, '.test')] }),
);

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 577, height: 927 }, offline: true });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(pathToFileURL(path.join(__dirname, 'NinjaWars.html')).href);
    const count = await page.evaluate(() => {
      s.cleared = stages.length;
      return stages.length;
    });
    const click = (action) => page.locator('[data-do="' + action + '"]').first().click({ timeout: 4000 });
    await click('nav:4');
    for (let i = 0; i < count; i++) {
      await click('stage:' + i);
      await click('start');
      await page.locator('.duel').evaluate(async (el) => {
        for (const layer of [null, '::after']) {
          const bg = getComputedStyle(el, layer).backgroundImage;
          const src = bg.match(/url\("([^"]+)"\)/)?.[1];
          if (!src || !/^(blob|data):/.test(src)) throw Error('Missing offline image on ' + (layer || '.duel'));
          const image = new Image();
          image.src = src;
          await image.decode();
          if (!image.naturalWidth || !image.naturalHeight) throw Error('Empty scenery');
        }
      });
      console.log(await page.locator('.raidTools h2').innerText(), 'background and floor passed');
      await click('pause');
      assert.equal(await page.locator('#teamView .memberRow:visible').count(), 4);
      if (i === 0) {
        await click('inspect:rules');
        assert.equal(await page.locator('#rulesView .ruleList li:visible').count(), 10);
        assert.match(await page.locator('#rulesView').innerText(), /崩山锤[\s\S]*削韧翻倍/);
        assert.match(await page.locator('#rulesView').innerText(), /前 4 波为普通敌人，第 5 波首领单独登场/);
        assert.equal(await page.locator('#teamView').isVisible(), false);
        assert.equal(await page.locator('.decision .scrollRow').count(), 0);
        await click('resume');
        await click('scrolls');
        assert.equal(await page.locator('.emptyScrolls').isVisible(), true);
        assert.equal(await page.locator('.decision [role=tab], .decision [data-do=retreat]').count(), 0);
        await click('resume');
        await click('pause');
        assert.equal(await page.locator('#teamTab').getAttribute('aria-selected'), 'true');
        assert.equal(await page.locator('#teamView').isVisible(), true);
      }
      await click('retreat');
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})();
