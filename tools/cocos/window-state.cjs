'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

/**
 * @param file Creator 的窗口布局文件。传入临时文件可单独验证，不依赖已安装的编辑器。
 * @returns 仅当本次命令行构建将有效 JSON 截断至零字节时，恢复构建前原文。
 * 3.8.8 在 Windows 退出时偶发清空窗口配置，下次启动会报 JSON 解析错误。
 * 不保留全局设置副本，不创建缺失文件，不覆盖非空的新布局、符号链接或替换过的文件。
 */
function preserveWindow(file = path.join(os.homedir(),'.CocosCreator','editor','window.json')) {
  const skip = () => {};
  let data, before;
  try {
    before = fs.lstatSync(file);
    if (!before.isFile() || !before.size) return skip;
    data = fs.readFileSync(file);
    const value = JSON.parse(data.toString('utf8'));
    if (!value || typeof value !== 'object') return skip;
  } catch { return skip; }
  return () => {
    let fd;
    try {
      const current = fs.lstatSync(file);
      if (!current.isFile() || current.size !== 0) return;
      fd = fs.openSync(file,'r+');
      const actual = fs.fstatSync(fd);
      if (actual.size !== 0 || actual.dev !== before.dev || actual.ino !== before.ino) return;
      fs.writeFileSync(fd,data);
      console.log('已恢复本次构建退出时被清空的 Creator 窗口配置。');
    } catch (err) {
      if (err.code !== 'ENOENT') console.warn('检查 Creator 窗口配置失败',err.code);
    } finally {
      if (fd !== undefined) fs.closeSync(fd);
    }
  };
}
module.exports = { preserveWindow };
