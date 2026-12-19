'use strict';
const path = require('node:path');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');
const { chromium } = require(require.resolve('playwright-core', { paths: [__dirname, path.join(__dirname, '.test')] }));

/**
 * 在实际战斗图集上拆出指定物件和挡在前面的所有附件。使用实心像素计算可见面积，
 * 防止把藏在头后或衣物下的物件算作可见，也防止带粒子的战场掩盖骨架本身没有变化。
 * @param {string} source 本地动画图集的内联地址，允许离线逐像素检查
 * @returns {Promise<object[]>} 不含场景或外部特效的两招面积比与主要部件可见率
 */
async function compare(source) {
  const atlas = Object.assign(new Image(), { src: source });
  await atlas.decode();
  const canvas = Object.assign(document.createElement('canvas'), { width: 900, height: 520 });
  const c = canvas.getContext('2d', { willReadFrequently: true });
  const data = [];
  const items = [
    [9, [], ['avatar', 'claw', 'clawFar', 'crystal']],
    [11, ['blade', 'bladeFar'], ['avatar', 'blade', 'bladeFar']],
  ];
  for (const [id, normal, awake] of items) {
    const draw = createPuppet(id, atlas, true);
    const sizes = [], visible = {};
    for (const [i, clip] of ['skill', 'awaken'].entries()) {
      const rig = spiritRig(id, clip);
      const keys = rig.slots.map(s => s.name);
      const hit = rig.animations[clip].events[0].time;
      /** @param {number} t 动作秒数 @param {string[]} hidden 隐去的附件 @returns {Uint8ClampedArray} 两倍采样 */
      function raster(t, hidden) {
        c.clearRect(0, 0, canvas.width, canvas.height);
        c.save();
        c.translate(279, 461);
        c.scale(2, 2);
        draw(c, clip, t, null, new Set(hidden));
        c.restore();
        return c.getImageData(0, 0, canvas.width, canvas.height).data;
      }
      /** @param {Uint8ClampedArray} pixels 原件 @param {Uint8ClampedArray} [front] 前景 @returns {number} 露出的像素数 */
      function area(pixels, front) {
        let count = 0;
        for (let j = 3; j < pixels.length; j += 4) if (pixels[j] >= 128 && (!front || front[j] < 128)) count++;
        return count;
      }
      sizes.push(area(raster(hit, [])));
      for (const part of (i ? awake : normal)) {
        const key = i ? 'pose_' + part : part;
        if (!keys.includes(key)) throw Error(id + ' 缺少附件 ' + key);
        const scores = [-.05, 0, .05].map(dt => {
          const piece = raster(hit + dt, keys.filter(s => s !== key));
          const cover = raster(hit + dt, keys.slice(0, keys.indexOf(key) + 1));
          return Math.round(100 * area(piece, cover) / Math.max(1, area(piece)));
        });
        if (Math.min(...scores) < 55 || scores[1] < 65) throw Error([id, key, '遮挡', ...scores].join(' '));
        visible[key] = scores[1];
      }
    }
    const ratio = +(sizes[1] / sizes[0]).toFixed(2);
    if (!(ratio > 1.5)) throw Error(id + ' 觉醒轮廓退化 ' + ratio);
    data.push({ id, ratio, ...visible });
  }
  return data;
}

/** @returns {Promise<void>} 离线加载动作册或游戏包，失败时保留异常和兽编号 */
async function main() {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const page = await browser.newPage({ offline: true, reducedMotion: 'reduce' });
    await page.goto(pathToFileURL(path.resolve(__dirname, process.argv[2] || 'Moonrise.html')).href);
    const sheet = fs.readFileSync(path.join(__dirname, 'assets/beasts.png'), 'base64');
    console.table(await page.evaluate(compare, 'data:image/png;base64,' + sheet));
  } finally {
    await browser.close();
  }
}
main();
