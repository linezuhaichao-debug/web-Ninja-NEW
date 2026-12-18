// Run after updating art. Print from local sources with Chrome + playwright-core.
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(
  require.resolve('playwright-core', { paths: [__dirname, path.join(__dirname, '.test')] }),
);

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const page = await browser.newPage({
      viewport: { width: 1120, height: 922 },
      deviceScaleFactor: 2,
      offline: true,
    });
    page.on('pageerror', (error) => {
      throw error;
    });
    await page.goto(pathToFileURL(path.join(__dirname, 'ArtBible.html')).href);
    await page.evaluate(() => readyForPrint);
    await page.emulateMedia({ media: 'print' });
    const gaps = await page
      .locator('section')
      .evaluateAll((els) =>
        els.map((el) => [
          el.id,
          Math.round(el.getBoundingClientRect().bottom - el.lastElementChild.getBoundingClientRect().bottom),
        ]),
      );
    console.log('Print margins', gaps);
    const output = path.join(__dirname, 'output');
    fs.mkdirSync(path.join(output, 'pdf'), { recursive: true });
    await page.pdf({
      path: path.join(output, 'pdf', 'NinjaWars-Art-Bible.pdf'),
      printBackground: true,
      preferCSSPageSize: true,
    });
    await page.emulateMedia({ media: 'screen' });
    await page.addStyleTag({
      content: `
      .splash {width:960px;height:540px;align-self:center;}
      .hero {top:-2cqw;right:1.5%;width:58%;}
      .title {left:10%;}
      .disc {top:48%;}
      h1 {font-size:15cqw;}
    `,
    });
    await page.locator('.splash').screenshot({ path: path.join(output, 'Moonlit-Rally.png') });
    if (gaps.some(([id, gap]) => gap < 16)) throw Error('Reflow the book before delivery');
  } finally {
    await browser.close();
  }
})();
