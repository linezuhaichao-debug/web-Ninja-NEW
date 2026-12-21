'use strict';
const groups = {
  home: ['设计总览', 'nav.summon'],
  art: ['美术规范', 'art.moon'],
  motion: ['角色与动作', 'nav.fox'],
  interface: ['界面设计', 'glyph.gear'],
  gameplay: ['游戏玩法', 'nav.battle'],
  world: ['大世界与城战', 'guide.oni'],
  prompts: ['绘图提示词', 'skill.scroll'],
  gallery: ['原画与素材', 'nav.bag'],
  history: ['历史方案', 'pool.icon'],
};
const documentsBySource = new Map();
const library = new Map();
const index = [];
for (const [group, docs] of Object.entries(wikiData)) {
  for (const doc of docs) {
    library.set(doc.id, { ...doc, group });
    if (doc.src) documentsBySource.set(doc.src, doc);
    const text = doc.roles ? doc.roles.map(roleText).join(' ') + ' ' + doc.text :
      doc.text || doc.keywords || doc.blocks?.map(b => b.label + ' ' + b.text).join(' ')
      || doc.items?.map(item => item.key ? item.key + ' ' + item.name + ' ' + item.note : item).join(' ') || '';
    index.push({ doc, text, lower: text.toLowerCase(), group });
  }
}
const view = document.getElementById('view');
const trail = document.getElementById('trail');
const search = document.querySelector('#find input');
const zoom = document.getElementById('zoom');
const icon = group => `<img alt="" src="assets/ui/${groups[group][1]}.webp">`;
const groupLink = group => `<a href="#${group}">${groups[group][0]}</a>`;
document.getElementById('catalog').innerHTML = Object.entries(groups).map(([id, [label]]) =>
  `<a href="#${id}">${icon(id)}${label}${wikiData[id] ? '<small>' + wikiData[id].length + '</small>' : ''}</a>`).join('');

/** @returns {string} 首页的三册、常用条目和分栏目录始终引用同一份资料索引。 */
function home() {
  const featured = [
    ['art-book', '美术手册', '造型、光影与色板', '<img src="assets/ui/art.hero.webp" alt="">'],
    ['motion-book', '角色动作册', '骨骼、分件与命中帧', '<img src="assets/ui/v10.wispfox.webp" alt="">'],
    ['compare', '界面对比手册', '48 屏原稿与实机', ['08C', '01', '02C'].map(id =>
      `<img alt="" src="output/Moonrise-Review/game/390/${id}.webp">`).join('')],
  ];
  const topics = {
    gameplay: ['state', 'rules-summon', 'battle', 'tomes'],
    prompts: ['prompt-ui', 'prompt-five', 'prompt-beasts', 'prompt-forbidden'],
    world: ['world-guide', 'world-play', 'world-art', 'world-view'],
    art: ['style', 'reference', 'typography', 'spec'],
    motion: ['rigs', 'fox', 'poses', 'proofs'],
    interface: ['screens', 'original', 'layers', 'kit'],
  };
  return `<div class="page home">
    <div class="hero"><div><span>晴岚月轮</span><h1>转个忍者设计手册</h1>
      <a href="#style">美术核心 <b>→</b></a><a href="#gameplay">玩法文档 <b>→</b></a></div>
      <img src="assets/ui/scene.duo.webp" alt="赤影和稻荷狐击掌"></div>
    <h2 class="heading">常用手册</h2>
    <div class="shelves">${featured.map(([id, title, sub, art]) =>
      `<a class="book ${id}" href="#${id}"><div>${art}</div><strong>${title}</strong><span>${sub}</span><i>→</i></a>`).join('')}</div>
    <h2 class="heading">按主题查阅</h2>
    <div class="shelves">${Object.entries(topics).map(([key, links]) =>
      `<section class="topic"><h3>${icon(key)}${groups[key][0]}<a href="#${key}">全部 ›</a></h3>
      ${links.map(id => `<a href="#${id}">${escapeText(library.get(id).title)}</a>`).join('')}</section>`).join('')}</div>
    <footer>${groupLink('gallery')}　 /　 ${groupLink('history')}　 /　 <a href="#project">项目说明</a></footer>
  </div>`;
}

/**
 * @param {object} doc 资料条目。@param {string} term 搜索词。@param {string} excerpt 命中上下文。
 * @returns {string} 分类或搜索结果。保留命中词以便跳转到正文位置。
 */
function row(doc, term = '', excerpt = '') {
  const group = library.get(doc.id).group;
  const detail = excerpt || doc.summary || doc.src;
  const count = doc.items?.length ?? doc.blocks?.length;
  return `<a class="row" href="#${doc.id}${term ? '?find=' + encodeURIComponent(term) : ''}">
    <div><strong>${escapeText(doc.title)}</strong>${count ? `<small>${count} 件</small>` : ''}
    <p>${escapeText(detail)}</p></div><span>${term ? groups[group][0] : ''}　→</span></a>`;
}

/** @param {string} term 关键词。@returns {string} 标题、说明、原文依次匹配，同分按目录顺序。 */
function results(term) {
  const q = term.toLowerCase();
  const hits = [];
  for (const { doc, text, lower } of index) {
    const at = lower.indexOf(q);
    const score = doc.title.toLowerCase().includes(q) ? 3 : doc.summary.toLowerCase().includes(q) ? 2 :
      at !== -1 || doc.src.toLowerCase().includes(q) ? 1 : 0;
    if (!score) continue;
    const excerpt = at < 0 ? '' : (at > 28 ? '…' : '') + text.slice(Math.max(0, at - 28), at + q.length + 68)
      .replace(/\]\([^)]+\)/g, '').replace(/[\[\]*#`]/g, '');
    hits.push({ doc, score, excerpt });
  }
  hits.sort((a, b) => b.score - a.score);
  return `<div class="page"><h1 class="heading">搜索结果 · ${hits.length}</h1>
    ${hits.map(h => row(h.doc, term, h.excerpt)).join('') ||
      '<p>没有找到相关资料。试试「红莲一闪」「秘藏」或「08C」。</p>'}</div>`;
}

/** @returns {void} 每个章节都可直接收藏，前进、后退时从地址栏恢复检索和阅读状态。 */
function route() {
  document.body.classList.remove('focus');
  const [id, query] = location.hash.slice(1).split('?');
  const params = new URLSearchParams(query);
  const doc = library.get(id);
  const group = doc?.group || (Object.hasOwn(wikiData, id) ? id : 'home');
  const term = id === 'search' ? params.get('q')?.trim() || '' : '';
  if (search.value.trim() !== term) search.value = term;
  const name = term ? '搜索结果' : doc?.title || groups[group][0];
  document.title = name + ' ｜ 转个忍者设计 Wiki';
  trail.innerHTML = term ? '搜索结果' : doc ? groupLink(group) + '　/　' + escapeText(doc.title) : groups[group][0];
  if (group === 'home' && !term) trail.innerHTML += '　 /　<a href="#state">工程现状</a>';
  for (const el of document.querySelectorAll('#catalog a'))
    el.setAttribute('aria-current', !term && el.hash === '#' + group ? 'page' : 'false');
  if (term) view.innerHTML = results(term);
  else if (doc) view.innerHTML = reader(doc, params);
  else if (group === 'home') view.innerHTML = home();
  else view.innerHTML = `<div class="page"><h1 class="heading">${groups[group][0]}</h1>
    ${wikiData[group].map(d => row(d)).join('')}
    ${group === 'prompts' ? '<h2 class="heading related">其他栏目中的提示词</h2>' + row(library.get('world-art')) + row(library.get('old-spirits')) : ''}</div>`;
  window.scrollTo(0, 0);
  if (doc) revealHit(params.get('find'));
}

document.getElementById('find').onsubmit = event => { event.preventDefault(); search.blur(); };
search.oninput = () => {
  const value = search.value.trim();
  const next = value ? '#search?q=' + encodeURIComponent(value) : '#home';
  if (location.hash.startsWith('#search?')) {
    history.replaceState(null, '', next);
    route();
  } else location.hash = next;
};
window.addEventListener('keydown', event => {
  if (event.key === '/' && document.activeElement !== search && !zoom.open) {
    event.preventDefault();
    search.focus();
  }
  if (event.key === 'Escape' && !zoom.open) {
    if (document.body.classList.contains('focus')) document.getElementById('expand').click();
    search.blur();
  }
});
view.onchange = event => {
  if (event.target.id === 'chapters') document.getElementById(event.target.value)?.scrollIntoView();
};
view.onclick = async event => {
  const target = event.target.closest('button');
  if (!target) return;
  if (target.hasAttribute('data-pose')) {
    selectPose(target);
  } else if (target.id === 'expand') {
    const full = document.body.classList.toggle('focus');
    target.textContent = full ? '退出专注' : '专注阅读';
  } else if (target.dataset.image) {
    const img = zoom.querySelector('img');
    img.src = target.dataset.image;
    img.alt = target.querySelector('img').alt;
    zoom.showModal();
  } else if (target.hasAttribute('data-copy')) {
    const pre = target.closest('article').querySelector('pre');
    try {
      await navigator.clipboard.writeText(pre.textContent);
      target.textContent = '已复制';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(pre);
      window.getSelection().removeAllRanges();
      window.getSelection().addRange(range);
      target.textContent = '已选中，请复制';
    }
    setTimeout(() => { target.textContent = '复制提示词'; }, 1800);
  }
};
zoom.onclick = event => {
  if (event.target.matches('img')) zoom.classList.toggle('actual');
  else zoom.close();
};
zoom.onclose = () => zoom.classList.remove('actual');
window.addEventListener('hashchange', route);
route();
