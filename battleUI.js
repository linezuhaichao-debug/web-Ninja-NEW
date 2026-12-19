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
  风: '风切',
  禁: '火鼓',
};
const scrollIcons = {
  moon: '明镜',
  star: '蝶毒',
  crit: '落雷',
  echo: '风切',
  flare: '火鼓',
  luck: '狐火',
  starlight: '灵雨',
  trio: '不动阵',
  finale: '烈火斩',
  rebound: '明镜',
  fortune: '火鼓',
};
function scrollRow(k, boss) {
  const [tag, name, desc] = scrollBook[k];
  return (
    skillIcon(scrollIcons[k] || schoolIcons[tag]) +
    '<span><strong>' +
    tag +
    ' · ' +
    name + (bossTraits[boss]?.counters.includes(k) ? ' · 克制' + names[boss] : '') +
    '</strong><small>' +
    desc +
    '</small></span>'
  );
}
// Roster, reel and skill overlays share the same workshop portrait.
function battlePortrait(id) {
  return art(id);
}
// A short statement of the outcome stays beside the action, away from the reels.
/**
 * @param {number} id 忍者或通灵兽编号 @param {boolean} big 是否觉醒
 * @param {number} lane 当前选中的行号
 * @returns {string} 转盘出招提示。普通技能报出实际落点，觉醒报出全体伤害倍率。
 */
function castSummary(id, big, lane) {
  if (id === 1 || id === 10) return big ? '全体 1 倍 · 群疗' : '治疗全队';
  if (big) return '全体 2 倍伤害';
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
function battleUI(f, onEnd) {
  const stageInfo = stages[f.index],
    root = $('#overlay');

  let paused = false,
    auto = false,
    speed = 1,
    last = 0,
    frame;
  // Read the party from back to front on the deck. Combat slots keep their IDs.
  const row=[2,0,1];
  function cell(k) {
    if (k === SLOT_STAR) return '<div class="slotFace joker">' + star + '<b>万能星</b></div>';
    const id = slotId(f, k);
    return '<div class="slotFace">' + battlePortrait(id) + '<b class="srOnly">' + names[id] + '</b></div>';
  }
  function ally(u) {
    const portrait = battlePortrait(u.id);
    return `<div class="raidAlly" style="order:${row.indexOf(u.slot)}"><div class="headCoin">${portrait}</div>
      <span class="srOnly">${names[u.id]}</span><div class="vital"><i></i></div></div>`;
  }
  root.innerHTML = `<section class="raid" data-stage="${f.index}" style="--scene-y:${f.index * 20}%">
 <div class="duel"><canvas aria-label="三忍连携战场"></canvas>
 <div class="raidHead">
   <div class="raidTools">
     ${btn('pause','<b aria-hidden="true"></b>','raidPause')}
     <h2><span>${stageInfo.name}</span></h2>
     <div class="waveBadge">${panels.badge(7,'swords')}<strong></strong></div>
     ${btn('speed','<b>1×</b>')}
     ${btn('auto','<b>自动</b>')}
   </div>
   <div class="waveInfo"><span class="srOnly"></span><div class="waveTarget"><b></b><em></em></div><small></small></div>
   <div class="enemyCoin"></div>
   <div class="foeHp" role="meter" tabindex="0" aria-valuemin="0"><i></i></div><div class="poise"><i></i></div>
   <div class="forecast" role="status"></div>
   <div class="castCue" role="status" hidden><b></b><span></span></div>
 </div>
 <div class="comboCount"><b></b> 连击</div>
 <div class="waveIntro" role="status" aria-atomic="true" hidden>
   <div class="waveStroke">
     <div class="waveHeading"><b></b><strong></strong></div>
     <div class="waveLearned"></div>
   </div>
 </div>
 </div>
 <div class="orders">
   <div class="raidTeam">${f.units.map(ally).join('')}</div>
   ${btn('scrolls',workshop.swirl+'<span class="srOnly">秘卷 <b>0</b></span>', 'bookKey')}
   <div class="manaRow"><span class="srOnly">查克拉</span><div class="manaGauge"><i></i></div><b class="srOnly"></b></div>
   <div class="reelBox" aria-label="战斗转盘">
     <div class="slotLane">${row.map((k) => '<div class="slotWindow"><div class="reelTape">' + cell(k) + '</div><div class="skillFace" hidden></div></div>').join('')}
       <div class="awakeStrip" hidden></div>
     </div>
   </div>
   <div class="slotMessage"></div>
   ${btn('battleSpin', '<strong>转动</strong><span>'+panels.badge(10,'fare')+'<b></b></span>', 'spinKey')}
 </div>
 <div class="decision" hidden></div></section>`;
  const wrap = root.firstElementChild,
    find = (q) => wrap.querySelector(q);
  find('.slotMessage').setAttribute('role', 'status');
  find('.forecast').setAttribute('role', 'status');
  const painter = battlePainter(find('.duel canvas'), f);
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
    bank = button.querySelector('span b');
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
      '.waveInfo em',
      '.waveInfo small',
      '.foeHp',
      '.foeHp i',
      '.poise',
      '.poise i',
      '.forecast',
      '.comboCount',
      '.comboCount b',
      '.bookKey b',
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
    lane.style.transform = '';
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
    wrap.classList.toggle('lotus', ninjaPlaying(f));
    wrap.classList.toggle('jackpot', !!(r?.index && r.triple));
    wrap.classList.toggle('hasSpin', !!f.chances && !f.outro);
    button.disabled = !!r || !f.chances || f.phase !== 'battle';
    if (f.chances > ready && !r && !f.outro) sound(3);
    ready = f.chances;
    const full = !f.outro && f.activeTime < f.fullUntil;
    wrap.classList.toggle('fullChakra', full);
    bar(mana, full ? 1 : f.chakra / CHAKRA_MAX);
    set(
      counter,
      full ? '100 / 100' : (Number.isInteger(f.chakra) ? f.chakra : f.chakra.toFixed(1)) + ' / 100',
    );
    set(bank, '×' + f.chances);
    const state = rolling ? '转动中' : !r ? '转 动' : r.triple ? '觉醒中' : r.index ? '施放中' : '结印中';
    set(title, f.transition ? '待 战' : state);
    title.classList.toggle('srOnly', !f.transition && !r);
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
    // 下路火阵横贯敌方半场，顺序合并到顶部技能提示，空出落掌和火阵的空间。
    message.hidden = !!r?.index && !r.triple && slotId(f, r.icons[r.slot]) === 0 && !f.transition && !f.outro;
    message.classList.toggle('srOnly', !r && !full && !f.outro && !f.scrolls.includes('fortune'));
    set(message, f.outro ? `最高 ${f.record} 连击　累计伤害 ${fmt(f.total)}` : msg);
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
  function refreshIntro() {
    if (!f.transition) {
      if (!intro.hidden) {
        intro.hidden = true;
        wrap.classList.remove('betweenWaves');
      }
      return;
    }
    const { wave, elapsed } = f.transition;
    if (intro.hidden) {
      const boss = wave === FINAL_WAVE;
      wrap.classList.add('betweenWaves');
      intro.classList.toggle('bossIntro', boss);
      set(find('.waveHeading b'), `第 ${wave} 波`);
      set(find('.waveHeading strong'), (boss ? '首领 · ' : '') + waveName(f.index, wave));
      set(find('.waveLearned'), '习得「' + scrollBook[f.scrolls.at(-1)][1] + '」');
      intro.hidden = false;
    }
    if (reduced) return;
    // Draw the ink stroke left-to-right. Sample the same clock as the
    // spawn gate so pausing or hiding the page also holds the ink.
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
    set(hud['.waveInfo b'], name);
    set(hud['.waveInfo em'], solo ? '' : health);
    set(hud['.waveInfo small'], solo ? health : '守关 ' + progress + '%');
    const meter = hud['.foeHp'];
    if (meter.dataset.wave !== String(wave)) {
      set(hud['.waveBadge strong'],wave + '/' + FINAL_WAVE);
      hud['.enemyCoin'].innerHTML = solo ? battlePortrait(stageInfo.boss) : panels.badge(7);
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
      cue.classList.toggle('highRain', id === 0 && !r.triple && r.lane === 0);
      // 雪岭石狛的眼睛位于招名高度，敌情仍放在下一行。其他兽的主景需要留出右侧中段。
      cue.classList.toggle('pairedCue', r.icons[r.slot] === 3 && r.triple && id !== 9);
      set(cue.firstElementChild, r.triple ? finisher(id) : slotSkill(id));
      const order = id === 0 && !r.triple ? ' · ' + moveOrder(r) : '';
      set(cue.lastElementChild, castSummary(id, r.triple, r.lane) + order);
      cue.style.setProperty('--move', castColors[id]);
    }
    const opening = bossOpening(boss, f.time);
    let alert;
    if (windup?.boss && windup.action.all) alert = '全体 · ' + bossTraits[boss.id].move;
    else if (windup) alert = windup.action.all ? '全体重击' : laneNames[windup.action.target.lane] + '遇袭';
    else if (broken) alert = '破防 · 伤害提升';
    else if (foes.some((e) => e.frozenUntil > f.time)) alert = '冰封';
    else if (opening) alert = opening.cue;
    else if (boss) alert = '韧性耗尽触发破防';
    else alert = foes.length + ' 名敌人' + (f.incoming.length ? ' · 援军 ' + f.incoming.length + ' 名' : '');
    if (f.enraged) alert += '　狂暴';
    if (f.guard > f.time) alert += '　减伤';
    if (f.buff > f.time) alert += '　强攻';
    if (foes.some((e) => e.weakUntil > f.time)) alert += '　蝶毒';
    set(hud['.forecast'], hp && f.phase === 'battle' ? alert : '');
    hud['.forecast'].classList.toggle('heavy', !!windup?.boss && !!windup.action.all && !!hp && f.phase==='battle');
    hud['.forecast'].classList.toggle('extended', alert.length>6);
    hud['.forecast'].classList.toggle('warn', !!windup && f.phase === 'battle');
    hud['.comboCount'].hidden = f.combo < 2;
    set(hud['.comboCount b'], f.combo);
    hud['.comboCount'].classList.toggle('dozen', f.combo===12);

    set(hud['.bookKey b'], f.scrolls.length);
    refreshReels();
  }

  function memberRow(id, u) {
    const position = u ? laneNames[u.lane] : '通灵兽';
    const level = u ? `Lv.${s.roster[id].lv} · ${s.roster[id].star} 星` : `${s.pets[id].rank} 阶`;
    const stat = u ? `攻击 <b>${fmt(u.atk)}</b>` : `威力 <b>${fmt(f.value)}</b>`;
    const skill = u ? heroes[id][3] : petInfo(id)[2];
    const damage = id === 1 ? '全体 1 倍攻击伤害' : id === 10 ? '全体 1 倍威力伤害' : '全体承受技能的 2 倍伤害';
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
      <div class="moveInfo ultimate"><span>觉醒</span><b>${finisher(id)}</b><div>${damage}${extra[id] || ''}</div></div>
    </li>`;
  }
  function battleRules() {
    const starRate = reelStarPercent(f);
    const rules = [
      [
        '普攻蓄力',
        `命中 +${BASIC_GAIN + (f.scrolls.includes('focus') ? 4 : 0)} 查克拉，满 ${CHAKRA_MAX} 点转一次。`,
      ],
      ['选敌顺序', '双方优先攻击同路对手。该路无人时选对手最多的一路，人数相同选最近的目标。'],
      ['攻击范围', '普攻打单体，攻击技能打一行。通灵兽选敌人最多的一行。雪樱和蛙仙治疗全队。'],
      ['自动转动', '开启后有次数就转，次数可跨波保留。'],
      ['连续迎敌', '前 4 波为普通敌人，第 5 波首领单独登场。击倒小怪后，援军陆续进场。击退一波自动回血。'],
      ['本波血量', '红条显示本波剩余生命，含尚未进场的敌人。守关百分比表示本波已打掉的血量。'],
      ['秘卷三选一', `前 ${FINAL_WAVE - 1} 波结束后各选一卷。第 ${FORBIDDEN_WAVE} 波结束后可选禁术。`],
      ['技能顺序', '从左到右出招，重复连放，倒下由分身代打。'],
      ['万能星', '复制最左边的头像，三颗星由中路忍者觉醒。'],
      ['三连觉醒', '三个相同头像触发全体攻击，伤害为技能的 2 倍。雪樱和蛙仙治疗全队，并对全体敌人造成自身攻击或威力的 1 倍伤害。'],
      [names[stageInfo.boss] + ' · ' + bossTraits[stageInfo.boss].move, bossTraits[stageInfo.boss].hint],
      ['每格概率', `万能星 ${starRate}%，四种头像各 ${(100 - starRate) / 4}%。`],
    ];
    return `<ol class="ruleList">${rules
      .map(([name, text], i) => `<li><span>${String(i + 1).padStart(2, '0')}</span><div><b>${name}</b><div>${text}</div></div></li>`)
      .join('')}</ol>
      <div class="raidStats">本局转动 ${f.spins} 次　觉醒 ${f.awakenings} 次</div>`;
  }
  function showDraft() {
    const wave = f.scrolls.length + 1;
    find('.duel').inert = find('.orders').inert = true;
    menu.innerHTML = `<div class="raidSheet" role="dialog" aria-modal="true" aria-labelledby="draftTitle" aria-describedby="draftHint" tabindex="-1">
      <div class="kicker">第 ${wave} 波　◆　${stageInfo.name}</div>
      <h2 id="draftTitle">${wave === FORBIDDEN_WAVE ? '禁术现世' : '秘卷三选一'}</h2>
      <p id="draftHint">战斗已暂停，选好秘卷后迎接下一波</p>
      <div class="choices">${f.options.map((k) => btn('learn:' + k, scrollRow(k, stageInfo.boss), 'scrollRow')).join('')}</div>
      <div class="ownedScrolls">已习得　${f.scrolls.map((k) => scrollBook[k][1]).join(' · ') || '暂无'}</div>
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
      `${stageInfo.name} · 第 ${f.transition?.wave ?? f.wave} / ${FINAL_WAVE} 波`,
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
      : `<div class="emptyScrolls">${art(scrollId)}<strong>尚未习得秘卷</strong>击败本波敌人后，可从三卷中选择一卷。</div>`;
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
      if (key === 'learn' && chooseScroll(f, arg)) {
        sound(3);
        refresh();
        closeSheet('.raidPause');
      }
      return;
    }
    if (paused) {
      if (key === 'inspect' && paused === 'pause') showTab(arg);
      if (key === 'resume') closeSheet(paused === 'pause' ? '.raidPause' : '.bookKey');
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
