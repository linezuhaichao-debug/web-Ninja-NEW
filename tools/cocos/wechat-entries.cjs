'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');

// Creator 3.8.8 纯资源包只有空 chunk 和 prerequisite-imports 转发器。
// 限定完整模板，防止以后把含业务代码或副作用的分包提前执行。
const emptyEntry = 'b50e39e7a7c36d1e7ea00e4c1d6cb0bf02ffec64aafc8f495acc82e081d559fb';
const start = '/* Ninja:bundle-entries:start */';
const end = '/* Ninja:bundle-entries:end */';
const close = '\n} }; });';

/**
 * @param {string} root 微信构建根目录。
 * @returns {string} 从当前构建提取的原始注册代码，不复制资源或生成占位模块。
 */
function entries(root) {
  const read = file => fs.readFileSync(path.join(root, file), 'utf8').replace(/\r\n?/g, '\n').trim();
  const packages = JSON.parse(read('game.json')).subpackages;
  assert.deepEqual(packages.map(p => p.name).sort(), ['arena', 'gallery', 'home', 'scenery', 'shrine']);
  const scripts = packages.map(pkg => {
    const { name, root: dir } = pkg;
    assert.equal(dir, 'subpackages/' + name + '/');
    assert(!pkg.independent);
    const config = JSON.parse(read(dir + 'config.json'));
    assert.equal(config.name, name);
    assert.deepEqual(config.deps, [], name + ' 新增了分包依赖，请重新检查加载顺序');
    const script = read(dir + 'game.js');
    const hash = createHash('sha256').update(script.replaceAll(name, '<bundle>')).digest('hex');
    assert.equal(hash, emptyEntry, name + ' 不符合纯资源分包模板，请检查是否包含业务脚本');
    return script;
  });
  return [start, ...scripts, end].join('\n');
}

/**
 * @param {string} root 微信构建根目录。@param {boolean} install 构建时写入，验包时只读。
 * @returns {void} Ctrl+R 后分包可读但 game.js 可能未执行。把注册放进启动脚本的
 * 匿名模块 execute 内，以免顶层的具名注册抢占 SystemJS 正在加载的匿名模块。
 */
function checkEntries(root, install = false) {
  const settings = JSON.parse(fs.readFileSync(path.join(root, 'src/settings.json'), 'utf8'));
  assert(settings.scripting.scriptPackages.includes('project://src/chunks/bundle.js'), '缺少主包启动脚本');
  const file = path.join(root, 'src/chunks/bundle.js');
  const source = fs.readFileSync(file, 'utf8').replace(/\r\n?/g, '\n').trimEnd();
  assert(source.startsWith('System.register([], function(_export, _context) { return { execute: function () {\n')
    && source.endsWith(close), 'Creator 启动脚本结构有变化');
  const tail = '\n' + entries(root) + close;
  if (source.endsWith(tail)) return;
  assert(install && !source.includes(start) && !source.includes(end), '微信主包分包入口缺失或与本次构建不符');
  fs.writeFileSync(file, source.slice(0, -close.length) + tail);
}

module.exports = { checkEntries };
