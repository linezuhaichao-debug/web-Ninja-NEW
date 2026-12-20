'use strict';
const $ = sel => document.querySelector(sel);
const ids = Object.keys(screens);
let width = 390;
let current;
for (const [id, title] of Object.entries(screens)) {
  if (groups[id]) $('#list').insertAdjacentHTML('beforeend', `<h3>${groups[id]}</h3>`);
  $('#list').insertAdjacentHTML('beforeend', `<a href="#${id}" id="page${id}"><span>${id}</span>${title}</a>`);
  $('#menu').add(new Option(id + ' · ' + title, id));
}

/** @param {string} mode 并排、三图或滑动分割。@returns {void} */
function changeMode(mode) {
  document.body.dataset.mode = mode;
  for (const btn of document.querySelectorAll('button[data-mode]'))
    btn.setAttribute('aria-pressed', String(btn.dataset.mode === mode));
  $('#after b').textContent = mode === 'wipe' ? '左侧手册  ·  右侧实机' : '实机';
}

/** @param {number} step 相对当前页的步数。@returns {void} 到达首尾时循环翻页。 */
function stepPage(step) {
  location.hash = ids[(ids.indexOf(current) + ids.length + step) % ids.length];
}

/** 从本地截图切换画面，页面刷新时保留手册编号。@returns {void} */
function render() {
  const id = location.hash.slice(1);
  current = ids.includes(id) ? id : ids[0];
  const button = $('#page' + current);
  $('#list [aria-current]')?.removeAttribute('aria-current');
  button.setAttribute('aria-current', 'page');
  button.scrollIntoView({ block: 'nearest' });
  $('#menu').value = current;
  $('#heading').textContent = current + '  ·  ' + screens[current];
  $('#counter').textContent = (ids.indexOf(current) + 1) + ' / ' + ids.length;
  $('#note').textContent = notes[current] || '实机使用隔离的游戏存档。属性、数量和可操作提示随进度变化。';
  $('#manual').href = '../../design/ui-review/10-match/index.html?' + width + '#' + current;
  $('#stage').style.setProperty('--ratio', width / (width === 390 ? 844 : 640));
  $('#stage').style.setProperty('--screen', width + 'px');
  const file = width + '/' + current;
  const reference = '../../design/ui-review/10-match/Proof/' + file + '.png';
  const urls = { reference, before: 'before/' + file + '.webp', after: 'game/' + file + '.webp' };
  /** @param {string} href 本地截图路径。@param {string} label 当前画面的补充对照说明。@returns {void} */
  const addLink = (href, label) => {
    const extra = document.createElement('a');
    extra.href = href;
    extra.target = '_blank';
    extra.rel = 'noopener';
    extra.textContent = label + ' ↗';
    $('#note').append(' ', extra);
  };
  if (current === '13L' || current === '13C')
    addLink('game/' + file + '-extra.jpg', current === '13L' ? '查看玩法图解' : '查看领取后红点');
  if (['02R', '05C', '13L', '17C'].includes(current))
    addLink('../Moonrise-Quality.jpg', '对照三处品质框');
  if (['02L', '02C', '03C', '03R', '04C', '06L', '07C', '07R', '11L', '12L', '12R', '13L', '16L'].includes(current))
    addLink('../Moonrise-Portraits.jpg', '逐件对照角色与材料');
  for (const [key, url] of Object.entries(urls)) {
    $('#' + key + ' img').src = url;
    $('#' + key + ' a').href = url;
  }
  $('#blend').src = reference;
  for (const btn of document.querySelectorAll('[data-width]'))
    btn.setAttribute('aria-pressed', String(+btn.dataset.width === width));
}
$('#menu').onchange = e => location.hash = e.target.value;
$('#split').oninput = e => $('#stage').style.setProperty('--split', e.target.value + '%');
$('#prev').onclick = () => stepPage(-1);
$('#next').onclick = () => stepPage(1);
for (const btn of document.querySelectorAll('[data-width]'))
  btn.onclick = () => { width = +btn.dataset.width; render(); };
for (const btn of document.querySelectorAll('button[data-mode]'))
  btn.onclick = () => changeMode(btn.dataset.mode);
window.onhashchange = render;
window.onkeydown = e => {
  if (e.target.matches('input,select') || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') stepPage(e.key === 'ArrowLeft' ? -1 : 1);
};
changeMode('pair');
render();
