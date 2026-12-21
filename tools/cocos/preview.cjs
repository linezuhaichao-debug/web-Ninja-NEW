'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '../..');
const folder = path.join(root, 'cocos/build/web-mobile');
const host = '127.0.0.1';
const mime = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript',
  '.wasm': 'application/wasm', '.json': 'application/json', '.atlas': 'text/plain',
  '.jpg': 'image/jpeg', '.png': 'image/png', '.mp3': 'audio/mpeg', '.bin': 'application/octet-stream',
};

/**
 * @param {http.IncomingMessage} req 在本机访问的资源请求。
 * @param {http.ServerResponse} res 仅允许读取 Web Mobile 导出文件和预览页。
 * @returns {void} 不代理外网请求，也不暴露整个源码目录。
 */
function serve(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const end = code => res.writeHead(code).end();
  if (!['GET', 'HEAD'].includes(req.method)) return end(405);
  if (req.headers.host !== host + ':' + req.socket.localPort) return end(403);
  try {
    const name = decodeURIComponent(req.url.split('?')[0]);
    if (name === '/favicon.ico') return end(204);
    if (!name.startsWith('/') || /[\\:\0]/.test(name) || name.split('/').includes('..')) return end(400);
    const file = name === '/' ? path.join(__dirname, 'preview.html') : fs.realpathSync(path.join(folder, name));
    if (name !== '/' && !file.startsWith(folder + path.sep)) return end(403);
    const type = mime[path.extname(file)];
    if (!type || !fs.statSync(file).isFile()) return end(404);
    res.writeHead(200, { 'Content-Type': type });
    if (req.method === 'HEAD') res.end();
    else fs.createReadStream(file).on('error', () => res.destroy()).pipe(res);
  } catch { end(404); }
}

/** @returns {Promise<void>} 默认先构建。复用模式用于再次试玩，检查模式完成后自动关闭。 */
async function main() {
  if (!process.argv.includes('--built')) {
    const result = spawnSync(process.execPath, ['tools/cocos/build.cjs', 'web'],
      { cwd: root, windowsHide: true, stdio: 'inherit' });
    if (result.error) throw result.error;
    assert.equal(result.status, 0, '请检查 Creator 3.8.8 安装位置与构建日志');
  }
  assert(fs.existsSync(path.join(folder, 'index.html')), '请先运行 node tools/cocos/preview.cjs');
  const check = process.argv.includes('--check');
  const server = http.createServer(serve);
  await new Promise((resolve, reject) => server.once('error', reject).listen(check ? 0 :
    Number(process.env.PREVIEW_PORT || 8038), host, resolve));
  const url = 'http://' + host + ':' + server.address().port;
  if (!check) return console.log('浏览器打开 ' + url + '/ 试玩，按 Ctrl+C 关闭');
  try {
    assert.match(await (await fetch(url)).text(), /<iframe/);
    assert.match(await (await fetch(url + '/index.html')).text(), /GameCanvas/);
    assert.equal((await fetch(url + '/index.js')).status, 200);
    assert.equal((await fetch(url + '/..%2f..%2flocal/boot-config.json')).status, 400);
    console.log('预览入口、游戏页面、脚本和目录隔离检查通过');
  } finally { server.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
