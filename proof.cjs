// 检查网页版手册，并从同一封面导出横版宣传图。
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
    const output = path.join(__dirname, 'output');
    fs.mkdirSync(output, { recursive: true });
    for (const [width, height] of [[390, 844], [360, 640], [1120, 922]]) {
      await page.setViewportSize({ width, height });
      const overflow = await page.locator('section').evaluateAll(sections =>
        sections.filter(el => el.scrollWidth > el.clientWidth + 1).map(el => el.id));
      if (overflow.length) throw Error(width + ' 手册横向溢出 ' + overflow);
    }
    await page.addStyleTag({
      content: `
      .splash {width:960px;height:540px;align-self:center;}
      .splash img {top:1%;width:58%;right:0;}
      h1 {left:8%;width:39%;}
    `,
    });
    await page.locator('.splash').screenshot({ path: path.join(output, 'Moonlit-Rally.png') });
    console.log('网页手册与 1920 × 1080 宣传图检查完成');
  } finally {
    await browser.close();
  }
})();
