'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { groups, portraits, attachments } = require('./import-spine.cjs');
const source = path.resolve(__dirname, '../../cocos/assets/bundles');
const json = file => JSON.parse(fs.readFileSync(file, 'utf8'));

/**
 * @param {string} root 微信导出目录。
 * @param {object[]} files 已分配归属的文件。
 * @param {object[]} packages 微信普通分包信息。
 * @returns {object[]} 逐骨架的来源与 UUID 对照。验证引擎配置、图集引用和实际纹理文件。
 */
function inspectSpine(root, files, packages) {
  const manifest = [];
  const pages = [...groups, ...portraits];
  const local = json(path.join(root, 'src/settings.json')).assets.subpackages;
  for (const [atlas, texture, keys] of pages) {
    const group = atlas === 'portrait' ? 'gallery' : 'arena';
    const pkg = packages.find(p => p.name === group);
    assert(pkg && local.includes(group) && !pkg.independent, group + ' 必须生成普通分包');
    const dir = path.join(source, group);
    const config = json(path.join(root, pkg.root, 'config.json'));
    const imported = Object.values(config.paths).filter(([, ty]) => config.types[ty] === 'sp.SkeletonData');
    const image = json(path.join(dir, texture + '.png.meta'));
    const output = files.filter(f => f.name.endsWith('/' + image.uuid + '.png'));
    assert.equal(output.length, 1, texture + ' 图集必须只输出一份');
    assert.equal(output[0].group, group);
    for (const key of keys) {
      const file = path.join(dir, key);
      const meta = json(file + '.json.meta');
      const atlasId = json(file + '.atlas.meta').uuid;
      assert.equal(meta.importer, 'spine-data');
      assert.equal(meta.userData.atlasUuid, atlasId);
      assert(imported.some(([entry]) => entry === key), key + ' 未进入 Spine 资源表');
      const native = files.find(f => f.group === group && f.name.endsWith('/' + atlasId + '.atlas'));
      assert(native, key + ' 图集声明缺失');
      const atlasText = fs.readFileSync(path.join(root, native.name), 'utf8').replaceAll('\r', '');
      assert.equal(atlasText.split('\n')[0], texture + '.png');
      const skeleton = json(file + '.json');
      for (const part of attachments(skeleton)) assert(atlasText.includes('\n' + part + '\n'), key + ' 缺少 ' + part);
      manifest.push({
        original: 'spine/' + key.replace('hero-', '') + '.json', group, skeleton: meta.uuid,
        atlas: atlasId, texture, textureUUID: image.subMetas['6c48a'].uuid, actions: Object.keys(skeleton.animations),
      });
    }
  }
  return manifest;
}

/**
 * @param {object[]} files 按分包统计的文件列表。
 * @returns {object} 检验桥面位于可跳过的 scenery 分包，另输出一个带版本号的静态文件。
 */
function publishScenery(files) {
  const original = path.join(source, 'scenery/bridge.png');
  const uuid = json(original + '.meta').uuid;
  const copies = files.filter(f => ['.png','.webp'].some(ext => f.name.endsWith('/' + uuid + ext)));
  assert.equal(copies.length, 1);
  assert.equal(copies[0].group, 'scenery');
  const png = fs.readFileSync(original);
  const sha256 = createHash('sha256').update(png).digest('hex');
  const file = 'bridge-' + sha256.slice(0, 12) + '.png';
  const dest = path.resolve(__dirname, '../../cocos/build/static/m1');
  fs.mkdirSync(dest, { recursive: true });
  fs.writeFileSync(path.join(dest, file), png);
  const local = copies[0].name.endsWith('.webp') ? require('./native-art.cjs').webArt('bridge') : png;
  return { file: 'm1/' + file, bytes: png.length, sha256,
    localSha256: createHash('sha256').update(local).digest('hex') };
}
module.exports = { inspectSpine, publishScenery };
