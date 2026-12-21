'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { execFileSync } = require('node:child_process');

/**
 * 从现有 Spine 图集提取指定区域。仅支持项目导出器的未旋转、未裁边布局。
 * @param {string} text 原始 atlas。
 * @param {Set<string>} wanted 本次导入的所有附件路径。
 * @returns {object[]} 按高度排序的源区域和目标区域，字典序保证复建稳定。
 */
function regions(text, wanted) {
  const rows = [];
  const format = /^([\w-]+)\n  rotate: false\n  xy: (\d+), (\d+)\n  size: (\d+), (\d+)\n  orig: (\d+), (\d+)\n  offset: 0, 0\n  index: -1/gm;
  for (const [, key, x, y, w, h, ow, oh] of text.matchAll(format)) {
    if (!wanted.has(key)) continue;
    assert(w === ow && h === oh, key + ' 不支持裁边');
    rows.push({ key, x: +x, y: +y, w: +w, h: +h });
  }
  assert.deepEqual(new Set(rows.map(r => r.key)), wanted);
  return rows.sort((a, b) => b.h - a.h || b.w - a.w || (a.key < b.key ? -1 : 1));
}

/**
 * 利用 ffmpeg 做无损 PNG 编解码。中间只按行复制原始 RGBA，四周留 4px 透明间距。
 * @param {string} atlas 源 atlas 文本。
 * @param {string} source 原始 PNG。
 * @param {string} output Cocos 目录中的 PNG。
 * @param {Set<string>} wanted 所有被引用的区域。
 * @param {number} width 目标页宽。
 * @returns {Map<string,string>} 按附件名索引的新区域描述。
 */
function repack(atlas, source, output, wanted, width) {
  const [, sw, sh] = atlas.match(/size: (\d+),\s*(\d+)/);
  const options = { maxBuffer: 64 * 1024 * 1024, windowsHide: true };
  const pixels = execFileSync('ffmpeg', ['-v', 'error', '-i', source, '-pix_fmt', 'rgba', '-f', 'rawvideo', '-'], options);
  assert.equal(pixels.length, sw * sh * 4);
  const rows = regions(atlas, wanted);
  let height = 0;
  const shelves = [];
  for (const rect of rows) {
    assert(rect.x + rect.w <= +sw && rect.y + rect.h <= +sh && rect.w + 8 <= width);
    let shelf = shelves.find(s => s.x + rect.w + 4 <= width);
    if (!shelf) {
      shelf = { x: 4, y: height + 4 };
      shelves.push(shelf);
      height += rect.h + 8;
    }
    rect.dx = shelf.x;
    rect.dy = shelf.y;
    shelf.x += rect.w + 8;
  }
  assert(height <= 2048, '超出单页目标');
  const out = Buffer.alloc(width * height * 4);
  const lines = new Map();
  for (const { key, x, y, w, h, dx, dy } of rows) {
    for (let i = 0; i < h; i++) {
      const start = ((y + i) * sw + x) * 4;
      pixels.copy(out, ((dy + i) * width + dx) * 4, start, start + w * 4);
    }
    lines.set(key, [key, '  rotate: false', '  xy: ' + dx + ', ' + dy, '  size: ' + w + ', ' + h,
      '  orig: ' + w + ', ' + h, '  offset: 0, 0', '  index: -1'].join('\n'));
  }
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', width + 'x' + height,
    '-i', '-', '-frames:v', '1', '-pred', 'mixed', '-compression_level', '9', output], { ...options, input: out });
  assert(execFileSync('ffmpeg', ['-v', 'error', '-i', output, '-pix_fmt', 'rgba', '-f', 'rawvideo', '-'], options).equals(out));
  console.log(output, width, height, rows.length, fs.statSync(output).size);
  return { width, height, lines };
}
module.exports = { repack };
