'use strict';
const $ = (q) => document.querySelector(q);
const key = 'ninjaWars.v2';
let s = initial(),
  storageOK = true;
try {
  const stored = JSON.parse(localStorage.getItem(key));
  if (stored) s = stored;
} catch {
  storageOK = false;
}
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(s));
  } catch {
    storageOK = false;
  }
}
let page = 2,
  selected = 0,
  inspectedGear = null,
  activeSlot = null,
  stage = Math.min(s.cleared, stages.length - 1),
  busy = false,
  bag = 0,
  modal = '',
  fight,
  auto = false,
  skills = [],
  summon = false,
  timer,
  toastTimer,
  audio;
const day = () => new Date().toLocaleDateString('sv-SE');
function sound(type = 0) {
  if (!s.sound || !window.AudioContext) return;
  try {
    audio ??= new AudioContext();
    const t = audio.currentTime;
    for (const [i, n] of [[420], [330, 495, 660, 990], [140, 85], [680, 860]][type].entries()) {
      const o = audio.createOscillator(),
        g = audio.createGain(),
        start = t + i * 0.08;
      o.type = type === 2 ? 'triangle' : 'sine';
      o.frequency.value = n;
      o.frequency.exponentialRampToValueAtTime(n * (type === 2 ? 0.3 : 1.07), start + 0.16);
      g.gain.setValueAtTime(0.06, start);
      g.gain.exponentialRampToValueAtTime(0.0001, start + 0.25);
      o.connect(g).connect(audio.destination);
      o.start(start);
      o.stop(start + 0.26);
    }
  } catch {}
}
function toast(t) {
  $('#toast').textContent = t;
  $('#toast').classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('#toast').classList.remove('show'), 2050);
}
function icon(i, item = false) {
  const extra = item && (i === 7 || (i >= 14 && i < scrollId));
  const index = !item ? i : extra ? (i === 7 ? 8 : i - 14) : i === scrollId ? 14 : i === nightBoss ? 7 : i;
  const cols = extra ? 3 : 4;
  const step = 100 / (cols - 1);
  return `<i aria-hidden="true" class="${extra ? 'item more' : item ? 'item' : 'icon'}" style="background-position:${(index % cols) * step}% ${Math.floor(index / cols) * step}%"></i>`;
}
const art = (id) => `<div class="art q${quality[id] ?? 'none'}">${icon(id, true)}</div>`;
const grade = (id) =>
  `<span class="grade q${quality[id]}" aria-label="${qualityNames[quality[id]]}色品质">${qualityNames[quality[id]]}</span>`;
const btn = (action, label, cls = '', disabled = false) =>
  `<button data-do="${action}" class="${cls}" ${disabled ? 'disabled' : ''}>${label}</button>`;
const fmt = (n) => n.toLocaleString('en-US');
const tabs = ['忍者', '通灵兽', '转盘', '背包', '战斗'];
const groups = ['忍者', '通灵兽', '忍具', '万能星'];
const ready = (i) => !s.tasks.includes(i) && tasks[i][2](s) >= tasks[i][3];
let hints;
const growthDot = (on, label = '可培养') =>
  on ? `<span class="growthDot" role="img" aria-label="${label}"></span>` : '';
const gearDot = (id) => growthDot(hints.gear.has(id), '可强化');
function header() {
  $('header').innerHTML =
    `<div class="player">${art(0)}<div><strong>影无月</strong><small>Lv.${s.cleared + 1}</small><div>战力 <b>${fmt(power(s))}</b></div></div></div>
  <div class="resources">${[s.gold, s.rubies, s.tickets].map((n, i) => btn('wallet:' + i, icon(8 + i) + fmt(n) + '<b>+</b>', 'currency')).join('')}
  <button class="settings" data-do="settings" aria-label="设置"><svg viewBox="0 0 24 24"><path d="M10 2h4l.6 2.2 2.3 1 2.1-1.1 2.8 3-1.1 2 1 2.3 2 .5v3.8l-2.1.7-1 2.1 1 2-2.8 2.8-2.1-1.2-2.2 1-.6 2h-4l-.6-2-2.3-1-2 1.1-2.9-2.8 1.1-2.1-1-2.2-2.1-.6v-3.8l2.2-.6 1-2.2-1.2-2.1 2.9-2.9 2.1 1.2 2.3-1Z" transform="translate(1 0) scale(.91)" fill="currentColor"/><circle cx="12" cy="12" r="4.2" fill="#111216"/></svg></button></div>`;
}
function render() {
  document.body.dataset.page = page;
  hints = growthHints(s);
  const indicators = [hints.heroes.size, hints.pets.size, false, hints.gear.size, false];
  $('nav').innerHTML = tabs
    .map((t, i) =>
      btn(
        'nav:' + i,
        icon([0, 1, 4, 5, 3][i]) + t + growthDot(indicators[i], i === 3 ? '忍具可强化' : '可培养'),
        i === page ? 'chosen' : '',
      ),
    )
    .join('');
  header();
  $('main').innerHTML = page === 2 ? home() : page === 4 ? battlePage() : collection();
}
const lineNames = ['上横', '中横', '下横', '左竖', '中竖', '右竖', '左上斜线', '右上斜线'];
const sample = [1, 2, 0, 0, 3, 1, 2, 0, 2];
const star =
  '<svg class="wild" viewBox="0 0 100 100" aria-hidden="true"><path fill="#ffb81a" stroke="#572507" stroke-width="5" stroke-linejoin="round" d="M50 4 63 35 97 38 71 61 79 94 50 76 21 94 29 61 3 38 37 35Z"/><path fill="#ffef82" d="M50 8V53L38 37ZM8 40 50 53 31 60ZM24 90 50 53 50 74ZM76 90 50 53 69 60ZM92 40 50 53 62 37Z"/><path fill="#c95b09" d="M50 53 50 74 76 90ZM50 53 31 60 24 90ZM50 53 69 60 92 40Z"/></svg>';
function symbolArt(type) {
  return type === WILD ? star : icon([0, 8, 12][type], true);
}
function column(board, col) {
  return [col, col + 3, col + 6]
    .map((index) => {
      const type = board[index];
      return `<div class="face f${type}" data-symbol="${type}">${symbolArt(type)}<strong>${groups[type]}</strong></div>`;
    })
    .join('');
}
function marks(rewards) {
  const coord = (i, k) => (k === 'x' ? [15.95, 50, 84.05][i % 3] : ((Math.floor(i / 3) + 0.5) * 100) / 3);
  return `<svg class="marks" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${rewards
    .map(({ line }) => {
      const [a, , b] = lines[line];
      const path = `M${coord(a, 'x')} ${coord(a, 'y')} L${coord(b, 'x')} ${coord(b, 'y')}`;
      return `<path d="${path}" vector-effect="non-scaling-stroke"/><path d="${path}" vector-effect="non-scaling-stroke"/>`;
    })
    .join('')}</svg>`;
}
let multiple = 1;
function controls() {
  return `<div class="cost"><span>转盘倍率</span><span>本次消耗 ${icon(10)}<b>×${multiple}</b></span></div>
    <div class="rates">${multipliers.map((n) => `<button data-do="rate:${n}" aria-pressed="${multiple === n}" class="action ${multiple === n ? 'red' : ''}">×${n}</button>`).join('')}</div>
    <div class="wheelHint">${multiple > s.tickets ? '抽卡券不足，降低倍率或补充抽卡券' : `下拉摇杆　每条线独立抽 <b>${multiple} 次</b>`}</div>`;
}
function home() {
  const side = (i, t, a, dot) =>
    btn(a, icon(i) + '<span>' + t + '</span>' + (dot ? '<em></em>' : ''), 'shortcut');
  const last = s.history[0];
  return `<div class="machine">
    <div class="windows">${[0, 1, 2].map((i) => `<div class="reel">${column(last?.board || sample, i)}</div>`).join('')}${marks(last?.rewards || [])}</div>
    <button class="lever" aria-label="下拉摇杆转动一次"><span class="socket"></span><span class="rail"></span><span class="grip"></span><span class="pull">下<br>拉<i></i><i></i></span></button>
    <div class="controls">${controls()}</div>
  </div>
  <aside>${side(6, '概率说明', 'pool')}${side(13, '转盘记录', 'history')}${side(14, '每日补给', 'daily', s.daily !== day())}${side(
    7,
    '任务奖励',
    'tasks',
    tasks.some((_, i) => ready(i)),
  )}</aside>`;
}
let drag = null;
document.addEventListener('pointerdown', (e) => {
  const handle = e.target.closest('.lever');
  if (!handle || busy || modal || drag || !e.isPrimary || e.button !== 0) return;
  handle.setPointerCapture(e.pointerId);
  drag = { handle, id: e.pointerId, start: e.clientY, height: handle.getBoundingClientRect().height };
  handle.classList.add('dragging');
});
function progress(e) {
  return Math.max(0, Math.min(1, (e.clientY - drag.start) / (0.72 * drag.height)));
}
document.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  const distance = progress(e);
  drag.handle.style.setProperty('--pull', distance);
  drag.handle.classList.toggle('ready', distance >= 0.45);
});
function finishDrag(e) {
  if (!drag || e.pointerId !== drag.id) return;
  const { handle } = drag;
  const valid = e.type === 'pointerup' && progress(e) >= 0.45;
  drag = null;
  handle.classList.remove('dragging', 'ready');
  handle.style.removeProperty('--pull');
  if (valid) spin();
  else if (e.type === 'pointerup') toast('按住红色摇杆，向下拉过箭头再松手');
}
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
  document.addEventListener(type, finishDrag);
document.addEventListener('keydown', (e) => {
  if (e.target.matches('.lever') && e.key === 'ArrowDown' && !e.repeat) {
    e.preventDefault();
    spin();
  }
});
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function spin() {
  if (busy || modal || page !== 2 || drag) return;
  if (s.tickets < multiple) {
    wallet(2);
    toast('抽卡券不足');
    return;
  }
  busy = true;
  const result = draw(s, multiple);
  save();
  header();
  sound(2);
  const fast = matchMedia('(prefers-reduced-motion: reduce)').matches;
  $('#app').classList.add('rolling');
  const reels = [...document.querySelectorAll('.reel')];
  const { board, rewards } = result;
  $('.windows .marks').remove();
  $('.wheelHint').textContent = '转动中…';
  await Promise.all(
    reels.map(async (el, i) => {
      const final = column(board, i);
      if (!fast) {
        const filler = Array.from({ length: 3 }, (_, k) => column(sample, (i + k) % 3)).join('');
        el.innerHTML = '<div class="strip">' + el.innerHTML + filler + final + '</div>';
        await el.firstChild.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-400%)' }], {
          duration: 560 + i * 165,
          easing: 'cubic-bezier(.32,.04,.22,1)',
          fill: 'forwards',
        }).finished;
      }
      el.innerHTML = final;
      sound(3);
    }),
  );
  $('.windows').insertAdjacentHTML('beforeend', marks(rewards));
  $('.wheelHint').textContent = rewards.length
    ? `命中 ${rewards.length} 条线　共抽 ${multiple * rewards.length} 次`
    : '未连线';
  await delay(650);
  busy = false;
  $('#app').classList.remove('rolling');
  if (rewards.length) sound(1);
  dialog(
    'result',
    rewards.length ? `命中 ${rewards.length} 条线` : '未连线',
    `<div class="summary">消耗 ${multiple} 张抽卡券　·　共抽取 ${multiple * rewards.length} 次</div>
      ${record(result)}<footer>${btn('close', rewards.length ? '收下' : '返回转盘', 'action red')}</footer>`,
    true,
  );
}
function record(r) {
  if (!r.board) return `<div class="row">旧版 · ${r.num}${art(r.id)}<b>${names[r.id]}</b>${r.tag}</div>`;
  const legacy = r.rewards.some((a) => !a.picks);
  const linesText = r.rewards
    .map(({ line, group, picks, id, tag }) => {
      if (!picks)
        return `<div class="prize">${art(id)}<div><small>旧版 · ${lineNames[line]} · ${groups[group]}</small><b>${names[id]} ×${r.multiple || 1}</b><small>${tag}</small></div></div>`;
      return `<section class="drawLine"><h4>${lineNames[line]} · ${groups[group]}<span>独立抽取 ${picks.length} 次</span></h4>
    <div class="picks">${picks.map(({ id, first }) => `<div class="pick q${quality[id]} ${first || group === 2 ? 'fresh' : ''}">${art(id)}<b>${names[id]}</b><small>${group === 2 ? '入库 +1' : first ? '新获得' : '碎片 +1'}</small></div>`).join('')}</div></section>`;
    })
    .join('');
  const totals = new Map();
  for (const { group, picks } of r.rewards) {
    for (const { id, first } of picks || []) {
      const label = group === 2 ? names[id] : first ? '解锁' + names[id] : names[id] + '碎片';
      totals.set(label, (totals.get(label) || 0) + 1);
    }
  }
  const summary = Array.from(totals, ([label, n]) => `<span>${label} ×${n}</span>`).join('');
  return `<div class="settlement"><div class="record"><div><b>第 ${r.num} 转 · ×${r.multiple || 1}</b><div class="mini">${r.board.map((type) => `<span title="${groups[type]}">${symbolArt(type)}</span>`).join('')}${marks(r.rewards)}</div></div>
    <div class="totals">${legacy ? linesText : summary ? '<b>本次获得</b>' + summary : '<p>未连线，本次未获得奖励</p>'}</div></div>
    ${legacy ? '' : linesText}</div>`;
}

function dialog(id, title, body, wide = false) {
  modal = id;
  $('#overlay').innerHTML =
    `<div class="backdrop" data-do="close"><section role="dialog" aria-modal="true" aria-label="${title}" data-modal="${id}" class="panel ${wide ? 'wide' : ''}"><h2>${title}</h2><button class="close" data-do="close" aria-label="关闭">×</button><div class="content">${body}</div></section></div>`;
}
function closeModal() {
  if (modal === 'swap') return showFormation(stage);
  if (modal === 'transfer') return openSlot(activeSlot);
  if (modal === 'consume') return showGear(inspectedGear);
  if (modal === 'detail' || modal === 'gear') $('#toast').classList.remove('show');
  if (modal === 'gear') {
    inspectedGear = null;
    if (page === 0) return openSlot(activeSlot);
  }
  if (modal === 'candidates') return showDetail();
  if (modal === 'result' || modal === 'end') render();
  modal = '';
  $('#overlay').innerHTML = '';
}
function wallet(i) {
  const res = ['铜钱', '红玉', '抽卡券'];
  dialog(
    'wallet',
    res[i],
    `<div class="bank">${icon(8 + i)}持有 ${fmt([s.gold, s.rubies, s.tickets][i])}</div>
    <p>${['用于升级、进阶和强化。通关可获得铜钱。', '首次通关和每日补给可获得红玉，用来兑换抽卡券。', '每转消耗与倍率相同的抽卡券。每日补给、任务和重复通关可获得抽卡券。'][i]}</p>
    <footer>${i === 0 ? btn('nav:4', '前往战斗', 'action red') : btn('daily', '每日补给', 'action') + btn('buy', '100 红玉换 1 张券', 'action red')}</footer>`,
  );
}
function daily() {
  const done = s.daily === day();
  dialog(
    'daily',
    '每日补给',
    `<div class="bank">${icon(14)}${day()}</div><p>抽卡券 ×5　　红玉 ×100　　铜钱 ×2,000</p>
    <footer>${btn('claim', done ? '今日已领取' : '领取补给', 'action red', done)}</footer>`,
  );
}
function taskList() {
  dialog(
    'tasks',
    '任务奖励',
    tasks
      .map(
        ([title, desc, val, goal, count], i) =>
          `<div class="row"><div><b>${title}</b> · ${desc}<small>${Math.min(goal, val(s))} / ${goal}　抽卡券 ×${count}</small></div>${btn('task:' + i, s.tasks.includes(i) ? '已领取' : ready(i) ? '领取' : '未完成', 'action red', !ready(i))}</div>`,
      )
      .join(''),
  );
}
function pool() {
  const { hit, perLine } = wheelOdds();
  dialog(
    'pool',
    '转盘概率说明',
    `<div class="odds">
    <p>每格独立出现以下图案。横、竖各 3 条，斜向 2 条。同类三连确定奖励类别，交叉线可共用格子。</p>
    <div class="symbols">${groups.map((name, i) => `<div>${symbolArt(i)}${name} <b>${symbolOdds[i]}%</b></div>`).join('')}</div>
    <p>万能星可代替任意类别，三颗星成线时三类各占 1/3。每转至少命中一线约 <b>${(hit * 100).toFixed(2)}%</b>，未中约 ${((1 - hit) * 100).toFixed(2)}%。无保底。</p>
    <p>下拉一次只转一盘。选几倍就消耗几张抽卡券，每条中奖线都在对应类别里独立抽取相应次数，可重复。比如 ×5 命中两条忍者线，共随机抽 10 名忍者。未中奖也扣券，倍率不改变概率。</p><p>类别旁为指定一条线命中该类的概率，图标下为命中该类后每次抽到该项的概率。</p><div class="tierOdds">${qualityNames.map((name, i) => `<div class="q${i}">${name}<b>${qualityOdds[i]}%</b></div>`).join('')}</div><p>三类奖池的品质概率相同，同品质内各项平分概率。</p>
    ${ids.map((a, i) => `<div class="row"><b>${groups[i]}<small>约 ${(perLine[i] * 100).toFixed(3)}%</small></b><div class="preview">${a.map((x, j) => `<div class="q${quality[x]}">${art(x)}<span>${names[x]}</span><b>${itemOdds[i][j]}%</b></div>`).join('')}</div></div>`).join('')}
    <p>重复忍者或通灵兽转为 1 个专属碎片。忍具每次抽中都会新增一件，可分给不同忍者。强化消耗另一件未装备的同名忍具和铜钱。</p></div>`,
    true,
  );
}
function historyList() {
  dialog(
    'history',
    '转盘记录',
    `<p>累计 ${s.count} 次 · 显示最近 60 次</p>${s.history.map(record).join('') || '<p>还没有转盘记录</p>'}`,
    true,
  );
}

function settings() {
  dialog(
    'settings',
    '游戏设置',
    `<div class="row">游戏音效${btn('sound', s.sound ? '已开启' : '已关闭', 'action')}</div>
  <div class="row">显示模式${btn('full', document.fullscreenElement ? '退出全屏' : '进入全屏', 'action')}</div>
  <p>${storageOK ? '进度自动保存在本机当前浏览器中。' : '无法写入本机存档，请允许浏览器存储。'}</p>`,
  );
}
const owned = (id) => (id < 6 ? s.roster[id] : id < 12 ? s.pets[id] : s.equips[id]);
const inTeam = (id) => s.team.includes(id) || s.pet === id;
function stars(id) {
  const obj = owned(id);
  const value = obj?.star ?? obj?.rank ?? obj?.lv ?? 0;
  const max = id < 6 ? 5 : id < 12 ? 8 : 12;
  const label = id < 6 ? '星级' : id < 12 ? '阶级' : '强化等级';
  const fill = '★'.repeat(value);
  const unfilled = '★'.repeat(max - value);
  return `<span class="stars stars-${max}" role="img" aria-label="${label} ${value}/${max}">${fill}<span>${unfilled}</span></span>`;
}
function tile(id, action = 'select', chosen = false) {
  const obj = owned(id);
  const label = !obj ? '未获得' : id < 6 ? heroes[id][1] + ' · Lv.' + obj.lv : obj.rank + ' 阶';
  return btn(
    action + ':' + id,
    art(id) +
      grade(id) +
      `<strong>${names[id]}</strong>${action === 'select' ? stars(id) : ''}<small>${label}</small>` +
      (inTeam(id) ? '<em>出战</em>' : '') +
      growthDot(action === 'select' && (id < 6 ? hints.heroes : hints.pets).has(id)),
    'tile q' + quality[id] + ' ' + (chosen ? 'active ' : '') + (!obj ? 'locked' : ''),
  );
}
function loadout(hero) {
  return `<div class="loadout">${gearSlots
    .map(({ name, type, stat }, slot) => {
      const id = equippedItem(s, hero, slot);
      const filled = id != null;
      const picture = filled ? art(s.equips[id].kind) : '<span class="slotPlus">+</span>';
      const caption = filled ? names[s.equips[id].kind] + ' +' + s.equips[id].lv : '点击装配';
      const value = filled ? stat + ' +' + gearValue(s, id) : '未装备';
      return btn(
        'slot:' + slot,
        `<span class="slotTitle">${name}<small>${value}</small></span>${picture}<strong>${filled ? grade(s.equips[id].kind) : ''} ${caption}</strong>` +
          (filled ? gearDot(id) : growthDot(hints.fillable[slot].has(hero), '可装配' + type)),
        'gearSlot' + (filled ? '' : ' empty'),
      );
    })
    .join('')}</div>`;
}
let profileTab = 0;
const landscapes = [0, 1, 3, 4, 0, 2, 0, 3, 1, 0, 2, 5];
const auraColors = [
  '#ff5831',
  '#ffb4cf',
  '#ff9c47',
  '#cd82ff',
  '#6bdfff',
  '#b4f778',
  '',
  '#ff7338',
  '#ff9c77',
  '#7feaff',
  '#84ffd5',
  '#ffe18f',
];
function fragment(id) {
  return `<span class="fragment q${quality[id]}">${art(id)}</span>`;
}

// Each skill owns one cell on the four-column ability sheet.
const skillCells = {
  烈火斩: 0,
  樱吹雪: 1,
  不动阵: 2,
  蝶毒: 3,
  落雷: 4,
  明镜: 5,
  狐火: 6,
  冰封: 7,
  灵雨: 8,
  破空: 9,
  焚天啸: 10,
};
function skillIcon(skill) {
  const index = skillCells[skill];
  const x = ((index % 4) * 100) / 3,
    y = Math.floor(index / 4) * 50;
  return `<span class="skillIcon" aria-hidden="true"><i style="background-position:${x}% ${y}%"></i></span>`;
}

// Dedicated gilded page symbols, kept separate from skills and currencies.
const profileSymbols = [
  // An open register with a portrait and lines of writing.
  `<path d="M4 11h3v23l15 4h4l15-4V11h3v26l-17 4h-6L4 37Z"/>
  <path d="M9 6l13 4v25L9 31ZM39 6l-13 4v25l13-4Z"/>
  <circle class="engrave" cx="15.4" cy="17" r="3.2"/>
  <path class="engrave" d="M11 27q.4-6.5 4.6-6 4.4.6 4.5 8ZM28 15l9-2.6v2.7L28 18Zm0 6 9-2.6V21l-9 3Zm0 6 6-2v2.6l-6 2Z"/>`,
  // Two rises and a central arrow.
  `<path d="M24 2 4 20l13-3v10l7-5 7 5V17l13 3Z"/>
  <path d="m5 25 8 3 11-3 11 3 8-3-4 8-15-3-15 3Zm5 12 14-4 14 4-3 6-11-4-11 4Z"/>
  <path class="engrave" d="m24 7 4 7-4 6-4-6Z"/>`,
  // Star with ascending wings.
  `<path d="M24 2l5.6 11.6L43 15.3 33.3 25l2.4 13.1L24 31.8 12.3 38l2.4-13L5 15.3l13.4-1.7Z"/>
  <path class="engrave" d="m24 10 3.6 7.3 8 .9-5.8 5.7 1.4 7.9-7.2-3.9-7.2 3.9 1.4-8-5.8-5.6 8-.9Z"/>
  <path d="m2 24 10 5-1.3 6-6-4Zm44 0-10 5 1.3 6 6-4ZM24 35l6 3-6 7-6-7Z"/>`,
  // Lamellar cuirass and shoulder plates.
  `<path d="M13 4l6 1q5 11 10 0l6-1-2 12-9 5-9-5ZM5 10l7-3 1 8-11 4Zm38 0-7-3-1 8 11 4ZM3 22l10-4v6L1 28Zm42 0-10-4v6l12 4Z"/>
  <path d="m15 19 9 5 9-5v11H15Zm0 14h18l5 9H27l-3-7-3 7H10Z"/>
  <path class="engrave" d="m24 11 4 3-4 4-4-4Zm-7 15h14v2H17Z"/>`,
];
function profileSymbol(key) {
  return `<svg class="tabSymbol" aria-hidden="true" viewBox="0 0 48 48">
    <defs><linearGradient id="tabGold${key}" x2="0" y2="1">
      <stop stop-color="var(--gilt-top)"/><stop offset=".55" stop-color="var(--gilt-mid)"/><stop offset="1" stop-color="var(--gilt-end)"/>
    </linearGradient></defs>
    <g fill="url(#tabGold${key})">${profileSymbols[key]}</g>
  </svg>`;
}
function profileInfo(id) {
  const hero = id < 6,
    obj = owned(id);
  const label = hero ? heroes[id][1] : '通灵兽';
  const lv = hero ? 'Lv.' + (obj?.lv || 1) : (obj?.rank || 1) + ' 阶';
  return `<div class="calligraphy"><h2>${names[id]}</h2><span>${label}</span></div>
 <div class="identity">${grade(id)}<b>${obj ? lv : '未获得'}</b>${obj ? stars(id) : ''}</div>`;
}
function profileOverview(id) {
  const obj = owned(id),
    hero = id < 6;
  const [, skill, desc, base] = hero ? heroes[id].slice(1) : petInfo(id);
  const v = hero ? (obj ? stats(s, id) : { atk: heroes[id][4], hp: heroes[id][5] }) : null;
  const attributes = hero
    ? `<span>攻击 <b>${v.atk}</b></span><span>生命 <b>${v.hp}</b></span>`
    : `<span>威力 <b>${obj ? petValue(s, id) : base}</b></span><span>通灵值 <b>3</b></span>`;
  return `<div class="attributes">${attributes}</div>
   <div class="skillLine">${skillIcon(skill)}<div><h3>${skill}</h3><p>${desc}${hero ? '' : '。通灵值蓄满后可召唤。'}</p></div></div>
   ${!obj ? btn('nav:2', '前往转盘', 'action red') : hero ? '' : btn('pet:' + id, inTeam(id) ? '已出战' : '设为出战', 'action red', inTeam(id))}`;
}
function growthView(id, star) {
  const u = improvement(s, id, star),
    obj = owned(id),
    hero = id < 6;
  const key = hero ? (star ? 'star' : 'lv') : 'rank';
  const next = { ...obj, [key]: obj[key] + Number(!u.full) };
  const source = hero ? 'roster' : 'pets';
  const preview = { ...s, [source]: { ...s[source], [id]: next } };
  const statRow = (title, now, after) =>
    `<div class="statStep"><span>${title}</span><b>${now}</b>${u.full ? '' : `<i class="smithArrow"></i><strong>${after}</strong>`}</div>`;
  let changes;
  if (hero) {
    const a = stats(s, id),
      b = stats(preview, id);
    changes = statRow('攻击', a.atk, b.atk) + statRow('生命', a.hp, b.hp);
  } else changes = statRow('技能威力', petValue(s, id), petValue(preview, id));
  const cost = (artwork, name, have, need) =>
    `<div class="need" aria-label="${name}，持有 ${have}，需要 ${need}">${artwork}<span>${name}<strong><b class="${have < need ? 'shortage' : ''}">${fmt(have)}</b> / ${fmt(need)}</strong></span></div>`;
  const label = hero ? (star ? '星级' : '等级') : '阶级';
  return `<div class="growHeading"><h3>${u.title}</h3>${statRow(label, obj[key], next[key])}</div>
 <div class="changes">${changes}</div>
 ${
   u.full
     ? '<p class="cap">已达最高' + label + '</p>'
     : `<div class="needs">${cost(star ? fragment(id) : art(scrollId), u.material, u.have, u.cost)}${cost(icon(8), '铜钱', s.gold, u.gold)}</div>
 ${btn('upgrade:' + Number(star), '确认' + u.title + growthDot(!u.missing, '可' + u.title), 'action red')}`
 }`;
}
function profilePanel(id) {
  const hero = id < 6;
  const tabs = hero ? [0, 1, 2, 3] : [0, 2];
  const titles = ['详情', '升级', '进阶', '装配'];
  const canEquip = hints.fillable.some((slot) => slot.has(id));
  const indicators = [
    false,
    hints.level.has(id),
    (hero ? hints.star : hints.pets).has(id),
    canEquip || hints.owners.has(id),
  ];
  const pageContent =
    profileTab === 0
      ? profileOverview(id)
      : profileTab === 3
        ? `<div class="growHeading"><h3>忍具装配</h3><span>攻击 ${stats(s, id).atk}　生命 ${stats(s, id).hp}</span></div>${loadout(id)}`
        : growthView(id, profileTab === 2);
  return `<section class="sheetBody">${pageContent}</section>
 ${owned(id) ? `<div class="profileTabs">${tabs.map((key) => btn('profile:' + key, profileSymbol(key) + titles[key] + growthDot(indicators[key], key === 3 && !canEquip ? '忍具可强化' : '可' + titles[key]), key === profileTab ? 'chosen' : '')).join('')}</div>` : ''}`;
}
function showDetail() {
  if (selected >= 12) return showGear(selected);
  const id = selected;
  modal = 'detail';
  const sparks = Array.from(
    { length: 18 },
    (_, i) =>
      `<i style="left:${(i * 37) % 99}%;--delay:-${(i * 0.79).toFixed(1)}s;--speed:${4 + (i % 6)}s"></i>`,
  ).join('');
  $('#overlay').innerHTML =
    `<section role="dialog" aria-modal="true" aria-label="${names[id]}" class="profile ${id < 6 ? 'shinobi' : 'summon'} q${quality[id]}" style="--aura:${auraColors[id]}">
  <div class="stageArt">
    <div class="scenery">${landscape(landscapes[id])}</div>
    <div class="orbit"></div>
    <canvas class="figure" role="img" aria-label="${names[id]}动态立绘"></canvas>
    <div class="sparks" aria-hidden="true">${sparks}</div>
    <div class="profileInfo">${profileInfo(id)}</div>
  </div>
  <div class="profileBar">${btn('backProfile', '<span>‹</span> 返回', 'returnProfile')}
   <button class="viewFigure" data-do="viewFigure" aria-label="查看完整立绘" aria-pressed="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9V3h6M15 3h6v6M3 15v6h6M15 21h6v-6"/></svg></button>
  </div>
  <div class="profileBottom">${profilePanel(id)}</div>
 </section>`;
  animateFigure($('.figure'), id);
}
function changeProfileTab(tab) {
  profileTab = tab;
  $('.profileBottom').innerHTML = profilePanel(selected);
  $('.profileInfo').innerHTML = profileInfo(selected);
  $('#toast').classList.remove('show');
}
function returnProfile() {
  if ($('.profile').classList.contains('viewing')) return toggleFigure();
  closeModal();
}
function toggleFigure() {
  const viewing = $('.profile').classList.toggle('viewing');
  $('.viewFigure').setAttribute('aria-pressed', viewing);
  $('.viewFigure').setAttribute('aria-label', viewing ? '退出立绘展示' : '查看完整立绘');
}
// Only identical idle copies share a tile. Each still has its own key.
function gearStacks(keys) {
  const stacks = new Map();
  for (const id of keys) {
    const { kind, lv, owner } = s.equips[id];
    const group = owner == null ? kind + '-' + lv : 'worn-' + id;
    if (!stacks.has(group)) stacks.set(group, { id, count: 0 });
    const stack = stacks.get(group);
    stack.count++;
  }
  return [...stacks.values()];
}
const slotOf = (id) => gearSlots.findIndex(({ type }) => type === gear[s.equips[id].kind - 12][1]);
function wearer(id, current = false) {
  return `<span class="wearer">${art(id)}${names[id]}${current ? '<em>当前</em>' : ''}</span>`;
}
function renderGearGroups({ equipped, idle }, renderItem) {
  function group(title, keys) {
    if (!keys.length) return '';
    return `<section class="itemGroup"><h3>${title}<small>${keys.length} 件</small></h3>
      ${gearStacks(keys).map(renderItem).join('')}</section>`;
  }
  return group('装备中', equipped) + group('闲置', idle);
}
function bagTile({ id, count }) {
  const { kind, lv, owner } = s.equips[id];
  const type = gear[kind - 12][1];
  const badge = count > 1 ? `<em>×${count}</em>` : '';
  return btn(
    'select:' + id,
    `${art(kind)}${grade(kind)}${badge}<strong>${names[kind]}</strong>${stars(id)}
    <span class="bagItemMeta"><small>${type} +${lv}</small>${owner == null ? '' : wearer(owner)}</span>` +
      gearDot(id),
    'tile q' + quality[kind],
  );
}
let pickerScroll = 0;
function openSlot(slot) {
  activeSlot = slot;
  const { type, stat } = gearSlots[slot];
  const groups = slotCandidates(s, selected, slot);
  const { current } = groups;
  const bonus = current == null ? 0 : gearValue(s, current);
  function candidate({ id, count }) {
    const { kind, lv, owner } = s.equips[id];
    const value = gearValue(s, id);
    const diff = value - bonus;
    const change =
      current == null || diff === 0
        ? ''
        : `<span class="${diff > 0 ? 'gain' : 'loss'}">${diff > 0 ? '↑' : '↓'}${Math.abs(diff)}</span>`;
    const worn = id === current;
    const transfer = owner != null && !worn;
    const action = worn ? '卸下' : transfer ? '转移' : current == null ? '装配' : '替换';
    const picture = `<span class="itemFrame">${art(kind)}${grade(kind)}${count > 1 ? `<span class="stackCount">×${count}</span>` : ''}</span>`;
    const info = `<span class="itemSummary">
      <strong>${names[kind]} <b>+${lv}</b></strong>
      <span class="itemBonus">${stat} +${value} ${change}</span>
      ${owner == null ? '' : wearer(owner, worn)}
    </span>`;
    return `<div class="candidate q${quality[kind]} ${worn ? 'worn' : ''}">
      ${btn('copy:' + id, picture + info, 'candidateInfo')}
      <div class="itemActions">
        ${btn('copy:' + id, '养成' + gearDot(id), 'itemAction inspect')}
        ${btn((transfer ? 'transfer:' : 'wear:') + id, action + growthDot(owner == null && hints.fillable[slot].has(selected), '可装配'), 'itemAction equip')}
      </div>
    </div>`;
  }
  const list = renderGearGroups(groups, candidate);
  dialog(
    'candidates',
    '选择' + type,
    `<div class="compare">${wearer(selected)}<span>当前${type}加成　${stat} <b>+${bonus}</b></span></div>
     <div class="candidates">${list || '<p>暂无' + type + '，可通过转盘获得</p>'}</div>`,
  );
  $('.candidates').scrollTop = pickerScroll;
}
// The same preview is used while inspecting an item and choosing its material.
function gearPreview(id, max) {
  const { kind, lv, owner } = s.equips[id];
  const [, type, base] = gear[kind - 12];
  const { stat } = gearSlots[slotOf(id)];
  const value = gearValue(s, id);

  return `<div class="smithHero q${quality[kind]}">
    <div class="smithArt">${icon(kind, true)}</div>
    <div class="smithInfo">
      <span>${grade(kind)} ${type}　·　${owner == null ? '闲置' : names[owner] + '装备中'}</span>
      <h3>${names[kind]}</h3>
      <div class="smithLevel">强化 <b>+${lv}</b>${max ? '　已满级' : `<i class="smithArrow"></i><strong>+${lv + 1}</strong>`}</div>
    </div>
  </div>
  <div class="smithStat">
    <span>${stat}加成</span><b>+${value}</b>
    ${max ? '' : `<i class="smithArrow"></i><strong>+${value + base}</strong><small>↑ ${base}</small>`}
  </div>`;
}
function coinCost(cost) {
  return `<div class="smithCost">${icon(8)}<span>消耗铜钱</span><b>${fmt(cost)}</b><small>持有 ${fmt(s.gold)}</small></div>`;
}
function gearDetail(id) {
  const u = gearUpgrade(s, id);
  return `<div class="smith gearDetail">${gearPreview(id, u.full)}
    <div class="smithLine">强化进度${stars(id)}</div>
    ${u.full ? '' : `<div class="smithLine">闲置同名忍具<span class="${u.have ? '' : 'shortage'}">${u.have} / 1 件</span></div>${coinCost(u.gold)}`}
    <footer>${btn('upgrade:0', u.full ? '已满级' : '强化' + gearDot(id), 'action red', u.full)}</footer>
  </div>`;
}
function showGear(id) {
  inspectedGear = id;
  dialog('gear', '忍具养成', gearDetail(id));
}
function chooseMaterial() {
  const target = s.equips[inspectedGear],
    u = gearUpgrade(s, inspectedGear);
  if (u.missing) return toast(u.missing);
  const stacks = gearStacks(u.candidates);
  const choices = stacks
    .map(({ id, count }, index) => {
      const material = s.equips[id];
      return `<button class="ingredient q${quality[target.kind]}" data-do="material:${id}" aria-pressed="${index === 0}">
      ${art(target.kind)}
      <span><b>${names[target.kind]} +${material.lv}</b><small>闲置 ${count} 件</small></span>
      <span class="takeOne">×1</span><span class="tick" aria-hidden="true"></span>
    </button>`;
    })
    .join('');
  dialog(
    'consume',
    '确认强化',
    `<div class="smith forge">
    ${gearPreview(inspectedGear, u.full)}
    <div class="smithLine"><h3>强化材料</h3><small>${stacks.length > 1 ? '选择 1 件同名忍具' : '消耗 1 件同名忍具'}</small></div>
    <div class="ingredients">${choices}</div>
    <div class="warning" ${s.equips[stacks[0].id].lv === 1 ? 'hidden' : ''}>所选材料已强化，消耗后不会返还强化投入。</div>
    ${coinCost(u.gold)}
    <footer>${btn('close', '取消', 'action secondary')}${btn('consume:' + stacks[0].id, '确认强化', 'action red')}</footer>
  </div>`,
  );
}
function selectMaterial(id) {
  if (modal !== 'consume') return;
  const choice = $('.ingredient[data-do="material:' + id + '"]');
  if (!choice) return;
  $('.ingredient[aria-pressed="true"]').setAttribute('aria-pressed', 'false');
  choice.setAttribute('aria-pressed', 'true');
  $('.forge .warning').hidden = s.equips[id].lv === 1;
  $('.forge footer .red').dataset.do = 'consume:' + id;
}
function confirmTransfer(id) {
  const { kind, lv, owner } = s.equips[id];
  const previous = equippedItem(s, selected, slotOf(id));
  dialog(
    'transfer',
    '转移忍具',
    `<div class="smith transfer">
    <div class="movingItem q${quality[kind]}">${art(kind)}<h3>${names[kind]} +${lv}</h3></div>
    <div class="owners"><div>${art(owner)}${names[owner]}</div><i class="smithArrow"></i><div>${art(selected)}${names[selected]}</div></div>
    ${previous == null ? '' : `<p>${names[selected]}原有的${names[s.equips[previous].kind]}将放回背包。</p>`}
    <footer>${btn('close', '取消', 'action secondary')}${btn('wear:' + id, '确认转移', 'action red')}</footer>
  </div>`,
  );
}

function refreshCollection() {
  const scrollTop = $('.collection').scrollTop;
  render();
  $('.collection').scrollTop = scrollTop;
}
function refreshDetail() {
  refreshCollection();
  if (modal === 'gear') $('.panel .content').innerHTML = gearDetail(inspectedGear);
  else changeProfileTab(profileTab);
}
function materials() {
  const row = (id, n, t) =>
    `<div class="row">${id === scrollId ? art(id) : fragment(+id)}<b>${n}</b>${t}</div>`;
  return `<div class="materials">${row(scrollId, '修行卷轴 ×' + s.scrolls, '用于忍者升级' + btn('nav:0', '忍者', 'action'))}
  ${Object.keys(s.roster)
    .map((x) => row(x, names[x] + '碎片 ×' + s.roster[x].shards, '仅用于' + names[x] + '进阶'))
    .join('')}
  ${Object.keys(s.pets)
    .map((x) => row(x, names[x] + '碎片 ×' + s.pets[x].shards, '仅用于' + names[x] + '进阶'))
    .join('')}</div>`;
}
function collectionTiles() {
  if (page === 3) return renderGearGroups(gearGroups(s), bagTile);
  return ids[page].map((id) => tile(id)).join('');
}
function collection() {
  const count =
    page === 3
      ? Object.keys(s.equips).length + ' 件忍具'
      : ids[page].filter(owned).length + ' / ' + ids[page].length;
  return `<div class="book collection"><section class="roster"><h1>${tabs[page]} <small>${count}</small></h1>
    ${page === 3 ? '<div class="filters">' + ['忍具', '养成道具'].map((n, i) => btn('bag:' + i, n + growthDot(i === 0 && hints.gear.size, '忍具可强化'), 'action ' + (i === bag ? 'red' : ''))).join('') + '</div>' : ''}
    ${page === 3 && bag ? materials() : `<div class="grid">${collectionTiles()}</div>`}
    </section></div>`;
}
const stageNumerals = ['一', '二', '三', '四', '五', '六'];
const stageNumber = (index) => '第' + stageNumerals[index] + '关';
const landscape = (index) =>
  `<span aria-hidden="true" class="landscape" style="--scene-y:${index * 20}%"></span>`;
function battlePage() {
  const cards = stages
    .map(({ name }, i) => {
      const locked = i > s.cleared;
      const passed = i < s.cleared;
      const mark = locked
        ? '<path d="M6 10V7a6 6 0 0 1 12 0v3h-2V7a4 4 0 1 0-8 0v3Z"/><path fill-rule="evenodd" d="M4 10h16v12H4ZM11 14v4h2v-4Z"/>'
        : passed
          ? '<path d="M2 12l7 8L23 5l-2-2L9 15l-5-5Z"/>'
          : '<path d="M4 2l13 10L4 22l5-10Z"/>';
      return btn(
        'stage:' + i,
        `${landscape(i)}
      <span class="stageName"><small>${stageNumber(i)}</small><strong>${name}</strong></span>
      <span class="stageState"><svg aria-hidden="true" viewBox="0 0 24 24">${mark}</svg>${locked ? '未解锁' : passed ? '已通关' : '可挑战'}</span>`,
        'stageCard ' + (locked ? 'sealed' : passed ? 'passed' : 'nextStage'),
        locked,
      );
    })
    .join('');
  return `<div class="book chapters"><section class="roster stages">
    <h1>月隐之境 <small>已通关　<b>${s.cleared}</b> / ${stages.length}</small></h1>
    <div class="stageList">${cards}</div>
  </section></div>`;
}

function showFormation(index) {
  if (!stages[index] || index > s.cleared) return;
  stage = index;
  const enemy = stages[index];
  const rewards = stageRewards(s, index);
  const loot = [
    [icon(10), '抽卡券', rewards.tickets],
    [art(scrollId), '修行卷轴', rewards.scrolls],
    [icon(8), '铜钱', rewards.gold],
    [icon(9), '红玉', rewards.rubies],
  ]
    .filter(([, , amount]) => amount)
    .map(([pic, label, amount]) => `<div>${pic}<span>${label}</span><b>×${fmt(amount)}</b></div>`)
    .join('');
  const team = [...s.team, s.pet]
    .map((id, i) => `<div>${tile(id, 'swap')}<span>${['前排', '中排', '后排', '通灵兽'][i]}</span></div>`)
    .join('');
  dialog(
    'formation',
    enemy.name,
    `<div class="briefing">
    <div class="enemyStrip">${landscape(index)}${art(enemy.boss)}
      <div><small>${stageNumber(index)} · 守关敌人</small><h3>${names[enemy.boss]}</h3>
      <span>生命 <b>${fmt(enemy.hp)}</b>　攻击 <b>${enemy.atk}</b></span></div>
    </div>
    <div class="smithLine"><h3>出战小队</h3><span>战力 <b>${fmt(power(s))}</b></span></div>
    <div class="squad">${team}</div>
    <p>点击头像更换成员或交换站位，前排优先承伤</p>
    <div class="smithLine"><h3>${index === s.cleared ? '首通奖励' : '通关奖励'}</h3></div>
    <div class="stageLoot">${loot}</div>
    <footer>${btn('start', '开始战斗', 'action red')}</footer>
  </div>`,
  );
}
let replacing;
function swap(id) {
  replacing = id;
  const list = Object.keys(id < 6 ? s.roster : s.pets).map(Number);
  dialog(
    'swap',
    id < 6 ? '调整阵容' : '选择通灵兽',
    `<p>当前为${names[id]}，${id < 6 ? '选择已出战的忍者可交换位置。' : '点击头像选择出战的通灵兽。'}</p><div class="grid">${list.map((x) => tile(x, 'replace', x === id)).join('')}</div>`,
  );
}
const bar = (n, max) => `<div class="bar"><i style="width:${(100 * n) / max}%"></i></div>${n} / ${max}`;
function arena() {
  const f = fight,
    e = f.enemy,
    pet = f.pet;
  modal = 'fight';
  $('#overlay').innerHTML = `<div class="arena">
  <div class="round">${btn('retreat', '撤退', 'action')}<h2>${e.name} · 第 ${f.round} 回合</h2>${btn('auto', auto ? '取消自动' : '自动战斗', 'action ' + (auto ? 'red' : ''))}</div>
  <div class="boss">${art(e.boss)}<div><h2>${names[e.boss]}</h2>${bar(e.hp, e.max)}<p>${f.round % 3 === 0 ? '即将全体攻击' : '即将攻击前排'}　${f.weak ? '破防 ' : ''}${f.buff ? '全队攻击提升' : ''}</p></div></div>
  <div class="log">${f.log.join('　·　')}</div>
  <div class="units">${f.units.map((u) => btn('skill:' + u.id, `${art(u.id)}<div><b>${names[u.id]}</b>${bar(u.hp, u.max)}<small>${u.hp ? heroes[u.id][2] + '　' + u.energy + ' 点' : '已倒下'}</small></div>`, 'unit ' + (skills.includes(u.id) ? 'active' : '') + (!u.hp ? ' fallen' : ''), !u.hp || auto)).join('')}
  ${btn('summon', art(pet) + `<div><b>${names[pet]}</b><small>通灵值 ${f.charge}/3</small>${petInfo(pet)[1]}</div>`, 'unit pet ' + (summon ? 'active' : ''), auto)}</div>
  <footer>查克拉满 2 点可用技能，点击切换。金框表示本回合施放。${btn('turn', '发动合击', 'action red', auto)}</footer></div>`;
}
function planTurn() {
  skills = fight.units
    .filter((u) => u.hp && u.energy >= 2 && (u.id !== 1 || fight.units.some((a) => a.hp && a.hp < a.max)))
    .map((u) => u.id);
  summon = fight.charge === 3;
}
function advance() {
  clearTimeout(timer);
  turn(fight, skills, summon);
  sound(2);
  if (fight.over) {
    auto = false;
    const r = settle(s, fight);
    save();
    if (r) {
      sound(1);
      stage = Math.min(stages.length - 1, stage + 1);
    }
    dialog(
      'end',
      '战斗' + fight.over,
      `<p>${fight.enemy.name}　·　第 ${fight.round} 回合</p>
      ${r ? `<div class="bank">${icon(7)}${r.first ? '首次通关' : '通关奖励'}</div><p>抽卡券 ×${r.tickets}　卷轴 ×${r.scrolls}　铜钱 ×${r.gold}${r.first ? '　红玉 ×100' : ''}</p>` : '<p>试试让守护忍者站前排，或升级忍者后再战。</p>'}
      <footer>${btn('close', '返回关卡', 'action')}${btn(r ? 'start' : 'nav:0', r ? (stage === fight.index ? '再战一次' : '挑战下一关') : '培养忍者', 'action red')}</footer>`,
    );
    return;
  }
  planTurn();
  arena();
  $('.arena .boss').animate(
    [
      { transform: 'translateX(-1rem)', filter: 'brightness(2)' },
      { transform: 'translateX(.6rem)' },
      { transform: 'none' },
    ],
    260,
  );
  const slash = document.createElement('i');
  slash.className = 'strike';
  document.querySelector('.arena .boss').append(slash);
  slash.animate([{ scale: '0 1' }, { scale: '1.2 1', opacity: 1 }, { scale: '1.3 .2', opacity: 0 }], {
    duration: 310,
    fill: 'forwards',
  });
  if (auto) timer = setTimeout(advance, 800);
}
function navigate(i) {
  closeModal();
  page = i;
  bag = 0;
  selected = [0, 8, 0, 12, 0][i];
  render();
}
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-do]');
  if (
    !b ||
    drag ||
    busy ||
    (modal && !b.closest('#overlay')) ||
    b.disabled ||
    (b.matches('.backdrop') && b !== ev.target)
  )
    return;
  const [action, arg] = b.dataset.do.split(':'),
    i = Number(arg);
  sound();
  switch (action) {
    case 'nav':
      navigate(i);
      break;
    case 'close':
      closeModal();
      break;
    case 'pool':
      pool();
      break;
    case 'history':
      historyList();
      break;
    case 'rate':
      multiple = i;
      $('.controls').innerHTML = controls();
      break;
    case 'daily':
      daily();
      break;
    case 'tasks':
      taskList();
      break;
    case 'task':
      if (ready(i)) {
        s.tasks.push(i);
        s.tickets += tasks[i][4];
        save();
        render();
        taskList();
        toast('获得抽卡券 ×' + tasks[i][4]);
      }
      break;
    case 'claim':
      if (s.daily !== day()) {
        s.daily = day();
        s.gold += 2000;
        s.tickets += 5;
        s.rubies += 100;
        save();
        render();
        daily();
        sound(1);
        toast('补给已领取');
      }
      break;
    case 'wallet':
      wallet(i);
      break;
    case 'buy':
      if (s.rubies < 100) return toast('红玉不足，可通过战斗获取抽卡券');
      s.rubies -= 100;
      s.tickets++;
      save();
      render();
      wallet(2);
      toast('获得抽卡券 ×1');
      break;
    case 'settings':
      settings();
      break;
    case 'sound':
      s.sound = !s.sound;
      save();
      settings();
      sound(3);
      break;
    case 'full':
      if (!document.fullscreenEnabled) return toast('浏览器不支持全屏');
      (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen())
        .then(settings)
        .catch(() => toast('浏览器不支持全屏'));
      break;
    case 'profile':
      changeProfileTab(i);
      break;
    case 'backProfile':
      returnProfile();
      break;
    case 'viewFigure':
      toggleFigure();
      break;
    case 'select':
      profileTab = 0;
      selected = i;
      showDetail();
      break;
    case 'bag':
      bag = i;
      render();
      break;
    case 'upgrade': {
      if (modal === 'gear') return chooseMaterial();
      const target = selected;
      const u = improvement(s, target, i === 1);
      if (!u.apply())
        return toast(
          u.missing +
            '，可通过' +
            (u.material === '修行卷轴' || u.missing === '铜钱不足' ? '战斗' : '转盘') +
            '获取',
        );
      save();
      refreshDetail();
      sound(1);
      const figure = $('.figure');
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        figure.click();
        figure.animate(
          [
            { filter: 'brightness(1)' },
            { filter: 'brightness(1.55) drop-shadow(0 0 1.4rem #ffcd75)' },
            { filter: 'brightness(1)' },
          ],
          { duration: 700 },
        );
      }
      toast(names[target] + u.title + '成功');
      break;
    }
    case 'pet':
      s.pet = i;
      save();
      refreshDetail();
      break;
    case 'slot':
      pickerScroll = 0;
      openSlot(i);
      break;
    case 'copy':
      pickerScroll = $('.candidates').scrollTop;
      showGear(i);
      break;
    case 'material':
      selectMaterial(i);
      break;
    case 'transfer':
      pickerScroll = $('.candidates').scrollTop;
      confirmTransfer(i);
      break;
    case 'consume': {
      if (modal !== 'consume') return;
      const u = gearUpgrade(s, inspectedGear);
      if (!u.apply(i)) return toast(u.missing || '无法消耗这件忍具');
      save();
      showGear(inspectedGear);
      refreshDetail();
      sound(1);
      toast('强化成功　+' + s.equips[inspectedGear].lv);
      break;
    }
    case 'wear': {
      if (page !== 0 || !['transfer', 'candidates'].includes(modal) || !s.equips[i]) return;
      const remove = s.equips[i].owner === selected;
      if (!setEquipment(s, selected, slotOf(i), remove ? null : i)) return;
      save();
      refreshCollection();
      inspectedGear = null;
      $('#toast').classList.remove('show');
      showDetail();
      break;
    }
    case 'stage':
      showFormation(i);
      break;
    case 'swap':
      swap(i);
      break;
    case 'replace': {
      const a = s.team.indexOf(replacing),
        other = s.team.indexOf(i);
      if (ids[1].includes(i)) s.pet = i;
      else {
        if (other >= 0) s.team[other] = replacing;
        s.team[a] = i;
      }
      save();
      header();
      showFormation(stage);
      break;
    }
    case 'start':
      fight = startFight(s, stage);
      auto = false;
      planTurn();
      arena();
      break;
    case 'skill':
      if (fight.units.find((u) => u.id === i).energy < 2) return toast('查克拉不足 2 点');
      skills = skills.includes(i) ? skills.filter((x) => x !== i) : [...skills, i];
      arena();
      break;
    case 'summon':
      if (fight.charge < 3) return toast('通灵值不足 3 点');
      summon = !summon;
      arena();
      break;
    case 'auto':
      auto = !auto;
      clearTimeout(timer);
      if (auto) {
        planTurn();
        advance();
      } else arena();
      break;
    case 'turn':
      advance();
      break;
    case 'retreat':
      clearTimeout(timer);
      auto = false;
      closeModal();
      render();
      break;
  }
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && modal && modal !== 'fight') modal === 'detail' ? returnProfile() : closeModal();
});
$('#motes').innerHTML = Array.from(
  { length: 26 },
  (_, i) =>
    `<i style="left:${(i * 37) % 100}%;animation-delay:-${i * 0.7}s;animation-duration:${6 + (i % 6)}s"></i>`,
).join('');
render();
