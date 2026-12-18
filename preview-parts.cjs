'use strict';
const path = require('node:path');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { chromium } = require(
  require.resolve('playwright-core', { paths: [__dirname, path.join(__dirname, '.test')] }),
);
const { originals, sources } = require('./artwork/source.cjs');
const dest = (name) => path.join(__dirname, 'output', 'Moonrise-' + name);

/**
 * 在动作册页面创建静态原件总览与半速播放取样器。实际角色和特效由同一游戏播放器生成。
 * @param {object} input 原件与格号对应表、战斗图集
 * @returns {Promise<string>} 深浅底色的角色原件与绑定姿势对照图
 */
async function renderProof({ table, urls }) {
  const atlas = await Promise.all(
    urls.map(async (src) => {
      const img = Object.assign(new Image(), { src });
      await img.decode();
      return img;
    }),
  );
  const ids = [0, 1, 2, 3, 4, 5, 7, 8, 9, 10, 11, 12, 6, 23];
  const canvas = Object.assign(document.createElement('canvas'), { width: 1450, height: 14 * 150 + 62 });
  const c = canvas.getContext('2d');
  const { ink, night, slate, paper, mist, gold } = pigment;
  const box = (x, y, w, h, bg) => {
    c.fillStyle = bg;
    c.fillRect(x, y, w, h);
  };
  const write = (s, x, y, color, size) => {
    c.textAlign = 'center';
    c.fillStyle = color;
    c.font = 'bold ' + size + 'px "Microsoft YaHei",sans-serif';
    c.fillText(s, x, y);
  };
  const name = (id) => (id === 12 ? '面具兵' : names[id]);
  const rigs = {},
    pieces = {};
  for (const id of ids) {
    rigs[id] = createPuppet(id, atlas[Number(id >= 7 && id <= 11)], true);
    pieces[id] = Object.entries(table)
      .filter(([, s]) => s.sheet === String(id))
      .sort((a, b) => a[1].cell - b[1].cell)
      .map(([key]) => window.materials[key]);
  }
  const tiles = (id, x, y, size, cols) => {
    c.imageSmoothingQuality = 'high';
    pieces[id].forEach((img, i) => {
      const z = Math.min((size - 8) / img.width, (size - 8) / img.height);
      c.drawImage(
        img,
        x + (i % cols) * size + (size - z * img.width) / 2,
        y + Math.floor(i / cols) * size + (size - z * img.height) / 2,
        z * img.width,
        z * img.height,
      );
    });
  };
  const draw = (id, x, y, w, h, clip, t, z, cx, cy) => {
    c.save();
    c.beginPath();
    c.rect(x, y, w, h);
    c.clip();
    c.translate(x + cx, y + cy);
    c.scale(z, z);
    rigs[id](c, clip, t);
    c.restore();
  };
  box(0, 0, canvas.width, canvas.height, ink);
  write('晴岚月轮    ／    透明原件', 221, 41, paper, 28);
  write('待机', 1060, 41, gold, 24);
  write('觉醒    ·    1.31 秒', 1304, 41, gold, 24);
  for (const [i, id] of ids.entries()) {
    const y = 62 + i * 150;
    box(0, y, 88, 146, night);
    write(name(id), 44, y + 80, paper, 20);
    box(90, y, 864, 146, i % 2 ? mist : paper);
    tiles(id, 90, y + 25, 96, 9);
    box(957, y, 205, 146, slate);
    box(1165, y, 285, 146, night);
    draw(id, 957, y, 205, 146, 'idle', 0, 0.99, 101, 133);
    draw(id, 1165, y, 285, 146, 'awaken', 1.31, 0.91, id === 12 ? 92 : 126, 131);
  }
  const still = canvas.toDataURL().split(',')[1];
  window.take = (kind, f) => {
    const compare = kind === 'Assembly';
    canvas.width = compare ? 746 : 960;
    canvas.height = compare ? 552 : 276;
    box(0, 0, canvas.width, canvas.height, ink);
    if (compare) {
      write('独立透明部件', 151, 33, gold, 21);
      write('骨骼组装    ／    觉醒半速', 512, 33, paper, 21);
      for (const [i, id] of [0, 10].entries()) {
        const y = 50 + i * 251;
        box(4, y, 298, 247, i ? mist : paper);
        tiles(id, 31, y + 2, 81, 3);
        box(306, y, 436, 247, slate);
        write(name(id), 353, y + 32, paper, 20);
        draw(id, 306, y, 436, 247, 'awaken', f / 50, 1.26, i ? 189 : 175, 223);
      }
    } else {
      for (const [i, id] of [7, 10, 11].entries()) {
        const x = i * 320;
        box(x + 1, 0, 318, 226, slate);
        draw(id, x, 0, 320, 226, 'awaken', f / 50, 1.14, [147, 136, 157][i], 203);
        write(name(id) + '   ·   ' + finisher(id), x + 160, 256, paper, 19);
      }
    }
    box(0, canvas.height - 4, (canvas.width * f) / 100, 4, gold);
    box(Math.round(canvas.width * 0.655), canvas.height - 9, 3, 9, paper);
    return canvas.toDataURL().split(',')[1];
  };
  return still;
}

/**
 * @param {object} page 离线动作册
 * @param {string} kind 样片名。每秒取 50 帧，以 25 帧播放，不做补帧
 * @returns {Promise<void>} 写入循环 GIF
 */
async function film(page, kind) {
  const filter = '[0:v]split[x][y];[x]palettegen=stats_mode=full[p];[y][p]paletteuse=dither=bayer:bayer_scale=4';
  const encoder = spawn(
    'ffmpeg',
    [
      '-loglevel',
      'error',
      '-y',
      '-f',
      'image2pipe',
      '-framerate',
      '25',
      '-i',
      'pipe:0',
      '-filter_complex',
      filter,
      '-loop',
      '0',
      dest(kind + '.gif'),
    ],
    { windowsHide: true, stdio: ['pipe', 'ignore', 'inherit'] },
  );
  const done = once(encoder, 'close');
  try {
    for (let f = 0; f < 100; f++) {
      const raw = await page.evaluate(([k, t]) => window.take(k, t), [kind, f]);
      if (!encoder.stdin.write(Buffer.from(raw, 'base64'))) await once(encoder.stdin, 'drain');
    }
  } finally {
    encoder.stdin.end();
  }
  const [code] = await done;
  if (code) throw Error('GIF 编码失败 ' + kind);
}

/** @returns {Promise<void>} 校验 PNG 原件，制作对照图。指定 --gif 时额外录制半速样片。 */
async function main() {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const page = await browser.newPage({ offline: true, reducedMotion: 'reduce' });
    await page.goto(pathToFileURL(path.join(__dirname, 'Moonrise.html')).href);
    await page.waitForSelector('#plates canvas');
    await originals(page, dest('Parts'));
    const urls = ['duel', 'beasts'].map(
      (file) =>
        'data:image/png;base64,' + fs.readFileSync(path.join(__dirname, 'assets', file + '.png'), 'base64'),
    );
    const proof = await page.evaluate(renderProof, { table: sources, urls });
    fs.writeFileSync(dest('Parts.png'), Buffer.from(proof, 'base64'));
    if (process.argv.includes('--gif')) for (const name of ['Assembly', 'Motion']) await film(page, name);
  } finally {
    await browser.close();
  }
}
main();
