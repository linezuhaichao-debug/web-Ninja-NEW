'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(
  require.resolve('playwright-core', { paths: [__dirname, path.join(__dirname, '.test')] }),
);

/**
 * 每秒取 60 个采样点，检查真实渲染的身体与轮廓。关闭弹道、镜头和背景，以免特效掩盖静止的角色。
 * @param {string[]} sources 两张原始战斗图集的数据网址，避免 file 协议下画布无法读取像素
 * @returns {Promise<object[]>} 每人的不同画面数、头部姿态数及相邻帧最大轮廓差异
 */
async function inspect(sources) {
  const images = await Promise.all(
    sources.map(async (src) => {
      const img = Object.assign(new Image(), { src });
      await img.decode();
      return img;
    }),
  );
  const canvas = Object.assign(document.createElement('canvas'), { width: 360, height: 260 });
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.translate(155, 210);
  // 捕获纹理采样区域。即使两个姿势轮廓相近，中途改换附件也会被检出。
  const paint = ctx.drawImage.bind(ctx);
  const parts = [];
  ctx.drawImage = (...args) => {
    parts.push(args.slice(1, 5).join(','));
    paint(...args);
  };
  return [...document.querySelectorAll('nav [data-key]')].map((btn) => {
    const id = Number(btn.dataset.key);
    const beast = id >= 7 && id <= 11;
    const render = createPuppet(id, images[Number(beast)], true);
    const hashes = new Set(),
      heads = new Set();
    let textures,
      last,
      peak = 0,
      at = 0;
    for (let f = 0; f <= 120; f++) {
      parts.length = 0;
      ctx.clearRect(-155, -210, 360, 260);
      const joints = render(ctx, 'awaken', f / 60);
      const { x, y, r } = joints[beast ? 'pose_head' : 'head'];
      heads.add([x, y, r].map((v) => v.toFixed(3)).join(','));
      textures ??= parts.join('|');
      if (!textures || textures !== parts.join('|')) throw Error('附件跳变 ' + id + ' 帧 ' + f);
      const pixels = new Uint32Array(ctx.getImageData(0, 0, 360, 260).data.buffer);
      let hash = 2166136261,
        area = 0,
        delta = 0;
      for (let i = 0; i < pixels.length; i++) {
        hash = Math.imul(hash ^ pixels[i], 16777619);
        const a = Number(pixels[i] >>> 24 >= 64);
        const b = last ? Number(last[i] >>> 24 >= 64) : a;
        area += a + b;
        delta += a ^ b;
      }
      if (area < 500) throw Error('角色不可见 ' + id + ' 帧 ' + f);
      if (delta / area > peak) {
        peak = delta / area;
        at = f;
      }
      hashes.add(hash);
      last = pixels;
    }
    return { id, frames: hashes.size, heads: heads.size, peak: +peak.toFixed(3), at };
  });
}

/**
 * @param {string} src 实战人形图集
 * @returns {Promise<void>} 测试两次换装。任意帧均可直接定位，无需提前触发入场事件。
 */
async function checkSwitch(src) {
  const image = Object.assign(new Image(), { src });
  await image.decode();
  const c = Object.assign(document.createElement('canvas'), { width: 360, height: 260 }).getContext('2d', {
    willReadFrequently: true,
  });
  c.translate(155, 210);
  const paint = c.drawImage.bind(c),
    names = new Map();
  for (const [key, { x, y }] of Object.entries(boardFrames)) names.set(x + ',' + y, key);
  const visible = new Set();
  c.drawImage = (...args) => {
    if (c.globalAlpha > 0.01) visible.add(names.get(args[1] + ',' + args[2]));
    paint(...args);
  };
  for (const id of combatIds) {
    const render = createPuppet(id, image, true);
    for (const reduced of [false, true]) {
      for (const time of [0, 0.033, 0.12, 0.2, 0.27, 1.31, 1.73, 1.88, 1.97, 2, 0.12]) {
        c.clearRect(-155, -210, 360, 260);
        visible.clear();
        render(c, 'awaken', time, undefined, undefined, reduced);
        const edge = Math.min(time, 2 - time);
        if (Math.abs(edge - 0.12) < 1e-4) {
          const allowed = id === 0 && !reduced ? ['strike0_cloud'] : [];
          if ([...visible].join() !== allowed.join() || c.getImageData(155, 158, 1, 1).data[3] < 245)
            throw Error('换装点缺少遮挡 ' + id + ' ' + time);
        } else if (id === 0) {
          const expected = edge < 0.12 ? 'c0_focus' : 'strike0_head';
          if (!visible.has(expected) || (visible.has('c0_focus') && visible.has('strike0_head')))
            throw Error('双重面孔或丢失角色 ' + time);
        }
      }
    }
  }
}
/** @returns {Promise<void>} 检查动作册的手机布局、逐帧键和慢放倍率，并在离线环境回放全员觉醒。 */
async function main() {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const page = await browser.newPage({
      viewport: { width: 360, height: 640 },
      offline: true,
      reducedMotion: 'reduce',
    });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(pathToFileURL(path.join(__dirname, 'Moonrise.html')).href);
    await page.waitForSelector('#plates canvas');
    await page.click('#clips [data-key="reel"]');
    await page.click('#hit');
    assert.equal(await page.textContent('#time'), '8.190 秒');
    for (const key of ['nav [data-key="10"]', '#clips [data-key="awaken"]', '#hit', '#back'])
      await page.locator(key).click();
    assert.equal(await page.textContent('#time'), '1.293 秒');
    assert.deepEqual(await page.locator('#clips button:visible').allTextContents(), [
      '对照',
      '立绘',
      '技能',
      '觉醒',
    ]);
    assert.equal(await page.getAttribute('#awakeJson', 'href'), 'spine/awaken-10.json');
    for (const key of ['#forward', '#forward', '#speed', '#speed']) await page.locator(key).click();
    assert.equal(await page.textContent('#time'), '1.327 秒');
    assert.equal(await page.textContent('#toggle'), '播放');
    assert.equal(await page.textContent('#speed'), '0.25×');
    await page.locator('#parts summary').click();
    const flask = page.locator('#pieces [data-slot="pose_flask"]');
    await flask.waitFor();
    const plate = page.locator('#plates canvas');
    const shot = async () => {
      await page.evaluate(() => window.scrollTo(0, 0));
      return plate.screenshot();
    };
    const full = await shot();
    await flask.click();
    assert.equal(await flask.getAttribute('aria-pressed'), 'false');
    assert.ok(!full.equals(await shot()), '隐藏葫芦后画面没有变化');
    await page.locator('#restore').click();
    assert.ok(full.equals(await shot()), '恢复后没有回到同一画面');
    assert.equal(await page.textContent('#time'), '1.327 秒');
    assert.ok(
      await page.evaluate(
        () =>
          document.body.scrollWidth <= innerWidth &&
          [...document.querySelectorAll('button:not([hidden])')].every(
            (b) => b.offsetHeight >= 44 && b.offsetWidth >= 44,
          ),
      ),
    );
    const sources = ['duel.png', 'beasts.png'].map(
      (file) => 'data:image/png;base64,' + fs.readFileSync(path.join(__dirname, 'assets', file), 'base64'),
    );
    const stats = await page.evaluate(inspect, sources);
    await page.evaluate(checkSwitch, sources[0]);
    console.table(stats);
    assert.equal(stats.length, 14);
    for (const s of stats) {
      assert.ok(s.frames >= 110 && s.heads >= 100, '姿势停滞 ' + s.id);
      assert.ok(s.peak < 0.4, '轮廓跳变 ' + s.id + ' 帧 ' + s.at);
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
