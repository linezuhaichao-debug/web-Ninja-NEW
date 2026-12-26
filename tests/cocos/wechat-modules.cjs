'use strict';
// node tests/cocos/wechat-modules.cjs [cocos/build]
// 只检查微信导出物的脚本注册顺序，不代替 wx.loadSubpackage 下载、真机和渲染测试。
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(process.argv[2] || path.join(__dirname, '../../cocos/build'), 'wechatgame');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const settings = JSON.parse(read('src/settings.json'));
const packages = JSON.parse(read('game.json')).subpackages;
const order = ['home', 'shrine', 'gallery', 'scenery', 'arena'];
const chunks = 'project://src/chunks/bundle.js';
const babel = 'chunks:///_virtual/rollupPluginModLoBabelHelpers.js';

/**
 * @returns 全新的 SystemJS 及脚本执行器。模拟 Ctrl+R 时丢弃前一实例的模块表。
 * 按 game.js 的 warmup 规则加载真实匿名模块，禁止把未知虚拟入口回退到磁盘脚本。
 */
function newRuntime() {
  const context = vm.createContext({});
  vm.runInContext('globalThis.window = globalThis.self = globalThis.global = globalThis', context);
  const run = file => vm.runInContext(read(file), context, { filename: file, timeout: 2000 });
  run('src/system.bundle.js');
  const system = context.System;
  const map = 'src/import-map.js';
  const exports = {};
  vm.runInNewContext(read(map), { exports }, { filename: map, timeout: 2000 });
  system.warmup({
    importMap: exports.default,
    importMapUrl: map,
    defaultHandler(url) {
      assert.equal(url, '/application.js');
      run('application.js');
    },
    handlers: {
      'project:'(url) {
        assert.equal(url, '//src/chunks/bundle.js');
        run('src/chunks/bundle.js');
      },
    },
  });
  assert.match(system.resolve('cc'), /\/cocos-js\/cc\.js$/);
  return { system, run };
}

/**
 * @param mode 微信在本轮虚拟模块导入前正常执行、跳过、重复执行，或在导入完成后才执行分包脚本。
 * @returns 本轮独立的模块系统。每次导入都走 Creator 导出的 SystemJS，测试本身不注册替身。
 */
async function compile(mode) {
  const { system, run } = newRuntime();
  const app = await system.import('./application.js');
  assert.equal(typeof app.Application, 'function', '匿名 Application 被其他注册覆盖');
  assert.equal(new app.Application().settingsPath, 'src/settings.json');
  const entry = await system.import(chunks);
  const helpers = await system.import(babel);
  for (const key of ['asyncToGenerator', 'createClass', 'inheritsLoose', 'extends', 'applyDecoratedDescriptor']) {
    assert.equal(typeof helpers[key], 'function', '主包缺少 Babel helper ' + key);
  }
  for (const name of order) {
    const file = 'subpackages/' + name + '/game.js';
    const id = 'virtual:///prerequisite-imports/' + name;
    if (mode === '正常' || mode === '重复') run(file);
    if (mode === '重复') run(file);
    const module = await system.import(id);
    assert.deepEqual(Object.keys(module), [], name + ' 已非纯资源入口');
    if (mode === '延迟') run(file);
    assert.equal(await system.import(id), module, name + ' 二次导入丢失缓存');
  }
  assert.equal(await system.import(chunks), entry);
  assert.equal(await system.import(babel), helpers);
  assert.equal(await system.import('./application.js'), app);
  return system;
}

/** @returns 无。用相同构建多次冷启动，先执行真实分包，再验证新上下文不依赖旧注册。 */
async function main() {
  assert.deepEqual(settings.scripting.scriptPackages, [chunks]);
  assert.deepEqual([...settings.assets.subpackages].sort(), [...order].sort());
  assert.deepEqual(packages.map(p => p.name).sort(), [...order].sort());
  for (const p of packages) assert.equal(p.root, 'subpackages/' + p.name + '/');
  let last;
  for (const mode of ['正常', '跳过', '重复', '延迟', '跳过']) {
    const system = await compile(mode);
    assert.notEqual(system, last);
    last = system;
    console.log('微信 SystemJS 新上下文，分包脚本' + mode + '，Application、Babel 和 5 个资源入口通过');
  }
}

// 等待中的 Promise 本身不会阻止 Node 退出，卡住时须让回归明确失败。
const timer = setTimeout(() => { throw new Error('微信模块加载超时'); }, 10000);
main().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => clearTimeout(timer));
