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
    return '<div class="slotFace">' + art(id) + '<b>' + names[id] + '</b></div>';
  }
  root.innerHTML = `<section class="raid">
 <div class="duel"><canvas aria-label="三忍连携战场"></canvas>
 <div class="raidHead">
   <div class="raidTools">${btn('pause', 'Ⅱ', 'raidPause')}<h2>${stageInfo.name}</h2>
   ${btn('speed', '1×')}${btn('auto', '自动转')}</div>
   <div class="waveInfo"><span></span><b></b><small></small></div>
   <div class="foeHp"><i></i></div><div class="poise"><i></i></div>
   <div class="forecast"></div>
 </div>
 <div class="comboCount"><b></b> 连击</div>
 </div>
 <div class="orders">
   <div class="raidTeam">${f.units.map((u) => '<div class="raidAlly">' + art(u.id) + '<div>' + names[u.id] + '<div class="vital"><i></i></div></div></div>').join('')}
   ${btn('pause', '秘卷 <b>0</b> ›', 'bookKey')}</div>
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
 <canvas class="soloStage" aria-hidden="true" hidden></canvas><div class="decision" hidden></div></section>`;
  const wrap = root.firstElementChild,
    find = (q) => wrap.querySelector(q);
  const painter = battlePainter(find('.duel canvas'), f);
  const solo = soloPainter(find('.soloStage'));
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
  // with pauses, speed switches and a draft in the middle of a spin.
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
    const rolling = r && elapsed < reelStops[2] && !f.banner && !f.solo;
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
          face.innerHTML = skillIcon(skill) + art(id) + '<b>' + skill + '</b>';
        }
      });
      if (r.triple) {
        const id = slotId(f, r.icons[0]);
        strip.innerHTML =
          art(id) + '<div><span>' + names[id] + ' · 觉醒</span><strong>' + finisher(id) + '</strong></div>';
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
      if (f.banner) {
        const t = f.banner.elapsed / BANNER_DURATION;
        flip(lane, strip, clamp01((t - 0.13) / 0.32));
        strip.style.setProperty('--shine', (reduced ? 120 : -40 + 175 * clamp01((t - 0.4) / 0.5)) + '%');
      }
    } else if (lastSpin) {
      resetFaces();
      lastSpin = null;
    }
    wrap.classList.toggle('showSolo', !!f.solo);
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
      main = foes[0],
      boss = f.enemies.length === 1;
    const total = waveHealth(f.index, f.wave),
      hp = foes.reduce((n, e) => n + e.hp, 0);
    set(hud['.waveInfo span'], '第 ' + f.wave + ' / 10 波');
    set(hud['.waveInfo b'], f.wave === 10 ? names[stageInfo.boss] : waveName[f.wave - 1]);
    set(hud['.waveInfo small'], fmt(hp) + ' / ' + fmt(total));
    bar(hud['.foeHp i'], hp / total);
    hud['.poise'].hidden = !boss;
    const broken = foes.some((v) => v.broken > f.time);
    if (main) bar(hud['.poise i'], broken ? 0 : 1 - main.poise / main.breakMax);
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
            : foes.length + ' 名敌人';
    if (f.enraged) alert += '　狂暴';
    if (f.guard > f.time) alert += '　减伤';
    if (f.buff > f.time) alert += '　强攻';
    if (f.weak > f.time) alert += '　蝶毒';
    set(hud['.forecast'], hp ? alert : '');
    hud['.forecast'].classList.toggle('warn', !!windup);
    hud['.comboCount'].hidden = f.combo < 2;
    set(hud['.comboCount b'], f.combo);

    set(hud['.bookKey b'], f.scrolls.length);
    refreshReels();
  }
  function sheet(title, sub, body) {
    menu.innerHTML = `<div class="raidSheet"><div class="kicker">第 ${f.wave} 波　◆　${stageInfo.name}</div><h2>${title}</h2><p>${sub}</p>${body}</div>`;
    menu.hidden = false;
  }

  function pauseMenu() {
    paused = true;
    const starRate = reelStarPercent(f);
    sheet(
      '战斗转盘',
      '战斗已暂停 · 秘卷与转盘次数仅本局有效',
      `<div class="archive">
    <p>全队每次普攻击中积攒 12.5 点查克拉。满 100 点存一次转动，次数跨波保留。打开自动转后，有次数就转。</p>
    <p>停转后，头像翻成技能图标，从左到右逐格施放。倒下的忍者也能以分身响应。万能星复制最左边的非星头像，三星按前排结算。</p>
    <p>三连时，三格合为觉醒横幅，对应忍者或通灵兽施放一次觉醒技。演出期间战场和计时暂停，落招后恢复战斗。</p>
    <p>每格万能星 ${starRate}%，其余四种头像各 ${(100 - starRate) / 4}%。</p>
    ${f.scrolls.includes('fortune') ? '<p>转运 ' + f.misses + ' / 3，保底时保留万能星，其余格统一为最左侧头像。</p>' : ''}
    ${f.units.map((u) => '<p>' + names[u.id] + '　' + u.hp + '/' + u.max + '　' + heroes[u.id][2] + ' · ' + heroes[u.id][3] + '<br>觉醒技 · ' + finisher(u.id) + '</p>').join('')}
    <p>${names[f.pet]}　${petInfo(f.pet)[1]} · ${petInfo(f.pet)[2]}<br>觉醒技 · ${finisher(f.pet)}</p>
    <div class="raidStats">转动 ${f.spins} 次　觉醒 ${f.awakenings} 次</div>
    ${f.scrolls.map((k) => '<div class="scrollRow">' + scrollRow(k) + '</div>').join('')}</div>
    <footer>${btn('retreat', '撤退', 'action')}${btn('resume', '继续战斗', 'action red')}</footer>`,
    );
  }
  function choices() {
    sheet(
      f.wave === 6 ? '禁术现世' : '秘卷三选一',
      '选择一卷进入下一波 · 全队回血，倒下的忍者复起',
      '<div class="choices">' +
        f.options.map((k) => btn('learn:' + k, scrollRow(k), 'scrollRow')).join('') +
        '</div>' +
        '<div class="ownedScrolls">已习得　' +
        f.scrolls.map((k) => scrollBook[k][1]).join(' · ') +
        '</div>',
    );
  }
  function stop() {
    cancelAnimationFrame(frame);
    painter.stop();
  }
  function action(key, i, arg) {
    if (f.banner || f.solo) return;
    if (paused) {
      if (key === 'resume') {
        paused = false;
        menu.hidden = true;
      }
      if (key === 'retreat') {
        stop();
        closeModal();
        render();
      }
      return;
    }
    if (f.phase === 'draft') {
      if (key === 'learn' && f.options.includes(arg)) {
        chooseScroll(f, arg);
        menu.hidden = true;
        refresh();
        sound(3);
      }
      return;
    }
    if (key === 'pause') pauseMenu();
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
      if (f.banner || f.solo) {
        stepFight(f, dt);
      } else if (!painter.frozen()) {
        let seconds = dt * speed * (f.phase === 'clear' && f.next - f.time > 0.78 ? 0.48 : 1);
        while (seconds > 0) {
          const slice = Math.min(1 / 60, seconds);
          stepFight(f, slice, auto);
          if (f.banner) break;
          seconds -= slice;
        }
      }
      if (f.banner || f.solo) {
        if (!wrap.classList.contains('showSolo')) refresh();
        if (f.solo) solo(f.solo);
        frame = requestAnimationFrame(update);
        return;
      }
      solo(null);
      painter.draw(dt * speed);
      refresh();
      if (f.phase === 'draft') choices();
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
