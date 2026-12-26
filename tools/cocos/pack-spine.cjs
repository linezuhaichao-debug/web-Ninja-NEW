'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

/**
 * 单个 LZ4 原始块。只记录同一骨架内的重复片段，不量化坐标和时间，不跨资源引用。
 * @param {Buffer} bytes 转义后的 ASCII JSON。
 * @returns {Buffer} 可独立解码的块，末尾至少保留五个原始字节。
 */
function encode(bytes) {
  const out = [], table = new Int32Array(65536).fill(-1);
  function length(n) {
    for (; n >= 255; n -= 255) out.push(255);
    if (n >= 0) out.push(n);
  }
  let start = 0;
  /** @param end 未匹配区间终点。@param match 匹配长度，末尾为零。 */
  function literals(end, match) {
    out.push((Math.min(end-start, 15) << 4) | Math.min(15, Math.max(0, match-4)));
    length(end-start-15);
    for (let i = start; i < end; i++) out.push(bytes[i]);
  }
  for (let i = 0; i <= bytes.length-12;) {
    const word = bytes.readUInt32LE(i);
    const h = Math.imul(word, 0x9e3779b1) >>> 16;
    const ref = table[h];
    table[h] = i;
    if (ref < 0 || i-ref > 65535 || bytes.readUInt32LE(ref) !== word) { i++; continue; }
    let n = 4;
    while (i+n < bytes.length-5 && bytes[i+n] === bytes[ref+n]) n++;
    literals(i,n);
    out.push((i-ref) & 255, (i-ref) >>> 8);
    length(n-19);
    i += n;
    start = i;
  }
  literals(bytes.length,0);
  return Buffer.from(out);
}

/** @param {object} json Creator 导出的原始骨架。@returns 只含 ASCII 的跨端载荷。 */
function block(json) {
  const bytes = Buffer.from(JSON.stringify(json).replace(/[^\x00-\x7f]/g,
    c => '\\u'+c.charCodeAt(0).toString(16).padStart(4,'0')), 'ascii');
  assert(bytes.length <= 4194304, '单个骨架超出解码上限');
  return { ninjaLz4: encode(bytes).toString('base64'), size: bytes.length };
}

/**
 * @param {string} root Creator 输出的 assets 或 subpackages 目录。
 * @returns 处理数量和实际减少字节。按 3.8.8 序列化字段定位，不改 UUID、图集或依赖。
 */
function packSpine(root) {
  let count = 0, saved = 0;
  for (const group of ['arena','gallery']) {
    const dir = path.join(root, group, 'import');
    for (const name of fs.readdirSync(dir, {recursive:true}).filter(n => n.endsWith('.json'))) {
      const file = path.join(dir, name);
      const original = fs.readFileSync(file);
      const data = JSON.parse(original);
      const type = data[3]?.[0];
      if (type?.[0] !== 'sp.SkeletonData') continue;
      const row = data[5][0];
      const index = 1+type[1].indexOf('_skeletonJson');
      assert(index && row[0] === 0 && data[5].length === 1, '未知的骨架格式 '+name);
      if (row[index].ninjaLz4) { count++; continue; }
      assert(row[index].bones && row[index].animations, '骨架内容缺失 '+name);
      row[index] = block(row[index]);
      const output = Buffer.from(JSON.stringify(data));
      assert(output.length < original.length, '骨架压缩无收益 '+name);
      fs.writeFileSync(file, output);
      count++;
      saved += original.length-output.length;
    }
  }
  assert(count > 0, '没有找到导出的骨架');
  return { count, saved };
}
module.exports = { packSpine, block };
