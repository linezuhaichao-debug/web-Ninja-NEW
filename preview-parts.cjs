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
 * @returns {Promise<object>} 全员装配表、赤影原件对照图与握刀近景
 */
async function renderProof({ table, urls, layers }) {
  // 录制页经由 file 协议打开。后景也使用内嵌图源，保证画布允许逐帧读回。
  [lotusMoon.src, lotusInk.image.src, lotusEdge.image.src, emberRain.image.src] = layers;
  await Promise.all([emberRain.image.decode(), lotusMoon.decode(), lotusInk.image.decode(), lotusEdge.image.decode()]);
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
  const example = lotusExample(atlas[0], atlas[2]);
  const rigs = {},
    pieces = {};
  for (const id of ids) {
    rigs[id] = createPuppet(id, atlas[Number(id >= 7 && id <= 11)], true);
    pieces[id] = Object.entries(table)
      .filter(([, s]) => s.sheet === String(id))
      .sort((a, b) => a[1].cell - b[1].cell)
      .map(([key]) => window.materials[key]);
  }
  const tiles = (id, x, y, size, cols, set = pieces[id]) => {
    c.imageSmoothingQuality = 'high';
    set.forEach((img, i) => {
      const z = Math.min((size - 8) / img.width, (size - 8) / img.height);
      const w = z * img.width, h = z * img.height;
      c.save();
      c.translate(x + ((i % cols) + 0.5) * size, y + (Math.floor(i / cols) + 0.5) * size);
      // 火刀按举刀姿势陈列，原稿保持不变。
      if (img === window.materials.strike0_edge) c.scale(1, -1);
      c.drawImage(img, -w / 2, -h / 2, w, h);
      c.restore();
    });
  };
  const draw = (id, x, y, w, h, clip, t, z, cx, cy) => {
    c.save();
    c.beginPath();
    c.rect(x, y, w, h);
    c.clip();
    if (id === 0 && clip === 'awaken') {
      c.translate(x, y);
      lotusScene(c, rigs[id], t, w, h, false, undefined, example(h / w));
      c.restore();
      return;
    }
    c.translate(x + cx, y + cy);
    c.scale(z, z);
    const pose = rigs[id](c, clip, t, undefined, undefined, false);
    if (id === 0) redCombatPreview(inkEffects(c), pose, clip, t, false);
    c.restore();
  };
  box(0, 0, canvas.width, canvas.height, ink);
  write('晴岚月轮    ／    透明原件', 221, 41, paper, 28);
  write('起势', 1060, 41, gold, 24);
  write('代表招式 · 命中帧', 1304, 41, gold, 24);
  for (const [i, id] of ids.entries()) {
    const y = 62 + i * 150;
    box(0, y, 88, 146, night);
    write(name(id), 44, y + 80, paper, 20);
    box(90, y, 864, 146, i % 2 ? mist : paper);
    if (spiritTemplates[id] || (id > 0 && id <= 6) || id === 12 || id === 23) {
      // 第二行放备用手型和独立觉醒件，饰物、表情与常态共用的纹理只列一遍。
      const regions = new Set(Object.values(boards[id]).flatMap(parts => Object.values(parts).map(([path]) => path)));
      tiles(id, 90, y + 4, 69, 12, Array.from(regions, path => window.materials[path]));
    } else tiles(id, 90, y + 25, 96, 9);
    box(957, y, 205, 146, slate);
    box(1165, y, 285, 146, night);
    draw(id, 957, y, 205, 146, id >= 7 && id <= 11 ? 'skill' : 'idle', 0, 0.99, 101, 133);
    const hit = id === 0 ? LOTUS_HIT : id === 12 ? .29 : bossTraits[id] ? 1.18 : AWAKEN_HIT;
    const scale = id === 8 ? .74 : id === 0 ? .8 : .91;
    draw(id, 1165, y, 285, 146, id === 12 ? 'attack' : bossTraits[id] ? 'skill' : 'awaken', hit, scale, id === 12 || id === 8 ? 92 : 126, 131);
  }
  const still = canvas.toDataURL().split(',')[1];
  const sample = document.createElement('canvas');
  const reel = swordsmanReel(sample, atlas[0], false, example);
  window.reelLength = reel.duration;
  window.assemblyLength = LOTUS_DURATION;
  // 样板单独展示全部原件。每个动作都直接截取游戏骨架，保留实际关节位置。
  const sheet = (key) =>
    Object.entries(table)
      .filter(([, s]) => s.sheet === key)
      .sort((a, b) => a[1].cell - b[1].cell)
      .map(([key]) => window.materials[key]);
  const flames = sheet('0-fire');
  canvas.width = 1440;
  canvas.height = 1590;
  box(0, 0, canvas.width, canvas.height, ink);
  write('赤影    ／    人形动作样板', 218, 48, paper, 30);
  write('3.4 头身     ·     常态与红莲双骨架', 1185, 47, gold, 24);
  box(12, 75, 584, 397, mist);
  draw(0, 12, 75, 584, 397, 'idle', 0, 3.25, 258, 360);
  box(608, 75, 820, 397, slate);
  draw(0, 608, 75, 820, 397, 'awaken', 0.81);
  for (const [i, [title, clip, t]] of [
    ['疾跑', 'run', 0.195],
    ['普攻 · 烈火斩', 'attack', 0.31],
    ['技能 · 焰雨阵', 'skill', emberTiming.hit + 0.11],
    ['受击', 'hurt', 0.083],
    ['倒地', 'down', 0.75],
  ].entries()) {
    const x = 12 + 284 * i;
    box(x, 484, 280, 184, paper);
    draw(0, x, 484, 280, 184, clip, t, i === 2 ? 0.94 : i === 1 ? 1.18 : 1.41, i === 2 ? 78 : i === 1 ? 88 : 140, 164);
    write(title, x + 140, 698, gold, 21);
  }
  for (const [i, [label, key]] of [
    ['常态', '0'],
    ['下肢与飘带', '0-step'],
    ['红莲', '0-fire'],
    ['表情', '0-face'],
    ['手型', '0-hands'],
    ['腾空', '0-flight'],
  ].entries()) {
    const top = 718 + 145 * i;
    write(label, 96, top + 82, paper, 23);
    box(184, top, 1244, 136, i % 2 ? mist : paper);
    const items = sheet(key);
    if (key === '0') {
      // 颈部单独出稿，排在常态原有九件之后。
      tiles(0, 194, top + 7, 122, 10, [...items, ...sheet('0-neck.svg')]);
    } else if (key === '0-step') {
      tiles(0, 194, top + 12, 111, 11, [...items, ...sheet('0-stance.svg'), ...sheet('0-cuff.svg')]);
    } else if (items.length === 4) {
      const hands = key === '0-hands';
      if (hands) items.push(...sheet('0-inward.svg'));
      const titles = {
        '0-hands': ['正握', '出刀', '反握', '展掌', '空拳'],
        '0-face': ['凝神', '出招', '受击', '倒地'],
        '0-flight': ['备用直腕拳', '前臂', '蹬腿靴', '收腿靴'],
      }[key];
      const step = 1240 / items.length;
      items.forEach((img, j) => {
        tiles(0, 198 + j * step, top, 136, 1, [img]);
        write(titles[j], 198 + j * step + (136 + step) / 2, top + 75, ink, 22);
      });
    } else tiles(0, 194, top, 136, 9, items);
  }
  const red = canvas.toDataURL().split(',')[1];
  // 慢跑对齐远侧空拳，疾跑取两个腕扣的中点，其余对齐刀柄，保留邻近的衣袖检查遮挡。
  canvas.width = 1536;
  canvas.height = 324;
  box(0, 0, canvas.width, canvas.height, ink);
  for (const [i, [label, clip, t]] of [
    ['待机  ·  正握', 'idle', 0],
    ['慢跑  ·  拳心向内', 'walk', 0.34],
    ['疾跑  ·  展掌', 'run', 0.216],
    ['普攻  ·  出刀', 'attack', 0.29],
  ].entries()) {
    const x = i * 384 + 2;
    const { edge, grip, offGrip } = rigs[0](null, clip, t);
    const focus = clip === 'walk' ? offGrip : edge;
    const cx = clip === 'run' ? (grip.x + offGrip.x) / 2 : focus.x;
    const cy = clip === 'run' ? (grip.y + offGrip.y) / 2 : focus.y;
    box(x, 4, 380, 268, mist);
    const z = clip === 'run' ? 7.2 : 8;
    draw(0, x, 4, 380, 268, clip, t, z, 190 - z * cx, 134 - z * cy);
    write(label, x + 190, 307, paper, 22);
  }
  const grip = canvas.toDataURL().split(',')[1];
  // README 的普攻分解图与动作册取自同一条曲线，显示命中前后刀光和飞焰的衔接。
  canvas.width = 1500;
  canvas.height = 272;
  box(0, 0, 1500, 272, ink);
  for (const [i, t] of [0.145, 0.25, 0.29, 0.332, 0.51].entries()) {
    const x = 300 * i;
    box(x + 2, 2, 296, 224, mist);
    draw(0, x + 2, 2, 296, 224, 'attack', t, 1.27, 100, 205);
    write(['沉身', '挑刀', '命中', '压刀', '收势'][i] + '   ' + Math.round(t * 1000) + ' ms', x + 150, 256, i === 2 ? gold : paper, 20);
  }
  const cuts = canvas.toDataURL().split(',')[1];
  /**
   * @param {'walk'|'run'} clip 持刀慢跑或空手疾跑
   * @param {number} frame 从零开始的帧号，每秒 50 帧
   * @returns {string} 一整步态周期内的原速画面。地面刻线按支撑脚的实际速度后移。
   */
  function movement(clip, frame) {
    canvas.width = 520;
    canvas.height = 396;
    const z = clip === 'walk' ? 3.2 : 3.55,
      t = frame / 50;
    const { period, speed } = swordsmanGait[clip];
    const pitch = (speed * period * z) / 6;
    box(0, 0, 520, 396, mist);
    box(0, 369, 520, 2, slate);
    for (let dx = pitch - ((t * speed * z) % pitch); dx < 520; dx += pitch) box(dx, 371, 3, 8, slate);
    draw(0, 0, 0, 520, 396, clip, t, z, clip === 'walk' ? 225 : 280, 369);
    return canvas.toDataURL().split(',')[1];
  }
  /**
   * @param {number} frame 从零开始的帧号
   * @param {boolean} slow 动图把两种步态各一整圈对齐到一次待机呼吸，录像按实际秒数播放
   * @returns {string} 同比例、同地面高度的三栏样片，刻线速度取自对应的足迹
   */
  function steps(frame, slow) {
    canvas.width = 1032;
    canvas.height = 312;
    box(0, 0, 1032, 312, ink);
    const z = 2.12;
    for (const [i, clip] of ['idle', 'walk', 'run'].entries()) {
      const x = i * 344;
      const gait = swordsmanGait[clip];
      const period = gait?.period ?? 2.08;
      const t = (slow ? (period * frame) / 52 : frame / 60) + (gait ? period * 0.90625 : 0);
      const cx = [155, 146, 188][i];
      box(x + 2, 2, 340, 264, mist);
      box(x + 2, 249, 340, 2, slate);
      if (gait) {
        // 每周期恰好移动整数格，慢放循环回到第一帧时地面刻线也连续。
        const pitch = (gait.speed * period * z) / (i === 1 ? 6 : 10);
        const offset = (gait.speed * t * z) % pitch;
        for (let dx = pitch - offset; dx < 338; dx += pitch) box(x + 3 + dx, 251, 2, 7, slate);
      }
      draw(0, x + 2, 2, 340, 264, clip, t, z, cx, 247);
      const label = ['待机', '持刀慢跑', '空手疾跑'][i] + (slow && gait ? '  ·  慢放' : '');
      write(label, x + 172, 297, paper, 22);
    }
    return canvas.toDataURL().split(',')[1];
  }
  window.take = (kind, f) => {
    if (kind === 'walk' || kind === 'run') return movement(kind, f);
    if (kind === 'Steps' || kind === 'SlowSteps') return steps(f, kind === 'SlowSteps');
    if (kind === 'Akakage') {
      reel.draw(f / 25);
      return sample.toDataURL().split(',')[1];
    }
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
        tiles(id, 31, y + 2, 81, 3, i ? pieces[id] : flames);
        box(306, y, 436, 247, slate);
        write(name(id), 353, y + 32, paper, 20);
        // 通灵兽稍晚起手，两段演出都以半速播放，在同一刻度命中。
        const time = i ? Math.min(Math.max(0, f / 50 - (LOTUS_HIT - AWAKEN_HIT)), AWAKEN_DURATION) : f / 50;
        draw(id, 306, y, 436, 247, 'awaken', time, i ? 1.26 : 1.08, i ? 189 : 184, 209);
      }
    } else {
      for (const [i, id] of [7, 10, 11].entries()) {
        const x = i * 320;
        box(x + 1, 0, 318, 226, slate);
        draw(id, x, 0, 320, 226, 'awaken', f / 50, 1.14, [147, 136, 157][i], 203);
        write(name(id) + '   ·   ' + finisher(id), x + 160, 256, paper, 19);
      }
    }
    const duration = compare ? LOTUS_DURATION : AWAKEN_DURATION;
    const hit = compare ? LOTUS_HIT : AWAKEN_HIT;
    box(0, canvas.height - 4, (canvas.width * f) / (50 * duration), 4, gold);
    box(Math.round(canvas.width * hit / duration), canvas.height - 9, 3, 9, paper);
    return canvas.toDataURL().split(',')[1];
  };
  return { still, red, grip, cuts };
}

/**
 * @param {object} page 离线动作册
 * @param {string} kind 样片名。原速录像取 13 个慢跑周期和 22 个疾跑周期
 * @returns {Promise<void>} 写入循环 GIF 或每秒 60 帧的步态录像
 */
async function film(page, kind) {
  const video = kind === 'Steps';
  const single = kind === 'walk' || kind === 'run';
  const files = {
    walk: 'Akakage-Walk',
    run: 'Akakage-Run',
    Steps: 'Akakage-Gait',
    SlowSteps: 'Akakage-Gait',
  };
  const file = files[kind] || kind;
  const filter =
    '[0:v]split[x][y];[x]palettegen=stats_mode=full[p];[y][p]paletteuse=dither=bayer:bayer_scale=4';
  const options = video
    ? ['-c:v', 'libx264', '-crf', '15', '-pix_fmt', 'yuv420p', '-movflags', '+faststart']
    : ['-filter_complex', filter, '-loop', '0'];
  const encoder = spawn(
    'ffmpeg',
    [
      '-loglevel',
      'error',
      '-y',
      '-f',
      'image2pipe',
      '-framerate',
      video ? '60' : single ? '50' : '25',
      '-i',
      'pipe:0',
      ...options,
      dest(file + (video ? '.mp4' : '.gif')),
    ],
    { windowsHide: true, stdio: ['pipe', 'ignore', 'inherit'] },
  );
  const done = once(encoder, 'close');
  try {
    let count = 100;
    if (single) count = Math.round(50 * (await page.evaluate((clip) => swordsmanGait[clip].period, kind)));
    if (kind === 'Akakage') count = Math.ceil(25 * (await page.evaluate(() => window.reelLength)));
    if (kind === 'Assembly') count = Math.round(50 * (await page.evaluate(() => window.assemblyLength)));
    if (kind === 'SlowSteps') count = 52;
    if (video) count = Math.round(11.44 * 60);
    for (let f = 0; f < count; f++) {
      const raw = await page.evaluate(([k, t]) => window.take(k, t), [kind, f]);
      if (!encoder.stdin.write(Buffer.from(raw, 'base64'))) await once(encoder.stdin, 'drain');
    }
  } finally {
    encoder.stdin.end();
  }
  const [code] = await done;
  if (code) throw Error('样片编码失败 ' + kind);
}

/** @returns {Promise<void>} 校验 PNG 原件，制作对照图。指定 --gif 时额外录制样片。 */
async function main() {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const page = await browser.newPage({ offline: true, reducedMotion: 'reduce' });
    await page.goto(pathToFileURL(path.join(__dirname, 'Moonrise.html')).href);
    await page.waitForSelector('#plates canvas');
    await originals(page, dest('Parts'));
    const urls = ['duel', 'beasts', 'pass'].map(
      (file) =>
        'data:image/png;base64,' + fs.readFileSync(path.join(__dirname, 'assets', file + '.png'), 'base64'),
    );
    const layers = ['moon', 'ink', 'edge'].map(
      (id) => 'data:image/webp;base64,' + fs.readFileSync(path.join(__dirname, 'assets', 'lotus-' + id + '.webp'), 'base64'),
    );
    layers.push('data:image/webp;base64,' + fs.readFileSync(path.join(__dirname, 'assets', 'ember-rain.webp'), 'base64'));
    const proof = await page.evaluate(renderProof, { table: sources, urls, layers });
    fs.writeFileSync(dest('Parts.png'), Buffer.from(proof.still, 'base64'));
    if (process.argv.includes('--parts-only')) return;
    fs.writeFileSync(dest('Akakage.png'), Buffer.from(proof.red, 'base64'));
    fs.writeFileSync(dest('Akakage-Grip.png'), Buffer.from(proof.grip, 'base64'));
    fs.writeFileSync(path.join(__dirname, 'output', 'cut-frames.png'), Buffer.from(proof.cuts, 'base64'));
    if (process.argv.includes('--gif'))
      for (const name of ['walk', 'run', 'SlowSteps', 'Steps', 'Akakage', 'Assembly', 'Motion'])
        await film(page, name);
  } finally {
    await browser.close();
  }
}
main();
