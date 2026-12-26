'use strict';
const fs = require('node:fs');
const assert = require('node:assert/strict');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const vm = require('node:vm');
const root = path.resolve(__dirname, '../..');
const scripts = path.join(root, 'cocos/assets/scripts');
// 两个视口同时导出时 tsc 会先截断目标文件。每次编译只读取本进程自己的模块。
const temp = path.join(root, 'cocos/local/logic-test');
fs.mkdirSync(temp, { recursive:true });
const out = fs.mkdtempSync(path.join(temp, 'run-'));
const modules = ['domain', 'app'].flatMap(folder => fs.readdirSync(path.join(scripts, folder), { recursive: true })
  .filter(file => file.endsWith('.ts')).map(file => path.join(folder, file)))
  .concat('platform/SaveStore.ts', 'platform/RewardLedger.ts');
const editor = process.env.COCOS_CREATOR || 'C:/ProgramData/cocos/editors/Creator/3.8.8/CocosCreator.exe';
const tsc = path.join(path.dirname(editor), 'resources/resources/3d/engine/node_modules/typescript/lib/tsc.js');
let ts;
try {
  execFileSync(process.execPath, [tsc, '--target', 'es2019', '--module', 'commonjs', '--strict', '--skipLibCheck',
    '--outDir', out, ...modules], { cwd: scripts, stdio: 'inherit', windowsHide: true });
  ts = Object.assign({}, ...modules.map(file => require(path.join(out, file.replace(/\.ts$/, '.js')))));
} finally {
  if (path.dirname(fs.realpathSync(out)) === fs.realpathSync(temp) && /^run-[\w-]{6}$/.test(path.basename(out))) {
    fs.rmSync(out, {recursive:true,force:true});
  }
}
const source = ['game.js', 'battle.js'].map(file => fs.readFileSync(path.join(root, file), 'utf8')).join('\n');
const web = vm.runInNewContext(source + '\n({' + Object.keys(ts).filter(k => new RegExp('\\b' + k + '\\b').test(source))
  .map(k => k + ':typeof ' + k + '==="undefined"?undefined:' + k).join(',') + '})');

/** @param seed 初值。@returns 独立且与 M0 一致的随机数序列。 */
function random(seed) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
}

/** @param value 可带单位相互引用的战场。@returns 按遍历次序保留引用，便于定位第一个分歧帧。 */
function encode(value) {
  const seen = new Map();
  return JSON.stringify(value, (_, obj) => {
    if (typeof obj !== 'object' || obj === null) return obj;
    if (seen.has(obj)) return '@' + seen.get(obj);
    seen.set(obj, seen.size);
    return obj;
  });
}

/** @param a 新版。@param b 原版。@param scope 对照位置。@returns 无，报告最早分歧和附近字段。 */
function equal(a, b, scope) {
  const x = encode(a), y = encode(b);
  if (x === y) return;
  let i = 0;
  while (i < x.length && x[i] === y[i]) i++;
  assert.fail(scope + ' 分歧 ' + i + '\nTS ' + x.slice(Math.max(0, i - 50), i + 70) +
    '\nWeb ' + y.slice(Math.max(0, i - 50), i + 70));
}

module.exports = { ts, web, random, equal };
