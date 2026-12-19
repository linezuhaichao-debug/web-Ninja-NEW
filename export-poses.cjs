'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(
  require.resolve('playwright-core', { paths: [__dirname, path.join(__dirname, '.test')] }),
);
const { actors, sources, originals } = require('./artwork/source.cjs');
const size = { combat: [3072, 3072, 5], beasts: [1827, 1890, 3.6] };
const save = (name, contents) => fs.writeFileSync(path.join(__dirname, name), contents);

/**
 * 每个原件只在图集中出现一次。前后肢、常态和觉醒共享纹理，分别设置旋转中心。
 * @param {object} input 已命名的图层、图集尺寸、每个逻辑单位的像素数
 * @returns {object} 纹理坐标与整张透明 PNG。每个区域四周保留至少 6 像素间距
 */
function pack({ layers, width, height, ratio }) {
  const canvas = Object.assign(document.createElement('canvas'), { width, height });
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  const regions = {};
  let x = 6,
    y = 6,
    row = 0;
  const tiles = Object.entries(layers).map(([key, span]) => {
    const original = window.materials[key];
    const scale = Math.min(1, (ratio * span) / Math.max(original.width, original.height));
    return { key, original, w: Math.ceil(original.width * scale), h: Math.ceil(original.height * scale) };
  });
  for (const { key, original, w, h } of tiles.sort((a, b) => b.h - a.h)) {
    if (x + w + 6 > width) {
      x = 6;
      y += row + 12;
      row = 0;
    }
    if (y + h + 6 > height) throw Error('图集溢出 ' + key + ' ' + (y + h));
    ctx.drawImage(original, x, y, w, h);
    regions[key] = [x, y, w, h];
    x += w + 12;
    row = Math.max(row, h);
  }
  return { regions, png: canvas.toDataURL().split(',')[1], used: y + row };
}

/** @returns {Promise<void>} 验证所有原稿，通过后同步导出 Spine 和网页的纹理、轴心与局部旋转 */
async function build() {
  const layers = { combat: {}, beasts: {} };
  for (const role of Object.values(actors)) {
    for (const pose of Object.values(role)) {
      for (const [key, , , w, h] of Object.values(pose)) {
        const set = layers[sources[key].group];
        // 特写保留更多原画细节，共用原件仍只打包一次。pack 会把上限限制在原稿分辨率。
        set[key] = Math.max(set[key] || 0, Math.max(w, h) * (sources[key].closeUpScale ?? 1));
      }
    }
  }
  const browser = await chromium.launch({ channel: 'chrome' });
  const pages = {};
  try {
    const page = await browser.newPage({ offline: true });
    await originals(page, path.join(__dirname, 'output/Moonrise-Parts'));
    for (const [group, [width, height, ratio]] of Object.entries(size))
      pages[group] = await page.evaluate(pack, { layers: layers[group], width, height, ratio });
  } finally {
    await browser.close();
  }
  const lookup = {};
  for (const [name, [width, height]] of Object.entries(size)) {
    const { regions, png, used } = pages[name];
    const texture = name === 'combat' ? 'duel' : 'beasts';
    console.log(texture, Object.keys(regions).length, used);
    save('assets/' + texture + '.png', Buffer.from(png, 'base64'));
    const lines = [
      '../assets/' + texture + '.png',
      'size: ' + width + ',' + height,
      'format: RGBA8888',
      'filter: Linear,Linear',
      'repeat: none',
    ];
    Object.assign(lookup, regions);
    for (const [key, [x, y, w, h]] of Object.entries(regions))
      lines.push(
        key,
        '  rotate: false',
        '  xy: ' + x + ', ' + y,
        '  size: ' + w + ', ' + h,
        '  orig: ' + w + ', ' + h,
        '  offset: 0, 0',
        '  index: -1',
      );
    save('spine/' + name + '.atlas', lines.join('\n') + '\n');
  }
  const data = Object.entries(actors).map(([id, variant]) => {
    for (const parts of Object.values(variant))
      for (const value of Object.values(parts)) value.splice(8, 0, ...lookup[value[0]]);
    return '  ' + id + ': ' + JSON.stringify(variant);
  });
  save(
    'poseData.js',
    "'use strict';\n// export-poses.cjs 生成。路径、轴心、尺寸、中心偏移、旋转、图集矩形、左右镜像。\nconst poseData = {\n" +
      data.join(',\n') +
      "\n};\nif(typeof module!=='undefined') module.exports=poseData;\n",
  );
}
build();
