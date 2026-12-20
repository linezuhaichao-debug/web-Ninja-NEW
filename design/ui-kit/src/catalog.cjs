'use strict';
// 目录与交付包共用一份离线 HTML。游戏截图放在 Proof，不混入 Unity 的 163 件组件清单。
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const rows = require('../Manifest/sprites.json').sprites;
const groups = require('./dialogs.cjs');
const frames = require('../Proof/Dialogs/frames.json');
const categories = { Common: '公共控件', Icons: '图标', Special: '专属组件', Scenes: '场景与插画', Dialogs: '弹窗复用' };
const read = file => fs.readFileSync(path.join(root, file), 'utf8').replace(/\r\n/g, '\n');
const esc = value => String(value).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');

/** @param {string} file 图片相对路径。@param {string} title 卡片标题。@returns {string} 原图与预览共用本地路径。 */
function image(file, title) {
  if (!fs.existsSync(path.join(root, file))) throw Error('缺少图片 ' + file);
  return `<button class="preview" aria-label="放大${esc(title)}"><img alt="${esc(title)}" loading="lazy" src="${esc(file)}"></button>`;
}

/** @param {object} r 组件清单行。@returns {string} 保留原尺寸、九切或枢轴和对应屏幕。 */
function spriteCard(r) {
  const metrics = r.unityBorder ? '九切　' + r.unityBorder.join(' / ') : '枢轴　' + r.pivot.join(' / ');
  return `<article>${image('Unity/Assets/MoonriseUI/' + r.category + '/' + r.file, r.id)}
    <div><strong>${esc(r.id)}</strong><p>${r.px.join(' × ')}　${esc(r.mode)}</p>
    ${metrics}<br><small>参照　${esc(r.refs.join(' · '))}</small></div></article>`;
}

/** @returns {string} 每个弹窗单独成图。底框对应关系取自游戏实机的计算样式。 */
function dialogCards() {
  return Object.entries(groups).flatMap(([group, cases]) => cases.map(([id, name]) => {
    if (!frames[id]) throw Error('缺少底框记录 ' + id);
    return `<article data-group="${group}" data-frame="${esc(frames[id])}">
      ${image('Proof/Dialogs/' + id + '.jpg', name)}
      <div><strong>${name}</strong><small>${group}</small></div></article>`;
  })).join('\n');
}

/** @returns {string} 生成无需本地服务器即可切换分类和看大图的组件页。 */
function render() {
  const nav = Object.entries(categories).map(([key, label]) => `<a href="#${key}">${label}</a>`).join('');
  const filters = ['全部', ...Object.keys(groups)].map(group =>
    `<button data-filter="${group}">${group}</button>`).join('');
  const panels = Object.keys(categories).map(key => {
    const cards = key === 'Dialogs' ? dialogCards() : rows.filter(r => r.category === key).map(spriteCard).join('\n');
    return `<section data-category="${key}" hidden>\n${cards}\n</section>`;
  }).join('\n');
  return read('src/catalog.html').replace('<!--navigation-->', nav)
    .replace('<!--filters-->', filters).replace('<!--panels-->', panels);
}

const result = render();
if (process.argv.includes('--check')) {
  if (read('index.html') !== result) throw Error('请运行 node design/ui-kit/src/catalog.cjs 更新组件目录');
} else fs.writeFileSync(path.join(root, 'index.html'), result);
