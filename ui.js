'use strict';
const $ = (q) => document.querySelector(q);
const key = 'ninjaWars.v2';
let s = initial(),
  returning = false,
  storageOK = true;
try {
  const stored = JSON.parse(localStorage.getItem(key));
  if (stored) {
    s = stored;
    returning = true;
  }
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
  raidAction,
  toastTimer,
  audio;
const dailyGrant = [2000, 100, 5];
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
  $('#toast').classList.toggle('shortageNotice', t === '抽卡券不足');
  $('#toast').textContent = t;
  $('#toast').classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('#toast').classList.remove('show'), 2050);
}
function icon(i, item = false) {
  if (!item) return panels.badge(i);
  if (i < 12) return panels.portrait(i);
  const extra = i >= 14 && i < scrollId;
  const index = extra ? i - 14 : i === scrollId ? 14 : i === nightBoss ? 7 : i;
  const cols = extra ? 3 : 4;
  const step = 100 / (cols - 1);
  return `<i aria-hidden="true" class="${extra ? 'item more' : 'item'}" style="background-position:${(index % cols) * step}% ${Math.floor(index / cols) * step}%"></i>`;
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
// Leave room for both the icon and the add button even on narrow screens.
// The wallet and the accessible name always expose the exact balance.
function balanceText(value, digits) {
  if (String(value).length <= digits) return String(value);
  const [base,unit] = value >= 1e8 ? [1e8,'亿'] : value >= 1e4 ? [1e4,'万'] : [1e3,'千'];
  const factor = value/base < 10 ? 10 : 1;
  return Math.floor(value/base*factor)/factor + unit;
}
function header() {
  if (page !== 4) return moonHeader();
  const wallets = [['铜钱',s.gold,5],['红玉',s.rubies,4],['抽卡券',s.tickets,4]];
  const resources = wallets.map(([name,value,digits],i) => {
    const label = name+' '+fmt(value);
    const compact = String(value).length > digits;
    return `<button data-do="wallet:${i}" class="currency${compact?' compact':''}" aria-label="${label}" title="${label}">
      <span class="walletPlate">${panels.badge(8+i,'tender')}<strong class="balance">${balanceText(value,digits)}</strong><i class="addCoin" aria-hidden="true"></i></span>
    </button>`;
  }).join('');
  $('header').innerHTML =
    `<button data-do="player" class="player" aria-label="影无月，查看等级与战力" title="影无月，查看等级与战力">
       <span class="portraitRim">${panels.portrait(0)}</span></button>
     <div class="resources">${resources}</div>
     <button data-do="settings" class="settings" title="设置" aria-label="设置">
       <span class="gearRim">${panels.badge(11,'cog')}</span></button>`;
}
function render() {
  document.body.dataset.page = page;
  $('#app').classList.toggle('moon', page !== 4);
  hints = growthHints(s);
  const indicators = [hints.heroes.size, hints.pets.size, false, hints.gear.size, false];
  $('nav').innerHTML = page !== 4 ? moonNav(indicators) : tabs.map((t,i)=>
    `<button data-do="nav:${i}" class="${i===page?'chosen':''}" aria-label="${t}">
      ${panels.badge([0,4,5,6,7][i],'tabArt')}<span class="tabTitle">${t}</span>
      ${growthDot(page!==2 && indicators[i], i===3?'忍具可强化':'可培养')}</button>`
  ).join('');
  $('nav .chosen').setAttribute('aria-current', 'page');
  header();
  $('main').innerHTML = page === 2 ? home() : page === 4 ? battlePage() : collection();
}
const lineNames = ['上横', '中横', '下横', '左竖', '中竖', '右竖', '左上斜线', '右上斜线'];
const sample = [1, 2, 0, 0, 3, 1, 2, 0, 2];
// 战斗转盘仍从这里读取工坊版万能星。
const star = panels.badge(WILD, 'wild');
function marks(rewards) {
  const coord = (i, k) => (((k === 'x' ? i % 3 : Math.floor(i / 3)) + 0.5) * 100) / 3;
  return `<svg class="marks" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${rewards
    .map(({ line }) => {
      const [a, , b] = lines[line];
      const path = `M${coord(a, 'x')} ${coord(a, 'y')} L${coord(b, 'x')} ${coord(b, 'y')}`;
      return `<path d="${path}" vector-effect="non-scaling-stroke"/><path d="${path}" vector-effect="non-scaling-stroke"/>`;
    })
    .join('')}</svg>`;
}
// Only a fresh board opens on the illustrated ×5 setting. Existing players
// keep their previous one-ticket default when reopening the game.
let multiple = returning || s.tickets < 5 ? 1 : 5;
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
  showResult(result);
}

function dialog(id, title, body, wide = false) {
  modal = id;
  $('#overlay').innerHTML =
    `<div class="backdrop" data-do="close"><section role="dialog" aria-modal="true" aria-label="${title}" data-modal="${id}" class="panel ${wide ? 'wide' : ''}"><h2>${title}</h2><button class="close" data-do="close" aria-label="关闭">×</button><div class="content">${body}</div></section></div>`;
}
function closeModal() {
  if (modal === 'replay') return historyList(historyOffset);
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
let profileTab = 0;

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
  风切: 9,
  火鼓: 10,
};
function skillIcon(skill) {
  const index = skillCells[skill];
  const x = ((index % 4) * 100) / 3,
    y = Math.floor(index / 4) * 50;
  return `<span class="skillIcon" aria-hidden="true"><i style="background-position:${x}% ${y}%"></i></span>`;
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
function refreshCollection() {
  const scrollTop = $('.collection').scrollTop;
  render();
  $('.collection').scrollTop = scrollTop;
}
function refreshDetail() {
  refreshCollection();
  if (page === 3 && inspectedGear != null) revealGear(inspectedGear);
  if ($('.profile')) changeProfileTab(profileTab);
}
const stageNumerals = ['一', '二', '三', '四', '五', '六'];
const stageNumber = (index) => '第' + stageNumerals[index] + '关';
const landscape = (index) =>
  `<span aria-hidden="true" class="landscape${index === 0 ? ' grove' : ''}" style="--scene-y:${index * 20}%"></span>`;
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

function stageLoot(rewards) {
  return [
    [icon(10), '抽卡券', rewards.tickets],
    [art(scrollId), '修行卷轴', rewards.scrolls],
    [icon(8), '铜钱', rewards.gold],
    [icon(9), '红玉', rewards.rubies],
  ]
    .filter(([, , amount]) => amount)
    .map(([pic, label, amount]) => `<div>${pic}<span>${label}</span><b>×${fmt(amount)}</b></div>`)
    .join('');
}
function showFormation(index) {
  if (!stages[index] || index > s.cleared) return;
  stage = index;
  const enemy = stages[index];
  const loot = stageLoot(stageRewards(s, index));
  const team = [...s.team, s.pet]
    .map((id, i) => `<div>${tile(id, 'swap')}<span>${['前排', '中排', '后排', '通灵兽'][i]}</span></div>`)
    .join('');
  dialog(
    'formation',
    enemy.name,
    `<div class="briefing">
    <div class="enemyStrip">${landscape(index)}${art(enemy.boss)}
      <div><small>${stageNumber(index)} · 连续守关</small><h3>${names[enemy.boss]}</h3>
      <span>生命 <b>${fmt(waveHealth(index, FINAL_WAVE))}</b>　攻击 <b>${enemy.atk}</b></span></div>
    </div>
    <div class="smithLine"><h3>出战小队</h3><span>战力 <b>${fmt(power(s))}</b></span></div>
    <div class="squad">${team}</div>
    <p>点头像调整阵容。第 5 波防范「${bossTraits[enemy.boss].move}」。${bossTraits[enemy.boss].hint}</p>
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
function endRaid(f) {
  raidAction = null;
  const field = $('#overlay .raid');
  const r = settle(s, f);
  let result, actions;
  if (r) {
    save();
    sound(1);
    stage = Math.min(stages.length - 1, f.index + 1);
    result = `<h3>${r.first ? '首次通关' : '通关奖励'}</h3><div class="stageLoot">${stageLoot(r)}</div>`;
    actions = btn('nextRaid', stage === f.index ? '再战一次' : '挑战下一关', 'action red');
  } else {
    const foes = living(f.enemies);
    const boss = foes.find((e) => e.boss);
    result = boss
      ? `<p>${names[boss.id]}剩余生命　<b>${fmt(boss.hp)} / ${fmt(boss.max)}</b></p>`
      : `<p>场上还剩 <b>${foes.length}</b> 名敌人</p>`;
    actions = btn('nav:0', '培养忍者', 'action') + btn('start', '再战一次', 'action red');
  }
  dialog(
    'end',
    '战斗' + f.over,
    `<div class="battleResult ${r ? 'won' : 'lost'}">
    <p>${stages[f.index].name}　·　第 ${f.wave} / ${FINAL_WAVE} 波</p>
    <div class="raidStats">最高 ${f.record} 连击　累计伤害 ${fmt(f.total)}<br>转盘 ${f.spins} 次　觉醒 ${f.awakenings} 次　秘卷 ${f.scrolls.length} 卷</div>
    ${result}
    <footer>${btn('close', '返回关卡', 'action')}${actions}</footer></div>`,
  );
  // Keep the last battlefield frame under the panel until the player leaves.
  $('#overlay').prepend(field);
  $('.battleResult .red').focus({ preventScroll: true });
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
  if (modal === 'fight') return raidAction(action, i, arg);
  switch (action) {
    case 'nav':
      navigate(i);
      break;
    case 'close':
      closeModal();
      break;
    case 'player':
      playerInfo();
      break;
    case 'pool':
      pool();
      break;
    case 'history':
      historyList();
      break;
    case 'record':
      if (modal === 'history' && s.history[i]) {
        historyOffset = $('.entryList').scrollTop;
        showResult(s.history[i], true);
      }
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
        s.gold += dailyGrant[0];
        s.rubies += dailyGrant[1];
        s.tickets += dailyGrant[2];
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
    case 'pose':
      togglePortraitMotion();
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
    case 'shelf':
      turnShelf(b, i);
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
        // 试装稿立绘没有画布点击动画，培养反馈仍作用于属性纸。
        figure?.click();
        $('.infoPaper').animate([{filter:'brightness(1.18)'},{filter:'none'}],{duration:350});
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
      refreshDetail();
      showGear(inspectedGear);
      sound(1);
      toast('强化成功 +' + s.equips[inspectedGear].lv);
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
    case 'nextRaid':
      render();
      showFormation(stage);
      break;
    case 'start':
      modal = 'fight';
      raidAction = battleUI(startFight(s, stage), endRaid);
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
// The opener is visible only during startup. Never add a timed gate.
window.addEventListener('load', () => $('#opening').remove(), { once: true });
