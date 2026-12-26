'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { preserveWindow } = require('../../tools/cocos/window-state.cjs');

// 全部用临时布局文件。核对异常退出恢复原文，正常退出和并发换文件不覆盖。
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'creator-window-'));
const file = path.join(dir, 'window.json');
const backup = path.join(dir, 'previous.json');
const initial = '{ "state": "初始窗口" }\r\n';
try {
  preserveWindow(file)();
  assert(!fs.existsSync(file));
  fs.writeFileSync(file, initial);
  const recover = preserveWindow(file);
  fs.truncateSync(file);
  recover();
  assert.equal(fs.readFileSync(file, 'utf8'), initial);
  const current = preserveWindow(file);
  fs.writeFileSync(file, '{"width":1024}');
  current();
  assert.equal(fs.readFileSync(file, 'utf8'), '{"width":1024}');
  const replaced = preserveWindow(file);
  fs.renameSync(file, backup);
  fs.writeFileSync(file, '');
  replaced();
  assert.equal(fs.statSync(file).size, 0);
  for (const invalid of ['', '{', 'null', '42']) {
    fs.writeFileSync(file, invalid);
    const skip = preserveWindow(file);
    fs.truncateSync(file);
    skip();
    assert.equal(fs.statSync(file).size, 0);
  }
  const removed = preserveWindow(backup);
  fs.unlinkSync(backup);
  removed();
  assert(!fs.existsSync(backup));
  console.log('布局恢复、保留新布局、替换、缺失与无效文件检查通过。');
} finally {
  for (const entry of [file, backup]) if (fs.existsSync(entry)) fs.unlinkSync(entry);
  fs.rmdirSync(dir);
}
