'use strict';
const $ = (q) => document.querySelector(q);
const key = 'ninjaWars.v2';
let s = initial(),
  returning = false,
  storageOK = true;
try {
  const stored = JSON.parse(localStorage.getItem(key));
  if (stored) {
    s = restoreGear(stored);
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
/** @param {string} t 提示文字。@param {string} [kind] forge 为忍具培养成功。@returns {void} */
function toast(t, kind = '') {
  const notice = $('#toast');
  notice.classList.toggle('shortageNotice', t === '抽卡券不足');
  notice.classList.toggle('forgeNotice', kind === 'forge');
  notice.textContent = t;
  notice.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => notice.classList.remove('show'), 2050);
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
const gearDot = (id) => growthDot(hints.gear.has(id), '可强化或升星');
/** 关卡外的五个入口共用钱包和底栏。@returns {void} */
function render() {
  document.body.dataset.page = page;
  $('#app').classList.add('moon');
  hints = growthHints(s);
  const indicators = [hints.heroes.size, hints.pets.size, false, hints.gear.size, false];
  $('nav').innerHTML = moonNav(indicators);
  $('nav .chosen').setAttribute('aria-current', 'page');
  header();
  $('main').innerHTML = page === 2 ? home() : page === 4 ? battlePage() : collection();
}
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

function closeModal() {
  if (modal === 'replay') return historyList(historyOffset);
  if (modal === 'swap') return showFormation(stage);
  if (modal === 'transfer') return openSlot(activeSlot);
  if (modal === 'consume') return showGear(inspectedGear, true);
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
  if (skill === '焰雨阵')
    return `<span class="skillIcon" aria-hidden="true"><i style="background:url(${uiSource('detail.emberrain')}) center/cover"></i></span>`;
  const index = skillCells[skill];
  const x = ((index % 4) * 100) / 3,
    y = Math.floor(index / 4) * 50;
  return `<span class="skillIcon" aria-hidden="true"><i style="background-position:${x}% ${y}%"></i></span>`;
}

// Only identical idle copies share a tile. Each still has its own key.
function gearStacks(keys) {
  const stacks = new Map();
  for (const id of keys) {
    const { kind, lv, star, owner } = s.equips[id];
    const group = owner == null ? kind + '-' + star + '-' + lv : 'worn-' + id;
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
    case 'guide':
      turnGuide();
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
    case 'recharge':
      s.rubies += rubyRecharge;
      save();
      // 仅刷新顶栏与红玉弹窗，连续充值时保持当前页面和背包滚动位置。
      header();
      wallet(1);
      toast('红玉 +' + fmt(rubyRecharge));
      break;
    case 'ticketStep':
      updateTicketOrder(i);
      break;
    case 'ticketMax':
      updateTicketOrder('max');
      break;
    case 'buy': {
      const count = ticketCount();
      if (!exchangeTickets(s, count)) return updateTicketOrder();
      save();
      render();
      wallet(2);
      toast('获得抽卡券 ×' + fmt(count));
      break;
    }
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
    case 'forgeTab':
      if (modal !== 'gear' || b.getAttribute('aria-pressed') === 'true') return;
      showGear(inspectedGear, i === 1);
      $('.forgeTabs [aria-pressed="true"]').focus({ preventScroll: true });
      break;
    case 'upgrade': {
      if (modal === 'gear') return i === 1 ? chooseMaterial() : trainGear();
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
    case 'consume':
      if (modal === 'consume') trainGear(i);
      break;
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
    case 'replace':
      pickMember(i);
      break;
    case 'confirmTeam':
      confirmMember();
      break;
    case 'scout':
      b.setAttribute('aria-expanded', String(b.getAttribute('aria-expanded') !== 'true'));
      break;
    case 'nextRaid':
      render();
      showFormation(stage);
      break;
    case 'start':
      // 启动页通常已等到图集就绪。加载失败时留在布阵页重试，避免空场计时或换回旧角色。
      if (!battleAtlas.naturalWidth) {
        if (battleAtlas.complete) battleAtlas.src = battleAtlas.src;
        toast('正在加载战斗角色，请稍后再试');
        return;
      }
      $('#app').classList.remove('moon');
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
