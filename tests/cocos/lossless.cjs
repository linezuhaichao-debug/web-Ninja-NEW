'use strict';
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../..');
const sharp = require(path.join(root, 'cocos/local/packer/node_modules/sharp'));
const revision = '19c83c2950c2ab9aefa152eb6a0655a51bcf410c';
const git = (...args) => execFileSync('git', args, {cwd:root, maxBuffer:32*1024*1024});

/**
 * @param {Buffer} png 原始 PNG 文件。
 * @returns {Buffer[]} 所有附加信息，包含 ICC 配置、物理分辨率等。索引与调色板可同步重排，
 * 对应的真实颜色和透明度由下方解码后逐字节比较。
 */
function metadata(png) {
  const blocks = [];
  for (let pos=8; pos<png.length;) {
    const len = png.readUInt32BE(pos);
    const tag = png.toString('ascii',pos+4,pos+8);
    const end = pos+len+12;
    assert(end<=png.length, 'PNG 块越界 '+tag);
    if (!['IHDR','PLTE','tRNS','IDAT','IEND'].includes(tag)) blocks.push(png.subarray(pos+4,end-4));
    pos = end;
  }
  return blocks;
}

/**
 * @param {Buffer|string} input 文件内容或文件名。
 * @returns {Promise<{data:Buffer,info:object}>} 独立于压缩脚本，用 libvips 解码未预乘的 sRGB RGBA。
 */
function rgba(input) {
  return sharp(input).toColourspace('srgb').ensureAlpha().raw().toBuffer({resolveWithObject:true});
}

/**
 * @param {string} file 仓库内 PNG 路径。
 * @param {object} [added] 新图压缩前的尺寸、字节数和原图来源或原始 RGBA 摘要。
 * @returns {Promise<number>} 对比压缩前文件节省的字节数。
 */
async function verify(file, added) {
  const png = fs.readFileSync(path.join(root,file));
  const before = added ? null : git('show',revision+':'+file);
  const saved = (added ? added.size : before.length)-png.length;
  assert(saved>0, file+' 未缩小');
  // 三张新增图原始 PNG 均仅含 pHYs 数据块，横纵分辨率为每米 1000 像素。
  const meta = added ? [Buffer.from('70485973000003e8000003e801','hex')] : metadata(before);
  assert.deepEqual(metadata(png),meta,file+' 附加信息改变');
  const actual = await rgba(png);
  const expected = added ? (added.source ? await rgba(path.join(root,added.source)) : null) : await rgba(before);
  const {width,height,channels} = actual.info;
  assert.deepEqual([width,height,channels], [added?.width ?? expected.info.width,added?.height ?? expected.info.height,4],file);
  if (expected) {
    assert.equal(expected.info.width,width,file);
    assert.equal(expected.info.height,height,file);
    assert(actual.data.equals(expected.data),file+' sRGB RGBA 不一致，包含透明像素');
  } else {
    assert.equal(createHash('sha256').update(actual.data).digest('hex'),added.digest,file+' 原始 RGBA 摘要改变');
  }
  return saved;
}

/** @returns {Promise<void>} 对照 Git 基线逐张复验，并单独核对首次加入的三张 PNG。 */
async function check() {
  const files = git('ls-tree','-r','-z','--name-only',revision,'--','cocos/assets')
    .toString('utf8').split('\0').filter(f=>f.endsWith('.png'));
  assert.equal(files.length,27,'压缩前的 PNG 基线不完整');
  let bytes = 0;
  for (const file of files) bytes += await verify(file);
  const sakura = await verify('cocos/assets/bundles/scenery/sakura.png',{
    size:1437307, width:1254, height:1254, source:'assets/sakura-dance.webp',
  });
  // compact2 没有历史文件，摘要取自压缩前的 2048 × 508 原图，覆盖所有无填充的 RGBA 字节。
  const compact = await verify('cocos/assets/bundles/shrine/compact2.png',{
    size:499531, width:2048, height:508,
    digest:'37d6df3eaa2f00bf553c99a75db8087af5855c45e71eae80d0bea8e231638684',
  });
  const labels = await verify('cocos/assets/bundles/shrine/compact3.png',{
    size:285636, width:2048, height:162,
    digest:'d640e26b080197df6821b3efc3f5fa9870dc172cddc8f997449e63fbade805e9',
  });
  console.log('PNG 尺寸、sRGB RGBA 和附加信息通过，历史',files.length,'张节省',bytes,
    '字节，新增 3 张节省',sakura+compact+labels,'字节，合计',bytes+sakura+compact+labels,'字节');
}
check().catch(error=>{console.error(error);process.exitCode=1;});
