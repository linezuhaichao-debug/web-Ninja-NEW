'use strict';
/** @param {number} id 图鉴编号。@returns {string} 手册战斗头像，未收录或已换角色的通灵兽取游戏图集。 */
function battlePortrait(id) {
  if (id === nightBoss) return '<span class="nightRaider uiFace"></span>';
  // 手册 07、10、11 是旧版虎、龙、鹰，不能按同一格号套在现有通灵兽上。
  if (id === 7 || id === 10 || id === 11) return itemImage(id);
  return piece('face.' + String(id).padStart(2, '0'), 'uiFace');
}
/**
 * @param {number} id 忍者或通灵兽编号 @param {boolean} big 是否觉醒
 * @param {number} lane 当前选中的行号
 * @returns {string} 转盘出招提示。普通技能报出实际落点，觉醒报出全体伤害倍率。
 */
function castSummary(id, big, lane) {
  const healer = id === 1 || id === 10;
  if (big) return '全体 ' + Math.round(100 * skillFactor(id, true)) + (healer ? '% · 群疗' : '% 伤害');
  if (healer) return '治疗全队';
  const row = laneNames[lane] || '一行';
  switch (id) {
    case 2: return row + ' · 全队减伤';
    case 3: return row + '易伤 4 秒';
    case 4: return row + ' · 残血增伤';
    case 5: return row + ' · 全队增攻';
    case 9: return row + '冰封 3 秒';
    case 11: return row + ' · 查克拉 +35';
    default: return '攻击' + row + '敌人';
  }
}
// 按阵位从后到前显示，转盘和暂停图解共用同一顺序。
const battleOrder = [2, 0, 1];

/**
 * 主提示与同时生效的状态分行，避免减伤、强攻等状态把来袭或破防文字挤小。
 * @param {HTMLElement} el 战斗提示条。
 * @param {string} title 主提示，空串时用当前状态作标题。
 * @param {string[]} effects 同时生效的状态，按显示顺序排列。
 * @returns {void}
 */
function showForecast(el, title, effects) {
  const main = title || effects.slice(0, 2).join(' · ');
  const extra = (title ? effects : effects.slice(2)).join('　');
  if (el.dataset.main === main && el.dataset.extra === extra) return;
  el.dataset.main = main;
  el.dataset.extra = extra;
  el.replaceChildren();
  if (!main) return;
  const heading = document.createElement('b');
  const [key, detail] = main.split(' · ');
  if (detail) {
    const accent = document.createElement('em');
    accent.textContent = key;
    heading.append(accent, ' · ' + detail);
  } else heading.textContent = key;
  el.append(heading);
  if (extra) {
    const line = document.createElement('small');
    line.textContent = extra;
    el.append(line);
  }
}

/**
 * @param {object} f 已建立的本局状态。@param {Function} onEnd 结算回调。
 * @returns {Function} 当前战斗的操作分发函数。
 */
function battleUI(f, onEnd) {
  const stageInfo = stages[f.index],
    root = $('#overlay');

  let paused = false,
    auto = false,
    speed = 1,
    last = 0,
    frame;
  const row = battleOrder;
  /** @param {number} k 转盘格号。@param {boolean} awake 是否亮出觉醒面。@returns {string} 一格滚带。 */
  function cell(k, awake = false) {
    if (k === SLOT_STAR) return '<div class="slotFace joker">' + piece('symbol.star') + '<b class="srOnly">万能星</b></div>';
    const id = slotId(f, k);
    const face = awake && id === 0 ? piece('battle.fightingface', 'uiFace') : battlePortrait(id);
    return '<div class="slotFace">' + face + '<b class="srOnly">' + names[id] + '</b></div>';
  }
  root.innerHTML = `<section class="raid" data-stage="${f.index}" style="--scene-y:${f.index * 20}%">
 <div class="duel"><canvas aria-label="三忍连携战场"></canvas>
 <div class="raidHead">
   <div class="raidTools">
     ${btn('pause','<b aria-hidden="true"></b>','raidPause')}
     <h2 class="srOnly">${stageInfo.name}</h2>
     ${btn('speed','<b>1×</b>')}
     ${btn('auto','<b>自动</b>')}
   </div>
   <div class="waveInfo">
     <span class="srOnly"></span><div class="waveTarget"><b></b><em></em></div><small></small>
     <div class="waveBadge" aria-hidden="true">${piece('road.swords')}<strong></strong></div>
   </div>
   <div class="enemyCoin"></div>
   <div class="foeHp" role="meter" tabindex="0" aria-valuemin="0"><i></i></div><div class="poise"><i></i></div>
   <div class="forecast" role="status"></div>
   <div class="castCue" role="status" hidden><b></b><span></span></div>
 </div>
 <div class="comboCount"><b></b>${piece('battle.combo')}<span class="srOnly">连击</span></div>
 <div class="awakeStrip" hidden></div>
 <div class="waveIntro" role="status" aria-atomic="true" hidden>
   <div class="waveStroke">
     <div class="waveHeading srOnly"><b></b><strong></strong></div>
     <div class="waveLearned srOnly"></div>
   </div>
 </div>
 </div>
 <div class="orders">
   <div class="tomeRail" role="group" aria-label="本局秘卷与禁术"></div>
   ${chakraRail()}
   <div class="reelBox" aria-label="战斗转盘">
     <div class="slotLane">${row.map((k) => `<div class="slotWindow">
       <div class="reelMask"><div class="reelTape">${cell(k)}</div></div>
       <div class="skillFace" hidden></div></div>`).join('')}
       <div class="awakeStrip" hidden></div>
     </div>
   </div>
   <div class="slotMessage srOnly" role="status"></div>
   ${btn('battleSpin', '<strong>转动</strong><span><b></b></span>', 'spinKey')}
 </div>
 <div class="decision" hidden></div></section>`;
  const wrap = root.firstElementChild,
    find = (q) => wrap.querySelector(q);
  const painter = battlePainter(find('.duel canvas'), f);
  const windows = [...wrap.querySelectorAll('.slotWindow')].map((el) => ({
    el,
    tape: el.querySelector('.reelTape'),
    face: el.lastElementChild,
  }));
  const strip = find('.awakeStrip');
  const button = find('.spinKey'),
    title = button.firstElementChild,
    bank = button.querySelector('span b');
  const mana = find('.manaFill'),
    tomes = find('.orders .tomeRail'),
    counter = find('.manaRow > b'),
    message = find('.slotMessage');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let lastSpin = null,
    shownTomes = null,
    tomeTrigger,
    ready = 0;
  const hud = Object.fromEntries(
    [
      '.waveInfo span',
      '.waveInfo b',
      '.waveInfo em',
      '.waveInfo small',
      '.foeHp',
      '.foeHp i',
      '.poise',
      '.poise i',
      '.forecast',
      '.comboCount',
      '.comboCount b',
      '.waveBadge strong',
      '.enemyCoin',
    ].map((k) => [k, find(k)]),
  );
  const intro = find('.waveIntro'),
    menu = find('.decision'),
    cue = find('.castCue');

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
    strip.style.transform = '';
    strip.hidden = true;
    for (const [i, { el, face, tape }] of windows.entries()) {
      if (tape.children.length > 1) {
        tape.innerHTML = cell(f.result?.raw[i] ?? row[i]);
        tape.style.transform = '';
      }
      el.style.transform = '';
      el.classList.remove('litReel', 'spent');
      face.hidden = true;
    }
  }
  /** @returns {void} 同步滚带、翻牌、当前指针和能量，不推进战斗计时。 */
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
        tape.innerHTML = cell(f.result?.raw[i] ?? row[i]) + run.join('') + cell(r.raw[i]);
        el.classList.remove('stopped');
        if (!r.triple) {
          const id = slotId(f, r.icons[i]),
            skill = slotSkill(id);
          face.innerHTML = skillIcon(id) + '<b class="srOnly">' + names[id] + ' · ' + skill + '</b>';
        }
      });
      if (r.triple) {
        const id = slotId(f, r.icons[0]);
        strip.innerHTML =
          (id === 0 ? piece('art.strip') : battlePortrait(id)) +
          '<div><span>觉醒 · </span><strong>' +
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
          tape.innerHTML = cell(r.raw[i], r.triple);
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
        // 觉醒过场在战场上展开。三格仍保留实际摇出的结果。
        if (f.awake) strip.hidden = true;
        else flip(strip, strip, clamp01((t - 0.13) / 0.32));
      }
    } else if (lastSpin) {
      resetFaces();
      lastSpin = null;
    }
    wrap.classList.toggle('casting', !!f.awake);
    wrap.classList.toggle('jackpot', !!(r?.index && r.triple));
    wrap.classList.toggle('hasSpin', !!f.chances && !f.outro);
    button.disabled = !!r || !f.chances || f.phase !== 'battle';
    if (f.chances > ready && !r && !f.outro) sound(3);
    ready = f.chances;
    const full = !f.outro && f.activeTime < f.fullUntil;
    wrap.classList.toggle('fullChakra', full);
    setChakra(mana, full ? 1 : f.chakra / CHAKRA_MAX);
    set(
      counter,
      full ? '100 / 100' : (Number.isInteger(f.chakra) ? f.chakra : f.chakra.toFixed(1)) + ' / 100',
    );
    set(bank, '×' + f.chances);
    const state = rolling ? '转动中' : !r ? '转动' : r.triple ? '觉醒中' : r.index ? '施放中' : '结印中';
    set(title, f.transition ? '待 战' : state);
    title.classList.toggle('srOnly', !f.transition && state === '转动');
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
        msg = names[slotId(f, r.icons[r.slot])] + '  ·  ' + moveOrder(r);
      } else if (r.starGain) msg = '追星 · 查克拉 +' + r.starGain;
      else
        msg = r.raw.includes(SLOT_STAR)
          ? '万能星化为' + names[slotId(f, r.icons[r.raw.indexOf(SLOT_STAR)])]
          : '结印完成';
    }
    if (f.transition) msg = '敌人进场后自动继续';
    // 金色指针标记出招顺序，完整提示留给读屏。
    set(message, f.outro ? `最高 ${f.record} 连击　累计伤害 ${fmt(f.total)}` : msg);
  }
  /**
   * @param {HTMLElement} el 生命或韧性条的内芯。
   * @param {number} n 剩余比例，按轨道内部宽度计算，不缩放圆角和外框。
   * @returns {void}
   */
  function bar(el, n) {
    el.style.width = clamp01(n) * 100 + '%';
  }
  function set(el, v) {
    if (el.textContent !== String(v)) el.textContent = v;
  }
  /** @returns {void} 按战场时钟显示波次，暂停或切到后台时停在原帧。 */
  function refreshIntro() {
    // 第一波没有换波等待，沿用战场时钟展示书法字，不冻结普攻或转盘。
    const arriving = f.wave === 1 && f.phase === 'battle' && !f.spins && f.sceneTime < WAVE_INTRO_DURATION;
    if (!arriving && !f.transition) {
      if (!intro.hidden) {
        intro.hidden = true;
        wrap.classList.remove('betweenWaves');
      }
      return;
    }
    const wave = f.transition?.wave ?? 1, elapsed = f.transition?.elapsed ?? f.sceneTime;
    if (intro.hidden) {
      const boss = wave === FINAL_WAVE;
      wrap.classList.toggle('betweenWaves', !!f.transition);
      set(find('.waveHeading b'), `第 ${wave} 波`);
      set(find('.waveHeading strong'), (boss ? '首领 · ' : '') + waveName(f.index, wave));
      find('.waveStroke').querySelector('img')?.remove();
      find('.waveStroke').insertAdjacentHTML('afterbegin', piece(boss ? 'battle.boss' : 'battle.wave' + wave));
      const learned = f.transition && f.scrolls.at(-1);
      set(find('.waveLearned'), learned ? '习得「' + scrollBook[learned][1] + '」' : '');
      intro.hidden = false;
    }
    if (reduced) return;
    const t = elapsed / WAVE_INTRO_DURATION;
    const reveal = easePhase(t, 0, 0.18);
    const leave = easePhase(t, 0.82, 1);
    intro.style.clipPath = `inset(0 ${(1 - reveal) * 100}% 0 ${leave * 100}%)`;
    intro.firstElementChild.style.transform = `translateX(${(reveal + leave - 1) * 18}px)`;
  }
  /**
   * @param {object} r 已进入施法阶段的转盘
   * @returns {string} 当前招式在三格中的顺序及叠加的秘卷提示。
   */
  function moveOrder(r) {
    return '第 ' + r.index + ' / 3 招' + (r.trio ? ' · 三才' : '') +
      (r.finale && r.slot === 2 ? ' · 压轴' : '');
  }
  function refresh() {
    if (f.outro && !wrap.inert) wrap.inert = true;
    refreshIntro();
    const { wave, name, solo, boss, hp, max, progress } = waveStatus(f);
    const foes = living(f.enemies);
    const health = fmt(hp) + ' / ' + fmt(max);
    set(hud['.waveInfo span'], `第 ${wave} / ${FINAL_WAVE} 波`);
    // 用战斗时钟向上取整到十分之一秒，觉醒时停期间不消耗破防时间。
    const state = !boss?.hp ? '' : hasBossArmor(boss, f.time)
      ? '霸体'
      : '破防 ' + (Math.ceil((boss.broken - f.time) * 10) / 10).toFixed(1) + '秒';
    set(hud['.waveInfo b'], state ? name + ' · ' + state : name);
    set(hud['.waveInfo em'], solo ? '' : health);
    set(hud['.waveInfo small'], solo ? health : '守关 ' + progress + '%');
    const meter = hud['.foeHp'];
    set(hud['.waveBadge strong'], (f.transition?.wave ?? wave) + '/' + FINAL_WAVE);
    if (meter.dataset.wave !== String(wave)) {
      hud['.enemyCoin'].innerHTML = solo ? battlePortrait(stageInfo.boss) : piece('road.mask', 'uiFace');
      meter.dataset.wave = wave;
      meter.setAttribute('aria-label', name + (solo ? '生命' : '本波总生命'));
      meter.setAttribute('aria-valuemax', max);
    }
    if (meter.getAttribute('aria-valuenow') !== String(hp)) meter.setAttribute('aria-valuenow', hp);
    bar(hud['.foeHp i'], hp / max);
    hud['.poise'].hidden = !solo;
    const broken = foes.some((v) => v.broken > f.time);
    if (solo) bar(hud['.poise i'], !boss?.hp || boss.broken > f.time ? 0 : 1 - boss.poise / boss.breakMax);
    const windup =
      foes.find((e) => e.action?.all && !e.action.done) || foes.find((e) => e.action && !e.action.done);
    const r = f.spin;
    cue.hidden = !!f.transition || !r?.index || !!f.banner;
    if (!cue.hidden) {
      const id = slotId(f, r.icons[r.slot]);
      set(cue.firstElementChild, r.triple ? finisher(id) : slotSkill(id));
      set(cue.lastElementChild, castSummary(id, r.triple, r.lane));
      cue.style.setProperty('--move', castColors[id]);
    }
    const opening = bossOpening(boss, f.time);
    let alert;
    if (windup?.boss && windup.action.all) alert = '全体 · ' + bossTraits[boss.id].move;
    else if (windup) alert = windup.action.all ? '全体重击' : laneNames[windup.action.target.lane] + '遇袭';
    else if (broken) alert = '破防 · 增伤 ' + breakBonus(f) + '%';
    else if (foes.some((e) => e.frozenUntil > f.time)) alert = '冰封';
    else if (opening) alert = opening.cue;
    else alert = '';
    const effects = [];
    if (f.enraged) effects.push('狂暴');
    if (f.guard > f.time) effects.push('减伤');
    if (f.buff > f.time) effects.push('强攻');
    if (foes.some((e) => e.weakUntil > f.time)) effects.push('蝶毒');
    const visible = hp && f.phase === 'battle';
    showForecast(hud['.forecast'], visible ? alert : '', visible ? effects : []);
    hud['.forecast'].classList.toggle('heavy', !!windup?.boss && !!windup.action.all && !!hp && f.phase === 'battle');
    hud['.forecast'].classList.toggle('warn', !!windup && f.phase === 'battle');
    hud['.comboCount'].hidden = f.combo < 2;
    const digits = hud['.comboCount b'];
    if (f.combo >= 2 && digits.dataset.count !== String(f.combo)) {
      digits.dataset.count = f.combo;
      digits.innerHTML = Array.from(String(f.combo), n => piece('battle.digit' + n)).join('') +
        '<span class="srOnly">' + f.combo + '</span>';
    }

    // 仅在习得内容变化时替换节点，避免每帧重建图标、丢失键盘焦点。
    if (shownTomes?.length !== f.scrolls.length || f.scrolls.some((key, i) => key !== shownTomes[i])) {
      shownTomes = f.scrolls.slice();
      tomes.innerHTML = tomeButtons(f.scrolls);
    }
    refreshReels();
  }

  /** @returns {void} 在两波之间选择秘卷，返回此页时保留同一组三个选项。 */
  function showDraft() {
    paused = false;
    const forbidden = f.scrolls.length + 1 === FORBIDDEN_WAVE;
    const learned = f.scrolls.map(k => scrollBook[k][1]).join(' · ') || '暂无';
    find('.duel').inert = find('.orders').inert = true;
    menu.innerHTML = `<div class="raidSheet draft${forbidden ? ' forbidden' : ''}" role="dialog" aria-modal="true"
      aria-labelledby="draftTitle" aria-describedby="draftHint" tabindex="-1">
      <h2 id="draftTitle">${forbidden ? '禁术现世' : '秘卷三选一'}</h2>
      <p id="draftHint" class="srOnly">战斗已暂停，选好秘卷后迎接下一波</p>
      <div class="choices">${f.options.map(k => btn('learn:' + k, scrollRow(k, stageInfo.boss), 'scrollRow')).join('')}</div>
      ${btn('scrolls', '已习得　' + learned, 'ownedScrolls' + (learned.length > 12 ? ' compact' : ''))}
    </div>`;
    menu.hidden = false;
    menu.firstElementChild.focus({ preventScroll: true });
  }
  function closeSheet(trigger) {
    paused = false;
    menu.hidden = true;
    menu.replaceChildren();
    find('.duel').inert = find('.orders').inert = false;
    last = 0;
    find(trigger).focus({ preventScroll: true });
  }
  function openInspection(kind, title, info, content) {
    paused = kind;
    find('.duel').inert = find('.orders').inert = true;
    menu.innerHTML = `<div class="raidSheet inspection ${kind}${kind === 'scrolls' && !f.scrolls.length ? ' emptyBook' : ''}" role="dialog" aria-modal="true" aria-label="${title}">
      <div class="inspectTitle"><h2>${title}</h2><span>${info}</span></div>
      ${content}
      <footer>${kind === 'pause' ? btn('retreat', '撤退') : ''}${btn('resume', f.phase === 'draft' ? '返回选卷' : '继续战斗')}</footer>
    </div>`;
    menu.hidden = false;
    find('.inspection [aria-selected="true"], .inspection [data-do="resume"]').focus({ preventScroll: true });
  }
  function pauseMenu() {
    openInspection(
      'pause',
      '战斗暂停',
      `${stageInfo.name} · 第${f.transition?.wave ?? f.wave}/${FINAL_WAVE}波`,
      `<div class="inspectTabs" role="tablist" aria-label="战斗信息">
        <button role="tab" id="teamTab" data-do="inspect:team" aria-controls="teamView" aria-selected="true">忍者列表</button>
        <button role="tab" id="rulesTab" data-do="inspect:rules" aria-controls="rulesView" aria-selected="false" tabindex="-1">战斗说明</button>
      </div>
      <div class="inspectBody" role="tabpanel" id="teamView" aria-labelledby="teamTab" tabindex="0">
        <ul class="memberList">${f.units.map((u) => memberRow(f, u.id, u)).join('')}${memberRow(f, f.pet)}</ul>
      </div>
      <div class="inspectBody" role="tabpanel" id="rulesView" aria-labelledby="rulesTab" tabindex="0" hidden>${battleRules(f)}</div>`,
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
    if (paused === 'tome' && e.key === 'Escape') {
      e.preventDefault();
      action('resume');
    }
    if (
      paused === 'pause' &&
      e.target.matches('[role="tab"]') &&
      ['ArrowLeft', 'ArrowRight'].includes(e.key)
    ) {
      e.preventDefault();
      showTab(e.target.id === 'teamTab' ? 'rules' : 'team');
    }
  });
  menu.addEventListener('click', e => {
    if (e.target === menu && paused === 'tome') action('resume');
  });
  /** @param {number} index 底板印章序号。@returns {void} 暂停期间切换说明，退出回到原触发点。 */
  function inspectTome(index) {
    if (!Number.isInteger(index) || !tomeWaves[index]) return;
    if (!paused) {
      tomeTrigger = `.orders [data-do="tome:${index}"]`;
      paused = 'tome';
      find('.duel').inert = find('.orders').inert = true;
    }
    menu.innerHTML = tomeDetail(f, index);
    menu.hidden = false;
    menu.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
  }
  /** @returns {void} 打开已习得秘卷，关闭时按当前阶段恢复战斗或回到选卷。 */
  function scrollMenu() {
    const body = f.scrolls.length
      ? f.scrolls.map(k => `<div class="scrollEntry scrollRow">${scrollRow(k, undefined, tomeProgress(f, k))}</div>`).join('')
      : `<div class="emptyScrolls">${piece('recap.foxBook')}<strong>尚未习得秘卷</strong>
          <span>${f.phase === 'draft' ? '从三卷中任选一卷' : '击败本波敌人后可选一卷'}</span></div>`;
    openInspection(
      'scrolls',
      '本局秘卷',
      `已习得 ${f.scrolls.length} 卷`,
      `<div class="inspectBody" tabindex="0">${body}</div>`,
    );
  }
  function stop() {
    cancelAnimationFrame(frame);
    painter.stop();
  }
  function action(key, i, arg) {
    if (f.outro) return;
    if (f.phase === 'draft') {
      if (key === 'scrolls' && !paused) scrollMenu();
      if (key === 'resume' && paused === 'scrolls') showDraft();
      if (!paused && key === 'learn' && chooseScroll(f, arg)) {
        sound(3);
        refresh();
        closeSheet('.raidPause');
      }
      return;
    }
    if (key === 'tome' && (!paused || paused === 'tome')) return inspectTome(i);
    if (paused) {
      if (key === 'inspect' && paused === 'pause') showTab(arg);
      if (key === 'resume') closeSheet(paused === 'tome' ? tomeTrigger : '.raidPause');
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
      find('[data-do=auto]').setAttribute('aria-pressed',String(auto));
      set(find('[data-do=auto] b'), auto ? '自动中' : '自动');
    }
    if (key === 'speed') {
      speed = 3 - speed;
      set(find('[data-do=speed] b'), speed + '×');
    }

    if (key === 'battleSpin' && startSpin(f)) refreshReels();
  }
  function update(ms) {
    const dt = last ? Math.min(0.09, (ms - last) / 1000) : 0;
    last = ms;
    if (!paused && !document.hidden && ['battle', 'fall', 'transition', 'clear'].includes(f.phase)) {
      const before = f.sceneTime;
      let seconds = dt * speed;
      while (seconds > 0) {
        const slice = Math.min(1 / 60, seconds);
        stepFight(f, slice, auto, slice / speed);
        seconds -= slice;
        if (f.phase === 'draft' || f.over) break;
      }
      painter.draw(f.outro ? dt : f.sceneTime - before);
      refresh();
      if (f.phase === 'draft') showDraft();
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
