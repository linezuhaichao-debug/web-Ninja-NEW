'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { inspect } = require('./size-report.cjs');

const project = path.resolve(__dirname, '../../cocos');
const root = path.join(project, 'build/wechatgame');
const read = name => JSON.parse(fs.readFileSync(path.join(root, name), 'utf8'));
const digest = data => createHash('sha256').update(data).digest('hex');

/**
 * @param {string} name 相对于微信入口的文件名。
 * @returns {{name:string,bytes:number,sha256:string}} 仅留摘要，避免抄录账号和本机路径。
 */
function fingerprint(name) {
  const data = fs.readFileSync(path.join(root, name));
  assert(/\.(atlas|bin|jpg|js|json|mp3|png|ttf|wasm)$/.test(name), '请核实新增文件类型 ' + name);
  if (name.endsWith('.ttf')) {
    assert(name.startsWith('subpackages/shrine/'), '字体须在界面分包');
    assert(data.equals(fs.readFileSync(path.join(project,'assets/bundles/shrine/MoonDigits.ttf'))), '字体内容与工程不符');
  }
  if (/\.(js|json)$/.test(name)) {
    assert(!/adunit-test|127\.0\.0\.1:|localhost:|sourceMappingURL=|-----BEGIN [\w ]*PRIVATE KEY-----/i
      .test(data.toString()), '请检查测试地址、广告位或调试信息 ' + name);
  }
  return { name, bytes: data.length, sha256: digest(data) };
}

/**
 * @param {object[]} files 已检查的发布文件。
 * @returns {{remote:boolean,video:boolean}} 读取产物内的部署参数，防止误检另一次 Web 构建的配置。
 */
function deployment(files) {
  const metadata = read('../../assets/resources/deployment.json.meta');
  const matches = files.filter(f => f.name.endsWith('/' + metadata.uuid + '.json'));
  assert.equal(matches.length, 1, '部署配置应只有一份');
  const config = read(matches[0].name).flat(Infinity).find(v => v && typeof v.bridgeUrl === 'string');
  assert(config && typeof config.adUnitId === 'string', '缺少有效部署配置');
  assert(config.bridgeUrl === (process.env.WX_ARENA_URL || ''), '战场地址与本次配置不一致');
  assert(config.adUnitId === (process.env.WX_AD_UNIT_ID || ''), '激励视频广告位与本次配置不一致');
  return { remote: !!config.bridgeUrl, video: !!config.adUnitId };
}

/** @returns {void} 微信目录本地检查。仅在所有检查通过后写入该批产物的逐文件清单。 */
function verify() {
  require('./wechat-entries.cjs').checkEntries(root);
  const report = inspect(root, 'boot', process.env.WX_APPID);
  const { main, total, packages, remainingTo4MB, combat, scenery, skeletons } = report;
  assert(report.underBudget, '超出主包或总量预算');
  assert.deepEqual(report.duplicates, [], '存在重复贴图');
  const expected = ['arena', 'gallery', 'home', 'scenery', 'shrine'];
  assert.deepEqual(packages.map(p => p.name).sort(), expected);
  assert.deepEqual(read('src/settings.json').assets.subpackages.sort(), expected);
  assert(packages.every(p => !p.independent));
  const projectConfig = read('project.config.json');
  assert.equal(projectConfig.setting.urlCheck, true, '需开启域名校验');
  const counts = { skeletons: skeletons.length, textures: new Set(skeletons.map(s => s.texture)).size,
    clips: skeletons.reduce((n, s) => n + s.actions.length, 0) };
  assert.deepEqual(counts, { skeletons: 37, textures: 8, clips: 129 }, '请核对角色与动画清单');
  const files = fs.readdirSync(root, { recursive: true }).filter(n => fs.statSync(path.join(root, n)).isFile())
    .map(n => n.replaceAll('\\', '/')).sort().map(fingerprint);
  assert.equal(files.length, report.files);
  assert.equal(files.reduce((n, f) => n + f.bytes, 0), total);
  assert.equal(files.filter(f => f.name.startsWith('subpackages/scenery/') && f.sha256 === scenery.localSha256).length,
    1, '分包桥面与对应格式的原图不一致');
  assert.equal(digest(fs.readFileSync(path.join(project,'build/static',scenery.file))),scenery.sha256,
    '远程候选静态图与工程 PNG 不一致');
  const startup = packages.filter(p => ['home', 'shrine'].includes(p.name)).reduce((n, p) => n + p.bytes, main);
  const summary = { main, remainingTo4MB, startup, combat, total, ...counts, fileCount: files.length,
    libVersion: projectConfig.libVersion, ...deployment(files) };
  const dest = path.join(project, 'local/candidate.json');
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, JSON.stringify({ ...summary, packages, scenery, files }, null, 2) + '\n');
  console.log(summary, dest);
}
verify();
