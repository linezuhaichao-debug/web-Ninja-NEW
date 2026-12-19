'use strict';
const fs = require('node:fs');
const path = require('node:path');

/**
 * 从九格特效原件导出游戏与动作册共用的透明图集。保持等比，圆形笔触不会随画稿外框拉伸。
 * @param {object} page 已装入 sheetPieces 的离线导出页
 * @returns {Promise<void>} 每格 384 像素，净边四周至少 4 像素，保留飞墨与碎屑
 */
module.exports = async function exportElements(page) {
  const root = path.resolve(__dirname, '..');
  const file = path.join(root, 'design/moonrise/parts/contract-fx.png');
  const png = 'data:image/png;base64,' + fs.readFileSync(file, 'base64');
  const encoded = await page.evaluate(async src => {
    const image = Object.assign(new Image(), { src });
    await image.decode();
    const sheet = Object.assign(document.createElement('canvas'), { width: 1152, height: 1152 });
    const c = sheet.getContext('2d');
    c.imageSmoothingQuality = 'high';
    sheetPieces(image, 'contract-fx').forEach((part, i) => {
      const k = 376 / Math.max(part.width, part.height);
      const w = part.width * k, h = part.height * k;
      c.drawImage(part, 384 * (i % 3) + (384 - w) / 2, 384 * Math.floor(i / 3) + (384 - h) / 2, w, h);
    });
    return sheet.toDataURL('image/webp', .96);
  }, png);
  if (!encoded.startsWith('data:image/webp;')) throw Error('浏览器无法导出契约兽特效');
  fs.writeFileSync(path.join(root, 'assets/contract-elements.webp'), Buffer.from(encoded.split(',')[1], 'base64'));
};
