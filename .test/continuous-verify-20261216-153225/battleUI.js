'use strict';
const schoolIcons = {
  火: '烈火斩',
  雷: '落雷',
  影: '蝶毒',
  破: '不动阵',
  血: '樱吹雪',
  气: '明镜',
  灵: '狐火',
  御: '冰封',
  风: '破空',
  禁: '焚天啸',
};
const scrollIcons = {
  moon: '明镜',
  star: '蝶毒',
  crit: '落雷',
  echo: '破空',
  flare: '焚天啸',
  luck: '狐火',
  starlight: '灵雨',
  trio: '不动阵',
  finale: '烈火斩',
  rebound: '明镜',
  fortune: '焚天啸',
};
const scrollHints = {
  fire: '普攻点燃',
  bolt: '普攻落雷',
  shade: '分身追击',
  flare: '灼烧引爆',
  storm: '落雷连锁',
  echo: '双重追击',
  chain: '接力追击',
  crush: '加速破防',
  drain: '连击回血',
  focus: '加速蓄力',
  crit: '强化暴击',
  pact: '强化通灵',
  guard: '全队减伤',
  rush: '提高攻速',
  nova: '强化觉醒',
  luck: '更多万能星',
  starlight: '万能星回气',
  trio: '不同头像增伤',
  finale: '强化末招',
  rebound: '三连返转',
  fortune: '三次未中保底',
  double: '强化双连',
  sun: '火雨点燃',
  moon: '技能回气',
  star: '连击召分身',
};
function scrollRow(k) {
  const [tag, name, desc] = scrollBook[k];
  return (
    skillIcon(scrollIcons[k] || schoolIcons[tag]) +
    '<span><strong>' +
    tag +
    ' · ' +
    name +
    '</strong><small>' +
    desc +
    '</small></span>'
  );
}
// Use the same face on a reel, in the roster and on the corresponding rig.
function battlePortrait(id) {
  if (id >= 6) return art(id);
  const { width, row, parts } = combatLayout,
    h = row * combatIds.length;
  const size = 56,
    x = parts.head.x + (parts.head.w - size) / 2,
    y = row * id + parts.head.y;
  const uv =
    'background-size:' +
    (width / size) * 100 +
    '% ' +
    (h / size) * 100 +
    '%;background-position:' +
    (100 * x) / (width - size) +
    '% ' +
    (100 * y) / (h - size) +
    '%';
  return '<div class="art battlePortrait" style="--accent:' + tint(id) + '"><i style="' + uv + '"></i></div>';
}
function battleUI(f, onEnd) {
  const stageInfo = stages[f.index],
    root = $('#overlay');

  let paused = false,
    auto = false,
    speed = 1,
    last = 0,
    frame;
  function cell(k) {
    if (k === SLOT_STAR) return '<div class="slotFace joker">' + star + '<b>万能星</b></div>';
    const id = slotId(f, k);
    return '<div class="slotFace">' + battlePortrait(id) + '<b>' + names[id] + '</b></div>';
  }
  root.innerHTML = `<section class="raid">
 <div class="duel"><canvas aria-label="三忍连携战场"></canvas>
 <div class="raidHead">
   <div class="raidTools">${btn('pause', 'Ⅱ', 'raidPause')}<h2>${stageInfo.name}</h2>
   ${btn('speed', '1×')}${btn('auto', '自动转')}</div>
   <div class="waveInfo"><span></span><b></b><small></small><div class="forecast"></div></div>
   <div class="foeHp"><i></i></div><div class="poise"><i></i></div>
   <div class="fieldDraft" aria-label="任选一卷，战斗继续" hidden></div>
 </div>
 <div class="comboCount"><b></b> 连击</div>
 </div>
 <div class="orders">
   <div class="raidTeam">${f.units.map((u) => '<div class="raidAlly">' + battlePortrait(u.id) + '<div>' + names[u.id] + '<div class="vital"><i></i></div></div></div>').join('')}
   ${btn('scrolls', '秘卷 <b>0</b> ›', 'bookKey')}</div>
   <div class="manaRow"><span>查克拉</span><div class="manaGauge"><i></i></div><b></b></div>
   <div class="reelBox" aria-label="战斗转盘">
     <div class="reelLights"></div>
     <div class="slotLane">${[0, 1, 2].map((k) => '<div class="slotWindow"><div class="reelTape">' + cell(k) + '</div><div class="skillFace" hidden></div></div>').join('')}
       <div class="awakeStrip" hidden></div>
     </div>
     <div class="reelLights"></div>
   </div>
   <div class="slotMessage"></div>
   ${btn('battleSpin', '<strong>转动</strong><span></span>', 'spinKey')}
 </div>
 <div class="decision" hidden></div></section>`;
  const wrap = root.firstElementChild,
    find = (q) => wrap.querySelector(q);
  find('.slotMessage').setAttribute('role', 'status');
  find('.forecast').setAttribute('role', 'status');
  const painter = battlePainter(find('.duel canvas'), f);
  wrap.style.setProperty('--combatFaces', 'url("' + battleAtlas.src + '")');
  const fieldDraft = find('.fieldDraft');
  const stageHP = waveHP.reduce((sum, _, i) => sum + waveHealth(f.index, i + 1), 0);
  let shownOptions;
  const vitals = [...wrap.querySelectorAll('.vital i')];
  const windows = [...wrap.querySelectorAll('.slotWindow')].map((el) => ({
    el,
    tape: el.firstElementChild,
    face: el.lastElementChild,
  }));
  const lane = find('.slotLane'),
    strip = find('.awakeStrip');
  const button = find('.spinKey'),
    title = button.firstElementChild,
    bank = button.lastElementChild;
  const mana = find('.manaGauge i'),
    counter = find('.manaRow b'),
    message = find('.slotMessage');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let lastSpin = null,
    ready = 0;
  const hud = Object.fromEntries(
    [
      '.waveInfo span',
      '.waveInfo b',
      '.waveInfo small',
      '.foeHp i',
      '.poise',
      '.poise i',
      '.forecast',
      '.comboCount',
      '.comboCount b',
      '.bookKey b',
    ].map((k) => [k, find(k)]),
  );
  const menu = find('.decision');

  find('.raidPause').setAttribute('aria-label', '暂停');
  // The face changes edge-on. Sampling the battle clock keeps the flip in sync
  // with pauses, speed switches and scroll choices in the middle of a spin.
  function flip(el, face, progress) {
    const show = progress >= 0.5;
    if (face.hidden === show) {
      face.hidden = !show;
      if (show) sound(face === strip ? 1 : 3);
    }
    const angle = 180 * (show ? 1 - progress : -progress);
    el.style.transform = reduced || !angle ? '' : 'perspective(35rem) rotateX(' + angle + 'deg)';
  }
  function resetFaces() {
    lane.style.transform = '';
    strip.hidden = true;
    for (const { el, face } of windows) {
      el.style.transform = '';
      el.classList.remove('litReel', 'spent');
      face.hidden = true;
    }
  }
  function refreshReels() {
    const r = f.spin,
      elapsed = r ? f.activeTime - r.start : 0;
    const rolling = r && elapsed < reelStops[2];
    if (r && r !== lastSpin) {
      resetFaces();
      lastSpin = r;
      sound(2);
      windows.forEach(({ el, tape, face }, i) => {
        const run = Array.from({ length: 7 + i * 3 }, (_, n) => cell((n * 3 + i + f.spins) % 5));
        tape.innerHTML = cell(f.result?.raw[i] ?? i) + run.join('') + cell(r.raw[i]);
        el.classList.remove('stopped');
        if (!r.triple) {
          const id = slotId(f, r.icons[i]),
            skill = slotSkill(id);
          face.innerHTML = skillIcon(skill) + battlePortrait(id) + '<b>' + skill + '</b>';
        }
      });
      if (r.triple) {
        const id = slotId(f, r.icons[0]);
        strip.innerHTML =
          battlePortrait(id) +
          '<div><span>' +
          names[id] +
          ' · 觉醒</span><strong>' +
          finisher(id) +
          '</strong></div>';
      }
    }
    if (r) {
      windows.forEach(({ el, tape, face }, i) => {
        const progress = rolling ? clamp01(elapsed / reelStops[i]) : 1;
        if (progress < 1) {
          const v = reduced ? 0 : 1 - (1 - progress) ** 1.65;
          tape.style.transform = 'translateY(' + -100 * v * (tape.children.length - 1) + '%)';
        } else if (!el.classList.contains('stopped')) {
          tape.innerHTML = cell(r.raw[i]);
          tape.style.transform = 'none';
          el.classList.add('stopped');
          sound(0);
        }
        if (!rolling && !r.triple) {
          const t = (elapsed - reelStops[2]) / SKILL_REVEAL;
          flip(el, face, clamp01((t - 0.18 - i * 0.09) / 0.48));
        }
        el.classList.toggle('litReel', !!r.index && (r.triple || r.slot === i));
        el.classList.toggle('spent', !r.triple && r.slot > i);
      });
      if (f.banner || f.awake) {
        const t = f.awake ? 1 : f.banner.elapsed / BANNER_DURATION;
        flip(lane, strip, clamp01((t - 0.13) / 0.32));
        strip.style.setProperty('--shine', (reduced ? 120 : -40 + 175 * clamp01((t - 0.4) / 0.5)) + '%');
      }
    } else if (lastSpin) {
      resetFaces();
      lastSpin = null;
    }
    wrap.classList.toggle('casting', !!f.awake);
    wrap.classList.toggle('jackpot', !!(r?.index && r.triple));
    wrap.classList.toggle('hasSpin', !!f.chances);
    button.disabled = !!r || !f.chances || f.phase !== 'battle';
    if (f.chances > ready && !r) sound(3);
    ready = f.chances;
    const full = f.activeTime < f.fullUntil;
    wrap.classList.toggle('fullChakra', full);
    bar(mana, full ? 1 : f.chakra / CHAKRA_MAX);
    set(
      counter,
      full ? '100 / 100' : (Number.isInteger(f.chakra) ? f.chakra : f.chakra.toFixed(1)) + ' / 100',
    );
    set(bank, '次数 ×' + f.chances);
    set(title, rolling ? '转动中' : !r ? '转 动' : r.triple ? '觉醒中' : r.index ? '施放中' : '结印中');
    let msg = f.chances ? '点击转动 · 三个相同头像触发觉醒' : '普攻击中积攒查克拉 · 满条获得一次转动';
    if (full && !r) msg = '查克拉已满 · 转动次数 +1';
    if (!r && f.scrolls.includes('fortune'))
      msg =
        f.misses >= 3 ? '转运已就绪 · 下次必定三连' : '转运 ' + f.misses + ' / 3 · 连续三次未中后必出三连';
    if (rolling) msg = r.guaranteed ? '转运 · 本次必定三连' : '结印中 · 万能星可替代任意头像';
    else if (r) {
      if (r.triple) {
        msg = r.guaranteed ? '转运觉醒' : '三连觉醒';
        if (r.refund) msg += ' · 回轮 +1 次';
        if (r.starGain) msg += ' · 追星 +' + r.starGain;
      } else if (r.index) {
        msg = names[slotId(f, r.icons[r.slot])] + '  ·  第 ' + r.index + ' / 3 招';
        if (r.trio) msg += ' · 三才';
        if (r.finale && r.slot === 2) msg += ' · 压轴';
      } else if (r.starGain) msg = '追星 · 查克拉 +' + r.starGain;
      else
        msg = r.raw.includes(SLOT_STAR)
          ? '万能星化为' + names[slotId(f, r.icons[r.raw.indexOf(SLOT_STAR)])]
          : '结印完成';
    }
    set(message, msg);
    for (const u of f.units) {
      const el = vitals[u.slot];
      bar(el, u.hp / u.max);
      el.closest('.raidAlly').classList.toggle('downed', !u.hp);
    }
  }
  function bar(el, n) {
    el.style.transform = 'scaleX(' + clamp01(n) + ')';
  }
  function set(el, v) {
    if (el.textContent !== String(v)) el.textContent = v;
  }
  function refresh() {
    const foes = living(f.enemies),
      boss = foes.find((e) => e.boss);
    const total = boss ? boss.max : stageHP,
      hp = boss ? boss.hp : total - f.total;
    set(hud['.waveInfo span'], '第 ' + f.wave + ' / 10 波');
    set(hud['.waveInfo b'], boss ? names[boss.id] : waveName[f.wave - 1] || '决战');
    set(
      hud['.waveInfo small'],
      boss ? fmt(hp) + ' / ' + fmt(total) : '守关 ' + Math.round((100 * f.total) / total) + '%',
    );
    hud['.foeHp i'].classList.toggle('progress', !boss);
    bar(hud['.foeHp i'], boss ? hp / total : f.total / total);
    hud['.poise'].hidden = !boss;
    const broken = foes.some((v) => v.broken > f.time);
    if (boss) bar(hud['.poise i'], boss.broken > f.time ? 0 : 1 - boss.poise / boss.breakMax);
    const windup =
      foes.find((e) => e.action?.all && !e.action.done) || foes.find((e) => e.action && !e.action.done);
    let alert = windup
      ? windup.action.all
        ? '全体重击'
        : '前排遇袭'
      : broken
        ? '破防 · 伤害提升'
        : f.freeze > f.time
          ? '冰封'
          : boss
            ? '韧性耗尽触发破防'
            : foes.length + ' 名敌人' + (f.incoming.length ? ' · 援军接近' : '');
    if (f.options.length) {
      if (!windup)
        alert = broken
          ? '破防'
          : f.freeze > f.time
            ? '冰封'
            : boss
              ? names[boss.id]
              : foes.length + ' 名敌人';
      if (f.enraged && !windup) alert += ' · 狂暴';
    } else {
      if (f.enraged) alert += '　狂暴';
      if (f.guard > f.time) alert += '　减伤';
      if (f.buff > f.time) alert += '　强攻';
      if (f.weak > f.time) alert += '　蝶毒';
    }
    set(hud['.forecast'], hp ? alert : '');
    hud['.forecast'].classList.toggle('warn', !!windup);
    hud['.comboCount'].hidden = f.combo < 2;
    set(hud['.comboCount b'], f.combo);

    set(hud['.bookKey b'], f.scrolls.length);
    if (shownOptions !== f.options) {
      shownOptions = f.options;
      fieldDraft.hidden = !shownOptions.length;
      fieldDraft.innerHTML =
        '<b>' +
        (f.scrolls.length === 5 ? '禁术' : '秘卷') +
        '<br>选一</b>' +
        shownOptions
          .map((k) =>
            btn('learn:' + k, scrollBook[k][1] + '<small>' + scrollHints[k] + '</small>', 'pickScroll'),
          )
          .join('');
      fieldDraft.querySelectorAll('button').forEach((el, i) => {
        const [, name, desc] = scrollBook[shownOptions[i]];
        el.title = desc;
        el.setAttribute('aria-label', name + '，' + desc);
      });
    }
    fieldDraft.hidden = !shownOptions.length || f.phase !== 'battle';
    refreshReels();
  }

  function memberRow(id, u) {
    const position = u ? ['前排', '中排', '后排'][u.slot] : '通灵兽';
    const level = u ? `Lv.${s.roster[id].lv} · ${s.roster[id].star} 星` : `${s.pets[id].rank} 阶`;
    const stat = u ? `攻击 <b>${fmt(u.atk)}</b>` : `威力 <b>${fmt(f.value)}</b>`;
    const brief = {
      2: '全场伤害，全队减伤 65% 持续 3 秒',
      3: '伤害 140%，敌方易伤 45% 持续 4 秒',
      4: '伤害 180%，半血以下升至 280%',
      5: '全场伤害，全队增攻 35% 持续 4 秒',
      11: '全场伤害，获得 35 点查克拉',
    };
    const skill = brief[id] || (u ? heroes[id][3] : petInfo(id)[2]);
    const extra = {
      1: '，治疗全队',
      2: '，全队减伤 65% 持续 5 秒',
      3: '，敌方易伤 45% 持续 6 秒',
      5: '，全队增攻 35% 持续 6 秒',
      9: '，冰封 4.5 秒',
      10: '，治疗全队',
      11: '，获得 55 点查克拉',
    };
    return `<li class="memberRow">
      <div class="memberTop">
        <div class="memberArt${u && !u.hp ? ' fallen' : ''}">${battlePortrait(id)}<span>${position}</span></div>
        <div class="memberHead">
          <div><strong>${names[id]}</strong>${u ? '<small>' + heroes[id][1] + '</small>' : ''}
            <span>${level}</span><span>${stat}</span></div>
          ${u ? `<div class="memberHP"><span>${u.hp ? '生命' : '倒下'}</span><i><i style="width:${(100 * u.hp) / u.max}%"></i></i>${fmt(u.hp)} / ${fmt(u.max)}</div>` : ''}
        </div>
      </div>
      <div class="moveInfo"><span>技能</span><b>${slotSkill(id)}</b><div>${skill}</div></div>
      <div class="moveInfo ultimate"><span>觉醒</span><b>${finisher(id)}</b><div>重创全场${extra[id] || ''}</div></div>
    </li>`;
  }
  function battleRules() {
    const starRate = reelStarPercent(f);
    const rules = [
      [
        '普攻蓄力',
        `命中 +${BASIC_GAIN + (f.scrolls.includes('focus') ? 4 : 0)} 查克拉，满 ${CHAKRA_MAX} 点转一次。`,
      ],
      ['自动转动', '开启后有次数就转，次数可跨波保留。'],
      ['连续迎敌', '前排接敌，后方远攻。击退一波自动回血，援军可提前抵达。'],
      ['秘卷三选一', '战场上直接选，或点秘卷查看效果。未选次数留到本局结束。'],
      ['技能顺序', '从左到右出招，重复连放，倒下由分身代打。'],
      ['万能星', '复制最左边的头像，三颗星由前排觉醒。'],
      ['三连觉醒', '三个相同头像让对应忍者或通灵兽在战场出招，命中时重创全场。'],
      ['每格概率', `万能星 ${starRate}%，四种头像各 ${(100 - starRate) / 4}%。`],
    ];
    return `<ol class="ruleList">${rules
      .map(([name, text], i) => `<li><span>0${i + 1}</span><div><b>${name}</b><div>${text}</div></div></li>`)
      .join('')}</ol>
      <div class="raidStats">本局转动 ${f.spins} 次　觉醒 ${f.awakenings} 次</div>`;
  }
  function openInspection(kind, title, info, content) {
    paused = kind;
    find('.duel').inert = find('.orders').inert = true;
    menu.innerHTML = `<div class="raidSheet inspection ${kind}" role="dialog" aria-modal="true" aria-label="${title}">
      <div class="inspectTitle"><h2>${title}</h2><span>${info}</span></div>
      ${content}
      <footer>${kind === 'pause' ? btn('retreat', '撤退', 'action') : ''}${btn('resume', '继续战斗', 'action red')}</footer>
    </div>`;
    menu.hidden = false;
    find('.inspection [aria-selected="true"], .inspection [data-do="resume"]').focus({ preventScroll: true });
  }
  function pauseMenu() {
    openInspection(
      'pause',
      '战斗暂停',
      `${stageInfo.name} · 第 ${f.wave} / 10 波`,
      `<div class="inspectTabs" role="tablist" aria-label="战斗信息">
        <button role="tab" id="teamTab" data-do="inspect:team" aria-controls="teamView" aria-selected="true">忍者列表</button>
        <button role="tab" id="rulesTab" data-do="inspect:rules" aria-controls="rulesView" aria-selected="false" tabindex="-1">战斗说明</button>
      </div>
      <div class="inspectBody" role="tabpanel" id="teamView" aria-labelledby="teamTab" tabindex="0">
        <ul class="memberList">${f.units.map((u) => memberRow(u.id, u)).join('')}${memberRow(f.pet)}</ul>
      </div>
      <div class="inspectBody" role="tabpanel" id="rulesView" aria-labelledby="rulesTab" tabindex="0" hidden>${battleRules()}</div>`,
    );
  }
  function showTab(key) {
    for (const tab of menu.querySelectorAll('[role="tab"]')) {
      const active = tab.id === key + 'Tab';
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      find('#' + tab.getAttribute('aria-controls')).hidden = !active;
      if (active) tab.focus({ preventScroll: true });
    }
  }
  menu.addEventListener('keydown', (e) => {
    if (
      paused === 'pause' &&
      e.target.matches('[role="tab"]') &&
      ['ArrowLeft', 'ArrowRight'].includes(e.key)
    ) {
      e.preventDefault();
      showTab(e.target.id === 'teamTab' ? 'rules' : 'team');
    }
  });
  function scrollMenu() {
    const progress = {
      fortune: f.misses === 3 ? '下次必出三连' : `连续未中 ${f.misses} / 3`,
      rebound: f.waveAwoke ? '本波已返还' : '本波可返还',
    };
    const body = f.scrolls.length
      ? f.scrolls
          .map(
            (k) => `<div class="scrollEntry"><div class="scrollRow">${scrollRow(k)}</div>
          ${progress[k] ? '<small>' + progress[k] + '</small>' : ''}</div>`,
          )
          .join('')
      : f.options.length
        ? ''
        : `<div class="emptyScrolls">${art(scrollId)}<strong>尚未习得秘卷</strong>击败本波敌人后，可从三卷中选择一卷。</div>`;
    const picks = f.options.length
      ? `<div class="choices"><strong>三选一 · 待选 ${f.cleared - f.scrolls.length} 卷</strong>
      ${f.options.map((k) => btn('learn:' + k, scrollRow(k), 'scrollRow')).join('')}</div>`
      : '';
    openInspection(
      'scrolls',
      '本局秘卷',
      `已习得 ${f.scrolls.length} 卷`,
      `<div class="inspectBody" tabindex="0">${picks}${body}</div>`,
    );
  }
  function stop() {
    cancelAnimationFrame(frame);
    painter.stop();
  }
  function action(key, i, arg) {
    if (key === 'learn' && paused !== 'pause' && chooseScroll(f, arg)) {
      refresh();
      if (paused) scrollMenu();
      sound(3);
      return;
    }
    if (paused) {
      if (key === 'inspect' && paused === 'pause') showTab(arg);
      if (key === 'resume') {
        const trigger = paused === 'pause' ? '.raidPause' : '.bookKey';
        paused = false;
        menu.hidden = true;
        menu.replaceChildren();
        find('.duel').inert = find('.orders').inert = false;
        find(trigger).focus({ preventScroll: true });
      }
      if (key === 'retreat' && paused === 'pause') {
        stop();
        closeModal();
        render();
      }
      return;
    }
    if (key === 'pause') pauseMenu();
    if (key === 'scrolls') scrollMenu();
    if (key === 'auto') {
      auto = !auto;
      find('[data-do=auto]').classList.toggle('engaged', auto);
      set(find('[data-do=auto]'), auto ? '自动中' : '自动转');
    }
    if (key === 'speed') {
      speed = 3 - speed;
      set(find('[data-do=speed]'), speed + '×');
    }

    if (key === 'battleSpin' && startSpin(f)) refreshReels();
  }
  function update(ms) {
    const dt = last ? Math.min(0.09, (ms - last) / 1000) : 0;
    last = ms;
    if (!paused && !document.hidden && ['battle', 'clear'].includes(f.phase)) {
      let seconds = dt * speed;
      while (seconds > 0) {
        const slice = Math.min(1 / 60, seconds);
        stepFight(f, slice, auto, slice / speed);
        seconds -= slice;
      }
      painter.draw(dt * speed);
      refresh();
      if (f.over) {
        stop();
        onEnd(f);
        return;
      }
    }
    frame = requestAnimationFrame(update);
  }
  refresh();
  frame = requestAnimationFrame(update);
  return action;
}
