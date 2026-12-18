'use strict';
const $ = (q) => document.querySelector(q);
const key = 'ninjaWars.v1';
let s = initial(),
  storageOK = true;
try {
  s = JSON.parse(localStorage.getItem(key)) || s;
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
  stage = Math.min(s.cleared, 5),
  busy = false,
  bag = 0,
  modal = '',
  results = [],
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
const icon = (i, item = false) =>
  `<i aria-hidden="true" class="${item ? 'item' : 'icon'}" style="background-position:${((i % 4) * 100) / 3}% ${(Math.floor(i / 4) * 100) / 3}%"></i>`;
const art = (i) => `<div class="art">${icon(i, true)}</div>`;
const btn = (action, label, cls = '', disabled = false) =>
  `<button data-do="${action}" class="${cls}" ${disabled ? 'disabled' : ''}>${label}</button>`;
const fmt = (n) => n.toLocaleString('en-US');
const tabs = ['忍者', '通灵兽', '招募', '背包', '战斗'];
const groups = ['忍者', '通灵兽', '忍具', '养成道具'];
const ready = (i) => !s.tasks.includes(i) && tasks[i][2](s) >= tasks[i][3];
function header() {
  $('header').innerHTML =
    `<div class="player">${art(0)}<div><strong>影无月</strong><small>Lv.${s.cleared + 1}</small><div>战力 <b>${fmt(power(s))}</b></div></div></div>
  <div class="resources">${[s.gold, s.rubies, s.tickets].map((n, i) => btn('wallet:' + i, icon(8 + i) + fmt(n) + '<b>+</b>', 'currency')).join('')}
  <button class="settings" data-do="settings" aria-label="设置"><svg viewBox="0 0 24 24"><path d="M10 2h4l.6 2.2 2.3 1 2.1-1.1 2.8 3-1.1 2 1 2.3 2 .5v3.8l-2.1.7-1 2.1 1 2-2.8 2.8-2.1-1.2-2.2 1-.6 2h-4l-.6-2-2.3-1-2 1.1-2.9-2.8 1.1-2.1-1-2.2-2.1-.6v-3.8l2.2-.6 1-2.2-1.2-2.1 2.9-2.9 2.1 1.2 2.3-1Z" transform="translate(1 0) scale(.91)" fill="currentColor"/><circle cx="12" cy="12" r="4.2" fill="#111216"/></svg></button></div>`;
}
function render() {
  document.body.dataset.page = page;
  $('nav').innerHTML = tabs
    .map((t, i) => btn('nav:' + i, icon([0, 1, 4, 5, 3][i]) + t, i === page ? 'chosen' : ''))
    .join('');
  header();
  $('main').innerHTML = page === 2 ? home() : page === 4 ? battlePage() : collection();
}
function reel(id, label) {
  return `<div class="symbol">${icon(id, true)}<strong>${label}</strong></div>`;
}
function home() {
  const side = (i, t, a, dot) =>
    btn(a, icon(i) + '<span>' + t + '</span>' + (dot ? '<em></em>' : ''), 'shortcut');
  return `<div class="machine">
    <div class="windows">${[0, 8, 12].map((id, i) => `<div class="reel">${reel(id, groups[i])}</div>`).join('')}</div>
    <button data-do="spin:1" class="lever" title="拉动手柄招募一次" aria-label="拉动手柄招募一次"></button>
    <div class="draw">${[1, 10].map((n, i) => btn('spin:' + n, `<span>招募${i ? '十' : '一'}次</span><small>${icon(10)}×${n}</small>`, 'paint ' + (i ? 'red' : ''))).join('')}</div>
    <div class="pity">再招募 <b>${10 - s.pity}</b> 次必得 <b>忍者</b></div>
  </div>
  <aside class="left">${side(6, '奖池预览', 'pool')}${side(13, '招募记录', 'history')}</aside>
  <aside class="right">${side(14, '每日补给', 'daily', s.daily !== day())}${side(
    7,
    '任务奖励',
    'tasks',
    tasks.some((_, i) => ready(i)),
  )}</aside>`;
}
function spin(n) {
  if (s.tickets < n) {
    closeModal();
    wallet(2);
    toast('招募券不足');
    return;
  }
  closeModal();
  busy = true;
  results = draw(s, n);
  save();
  header();
  const target = n === 1 ? Array(3).fill(results[0].id) : results.slice(-3).map((o) => o.id);
  $('#app').classList.add('rolling');
  document.querySelectorAll('.reel').forEach((el, i) => {
    const id = target[i];
    el.innerHTML =
      '<div class="strip">' +
      el.innerHTML +
      Array.from({ length: 9 }, () => {
        const x = pick(ids.flat());
        return reel(x, names[x]);
      }).join('') +
      reel(id, names[id]) +
      '</div>';
    const a = el.firstChild.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-1000%)' }], {
      duration: 800 + 250 * i,
      easing: 'cubic-bezier(.3,.05,.16,1)',
      fill: 'forwards',
    });
    a.onfinish = () => {
      el.innerHTML = reel(id, names[id]);
      sound(3);
    };
  });
  $('.pity').innerHTML = '结印中…';
  setTimeout(() => {
    busy = false;
    $('#app').classList.remove('rolling');
    sound(1);
    showResults();
  }, 1640);
}
function showResults() {
  const n = results.length;
  dialog(
    'result',
    '招募成功',
    `<div class="loot ${n === 1 ? 'single' : ''}">${results.map(({ id, tag, forced }) => `<div>${art(id)}<b>${names[id]}</b><small>${forced ? '保底 · ' : ''}${tag}</small></div>`).join('')}</div>
    <footer>${btn('close', '收下', 'action')}${btn('spin:' + n, '再招募' + (n === 1 ? '一次' : '十次') + '　×' + n, 'action red')}</footer>`,
    n === 10,
  );
}
function dialog(id, title, body, wide = false) {
  modal = id;
  $('#overlay').innerHTML =
    `<div class="backdrop" data-do="close"><section role="dialog" aria-label="${title}" class="panel ${wide ? 'wide' : ''}"><h2>${title}</h2>${btn('close', '×', 'close')}<div class="content">${body}</div></section></div>`;
}
function closeModal() {
  if (modal === 'result' || modal === 'end') render();
  modal = '';
  $('#overlay').innerHTML = '';
}
function wallet(i) {
  const res = ['铜钱', '红玉', '招募券'];
  dialog(
    'wallet',
    res[i],
    `<div class="bank">${icon(8 + i)}持有 ${fmt([s.gold, s.rubies, s.tickets][i])}</div>
    <p>${['用于升级、升星、进阶和强化。通关可获得铜钱。', '首次通关和每日补给可获得红玉，用来兑换招募券。', '招募一次消耗 1 张券。每日补给、任务和重复通关可获得招募券。'][i]}</p>
    <footer>${i === 0 ? btn('nav:4', '前往战斗', 'action red') : btn('daily', '每日补给', 'action') + btn('buy', '100 红玉换 1 张券', 'action red')}</footer>`,
  );
}
function daily() {
  const done = s.daily === day();
  dialog(
    'daily',
    '每日补给',
    `<div class="bank">${icon(14)}${day()}</div><p>招募券 ×5　　红玉 ×100　　铜钱 ×2,000</p>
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
          `<div class="row"><div><b>${title}</b> · ${desc}<small>${Math.min(goal, val(s))} / ${goal}　招募券 ×${count}</small></div>${btn('task:' + i, s.tasks.includes(i) ? '已领取' : ready(i) ? '领取' : '未完成', 'action red', !ready(i))}</div>`,
      )
      .join(''),
  );
}
function pool() {
  dialog(
    'pool',
    '奖池预览',
    `<p>每抽获得 1 份奖励。连续 9 次未出忍者，下一抽必出忍者。单抽和十连共用进度，抽到忍者后重新计数。</p>
  ${ids.map((a, i) => `<div class="row"><b>${groups[i]}　${[22, 18, 30, 30][i]}%</b><div class="preview">${a.map((x) => `<div>${art(x)}${names[x]}</div>`).join('')}</div></div>`).join('')}
  <p>同类等概率。重复忍者转为专属忍者之魂，重复通灵兽转为专属通灵玉，重复忍具可在背包消耗强化。每份修行卷轴含 5 个。</p>`,
    true,
  );
}
function historyList() {
  dialog(
    'history',
    '招募记录',
    '<p>累计招募 ' +
      s.count +
      ' 次 · 仅显示最近 60 次</p>' +
      s.history
        .map(
          (r) =>
            `<div class="row">第 ${r.num} 抽${art(r.id)}<b>${names[r.id]}</b><span>${r.forced ? '保底 · ' : ''}${r.tag}</span></div>`,
        )
        .join('') || '',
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
function tile(id, action = 'select', chosen = selected === id) {
  const obj = owned(id);
  const label = !obj
    ? '未获得'
    : id < 6
      ? heroes[id][1] + ' · Lv.' + obj.lv
      : id < 12
        ? obj.rank + ' 阶'
        : gear[id - 12][1] + ' +' + obj.lv;
  return btn(
    action + ':' + id,
    art(id) +
      `<strong>${names[id]}</strong><small>${label}</small>` +
      (inTeam(id) || obj?.owner != null ? '<em>' + (id < 12 ? '出战' : '装备') + '</em>' : ''),
    'tile ' + (chosen ? 'active ' : '') + (!obj ? 'locked' : ''),
  );
}
function upgrade(id, star = false) {
  const u = improvement(s, id, star);
  return `<div class="upgrade">${btn('upgrade:' + Number(star), u.full ? '已满级' : u.title, 'action ' + (star ? '' : 'red'), u.full)}<small>${u.full ? '' : u.material + ' ' + u.have + '/' + u.cost + '<br>铜钱 ' + u.gold}</small></div>`;
}
function detail(id) {
  const obj = owned(id);
  let text,
    controls = '',
    sub = '';
  if (id < 6) {
    const [, role, skill, desc] = heroes[id];
    const v = obj ? stats(s, id) : { atk: heroes[id][4], hp: heroes[id][5] };
    sub = role + (obj ? '　Lv.' + obj.lv + '　' + '★'.repeat(obj.star) : '');
    text = `攻击 ${v.atk}　生命 ${v.hp}<p><b>${skill}</b>　${desc}</p><p>忍具　${
      ids[2]
        .filter((x) => s.equips[x]?.owner === id)
        .map((x) => names[x])
        .join(' · ') || '未装备'
    }</p>`;
    if (obj) controls = upgrade(id) + upgrade(id, true);
  } else if (id < 12) {
    const [, skill, desc, base] = pets[id - 8];
    sub = obj ? obj.rank + ' 阶　通灵玉 ×' + obj.jade : '通灵兽';
    text = `<b>${skill}</b>　威力 ${obj ? petValue(s, id) : base}<p>${desc}。战斗中蓄满 3 点通灵值可召唤。</p>`;
    if (obj)
      controls = upgrade(id) + btn('pet:' + id, inTeam(id) ? '已出战' : '设为出战', 'action', inTeam(id));
  } else {
    sub = gear[id - 12][1] + (obj ? '　强化 +' + obj.lv : '');
    text = (id === 12 ? '攻击' : '生命') + ' +' + (obj ? gearValue(s, id) : gear[id - 12][2]);
    if (obj) {
      text += '<p>装备者　' + (names[obj.owner] || '无') + '　·　备用 ×' + obj.extra + '</p>';
      controls = upgrade(id) + btn('equip', obj.owner == null ? '装备' : '更换 / 卸下', 'action');
    }
  }
  return `<div class="detail"><div class="portrait">${art(id)}<h2>${names[id]}</h2><b>${sub}</b></div>
  <div class="desc">${text}</div><footer>${obj ? controls : btn('nav:2', '前往招募', 'action red')}</footer></div>`;
}
function materials() {
  const row = (id, n, t) => `<div class="row">${art(id)}<b>${n}</b>${t}</div>`;
  return `<div class="materials">${row(14, '修行卷轴 ×' + s.scrolls, '用于忍者升级' + btn('nav:0', '忍者', 'action'))}
  ${Object.keys(s.roster)
    .map((x) => row(x, names[x] + ' · 忍者之魂 ×' + s.roster[x].soul, '用于对应忍者升星'))
    .join('')}
  ${Object.keys(s.pets)
    .map((x) => row(15, names[x] + ' · 通灵玉 ×' + s.pets[x].jade, '用于对应通灵兽进阶'))
    .join('')}</div>`;
}
function collection() {
  const list = ids[page === 3 ? 2 : page];
  return `<div class="book"><section class="roster"><h1>${tabs[page]} <small>${list.filter(owned).length} / ${list.length}</small></h1>
    ${page === 3 ? '<div class="filters">' + ['忍具', '养成道具'].map((n, i) => btn('bag:' + i, n, 'action ' + (i === bag ? 'red' : ''))).join('') + '</div>' : ''}
    ${page === 3 && bag ? materials() : `<div class="grid">${list.map((x) => tile(x)).join('')}</div>`}
    </section>${page === 3 && bag ? '' : detail(selected)}</div>`;
}
function equipment() {
  dialog(
    'equip',
    '选择装备者',
    `<div class="grid">${Object.keys(s.roster)
      .map((x) => tile(+x, 'owner', s.equips[selected].owner === +x))
      .join('')}</div>
  <footer>${btn('owner:-1', '卸下', 'action', s.equips[selected].owner == null)}</footer>`,
  );
}
function battlePage() {
  const enemy = stages[stage];
  return `<div class="book"><section class="roster stages"><h1>月隐之境 <small>通关 ${s.cleared} / 6</small></h1>
  ${stages.map((a, i) => btn('stage:' + i, `<span>第 ${i + 1} 关</span>${a.name}<small>${i < s.cleared ? '已通关' : i === s.cleared ? '可挑战' : '未解锁'}</small>`, i === stage ? 'active' : '', i > s.cleared)).join('')}</section>
  <section class="formation"><div class="boss">${art(enemy.boss)}<div><h2>${enemy.name}</h2>${names[enemy.boss]}　生命 ${enemy.hp}　攻击 ${enemy.atk}</div></div>
  <h3>出战小队　<small>点击更换或交换位置，前排优先承伤</small></h3>
  <div class="squad">${[...s.team, s.pet].map((x, i) => `<div>${tile(x, 'swap', false)}${['前排', '中排', '后排', '通灵兽'][i]}</div>`).join('')}</div>
  <footer><span>通关奖励　招募券 ×${stage === s.cleared ? 6 : 1}　卷轴 ×${3 + stage}<small>铜钱 ×${600 + 200 * stage}${stage === s.cleared ? '　首通红玉 ×100' : ''}</small></span>${btn('start', '开始战斗', 'action red')}</footer></section></div>`;
}
let replacing;
function swap(id) {
  replacing = id;
  const list = Object.keys(id < 6 ? s.roster : s.pets).map(Number);
  dialog(
    'swap',
    id < 6 ? '调整阵容' : '选择通灵兽',
    `<p>当前为${names[id]}，选择出战中的忍者可交换位置。</p><div class="grid">${list.map((x) => tile(x, 'replace', x === id)).join('')}</div>`,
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
  ${btn('summon', art(pet) + `<div><b>${names[pet]}</b><small>通灵值 ${f.charge}/3</small>${pets[pet - 8][1]}</div>`, 'unit pet ' + (summon ? 'active' : ''), auto)}</div>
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
      stage = Math.min(5, stage + 1);
    }
    dialog(
      'end',
      '战斗' + fight.over,
      `<p>${fight.enemy.name}　·　第 ${fight.round} 回合</p>
      ${r ? `<div class="bank">${icon(7)}${r.first ? '首次通关' : '通关奖励'}</div><p>招募券 ×${r.tickets}　卷轴 ×${r.scrolls}　铜钱 ×${r.gold}${r.first ? '　红玉 ×100' : ''}</p>` : '<p>试试让守护忍者站前排，或升级忍者后再战。</p>'}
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
    case 'spin':
      spin(i);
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
        toast('获得招募券 ×' + tasks[i][4]);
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
      if (s.rubies < 100) return toast('红玉不足，可通过战斗获取招募券');
      s.rubies -= 100;
      s.tickets++;
      save();
      render();
      wallet(2);
      toast('获得招募券 ×1');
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
      (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen())
        .then(settings)
        .catch(() => toast('浏览器不支持全屏'));
      break;
    case 'select':
      selected = i;
      render();
      break;
    case 'bag':
      bag = i;
      render();
      break;
    case 'upgrade': {
      const u = improvement(s, selected, i === 1);
      if (!u.apply())
        return toast(
          u.missing +
            '，可通过' +
            (u.material === '修行卷轴' || u.missing === '铜钱不足' ? '战斗' : '招募') +
            '获取',
        );
      save();
      render();
      sound(1);
      toast(names[selected] + u.title + '成功');
      break;
    }
    case 'pet':
      s.pet = i;
      save();
      render();
      break;
    case 'equip':
      equipment();
      break;
    case 'owner':
      s.equips[selected].owner = i < 0 ? null : i;
      save();
      closeModal();
      render();
      break;
    case 'stage':
      stage = i;
      render();
      break;
    case 'swap':
      swap(i);
      break;
    case 'replace': {
      const a = s.team.indexOf(replacing),
        other = s.team.indexOf(i);
      if (i >= 8) s.pet = i;
      else {
        if (other >= 0) s.team[other] = replacing;
        s.team[a] = i;
      }
      save();
      closeModal();
      render();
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
  if (e.key === 'Escape' && modal && modal !== 'fight') closeModal();
});
$('#motes').innerHTML = Array.from(
  { length: 26 },
  (_, i) =>
    `<i style="left:${(i * 37) % 100}%;animation-delay:-${i * 0.7}s;animation-duration:${6 + (i % 6)}s"></i>`,
).join('');
render();
