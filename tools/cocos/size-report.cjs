'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const assert = require('node:assert/strict');
const { inspectSpine, publishScenery } = require('./spine-report.cjs');

const targets = { main: 3500000, total: 26000000 };

/**
 * 用微信输出目录实测未压缩字节。保守计入隐藏文件、工具配置等，不猜测平台压缩率。
 * @param {string} root project.config.json 所在目录。
 * @param {string} stage empty / spine / boot。
 * @param {string} [appid] 构建时要求匹配的小游戏 AppID，报告不保留其值。
 * @returns {object} 主包、分包、大文件、重复贴图和启动图归属。
 */
function inspect(root, stage = 'boot', appid) {
  const read = name => JSON.parse(fs.readFileSync(path.join(root, name), 'utf8'));
  const project = read('project.config.json');
  const game = read('game.json');
  const settings = read('src/settings.json');
  assert.equal(project.compileType, 'game');
  assert.equal(path.resolve(root, project.miniprogramRoot || '.'), path.resolve(root));
  assert.match(project.appid, /^wx[0-9a-f]{16}$/);
  if (appid) assert.equal(project.appid, appid, 'AppID 与输入不一致');
  assert.equal(game.deviceOrientation, 'portrait');
  assert.equal(settings.CocosEngine, '3.8.8');
  assert.equal(settings.engine.platform, 'wechatgame');
  assert.equal(settings.engine.debug, false);
  assert.equal(settings.launch.launchScene, 'db://assets/scenes/Boot.scene');
  assert.equal(settings.screen.designResolution.width, 390);
  assert.equal(settings.screen.designResolution.height, 844);

  const packages = (game.subpackages || game.subPackages || []).map(({ name, root, independent }) => {
    const dir = root.replaceAll('\\', '/').replace(/\/+$/, '');
    assert(dir && !dir.startsWith('/') && !dir.split('/').includes('..'), '分包根目录无效');
    return { name: name || dir, root: dir + '/', independent: !!independent, bytes: 0 };
  });
  const images = new Map();
  const files = [];
  let main = 0;
  for (const entry of fs.readdirSync(root, { recursive: true })) {
    const file = path.join(root, entry);
    const info = fs.lstatSync(file);
    if (info.isDirectory()) continue;
    assert(info.isFile(), '构建目录不应包含链接');
    const name = entry.replaceAll('\\', '/');
    assert(!/\.webp$/i.test(name), '微信小游戏本地包不能依赖 WebP，请使用 PNG 原图 ' + name);
    assert(!name.startsWith('remote/') && !name.endsWith('.map'), '请检查远程资源或调试文件 ' + name);
    const owners = packages.filter(pkg => name.startsWith(pkg.root));
    assert(owners.length <= 1, '分包目录重叠 ' + name);
    const pkg = owners[0];
    if (pkg) pkg.bytes += info.size;
    else main += info.size;
    files.push({ name, bytes: info.size, group: pkg?.name || 'main' });
    if (/\.(png|jpe?g)$/i.test(name)) {
      const digest = createHash('sha256').update(fs.readFileSync(file)).digest('hex');
      if (!images.has(digest)) images.set(digest, []);
      images.get(digest).push(name);
    }
  }
  assert(files.some(f => f.name === 'game.js' && f.bytes), '缺少微信入口');
  const spine = files.find(f => /spine.*\.wasm(\.br)?$/i.test(f.name));
  assert.equal(!!spine, stage !== 'empty', '请检查 Spine 运行库');
  for (const pkg of packages) {
    assert(pkg.bytes > 0, '分包为空 ' + pkg.name);
    if (pkg.independent) assert(pkg.bytes <= 4000000, '独立分包超过 4 MB');
  }
  const assets = {};
  if (stage === 'boot') {
    require('./native-art.cjs').verifyWechatArt(path.join(root,'subpackages'));
    assert(settings.assets.subpackages.includes('home'), '缺少引擎 home 分包声明');
    assert(packages.some(pkg => pkg.name === 'home'), '缺少微信 home 分包声明');
    for (const key of ['resources/logo', 'resources/track', 'resources/progress', 'bundles/home/background', 'bundles/home/palm']) {
      const ext = key === 'bundles/home/background' ? '.jpg' : '.png';
      const meta = path.resolve(__dirname, '../../cocos/assets', key + ext + '.meta');
      const { uuid } = JSON.parse(fs.readFileSync(meta, 'utf8'));
      const matches = files.filter(f => f.name.includes(uuid) && f.name.endsWith(ext));
      assert.equal(matches.length, 1, key + ' 缺失或重复');
      const { group, bytes } = matches[0];
      assert.equal(group, key.startsWith('resources/') ? 'main' : 'home', key + ' 归属错误');
      assets[key] = { group, bytes };
    }
  }
  const total = main + packages.reduce((sum, pkg) => sum + pkg.bytes, 0);
  const duplicates = [...images.values()].filter(group => group.length > 1);
  const skeletons = stage === 'boot' ? inspectSpine(root, files, packages) : [];
  const scenery = stage === 'boot' ? publishScenery(files) : undefined;
  const combat = packages.filter(p => ['arena', 'scenery'].includes(p.name)).reduce((n, p) => n + p.bytes, 0);
  return {
    stage, main, packages, total, files: files.length, targets, underBudget: main <= targets.main && total <= targets.total,
    skeletons, scenery, combat,
    remainingTo4MB: 4000000 - main, spine, assets, duplicates,
    largest: files.sort((a, b) => b.bytes - a.bytes).slice(0, 20),
  };
}

/**
 * @param {object} report inspect 的结果。
 * @param {string} file 构建目录外的 JSON 路径。
 * @returns {void} 即使超预算也留报告，调用进程以非零码返回。
 */
function saveReport(report, file) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(report, null, 2) + '\n');
  const { main, total, packages, remainingTo4MB, underBudget } = report;
  console.log({ main, total, packages, remainingTo4MB, underBudget });
  if (!underBudget) process.exitCode = 1;
}

if (require.main === module) {
  const [root = 'cocos/build/wechatgame', stage = 'boot'] = process.argv.slice(2);
  assert(['empty', 'spine', 'boot'].includes(stage));
  saveReport(inspect(root, stage, process.env.WX_APPID), 'cocos/local/' + stage + '-size.json');
}
module.exports = { inspect, saveReport };
