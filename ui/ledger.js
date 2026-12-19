'use strict';

let historyOffset = 0;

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

/** @param {object} reward 每条中奖线的奖励。@returns {string} 标题只显示类别与抽取数量，旧记录每条线一件。 */
function linePrizes({ group, picks, id, tag }) {
  const title = `<h3>${groups[group]} <b>×${picks?.length ?? 1}</b></h3>`;
  if (!picks) return `<section class="prizeLine">${title}<div class="oldPrize">${qualityIcon(id)}${names[id]} ${tag}</div></section>`;
  return `<section class="prizeLine">${title}
    <div class="prizeGrid">${picks
      .map(
        ({ id, first }) =>
          `<div class="prizePick"><span class="prizeArt">${qualityIcon(id, { shard: group !== 2 && !first })}</span>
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
    markScrollPosition($('.settlement'));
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
        const badge = id < 12 && first ? '<em>新</em>' : '';
        const caption = totals.length === 1 ? `<span>${label}<br></span>` : '';
        return `<span title="${label}" aria-label="${label} ×${count}">
          <i class="prizeArt">${qualityIcon(id, { shard: id < 12 && !first })}${badge}</i>${caption}×${count}</span>`;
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
  markScrollPosition($('.entryList'));
}

/**
 * @returns {string} 使用当前倍率演示一次扣券与两线开奖，示例盘不会写入记录。
 */
function drawGuide() {
  const row = (...symbols) => symbols.map(symbolArt).join('');
  const cross = miniBoard({ board: [null, 1, null, 0, WILD, 0, null, 1, null], rewards: [{ line: 1 }, { line: 4 }] });
  return `<section class="drawGuide">
    <h3>同类三连中奖</h3>
    <div class="ruleIcons" aria-label="万能星可替代任意图标">
      <span>${row(0, WILD, 0)}</span>${piece('trim.gain')}<span>${symbolArt(0)}忍者</span>
    </div>
    <div>万能星可替代任意图标</div>
    <div class="ruleIcons" aria-label="三星连线，忍者、通灵兽和忍具各占三分之一">
      <span>${row(WILD, WILD, WILD)}</span>${piece('trim.gain')}<span>${row(0, 1, 2)}</span>
    </div>
    <div>三星连线，三类各占 1/3</div>
    <h3>交叉连线分别开奖</h3>
    <div class="spinExample">${cross}<div>
      <span>${currencyIcon('tickets')} ×${multiple}　转 1 盘</span>
      <span>2 条线 × ${multiple} 倍 = <b>${2 * multiple} 抽</b></span>
      <small>倍率不改概率，未中也扣券</small>
    </div></div>
  </section>`;
}

/** @param {number[]} perLine 指定一条线命中各类的概率。@returns {string} 图标底色、概率与抽取共用同一套数据。 */
function prizePools(perLine) {
  return ids.map((items, i) => {
    const cards = items.map((id, j) => `<div>
      ${qualityIcon(id, { stars: 1 })}<span>${names[id]}</span><b>${itemOdds[i][j]}%</b>
    </div>`).join('');
    return `<section class="prizePool">
      <h3>${groups[i]}奖池</h3>
      <div class="poolRate">${symbolArt(i)}指定单线命中率 <b>${(perLine[i] * 100).toFixed(3)}%</b></div>
      <div class="itemChances${i === 2 ? ' gearChances' : ''}">${cards}</div>
      <div class="poolTip">${i === 2 ? '忍具初始 1 星 · 强化 +1' : '重复' + groups[i] + '转为专属碎片 ×1'}</div>
    </section>`;
  }).join('');
}

/** @returns {void} 概率总览和图解可以一键互跳，也可滑动查看后面的单项概率。 */
function turnGuide() {
  const list = $('.chances');
  const guide = $('.drawGuide');
  list.scrollTop = list.scrollTop > list.clientHeight / 2 ? 0 : guide.offsetTop;
}

/** @returns {void} 仅展示实时概率与规则图解，不触发实际抽卡。 */
function pool() {
  const { hit, perLine } = wheelOdds();
  const samples = [1, 4, 7]
    .map((line, i) => {
      const board = Array(9).fill(null);
      for (const cell of lines[line]) board[cell] = i;
      return `<div>${miniBoard({ board, rewards: [{ line }] })}${['横向 3 条', '纵向 3 条', '斜向 2 条'][i]}</div>`;
    })
    .join('');
  openSheet(
    'pool',
    '转盘概率说明',
    `<div class="chances scrollPaper">
      <section class="chanceSummary">
        <div class="symbolChances">${groups
          .map((label, i) => `<div>${symbolArt(i)}${label}<b>${symbolOdds[i]}%</b></div>`)
          .join('')}</div>
        <h3>连线示例（九宫格）</h3><div class="exampleLines">${samples}</div>
        <div class="hitChances"><div>至少命中一线<b>${(hit * 100).toFixed(2)}%</b></div>
          <div>未中<b>${((1 - hit) * 100).toFixed(2)}%</b></div></div>
        <h3>奖池品质概率</h3><div class="rarityList">${qualityNames
          .map((name, i) => `<div><span class="q${i}">${name}</span>${qualityOdds[i]}%</div>`)
          .join('')}</div>
      </section>
      ${drawGuide()}
      <div class="poolLegend">每格独立随机 · 每抽可重复</div>
      ${prizePools(perLine)}
    </div>
    <div class="poolKeys">
      ${uiButton('guide', piece('skill.scroll') + '<span>玩法图解</span>', 'blueKey')}
      ${uiButton('history', piece('mark.journal') + '转盘记录', 'journalKey')}
    </div>`,
    'supplies',
  );
  const list = $('.chances');
  markScrollPosition(list);
  const label = $('.poolKeys .blueKey span');
  list.addEventListener('scroll', () => {
    const next = list.scrollTop > list.clientHeight / 2 ? '概率总览' : '玩法图解';
    if (label.textContent !== next) label.textContent = next;
  }, { passive: true });
}
