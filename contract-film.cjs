'use strict';
const path = require('node:path');
const fs = require('node:fs');
const { once } = require('node:events');
const { spawn } = require('node:child_process');

/**
 * 将战场取景器分别绑定至四幅画布。用数据地址加载与实战相同的贴图，允许离线读回合成结果。
 * @param {string[]} urls 兽、人物、木桥、觉醒场景和元素图集
 * @returns {Promise<object[]>} 普通技与觉醒的入场时长、节目时长
 */
async function prepare(urls) {
  const [beast, human, bridge] = await Promise.all(urls.map(async (src, i) => {
    const img = i === 3 ? contractRealms.image : i === 4 ? contractArt.image : new Image();
    img.src = src;
    await img.decode();
    return img;
  }));
  const make = (width, height) => Object.assign(document.createElement('canvas'), { width, height });
  const sheet = make(1288, 1112), c = sheet.getContext('2d');
  const { gold, ink, paper, mist, jade, night } = pigment;
  const clips = ['skill', 'awaken'].map((clip, i) => [7, 9, 10, 11].map(id => {
    const layer = make(780, 624);
    const rig = spiritRig(id, clip);
    const draw = previewSpirit(layer.getContext('2d'), {
      id, clip, rig, images: { human, beast, bridge }, player: createPuppet(id, beast, true),
      inspector: { bones: false, open: false, hidden: new Set() }, reduced: false,
    });
    const timing = i ? awakeningTiming(id) : skillTiming(id);
    return { ...timing, lead: spiritShows[id].lead, layer, draw, title: names[id], name: i ? finisher(id) : slotSkill(id) };
  }));
  /**
   * @param {number[]} args 片段编号与落地后的时间，负数代表入场
   * @returns {string} 当前四格 PNG 的 base64 数据
   */
  window.contractFrame = ([i, t]) => {
    c.fillStyle = ink;
    c.fillRect(0, 0, sheet.width, sheet.height);
    clips[i].forEach(({ lead, duration, draw, layer, title, name, hit }, j) => {
      const x = j % 2 * 648, y = Math.floor(j / 2) * 560;
      draw(Math.min(duration, t));
      c.drawImage(layer, x, y + 40, 640, 512);
      c.textAlign = 'left';
      c.font = 'bold 22px "Microsoft YaHei",sans-serif';
      c.fillStyle = i ? gold : jade;
      c.fillText(title, x + 12, y + 28);
      c.fillStyle = paper;
      c.fillText(name, x + 107, y + 28);
      c.fillStyle = mist;
      c.textAlign = 'right';
      c.font = 'bold 19px "Microsoft YaHei",sans-serif';
      c.fillText((i ? '觉醒' : '普通技') + '   1×', x + 626, y + 27);
      const at = s => (s + lead) / (duration + lead) * 640;
      c.fillStyle = night;
      c.fillRect(x, y + 548, 640, 4);
      c.fillStyle = t < hit ? mist : gold;
      c.fillRect(x, y + 548, at(Math.min(t, duration)), 4);
      c.fillStyle = paper;
      c.fillRect(x + at(hit), y + 542, 3, 10);
    });
    return sheet.toDataURL().split(',')[1];
  };
  return clips.map(([{ lead, duration }]) => ({ lead, duration }));
}

/**
 * @param {object} page 已加载动作册的离线浏览器页
 * @returns {Promise<void>} 逐帧采样，不依赖录制机帧率。每招结束后停留 12 帧供对照
 */
module.exports = async function film(page) {
  const sources = ['beasts.png', 'duel.png', 'pass.png', 'contract-vistas.webp', 'contract-elements.webp'].map(file => {
    const mime = file.endsWith('webp') ? 'webp' : 'png';
    return 'data:image/' + mime + ';base64,' + fs.readFileSync(path.join(__dirname, 'assets', file), 'base64');
  });
  const sections = await page.evaluate(prepare, sources);
  const out = path.join(__dirname, 'output/Moonrise-Contracts.mp4');
  const encoder = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', '60',
    '-i', 'pipe:0', '-an', '-c:v', 'libx264', '-crf', '16', '-preset', 'fast',
    '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out],
    { windowsHide: true, stdio: ['pipe', 'ignore', 'inherit'] });
  const done = once(encoder, 'close');
  try {
    for (const [i, { lead, duration }] of sections.entries()) {
      for (let f = -Math.ceil(60 * lead); f < Math.ceil(60 * duration) + 12; f++) {
        const data = await page.evaluate(args => window.contractFrame(args), [i, Math.max(-lead, f / 60)]);
        if (!encoder.stdin.write(Buffer.from(data, 'base64'))) await once(encoder.stdin, 'drain');
      }
    }
  } finally {
    encoder.stdin.end();
  }
  if ((await done)[0]) throw Error('四兽同步样片编码失败');
};
