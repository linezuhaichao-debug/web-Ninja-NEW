'use strict';
// 只支持项目正文实际使用的 Markdown 子集。正文、提示词及搜索输入均按纯文本转义。
/** @param {string} value 文本或属性值。@returns {string} 可放入 HTML 的字符串。 */
function escapeText(value) {
  return String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

/**
 * @param {string} source 原始文档路径。@param {string} line 一行 Markdown。
 * @returns {string} 已按原文位置还原相对链接的行内内容，已收录文档优先站内打开。
 */
function inline(source, line) {
  const base = new URL('.', location.href);
  return escapeText(line).replace(/`([^`]+)`|\*\*(.+?)\*\*|!?\[([^\]]+)\]\(([^)]+)\)/g,
    (all, code, bold, label, href) => {
      if (code) return '<code>' + code + '</code>';
      if (bold) return '<strong>' + bold + '</strong>';
      const url = new URL(href.replaceAll('&amp;', '&'), new URL(source, base));
      if (url.href.startsWith(base.href)) {
        const path = decodeURI(url.href.slice(base.href.length));
        const [file, anchor] = path.split('#');
        const linked = documentsBySource.get(file);
        if (file === 'DesignWiki.html')
          return `<a href="#${escapeText(anchor || 'home')}">${label}</a>`;
        if (linked && ['compare', 'layers', 'original'].includes(linked.id) && anchor)
          return `<a href="#${linked.id}?screen=${encodeURIComponent(anchor)}">${label}</a>`;
        const doc = documentsBySource.get(path);
        if (doc) return `<a href="#${doc.id}">${label}</a>`;
      } else if (!/^https?:$/.test(url.protocol)) return label;
      return `<a href="${escapeText(url.href)}" target="_blank" rel="noopener">${label} ↗</a>`;
    });
}

/**
 * @param {object} doc 索引中的文档。@returns {string} 带有小节目录的可滚动正文。
 * 表格只在自身容器滚动。代码块与提示词不会被当作 HTML 解析。
 */
function markdown(doc) {
  const lines = doc.text.split('\n');
  const content = [];
  const headings = [];
  const format = line => inline(doc.src, line);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line || line === '---') continue;
    const heading = line.match(/^(#{1,5})\s+(.+)/);
    if (heading) {
      const level = Math.min(4, heading[1].length + 1);
      const key = 'chapter' + i;
      headings.push(`<option value="${key}">${escapeText(heading[2])}</option>`);
      content.push(`<h${level} id="${key}">${format(heading[2])}</h${level}>`);
    } else if (line.startsWith('```')) {
      const start = ++i;
      while (i < lines.length && !lines[i].startsWith('```')) i++;
      content.push('<pre>' + escapeText(lines.slice(start, i).join('\n')) + '</pre>');
    } else if (line.startsWith('|') && /^\s*\|[\s:-]+\|/.test(lines[i + 1])) {
      const cells = (row, tag) => '<tr>' + row.trim().slice(1, -1).split('|')
        .map(cell => `<${tag}>${format(cell.trim())}</${tag}>`).join('') + '</tr>';
      content.push('<div class="table"><table><thead>' + cells(line, 'th') + '</thead><tbody>');
      i++;
      while (lines[i + 1]?.trim().startsWith('|')) content.push(cells(lines[++i], 'td'));
      content.push('</tbody></table></div>');
    } else if (/^([-*]|\d+\.)\s/.test(line)) {
      const tag = /^\d/.test(line) ? 'ol' : 'ul';
      const rx = tag === 'ol' ? /^\d+\.\s+/ : /^[-*]\s+/;
      content.push('<' + tag + '>');
      do {
        content.push('<li>' + format(lines[i].trim().replace(rx, '')) + '</li>');
        i++;
      } while (i < lines.length && rx.test(lines[i].trim()));
      i--;
      content.push('</' + tag + '>');
    } else if (line.startsWith('> ')) content.push('<blockquote>' + format(line.slice(2)) + '</blockquote>');
    else content.push('<p>' + format(line) + '</p>');
  }
  const toc = headings.length > 1 ? `<select aria-label="跳至章节" id="chapters">
    <option value="">跳至章节</option>${headings.join('')}</select>` : '';
  return `<article class="paper">${toc}${content.join('')}</article>`;
}

/**
 * @param {object} doc 美术原文或多件 JSON。@returns {object[]} 每件的原始文字与可选标题。
 * 按独占一行的文件名或 05 序号拆分，保留参考图说明和跨段换行。
 */
function promptBlocks(doc) {
  if (doc.blocks) return doc.blocks;
  const images = wikiData.gallery.flatMap(group => group.items);
  const folder = doc.src.slice(0, doc.src.lastIndexOf('/') + 1);
  const boundary = /(?=^(?:\d{2}  [^\n]+\||(?:[\u4e00-\u9fa5]+ · )?(?:[\w./-]+\.png)(?:\s|（|$)|最终提示词$))/m;
  return doc.text.split(boundary).map(part => {
    const [first, ...body] = part.trim().split('\n');
    const named = body.length && first.length < 96;
    const file = first.match(/[\w./-]+\.png/)?.[0];
    const image = doc.id === 'prompt-fox' ? folder + 'inari-foxfire.png' :
      doc.id === 'prompt-ui' ? images.find(path => path.startsWith(folder + first.slice(0, 2) + '-')) :
      file && images.includes(folder + file) ? folder + file : '';
    return { label: named ? first : doc.title, text: named ? body.join('\n').trim() : part.trim(), image };
  }).filter(block => block.text);
}

/**
 * @param {string} src 原图或录像。@param {string} label 文件说明。
 * @returns {string} 可按需加载的缩略图或带原生控制器的样片。
 */
function media(src, label) {
  const file = escapeText(src);
  if (src.endsWith('.mp4')) return `<video controls playsinline preload="none" src="${file}"></video>`;
  return `<button class="thumbnail" data-image="${file}" aria-label="放大 ${escapeText(label)}">
    <img loading="lazy" src="${file}" alt="${escapeText(label)}"></button>`;
}

/** @param {object} doc 图集或屏幕清单。@returns {string} 母稿与对应的试装和实机入口。 */
function gallery(doc) {
  return '<div class="gallery">' + doc.items.map(item => {
    if (item.key) {
      const label = item.key + ' · ' + item.name;
      return `<figure>${media(item.image, label)}<figcaption><strong>${escapeText(label)}</strong>
        <p>${escapeText(item.note)}</p><div class="options">
        <a href="#compare?screen=${item.key}">实机对照</a><a href="#layers?screen=${item.key}">分层试装</a>
        </div></figcaption></figure>`;
    }
    const title = item.split('/').pop();
    return `<figure>${media(item, title)}<figcaption><a target="_blank" rel="noopener" href="${escapeText(item)}">${escapeText(title)} ↗</a></figcaption></figure>`;
  }).join('') + '</div>';
}

/**
 * @param {object} doc 选中的资料。@param {URLSearchParams} params 逐屏编号或命中词。
 * @returns {string} 互动页沿用原网址，切走后销毁 iframe，释放动作播放器。
 */
function reader(doc, params) {
  if (doc.roles) return spineReader(doc, params);
  const screen = params.get('screen');
  const valid = ['compare', 'layers', 'original'].includes(doc.id) &&
    wikiData.interface.find(d => d.id === 'screens').items.some(item => item.key === screen);
  const term = params.get('find');
  const dialogs = doc.id === 'kit' && (params.get('panel') === 'Dialogs' || (term && doc.keywords.includes(term)));
  const anchor = dialogs ? '#Dialogs' + (term ? '?find=' + encodeURIComponent(term) : '') : valid ? '#' + screen : '';
  const src = escapeText(doc.src + anchor);
  const frame = /\.html(#|$)/.test(src);
  const prompts = doc.blocks || doc.src.endsWith('.txt');
  let body;
  if (frame) body = `<iframe title="${escapeText(doc.title)}" src="${src}"></iframe>`;
  else if (doc.items) body = gallery(doc);
  else if (prompts) {
    const blocks = promptBlocks(doc);
    const toc = blocks.length > 1 ? `<select id="chapters" aria-label="跳至素材"><option value="">跳至素材</option>
      ${blocks.map((block, i) => `<option value="asset${i}">${escapeText(block.label)}</option>`).join('')}</select>` : '';
    body = toc + blocks.map((block, i) => `<article class="paper prompt" id="asset${i}">
    <div class="copyHead"><h2>${escapeText(block.label)}</h2><button data-copy>复制提示词</button></div>
    ${block.source ? '<p>参考稿　' + escapeText(block.source) + '</p>' : ''}
    <div class="pairing">${block.image ? media(block.image, block.label) : ''}
      <pre>${escapeText(block.text)}</pre></div></article>`).join('');
  }
  else if (doc.text) body = markdown(doc);
  else body = '<div class="single">' + media(doc.src, doc.title) + '</div>';
  return `<div class="reader ${frame ? 'framed' : ''}">
    <div class="readerBar"><h1>${escapeText(doc.title)}${valid ? ' · ' + screen : ''}</h1>
      ${frame ? '<button id="expand">专注阅读</button>' : ''}
      ${src ? `<a href="${src}" target="_blank" rel="noopener">${frame ? '独立打开' : '原文件'} ↗</a>` : ''}
    </div>
    ${!frame && doc.summary ? `<p class="intro">${escapeText(doc.summary)}</p>` : ''}
    ${body}</div>`;
}

/** @param {string} term 搜索关键词。@returns {void} 只标记首个正文命中处，保持按钮、锚点和复制原文。 */
function revealHit(term) {
  if (!term) return;
  const area = document.querySelector('.reader');
  const walker = document.createTreeWalker(area, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (!node.parentElement.closest('article,figcaption') || node.parentElement.closest('select,button')) continue;
    const start = node.data.toLowerCase().indexOf(term.toLowerCase());
    if (start < 0) continue;
    const still = node.parentElement.closest('[data-still]');
    if (still?.hidden) selectPose(area.querySelector('[data-pose="' + still.dataset.still + '"]'));
    const range = document.createRange();
    range.setStart(node, start);
    range.setEnd(node, start + term.length);
    const mark = document.createElement('mark');
    range.surroundContents(mark);
    mark.scrollIntoView({ block: 'center' });
    break;
  }
}
