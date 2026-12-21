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
const groups = [
  ['combat', 'duel', ['combat-2', 'combat-0', 'combat-1', 'combat-12', 'awaken-0'], 2048],
  ['beasts', 'beasts', ['combat-8'], 768],
  ['signs', 'signs', ['signs'], 370],
];

/**
 * 同一份演出按命中和总时长分两段映射，原 JSON 与 Web 规则保持不变。
 * @param {object} clip 赤影原始两秒轨道。
 * @returns {void} 仅改导入副本中的时间，所有插槽和骨骼使用相同映射。
 */
function retime(clip) {
  assert.deepEqual(clip.events, [{ time: 1.31, name: 'hit' }]);
  const remaining = [clip];
  while (remaining.length) {
    const frame = remaining.pop();
    if (typeof frame.time === 'number') {
      const t = frame.time;
      frame.time = +(t <= 1.31 ? t * 1.41 / 1.31 : 1.41 + (t - 1.31) * 1.09 / 0.69).toFixed(6);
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
  if (key === 'awaken-0') retime(data.animations.awaken);
  if (key === 'signs') {
    const track = data.animations['awaken-0'];
    assert.deepEqual(Object.keys(track.slots), ['layer0']);
    data.animations = { 'awaken-0': track };
    data.skins[0].attachments = { layer0: { sign0: data.skins[0].attachments.layer0.sign0 } };
  }
  return data;
}

/** @param {object} data 本次导入的骨架。@returns {string[]} 取所有换装附件，避免漏掉只在中途显示的武器。 */
function attachments(data) {
  return [...new Set(data.skins.flatMap(s => Object.values(s.attachments)
    .flatMap(slot => Object.entries(slot).map(([name, item]) => item.path || name))))];
}

/** 批量创建同名 JSON/atlas 配对，共享图只写一次。@returns {void} 缺附件直接失败。 */
function run() {
  for (const dir of [arena, gallery, scenery]) fs.mkdirSync(dir, { recursive: true });
  for (const [atlas, texture, keys, width] of groups) {
    const data = keys.map(skeleton);
    const output = path.join(arena, texture + '.png');
    const wanted = new Set(data.flatMap(attachments));
    const page = repack(read(atlas + '.atlas'), original(texture + '.png'), output, wanted, width);
    const header = [texture + '.png', 'size: ' + width + ',' + page.height, 'format: RGBA8888', 'filter: Linear,Linear', 'repeat: none'];
    keys.forEach((key, index) => {
      const parts = attachments(data[index]).map(name => page.lines.get(name));
      write(arena, key + '.atlas', [...header, ...parts, ''].join('\n'));
      write(arena, key + '.json', JSON.stringify(data[index]));
    });
  }
  // 加权网格的 UV 归一化到整页。保留整个原图，三张立绘共用一个纹理 UUID。
  fs.copyFileSync(original('moonlegends.png'), path.join(gallery, 'moonlegends.png'));
  for (const id of ['0', '1', '2']) {
    const data = skeleton(id);
    assert.deepEqual(attachments(data), ['moonlegends']);
    write(gallery, 'hero-' + id + '.atlas', read(id + '.atlas').replace('../assets/', ''));
    write(gallery, 'hero-' + id + '.json', JSON.stringify(data));
  }
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', original('ui/v10.bridgefield.webp'), '-frames:v', '1',
    '-pix_fmt', 'rgba', '-pred', 'mixed', '-compression_level', '9', path.join(scenery, 'bridge.png')], { windowsHide: true });
}
if (require.main === module) run();
module.exports = { groups, attachments, skeleton };
