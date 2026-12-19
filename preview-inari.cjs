'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { chromium } = require(require.resolve('playwright-core', { paths: [__dirname, path.join(__dirname, '.test')] }));
const output = (ext, suffix = '') => path.join(__dirname, 'output', 'Moonrise-Inari' + suffix + '.' + ext);

/**
 * 在离线动作册中构建双画面取样器。左边按战场分层绘制，右边使用同一秒的骨骼检查模式。
 * @param {string[]} sources 通灵兽、敌兵、木桥、鸟居和狐火的内嵌图源，允许 file 协议读回画布
 * @returns {Promise<object>} 共同入场时间和各段出招时间，单位秒
 */
async function prepare(sources) {
  const [beast, human, bridge] = await Promise.all(sources.map(async (src, i) => {
    const img = i === 3 ? inariShow.gate : i === 4 ? inariFire.image : new Image();
    img.src = src;
    await img.decode();
    return img;
  }));
  const { ink, gold, paper, slate, sky, jade } = pigment;
  const make = (width, height) => Object.assign(document.createElement('canvas'), { width, height });
  const panel = make(1440, 720), c = panel.getContext('2d');
  const clips = ['skill', 'awaken'].map((clip, i) => {
    const rig = spiritRig(8, clip);
    const { duration, hit } = i ? { duration: AWAKEN_DURATION, hit: AWAKEN_HIT } : skillTiming(8);
    const views = [false, true].map((bones) => {
      const layer = make(780, 624);
      const draw = previewSpirit(layer.getContext('2d'), {
        id: 8, clip, rig, images: { human, beast, bridge }, player: createPuppet(8, beast, true),
        inspector: { bones, open: bones, hidden: new Set() }, reduced: false,
      });
      return { layer, draw };
    });
    return { views, duration, hit, rig };
  });
  const lead = inariShow.lead;
  const label = (s, x, y, size, color, align = 'left') => {
    c.font = 'bold ' + size + 'px "Microsoft YaHei",sans-serif';
    c.fillStyle = color;
    c.textAlign = align;
    c.fillText(s, x, y);
  };
  /** @param {number} i 招式序号 @param {number} t 秒数 @param {number} rate 速率 @returns {void} */
  function draw(i, t, rate) {
    const { views, duration, hit, rig } = clips[i];
    c.fillStyle = ink;
    c.fillRect(0, 0, 1440, 720);
    label('稻荷狐   /   ' + (i ? '九尾流火' : '狐火'), 24, 49, 30, paper);
    label(i ? '觉醒    ·    敌方全体' : '技能    ·    敌方一行', 710, 46, 22, gold, 'right');
    label('骨骼拆解', 740, 49, 28, paper);
    label(rig.bones.length + ' 根骨骼    /    ' + rig.slots.length + ' 个插槽', 1416, 46, 22, gold, 'right');
    for (const [j, { draw, layer }] of views.entries()) {
      draw(t);
      const x = 16 + j * 712;
      c.fillStyle = slate;
      c.fillRect(x, 70, 696, 557);
      c.drawImage(layer, x, 70, 696, 557);
    }
    c.fillStyle = slate;
    c.fillRect(16, 641, 1408, 4);
    c.fillStyle = sky;
    const position = s => 1408 * (s + lead) / (duration + lead);
    c.fillRect(16, 641, position(t), 4);
    c.fillStyle = paper;
    c.fillRect(15 + position(0), 636, 2, 14);
    c.fillStyle = gold;
    c.fillRect(14 + position(hit), 634, 4, 18);
    label(rate + '×', 24, 688, 23, sky);
    label(t < 0 ? '入场　' + (-t).toFixed(3) + ' 秒' : t.toFixed(3) + '   /   ' + duration.toFixed(2) + ' 秒', 125, 688, 22, paper);
    label('命中   ' + hit.toFixed(2) + ' 秒', 710, 688, 22, gold, 'right');
    label('●  关节', 1160, 688, 22, jade);
    label('◆  特效挂点', 1416, 688, 22, gold, 'right');
  }
  window.inariFrame = ([i, t, rate]) => {
    draw(i, t, rate);
    return panel.toDataURL('image/jpeg', .96).split(',')[1];
  };
  const sheet = make(1440, 1440);
  clips.forEach(({ hit }, i) => {
    draw(i, hit, 1);
    sheet.getContext('2d').drawImage(panel, 0, 720 * i);
  });
  window.inariSheet = sheet.toDataURL().split(',')[1];
  window.inariBlazeFrame = clips[1].views[0].layer.toDataURL().split(',')[1];
  // 单独保留普通技命中瞬间的战场原尺寸，让行范围与每个敌人的受击位置可以直接对照。
  const sweep = make(780, 394);
  sweep.getContext('2d').drawImage(clips[0].views[0].layer, 0, -166);
  window.inariSweepFrame = sweep.toDataURL().split(',')[1];
  // 取动作册的原始画幅，按桥面位置对齐两招起手。保持游戏中的透视和缩放，方便比对四爪。
  const stance = make(872, 372), pair = stance.getContext('2d');
  pair.fillStyle = ink;
  pair.fillRect(0, 0, stance.width, stance.height);
  pair.font = 'bold 21px "Microsoft YaHei",sans-serif';
  clips.forEach(({ views }, i) => {
    const x = i * 440;
    views[0].draw(0);
    pair.drawImage(views[0].layer, i ? 7 : 12, i ? 142 : 161, 432, 320, x, 52, 432, 320);
    pair.fillStyle = gold;
    pair.fillText(i ? '觉醒' : '技能', x + 18, 34);
    pair.fillStyle = paper;
    pair.fillText(i ? '九尾流火' : '狐火', x + 82, 34);
  });
  window.inariStance = stance.toDataURL().split(',')[1];
  return { lead, awakeHit: clips[1].hit, durations: clips.map(({ duration }) => duration) };
}

/**
 * 原速连播后以半速回看两招。直接逐帧采样，录制速度和显示器刷新率均不影响实际时长。
 * @param {object} page 动作册页面
 * @param {object} timeline 入场时间、两招各自的时长和觉醒命中时间
 * @returns {Promise<void>} 写出无声 60 fps 对照样片和两招各自的慢放动图
 */
async function film(page, { lead, durations, awakeHit }) {
  const encoder = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '60',
    '-i', 'pipe:0', '-an', '-c:v', 'libx264', '-preset', 'fast', '-crf', '16', '-pix_fmt', 'yuv420p',
    '-movflags', '+faststart', output('mp4')], { windowsHide: true, stdio: ['pipe', 'ignore', 'inherit'] });
  const done = once(encoder, 'close');
  try {
    for (const rate of [1, .5]) {
      for (const [i, end] of durations.entries()) {
        for (let f = -Math.ceil(lead * 60 / rate); f < Math.ceil(60 * end / rate) + 16; f++) {
          const data = await page.evaluate(args => window.inariFrame(args), [i, Math.min(end, f * rate / 60), rate]);
          if (!encoder.stdin.write(Buffer.from(data, 'base64'))) await once(encoder.stdin, 'drain');
        }
      }
    }
  } finally {
    encoder.stdin.end();
  }
  if ((await done)[0]) throw Error('稻荷狐样片编码失败');

  // 原速段每招后保留 16 帧停顿，动图循环时跳过末尾 4 帧，避免带入下一段。
  const intro = Math.ceil(lead * 60);
  const skillFrames = intro + Math.ceil(durations[0] * 60) + 16;
  const awakeFrames = intro + Math.ceil(durations[1] * 60) + 16;
  await replay('-Foxfire', 0, skillFrames - 4, '696:440:16:132', 2);
  // 从焰阵点燃前开始，覆盖命中、火根熄灭、九束焰尾分叉和余烬燃尽。
  const start = intro + Math.floor((awakeHit - .45) * 60);
  await replay('-Blaze', skillFrames + start, awakeFrames - start - 4, '696:556:16:70', 3);
}

/**
 * @param {string} suffix 文件名后缀 @param {number} start 原速片段起始帧
 * @param {number} length 帧数 @param {string} crop 战场取景框 @param {number} slow 慢放倍数
 * @returns {Promise<void>} 从同一份 60 fps 录像提取左侧场景，逐招写出循环动图
 */
async function replay(suffix, start, length, crop, slow) {
  const filter = 'crop=' + crop + ',scale=556:-2:flags=lanczos,setpts=' + slow + '*PTS,fps=25,split[a][b];' +
    '[a]palettegen=reserve_transparent=0[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle';
  const gif = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(start / 60), '-t', String(length / 60),
    '-i', output('mp4'), '-filter_complex', filter, '-loop', '0', output('gif', suffix)],
    { windowsHide: true, stdio: ['ignore', 'ignore', 'inherit'] });
  if ((await once(gif, 'close'))[0]) throw Error('稻荷狐动图编码失败 ' + suffix);
}

/** @returns {Promise<void>} 输出站姿和命中对照图，附加 --video 同时输出动作样片。 */
async function main() {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const page = await browser.newPage({ offline: true, reducedMotion: 'reduce' });
    await page.goto(pathToFileURL(path.resolve(__dirname, 'Moonrise.html')).href + '#inari');
    await page.waitForSelector('#plates canvas');
    const urls = ['beasts.png', 'duel.png', 'pass.png', 'inari-gate.webp', 'inari-foxfire.webp'].map(name =>
      'data:image/' + name.split('.')[1] + ';base64,' + fs.readFileSync(path.join(__dirname, 'assets', name), 'base64'));
    const timeline = await page.evaluate(prepare, urls);
    fs.writeFileSync(output('png'), Buffer.from(await page.evaluate(() => window.inariSheet), 'base64'));
    fs.writeFileSync(output('png', '-Blaze'), Buffer.from(await page.evaluate(() => window.inariBlazeFrame), 'base64'));
    fs.writeFileSync(output('png', '-Foxfire'), Buffer.from(await page.evaluate(() => window.inariSweepFrame), 'base64'));
    fs.writeFileSync(output('png', '-Stance'), Buffer.from(await page.evaluate(() => window.inariStance), 'base64'));
    if (process.argv.includes('--video')) await film(page, timeline);
  } finally {
    await browser.close();
  }
}
main();
