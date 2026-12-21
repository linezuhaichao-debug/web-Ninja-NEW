'use strict';
const fs = require('node:fs');
const assert = require('node:assert/strict');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { repack } = require('./atlas.cjs');

const root = path.resolve(__dirname, '../..');
const assets = path.join(root, 'cocos/assets/bundles');
const arena = path.join(assets, 'arena');
const gallery = path.join(assets, 'gallery');
const scenery = path.join(assets, 'scenery');
const original = name => path.join(root, 'assets', name);
const read = name => fs.readFileSync(path.join(root, 'spine', name), 'utf8').replaceAll('\r', '');
const write = (base, name, text) => fs.writeFileSync(path.join(base, name), text);
let timings;
const groups = [
  ['combat', 'duel', ['combat-2', 'combat-0', 'combat-1', 'combat-12', 'awaken-0'], 2048],
  ['combat', 'rivals', ['combat-3', 'combat-4', 'combat-5', 'combat-6', 'combat-23'], 2048],
  ['combat', 'clans', ['awaken-1', 'awaken-2', 'awaken-3', 'awaken-4', 'awaken-5'], 2048],
  ['beasts', 'beasts', [7, 8, 9, 10, 11].flatMap(i => ['combat-' + i, 'awaken-' + i]), 2048],
  ['signs', 'signs', ['signs'], 1520],
];

/**
 * 同一份演出按命中和总时长分两段映射，原 JSON 与 Web 规则保持不变。
 * @param {object} clip 原始两秒轨道。@param {number} id 出招者。
 * @returns {void} 仅改导入副本中的时间，所有插槽和骨骼使用相同映射。
 */
function retime(clip, id) {
  // 只有重新导入原始素材才需要参考 Web 时序，构建已导入的目录无需载入 Web 脚本。
  timings ??= require('node:vm').runInNewContext(['game.js', 'battle.js']
    .map(f => fs.readFileSync(path.join(root, f), 'utf8')).join('\n') + '\nawakeningTiming');
  const { hit, duration } = timings(id);
  assert.deepEqual(clip.events, [{ time: 1.31, name: 'hit' }]);
  const remaining = [clip];
  while (remaining.length) {
    const frame = remaining.pop();
    if (typeof frame.time === 'number') {
      const t = frame.time;
      frame.time = +(t <= 1.31 ? t * hit / 1.31 : hit + (t - 1.31) * (duration - hit) / 0.69).toFixed(6);
    }
    for (const value of Object.values(frame)) {
      if (value && typeof value === 'object') remaining.push(value);
    }
  }
}

/**
 * @param {string} key 原始骨架名。
 * @returns {object} 已消除外部路径、保留所需动作和附件的独立副本。
 */
function skeleton(key) {
  const data = JSON.parse(read(key + '.json'));
  assert.equal(data.skeleton.spine, '3.8.99');
  delete data.skeleton.images;
  if (key.startsWith('awaken-')) retime(data.animations.awaken, +key.slice(7));
  return data;
}

/** @param {object} data 本次导入的骨架。@returns {string[]} 取所有换装附件，避免漏掉只在中途显示的武器。 */
function attachments(data) {
  return [...new Set(data.skins.flatMap(s => Object.values(s.attachments)
    .flatMap(slot => Object.entries(slot).map(([name, item]) => item.path || name))))];
}

/** 批量创建同名 JSON/atlas 配对，共享图只写一次。@returns {void} 缺附件直接失败。 */
async function run() {
  const sharp = require(require.resolve('sharp', { paths: [path.join(root, 'cocos/local/packer')] }));
  for (const dir of [arena, gallery, scenery]) fs.mkdirSync(dir, { recursive: true });
  for (const [atlas, texture, keys, width] of groups) {
    const data = keys.map(skeleton);
    const output = path.join(arena, texture + '.png');
    const wanted = new Set(data.flatMap(attachments));
    const page = repack(read(atlas + '.atlas'), original((atlas === 'combat' ? 'duel' : texture) + '.png'), output, wanted, width);
    // 每张共享页只量化一次，保留原始附件坐标、alpha 和四边留空。
    const indexed = await sharp(output).png({ palette: true, effort: 4, dither: 0.25 }).toBuffer();
    fs.writeFileSync(output, indexed);
    const header = [texture + '.png', 'size: ' + width + ',' + page.height, 'format: RGBA8888', 'filter: Linear,Linear', 'repeat: none'];
    keys.forEach((key, index) => {
      const parts = attachments(data[index]).map(name => page.lines.get(name));
      write(arena, key + '.atlas', [...header, ...parts, ''].join('\n'));
      write(arena, key + '.json', JSON.stringify(data[index]));
    });
  }
  // 加权立绘的 UV 对整页归一化。三个图集保留原始格位和画布尺寸。
  for (const [, texture, keys] of portraits) {
    await sharp(original(texture + '.png')).png({ palette: true, effort: 4, dither: 0.25 })
      .toFile(path.join(gallery, texture + '.png'));
    for (const key of keys) {
      const id = key.slice(5);
      const data = skeleton(id);
      assert.deepEqual(attachments(data), [texture]);
      write(gallery, key + '.atlas', read(id + '.atlas').replace('../assets/', ''));
      write(gallery, key + '.json', JSON.stringify(data));
    }
  }
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', original('ui/v10.bridgefield.webp'), '-frames:v', '1',
    '-pix_fmt', 'rgba', '-pred', 'mixed', '-compression_level', '9', path.join(scenery, 'bridge.png')], { windowsHide: true });
}
const portraits = [
  ['portrait', 'moonlegends', [0, 1, 2].map(id => 'hero-' + id)],
  ['portrait', 'moonwanderers', [3, 4, 5].map(id => 'hero-' + id)],
  ['portrait', 'moonspirits', [7, 8, 9, 10, 11].map(id => 'hero-' + id)],
];
if (require.main === module) run().catch(e => { console.error(e); process.exitCode = 1; });
module.exports = { groups, portraits, attachments, skeleton };
