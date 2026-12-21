'use strict';
// node tools/pages/build.cjs 从源站生成 GitHub Pages 入口和带内容指纹的资源包。
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { execFileSync } = require('node:child_process');
const { tmpdir } = require('node:os');
process.chdir(path.resolve(__dirname, '../..'));
const read = file => fs.readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
const hash = data => createHash('sha256').update(data).digest('hex');
const html = require('../embed-icons.cjs')(read('index.html'));
fs.mkdirSync('.test', { recursive: true });
const output = fs.mkdtempSync('.test/pages-site-');
fs.mkdirSync(path.join(output, 'packs'));
const manifest = [];
const groups = new Map();
const cover = ['bg.summon', 'v10.palm', 'scene.logo', 'bar.load.track', 'bar.load.progress'];
function pack(name, data, pieces) {
  const digest = hash(data);
  const file = 'packs/' + name + '-' + digest.slice(0, 16) + (pieces ? '.bin' : '.json');
  fs.writeFileSync(path.join(output, file), data);
  manifest.push({ file, digest, size: data.length, pieces });
}
function add(group, name, bytes) {
  if (!groups.has(group)) groups.set(group, []);
  groups.get(group).push({ name, bytes });
}

// 按名称稳定分组，修改单张切图不会改变其他组的内容。已有 WebP 原样封装。
const ids = fs.readdirSync('assets/ui').filter(f => f.endsWith('.webp')).sort().map(f => f.slice(0, -5));
for (const id of [...cover, ...ids.filter(id => !cover.includes(id))]) {
  const group = cover.includes(id) ? 'cover' : 'ui-' + hash(id)[0];
  add(group, id, fs.readFileSync('assets/ui/' + id + '.webp'));
}
const atlases = new Set(['faces', 'badges', 'stages']);
const effects = new Set();
const scripts = Array.from(html.matchAll(/<script src="([^"]+)"><\/script>/g), ([, file]) =>
  read(file).replace(/'assets\/([\w-]+)\.(png|webp)'/g, (_, name, ext) => {
    (ext === 'png' ? atlases : effects).add(name);
    return 'window.gameSheets["' + name + '"]';
  }),
);
for (const name of [...effects].sort()) {
  add('effects-' + (parseInt(hash(name)[0], 16) % 3), '@' + name, fs.readFileSync('assets/' + name + '.webp'));
}

const temp = fs.mkdtempSync(path.join(tmpdir(), 'ninja-codec-'));
try {
  execFileSync('python', ['tools/pages/lossless.py', temp, ...atlases], { stdio: 'inherit' });
  for (const name of atlases) add(name, '@' + name, fs.readFileSync(path.join(temp, name + '.webp')));
} finally {
  fs.rmSync(temp, { recursive: true });
}

function pageCss(css) {
  return css.replace(/url\(\.\.\/assets\/ui\/([\w.]+)\.webp\)/g, (_, id) => {
    if (!ids.includes(id)) throw Error('缺少界面图 ' + id);
    return 'var(--ui-' + id.replaceAll('.', '-') + ')';
  }).replace(/url\(\.\.\/(design\/[^)]+\.ttf)\)/g, (_, font) =>
    'url(data:font/ttf;base64,' + fs.readFileSync(font).toString('base64') + ')',
  ).replace(/url\(assets\/(\w+)\.png\)/g, (_, name) => {
    // 旧工坊、旧图鉴的底图已被 moon 界面替换，战斗也有独立的不透明背景。
    if (['grove', 'workbench', 'items', 'rarities', 'cabinet', 'deck', 'master', 'pass'].includes(name)) return 'none';
    if (!atlases.has(name)) throw Error('未打包图集 ' + name);
    return 'var(--atlas-' + name + ')';
  });
}

const css = pageCss(Array.from(html.matchAll(/<link rel="stylesheet" href="([^"]+)"/g), m => read(m[1])).join('\n'));
for (const [name, entries] of groups) {
  pack(name, Buffer.concat(entries.map(e => e.bytes)), entries.map(e => [e.name, e.bytes.length]));
}
pack('game', Buffer.from(JSON.stringify({ css, scripts })));
const first = manifest.shift();
manifest.sort((a, b) => b.size - a.size);
manifest.unshift(first);

// 游戏脚本加载前就能显示原版封面，随后移除临时样式。
const intro = read('tools/pages/opening.css') +
  read('ui/common.css').match(/#app \{[^}]*\}/)[0] +
  pageCss(read('ui/shell.css').split('#app.moon header')[0]);
const result = html.replace(/^[ \t]*<link rel="stylesheet".*\n/gm, '')
  .replace('</head>', () => '<style id="startup">' + intro + '</style>\n</head>')
  .replace(/    <script src=[\s\S]*?<\/body>/, () =>
    '    <script>\n' + read('tools/pages/start.js') + '\nstartPages(' + JSON.stringify(manifest) + ');\n</script>\n</body>');
fs.writeFileSync(path.join(output, 'index.html'), result);
fs.writeFileSync(path.join(output, '.nojekyll'), '');
console.log(manifest.length, '个包，共', manifest.reduce((sum, item) => sum + item.size, 0), '字节');
console.log(output);
