'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname,'../..');
const sources = {
  bridge:'ui/v10.bridgefield.webp',
  sakura:'sakura-dance.webp',
  banner:'ui/art.strip.webp',
};

/** @param name 布景资源名。@returns 原版 WebP 的完整文件，保持原编码、像素、透明度与分辨率。 */
function webArt(name) {
  const raw = fs.readFileSync(path.join(root,'assets',sources[name]));
  assert(raw.toString('ascii',0,4)==='RIFF' && raw.toString('ascii',8,12)==='WEBP',name+' 原图格式错误');
  return raw;
}

/**
 * @param bundles Web Mobile 输出的 assets 目录。禁止给微信分包替换 WebP。
 * @returns 节省字节。仅替换这次构建的单幅纹理，不改变源工程、共享图集和远程 PNG。
 * Creator 3.8.8 ImageAsset.extnames 中 PNG 为 0，WebP 为 4。遇到不同的导出结构立即中止。
 */
function nativeArt(bundles) {
  assert.equal(path.basename(bundles),'assets','仅 Web Mobile 允许替换战场 WebP');
  if (process.env.COCOS_PNG_ONLY === '1') return 0;
  const scene = path.join(bundles,'scenery');
  let saved = 0;
  for (const name of Object.keys(sources)) {
    const asset = path.join(root,'cocos/assets/bundles/scenery',name+'.png');
    const {uuid} = JSON.parse(fs.readFileSync(asset+'.meta'));
    assert.match(uuid,/^[a-f0-9-]{36}$/);
    const key = path.join(uuid.slice(0,2),uuid);
    const image = path.join(scene,'native',key);
    const info = path.join(scene,'import',key+'.json');
    const data = JSON.parse(fs.readFileSync(info));
    assert.deepEqual(data[3],['cc.ImageAsset']);
    assert.equal(data[5][0].fmt,'0');
    const png = fs.readFileSync(image+'.png');
    assert(png.equals(fs.readFileSync(asset)),name+' 构建原图不一致');
    const raw = webArt(name);
    assert(raw.length < png.length, name+' 替换没有收益');
    data[5][0].fmt = '4';
    fs.writeFileSync(image+'.webp',raw);
    fs.writeFileSync(info,JSON.stringify(data));
    fs.unlinkSync(image+'.png');
    saved += png.length - raw.length;
  }
  return saved;
}
/**
 * @param bundles 微信小游戏的 subpackages 目录。
 * @returns 无。逐个核对战斗加载使用的三张图，防止出现有 PNG 但引擎仍请求 WebP 的半更新包。
 */
function verifyWechatArt(bundles) {
  const scene = path.join(bundles,'scenery');
  for (const name of Object.keys(sources)) {
    const asset = path.join(root,'cocos/assets/bundles/scenery',name+'.png');
    const {uuid} = JSON.parse(fs.readFileSync(asset+'.meta'));
    const key = path.join(uuid.slice(0,2),uuid);
    const data = JSON.parse(fs.readFileSync(path.join(scene,'import',key+'.json')));
    assert.deepEqual(data[3],['cc.ImageAsset'],name+' 不是独立图像');
    assert.equal(data[5][0].fmt,'0',name+' 微信战场必须引用 PNG');
    const png = fs.readFileSync(path.join(scene,'native',key+'.png'));
    assert(png.equals(fs.readFileSync(asset)),name+' 微信战场 PNG 与工程原图不一致');
  }
}
module.exports = {nativeArt,verifyWechatArt};
