'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(
  require.resolve('playwright-core', { paths: [__dirname, path.resolve(__dirname, '../.test')] }),
);
const root = path.resolve(__dirname, '..');
/**
 * @param {object} page 离线绘图页
 * @param {string[]} files 对应同一幅图集各列的原画路径
 * @param {Array<[string,number,number]>} outputs 目标路径、单格宽度、单格高度
 * @returns {Promise<void>} 竖版保留原画。横版从扩图等比取景，右侧主物的位置保持在约七成宽处。
 */
async function atlas(page, files, outputs) {
  const pages = await page.evaluate(async ({ sources, sizes }) => {
    const images = await Promise.all(sources.map(async src => {
      const image = Object.assign(new Image(), { src });
      await image.decode();
      if (sizes[0][0] < sizes[0][1] ? image.width * 3 !== image.height * 2 : image.width <= image.height)
        throw Error('检查场景原画方向和长宽比');
      return image;
    }));
    return sizes.map(([w, h, type]) => {
      const canvas = Object.assign(document.createElement('canvas'), { width: w * images.length, height: h });
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingQuality = 'high';
      images.forEach((img, i) => {
        const scale = Math.max(w / img.width, h / img.height);
        const sw = w / scale, sh = h / scale;
        ctx.drawImage(img, (img.width - sw) * .7, (img.height - sh) * .6, sw, sh, w * i, 0, w, h);
      });
      const url = canvas.toDataURL(type, .9);
      if (!url.startsWith('data:' + type + ';')) throw Error('当前浏览器不能编码 ' + type);
      return url.split(',')[1];
    });
  }, {
    sources: files.map(file => 'data:image/png;base64,' + fs.readFileSync(file, 'base64')),
    sizes: outputs.map(([file, w, h]) => [w, h, file.endsWith('.webp') ? 'image/webp' : 'image/png']),
  });
  outputs.forEach(([file], i) => fs.writeFileSync(path.join(root, file), Buffer.from(pages[i], 'base64')));
}

/**
 * @returns {Promise<void>} 默认只打包忍者。--spirits 按太鼓狸、雪狛、蛙仙、镰鼬的顺序导出实战和动作册图集。
 */
async function packRealms() {
  const spirits = process.argv.includes('--spirits');
  const names = spirits ? ['taiko', 'komainu', 'kaeru', 'kamaitachi'] : ['sakura', 'hammer', 'moth', 'thunder', 'mirror'];
  const directory = path.join(root, 'design/moonrise', spirits ? 'spirit-realms' : 'realms');
  const files = names.map(name => path.join(directory, name + '.png'));
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const page = await browser.newPage({ offline: true });
    await atlas(page, files, [
      [spirits ? 'assets/contract-realms.webp' : 'assets/clan-realms.webp', 768, 1152],
      [spirits ? 'design/moonrise/four-realms.png' : 'design/moonrise/five-realms.png', 384, 576],
    ]);
    if (spirits) {
      const wide = names.map(name => path.join(directory, name + '-wide.png'));
      await atlas(page, wide, [['assets/contract-vistas.webp', 800, 640]]);
    }
  } finally {
    await browser.close();
  }
}
packRealms();
