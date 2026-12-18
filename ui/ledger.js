'use strict';

let historyOffset = 0;

/**
 * 对照纸卷中可见范围绘制滚动位置，短列表自动收起指示。仅持有当前弹窗的滚动区。
 * @returns {void} 列表本身保留浏览器原生触摸、滚轮与键盘滚动。
 */
function markScrollPosition() {
  const list = document.querySelector('.entryList, .wonSpinSheet .settlement');
  if (!list) return;
  const track = document.createElement('span');
  track.className = 'paperTrack';
  track.setAttribute('aria-hidden', 'true');
  list.after(track);
  function sync() {
    const height = list.clientHeight;
    const max = list.scrollHeight - height;
    track.hidden = max <= 1;
    if (track.hidden) return;
    const portion = Math.max(.06, height / list.scrollHeight);
    track.style.setProperty('--length', portion * 100 + '%');
    track.style.setProperty('--offset', Math.max(0, Math.min(1, list.scrollTop / max)) * (1 - portion) * 100 + '%');
  }
  list.addEventListener('scroll', sync, { passive: true });
  const bounds = new ResizeObserver(() => {
    if (!list.isConnected) bounds.disconnect();
    else sync();
  });
  bounds.observe(list);
  sync();
}

/**
 * 重叠的中奖线分四层一起描边，端点单独画圆标，交叉处不会盖住另一条线。
 * @param {{line:number}[]} rewards 本次命中的线。@returns {string} 与九格同宽高的矢量覆盖层。
 */
function winningLines(rewards) {
  const at = i => [50 + i % 3 * 100, 50 + Math.floor(i / 3) * 100];
  const routes = rewards.map(({ line }) => [lines[line][0], lines[line][2]]);
  const paths = routes.map(([a, b]) => `M${at(a)} L${at(b)}`);
  const outline = paths.map(d => `<path d="${d}"/>`).join('');
  const middle = routes.map(([a, b]) => `<polyline points="${at(a)} ${at(b)}"/>`).join('');
  const ends = Array.from(new Set(routes.flat()), i => {
    const [x, y] = at(i);
    return `<circle cx="${x}" cy="${y}" r="9.48"/><circle cx="${x}" cy="${y}" r="4.8"/>`;
  });
  return `<svg class="marks" viewBox="0 0 300 300" aria-hidden="true">
    <g>${outline}</g><g>${middle}</g><g>${outline}</g><g>${middle}</g>${ends}</svg>`;
}

/**
 * 盘面和连线使用同一份行序坐标，避免斜线错格。空格只用于概率示例。
 * @param {object} record 实际记录或示例盘面。@returns {string} 九格缩图。
 */
function miniBoard({ board, rewards }) {
  if (!board) return '';
  const lit = new Set(rewards.flatMap(({ line }) => lines[line]));
  const cells = board.map(
    (type, index) => `<span class="${lit.has(index) ? 'winningCell' : ''}" title="${groups[type] ?? ''}">${type == null ? '' : symbolArt(type)}</span>`,
  );
  return `<div class="mini" role="img" aria-label="${board.map((x) => groups[x]).join('、')}">${cells.join('')}${winningLines(rewards)}</div>`;
}

/** @param {object} record 单次转盘结果。@returns {Array} 合并同类物品，首获和碎片分开统计。 */
function rewardTotals(record) {
  const totals = new Map();
  for (const { group, picks = [] } of record.rewards) {
    for (const { id, first } of picks) {
      const label = names[id] + (group === 2 || first ? '' : '碎片');
      if (!totals.has(label)) totals.set(label, { id, label, first, count: 0 });
      totals.get(label).count++;
    }
  }
  return [...totals.values()];
}

/** @param {object} reward 一条线及其抽取明细。@returns {string} 兼容没有 picks 的旧记录。 */
function linePrizes({ line, group, picks, id, tag }) {
  const title = lineNames[line] + ' · ' + groups[group];
  if (!picks) return `<div class="oldPrize">${title} · ${itemImage(id)}${names[id]} ${tag}</div>`;
  return `<section class="prizeLine"><h3>${title} ×${picks.length}</h3>
    <div class="prizeGrid">${picks
      .map(
        ({ id, first }) =>
          `<div class="prizePick q${quality[id]}"><span class="prizeArt">${itemImage(id)}</span>
       <b>${names[id]}</b><small class="${first ? 'firstPick' : ''}">${group === 2 ? '入库 +1' : first ? '新获得' : '碎片 +1'}</small></div>`,
      )
      .join('')}</div></section>`;
}

/**
 * 同一详情用于当次开奖和历史回看，回看只读，不触发 draw 或 award。
 * @param {object} record 存档中的一转。@param {boolean} [review] 返回键是否回到原记录位置。
 * @returns {void}
 */
function showResult(record, review = false) {
  const { board, rewards = [], multiple = 1 } = record;
  const hit = rewards.length;
  const title = !board ? '旧版记录' : hit ? '命中 ' + hit + ' 条线' : '未连线';
  const draws = rewards.reduce((sum, r) => sum + (r.picks?.length ?? multiple), 0);
  const details = board
    ? `<div class="prizeLead"><div class="drawSummary">消耗${multiple}张抽卡券　·　共抽取${draws}次</div>
    ${miniBoard(record)}</div>${hit ? rewards.map(linePrizes).join('') : '<p>本次未获得奖励</p>'}`
    : `<p>第 ${record.num} 转 · ${names[record.id]} ${record.tag}</p>`;
  openSheet(
    review ? 'replay' : 'result',
    title,
    `<div class="settlement scrollPaper">${details}</div>
    ${uiButton('close', review ? '返回记录' : hit ? '收下' : '返回转盘')}`,
    hit ? 'wonSpin' : 'missSpin',
    piece(hit ? 'art.winners' : 'art.pout', 'ledgerTop') + piece('art.moon', 'ledgerMoon'),
  );
  if (hit) {
    $('.sheetHeading').innerHTML = `命中<b>${hit}</b>条线`;
    markScrollPosition();
  }
}

/** @param {object} record 存档记录。@param {number} i 记录下标。@returns {string} 可回看的摘要卡。 */
function historyCard(record, i) {
  const { num, board, rewards = [], multiple = 1 } = record;
  if (!board) return btn('record:' + i, '旧版 · 第 ' + num + ' 转 · ' + names[record.id], 'historyCard');
  const totals = rewardTotals(record);
  const count = totals.reduce((sum, t) => sum + t.count, 0);
  const short = totals.length > 4;
  const preview = totals
    .slice(0, short ? 3 : 4)
    .map(
      ({ id, label, first, count }) => {
        const badge = id >= 12 ? '' : first ? '<em>新</em>' : piece('art.stamp', 'shardSeal');
        const caption = totals.length === 1 ? `<span>${label}<br></span>` : '';
        return `<span title="${label}" aria-label="${label} ×${count}">
          <i class="prizeArt">${itemImage(id)}${badge}</i>${caption}×${count}</span>`;
      },
    )
    .join('');
  return btn(
    'record:' + i,
    `<span class="srOnly">第 ${num} 转</span>${miniBoard(record)}
    <div class="entryBody ${rewards.length ? '' : 'noPrize'}"><div><b>×${multiple}</b> ${rewards.length ? '命中' + rewards.length + '条线' + (count ? '·' + count + '抽' : '') : '未连线'}</div>
      <div class="entryLoot ${totals.length === 1 ? 'singleLoot' : ''}">${preview || (rewards.length ? '查看旧版奖励' : '本次未获得奖励')}
      ${short ? `<span>+${totals.length - 3}<br>种</span>` : ''}</div>
    </div>${piece('mark.chevron', 'entryArrow')}`,
    'historyCard',
  );
}

/** @param {number} [offset] 从回看返回时要恢复的滚动位置。@returns {void} */
function historyList(offset = 0) {
  openSheet(
    'history',
    '转盘记录',
    `<div class="recent" title="累计 ${fmt(s.count)} 次"><span class="srOnly">累计 ${resourceAmount(s.count)} 次 · </span>最近 ${s.history.length} 次</div>
     <div class="entryList scrollPaper">${s.history.map(historyCard).join('') || '<p>暂无转盘记录</p>'}</div>`,
    'history',
    piece('art.pout', 'ledgerTop'),
  );
  $('.entryList').scrollTop = offset;
  markScrollPosition();
}

/** 展示实际符号概率、指定线概率和每个池内的物品概率。@returns {void} */
function pool() {
  const { hit, perLine } = wheelOdds();
  const samples = [1, 4, 7]
    .map((line, i) => {
      const board = Array(9).fill(null);
      for (const cell of lines[line]) board[cell] = i;
      return `<div>${miniBoard({ board, rewards: [{ line }] })}${['横向 3 条', '纵向 3 条', '斜向 2 条'][i]}</div>`;
    })
    .join('');
  const tables = ids
    .map(
      (items, i) =>
        `<h3>${groups[i]} · 指定一条线约 ${(perLine[i] * 100).toFixed(3)}%</h3>
     <div class="itemChances">${items
       .map((id, j) => `<div>${itemImage(id)}${names[id]}<b>${itemOdds[i][j]}%</b></div>`)
       .join('')}</div>`,
    )
    .join('');
  openSheet(
    'pool',
    '转盘概率说明',
    `<div class="chances scrollPaper">
      <div class="symbolChances">${groups
        .map((label, i) => `<div>${symbolArt(i)}${label}<b>${symbolOdds[i]}%</b></div>`)
        .join('')}</div>
      <h3>连线示例（九宫格）</h3><div class="exampleLines">${samples}</div>
      <div class="hitChances"><div>至少命中一线<b>${(hit * 100).toFixed(2)}%</b></div>
        <div>未中<b>${((1 - hit) * 100).toFixed(2)}%</b></div></div>
      <h3>图标品质概率</h3><div class="rarityList">${qualityNames
        .map((name, i) => `<div><span>${name}</span>${qualityOdds[i]}%</div>`)
        .join('')}</div>
      <strong>无保底</strong>
      <p>每格独立随机，同类三连确定奖励类别。交叉线可共用格子。万能星可代替任意类别，三颗星成线时三类各占 1/3。</p>
      <p>每次下拉只转一盘，按倍率扣券，未连线也扣券。每条中奖线按倍率独立抽取，可重复。倍率不改变概率。</p>
      <p>三类奖池的品质概率相同，同品质内各项平分概率。下表是命中该类后每次抽到各项的概率。</p>
      ${tables}
      <p>重复忍者或通灵兽转为 1 个专属碎片。每件忍具单独入库，强化消耗闲置同名忍具和铜钱。</p>
    </div>${uiButton('history', piece('mark.journal') + '转盘记录', 'journalKey')}`,
    'supplies',
  );
}
