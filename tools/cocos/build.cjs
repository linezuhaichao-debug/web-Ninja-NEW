'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { preserveWindow } = require('./window-state.cjs');
const { spawnSync } = require('node:child_process');
const { inspect, saveReport } = require('./size-report.cjs');

const project = path.resolve(__dirname, '../../cocos');
const local = path.join(project, 'local');
const stage = process.argv[2] ?? 'boot';
const creator = process.env.COCOS_CREATOR || path.join(process.env.ProgramData || 'C:/ProgramData',
  'cocos/editors/Creator/3.8.8/CocosCreator.exe');

/** @param {string} file JSON 路径。@returns {object} 解码后的结构，不使用模块缓存。 */
function read(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

/** @param {string} file 目标路径。@param {object} data 结构化配置。@returns {void} */
function write(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
}

/**
 * 用独立目录复测没有引导代码的空场景。只从副本的 Canvas 移除最后挂载的引导脚本。
 * @param {boolean} spine 是否包含 Spine 3.8 模块。
 * @returns {string} 隔离工程路径，保留构建产物便于诊断。
 */
function baseline(spine) {
  const dest = fs.mkdtempSync(path.join(local, stage + '-'));
  for (const name of ['package.json', 'tsconfig.json', 'settings', '.creator', 'assets/scenes', 'assets/scenes.meta']) {
    fs.cpSync(path.join(project, name), path.join(dest, name), { recursive: true });
  }
  const file = path.join(dest, 'assets/scenes/Boot.scene');
  const scene = read(file);
  const canvas = scene.find(node => node._name === 'Canvas');
  assert.equal(canvas._components.at(-1).__id__, scene.length - 1);
  assert(!scene.at(-1).__type__.startsWith('cc.'), '引导场景已变化，请更新对照构建');
  canvas._components.pop();
  scene.pop();
  write(file, scene);
  if (!spine) {
    const settings = path.join(dest, 'settings/v2/packages/engine.json');
    const engine = read(settings);
    const modules = engine.modules.configs.defaultConfig;
    modules.cache.spine._value = modules.cache['spine-3.8']._value = false;
    modules.includeModules = modules.includeModules.filter(name => name !== 'spine-3.8');
    write(settings, engine);
  }
  return dest;
}

/**
 * 校验编辑器、输入身份和产物新鲜度。配置、日志与 AppID 仅保存在被忽略的 local。
 * @returns {void} Creator 退出码 36 表示成功，其他值不允许复用上次输出。
 */
function build() {
  assert(['empty', 'spine', 'boot', 'web'].includes(stage), '构建阶段应为 empty、spine、boot 或 web');
  assert.equal(read(path.join(path.dirname(creator), 'resources/resources/3d/engine/package.json')).version, '3.8.8');
  const options = read(path.join(__dirname, 'wechatgame.json'));
  const appid = process.env.WX_APPID;
  if (stage !== 'web') assert.match(appid || '', /^wx[0-9a-f]{16}$/, '请在当前终端设置 WX_APPID');
  fs.mkdirSync(local, { recursive: true });
  const dir = ['empty', 'spine'].includes(stage) ? baseline(stage === 'spine') : project;
  if (dir === project) {
    const bridgeUrl = process.env.WX_ARENA_URL || '';
    const adUnitId = process.env.WX_AD_UNIT_ID || '';
    if (bridgeUrl) {
      const url = new URL(bridgeUrl);
      assert(url.protocol === 'https:' && !url.password && !url.username && !url.search && !url.hash &&
        url.pathname.endsWith('.png'), 'WX_ARENA_URL 需要公开 HTTPS PNG 地址，不允许令牌或临时签名');
    }
    assert(!adUnitId || /^adunit-[a-zA-Z0-9]+$/.test(adUnitId), '请检查 WX_AD_UNIT_ID');
    const deployment = path.join(dir, 'assets/resources/deployment.json');
    write(deployment, { bridgeUrl, adUnitId });
    // 配置实值与元数据均不提交，为新检出指定同一 UUID，避免每次生成新的资源路径。
    if (!fs.existsSync(deployment + '.meta')) {
      write(deployment + '.meta', {
        ver: '2.0.1', importer: 'json', imported: true, uuid: 'f737d624-fdbe-444e-b08f-9254a675d72d',
        files: ['.json'], subMetas: {}, userData: {},
      });
    }
  }
  if (stage === 'web') {
    options.platform = options.outputName = 'web-mobile';
    options.packages = { 'web-mobile': { orientation: 'portrait', embedWebDebugger: false } };
  } else {
    options.packages.wechatgame.appid = appid;
  }
  const file = path.join(local, stage + '-config.json');
  const log = path.join(local, stage + '-build.log');
  const dest = path.join(dir, 'build', options.outputName);
  write(file, options);
  const fd = fs.openSync(log, 'w');
  const restore = process.platform === 'win32' ? preserveWindow() : null;
  const start = Date.now();
  console.log('Creator 3.8.8', stage, log);
  try {
    const result = spawnSync(creator, ['--project', dir, '--build', 'configPath=' + file + ';'], {
      cwd: dir, windowsHide: true, stdio: ['ignore', fd, fd],
    });
    if (result.error) throw result.error;
    assert.equal(result.status, 36, 'Creator 构建失败，详见 ' + log);
  } finally {
    fs.closeSync(fd);
    restore?.();
  }
  const entry = stage === 'web' ? 'index.html' : 'game.json';
  assert(fs.statSync(path.join(dest, entry)).mtimeMs >= start - 1000, '本轮没有更新构建产物');
  if (dir === project) {
    const bundles = path.join(dest, stage === 'web' ? 'assets' : 'subpackages');
    console.log('Spine', require('./pack-spine.cjs').packSpine(bundles));
    // 微信开发者工具的小游戏文件扫描会漏掉本地 .webp。仅 Web 端替换纹理，
    // 微信保留 Creator 生成的 PNG 与配套的 cc.ImageAsset 格式号。
    if (stage === 'web') console.log('Web 原版纹理节省字节', require('./native-art.cjs').nativeArt(bundles));
    else require('./wechat-entries.cjs').checkEntries(dest, true);
  }
  console.log(dest);
  if (stage !== 'web') saveReport(inspect(dest, stage, appid), path.join(local, stage + '-size.json'));
}

build();
