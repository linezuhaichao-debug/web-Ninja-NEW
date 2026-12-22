'use strict';
const { chromium } = require(require.resolve('playwright-core', { paths: [process.cwd(), '.test'] }));
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const assert = require('node:assert/strict');

/** @returns 无。以另一台电脑直接双击 HTML 的方式核对图片、指标、页码、叠图和切换尺寸。 */
async function verify() {
  const browser = await chromium.launch({ channel:'chrome' });
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror',err => errors.push(err.message));
    await page.goto(pathToFileURL(path.resolve('docs/cocos-wechat/compare.html')).href);
    const result = await page.evaluate(async () => {
      const ids = Array.from(document.querySelector('#scene').options, opt=>opt.value);
      const out = [];
      for (const w of [390,360]) {
        const size = document.querySelector('#size');
        size.value = String(w);
        size.dispatchEvent(new Event('change'));
        for (const id of ids) {
          const scene = document.querySelector('#scene');
          scene.value = id;
          scene.dispatchEvent(new Event('change'));
          const images = Array.from(document.querySelectorAll('section img'));
          if (images.length !== 2) throw new Error('需要并排对照');
          for (const img of images) {
            await img.decode();
            if (img.naturalWidth!==w || img.naturalHeight!==(w===390?844:640)) throw new Error(img.src);
          }
          const row = window.pixelReport[w][id];
          if (!Number.isFinite(row.mae) || !document.querySelector('#metric').textContent.includes(String(row.mae))) {
            throw new Error('指标缺失 '+w+'/'+id);
          }
          out.push({w,id});
        }
      }
      return out;
    });
    assert.equal(result.length,96);
    await page.click('#toggle');
    await page.locator('#mix').fill('35');
    assert.equal(await page.locator('section.overlay').evaluate(el=>el.style.getPropertyValue('--cut')),'35%');
    await page.click('#toggle');
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.locator('#scene').inputValue(),'01');
    assert.deepEqual(errors,[]);
    console.log('离线对照 96 组图片、分辨率、指标和叠图操作通过');
  } finally { await browser.close(); }
}
verify().catch(error=>{console.error(error);process.exitCode=1;});
