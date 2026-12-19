'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(
  require.resolve('playwright-core', { paths: [__dirname, path.resolve(__dirname, '../.test')] }),
);
const root = path.resolve(__dirname, '..');
/**
 * @returns {Promise<void>} 按战斗编号把五张完整竖画等比排成一页。大图用于实战，小图用于预览对照。
 * 图集不切掉原画四周，实际取景由 clanLandscape 按视口和镜头进度决定。
 */
async function packRealms() {
  const files = ['sakura', 'hammer', 'moth', 'thunder', 'mirror'].map((name) =>
    path.join(root, 'design/moonrise/realms', name + '.png'),
  );
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const page = await browser.newPage({ offline: true });
    const pages = await page.evaluate(
      async (sources) => {
        const images = await Promise.all(
          sources.map(async (src) => {
            const img = Object.assign(new Image(), { src });
            await img.decode();
            if (img.width * 3 !== img.height * 2) throw Error('需要 2:3 的独立竖画');
            return img;
          }),
        );
        return [768, 384].map((w) => {
          const h = w * 1.5;
          const canvas = Object.assign(document.createElement('canvas'), {
            width: w * images.length,
            height: h,
          });
          const ctx = canvas.getContext('2d');
          ctx.imageSmoothingQuality = 'high';
          images.forEach((img, i) => ctx.drawImage(img, w * i, 0, w, h));
          return canvas.toDataURL(w === 768 ? 'image/webp' : 'image/png', 0.9).split(',')[1];
        });
      },
      files.map((p) => 'data:image/png;base64,' + fs.readFileSync(p, 'base64')),
    );
    ['assets/clan-realms.webp', 'design/moonrise/five-realms.png'].forEach((file, i) =>
      fs.writeFileSync(path.join(root, file), Buffer.from(pages[i], 'base64')),
    );
  } finally {
    await browser.close();
  }
}
packRealms();
