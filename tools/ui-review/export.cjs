'use strict';
// 从 capture.cjs 的真实截图导出 2 倍图。手册已随项目提供 PNG 版，逐屏核对后直接复用。
const fs = require('node:fs');
const { chromium } = require(require.resolve('playwright-core', { paths: [process.cwd(), '.test'] }));
const { root: manual, ids } = require('./manual.cjs');
const root = 'output/Moonrise-Review';
const source = process.argv.slice(2).find(arg => arg !== '--check') || 'game';
if (!/^[a-z0-9-]+$/i.test(source)) throw Error('截图目录名称无效');
const baseline = source === 'before';
const checkOnly = process.argv.includes('--check');

/** @param {string} filename 截图路径。@returns {string} 只在离线浏览器中解码的图像。 */
function png(filename) {
  return 'data:image/png;base64,' + fs.readFileSync(filename).toString('base64');
}

/**
 * @param {string[]} images 手册页面截图、手册归档图、本次游戏截图。
 * @returns {Promise<object>} 等比缩至 1/4 宽后 RGB 通道平均绝对差及原尺寸的 WebP。
 */
async function examine(images) {
  const [actual, proof, game] = await Promise.all(images.map(async url => {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  }));
  const canvas = document.createElement('canvas');
  canvas.width = game.width;
  canvas.height = game.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(game, 0, 0);
  const encoded = canvas.toDataURL('image/webp', .94).split(',')[1];
  canvas.width /= 4;
  canvas.height /= 4;
  ctx.imageSmoothingQuality = 'high';
  const [target, saved, result] = [actual, proof, game].map(img => {
    if (img.width !== game.width || img.height !== game.height) throw Error('截图尺寸不一致');
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  });
  function difference(data) {
    let sum = 0;
    for (let i = 0; i < data.length; i += 4)
      for (let c = 0; c < 3; c++) sum += Math.abs(data[i + c] - target[i + c]);
    return +(sum * 4 / data.length / 3).toFixed(2);
  }
  return { archive: difference(saved), delta: difference(result), encoded };
}

/** @param {object} browser 临时浏览器。@param {number} width 视口宽度。@returns {Promise<void>} */
async function writeSet(browser, width) {
  const page = await browser.newPage({ offline: true });
  const out = root + '/' + (baseline ? 'before' : 'game') + '/' + width;
  const report = {};
  if (!checkOnly) fs.mkdirSync(out, { recursive: true });
  for (const id of ids) {
    const file = '/' + id + '.png';
    const { archive, delta, encoded } = await page.evaluate(examine, [
      png('.test/manual' + width + file), png(manual + '/Proof/' + width + file), png('.test/' + source + width + file),
    ]);
    report[id] = { archive, delta };
    if (archive > 3) throw Error(width + ' ' + id + ' 手册预览已更新，请同步归档图。差值 ' + archive);
    if (!checkOnly) fs.writeFileSync(out + '/' + id + '.webp', Buffer.from(encoded, 'base64'));
    if (!checkOnly && !baseline && (id === '13L' || id === '13C')) {
      const extra = '/' + id + '-extra.jpg';
      fs.copyFileSync('.test/' + source + width + extra, out + extra);
    }
  }
  fs.writeFileSync('.test/' + source + width + '/delta.json', JSON.stringify(report, null, 2));
  console.log(width, '手册归档最大通道差', Math.max(...Object.values(report).map(r => r.archive)),
    '游戏差值', Object.entries(report).map(([id, r]) => id + ' ' + r.delta).join(' / '));
  await page.close();
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    await Promise.all([360, 390].map(width => writeSet(browser, width)));
  } finally {
    await browser.close();
  }
})();
