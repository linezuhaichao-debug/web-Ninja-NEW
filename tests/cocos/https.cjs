'use strict';
const fs = require('node:fs');
const path = require('node:path');
const https = require('node:https');
const { createHash, X509Certificate } = require('node:crypto');
const { execFileSync } = require('node:child_process');

/**
 * 仅监听回环地址。使用一次性自签证书，测试 Chrome 只信任此公钥，不关闭全局校验。
 * @returns {Promise<object>} 地址、请求记录、故障开关及关闭函数。绝不修改系统证书存储。
 */
async function testSite() {
  const folder = path.resolve('cocos/local');
  fs.mkdirSync(folder, { recursive: true });
  const key = path.join(folder, 'test.key');
  const cert = path.join(folder, 'test.crt');
  const gitSSL = 'C:/Program Files/Git/usr/bin/openssl.exe';
  execFileSync(process.env.OPENSSL || (fs.existsSync(gitSSL) ? gitSSL : 'openssl'), [
    'req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', key, '-out', cert, '-days', '1',
    '-subj', '/CN=localhost', '-addext', 'subjectAltName=IP:127.0.0.1,DNS:localhost',
  ], { stdio: 'pipe', windowsHide: true });
  const pem = fs.readFileSync(cert);
  const pin = createHash('sha256').update(new X509Certificate(pem).publicKey.export({ type: 'spki', format: 'der' })).digest('base64');
  const content = fs.readFileSync('cocos/assets/bundles/scenery/bridge.png');
  const state = { pin, fail: true, history: [], bytes: 0 };
  const server = https.createServer({ key: fs.readFileSync(key), cert: pem }, (req, res) => {
    if (req.url === '/index.html') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      return res.end(fs.readFileSync('cocos/build/web-mobile/index.html'));
    }
    if (req.url.split('?')[0] !== '/m1/bridge.png' || req.method !== 'GET') return res.writeHead(404).end();
    const status = state.fail ? 503 : 200;
    state.history.push(status);
    res.writeHead(status, { 'Content-Type': 'image/png', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' });
    if (!state.fail) state.bytes += content.length;
    res.end(state.fail ? undefined : content);
  });
  await new Promise((resolve, reject) => server.on('error', reject).listen(0, '127.0.0.1', resolve));
  return Object.assign(state, {
    url: 'https://127.0.0.1:' + server.address().port + '/m1/bridge.png',
    close: () => server.close(),
  });
}
module.exports = { testSite };
