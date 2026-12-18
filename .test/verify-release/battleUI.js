'use strict';
let initialScroll = 'fire';
const starterText = ['普攻点燃', '普攻引雷', '奥义分身'];
function starterButtons() {
  return starters
    .map((k, i) => btn('starter:' + i, starterText[i], k === initialScroll ? 'picked' : ''))
    .join('');
}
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
function scrollRow(k) {
  const [tag, name, desc] = scrollBook[k];
  return (
    skillIcon(
      { moon: '明镜', star: '蝶毒', crit: '落雷', echo: '破空', flare: '焚天啸' }[k] || schoolIcons[tag],
    ) +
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
    frame,
    rolling = false,
    rolledAt = 0;
  root.innerHTML = `<section class="raid">
 <div class="duel"><canvas aria-label="三忍连携战场"></canvas>
 <div class="raidHead">
   <div class="raidTools">${btn('pause', 'Ⅱ', 'raidPause')}<h2>${stageInfo.name}</h2>
   ${btn('speed', '1×')}${btn('auto', '自动')}</div>
   <div class="waveInfo"><span></span><b></b><small></small></div>
   <div class="foeHp"><i></i></div><div class="poise"><i></i></div>
   <div class="forecast"></div>
 </div>
 <div class="comboCount"><b></b> 连击</div>
 </div>
 <div class="orders">
 <div class="scrollStrip">${btn('pause', '秘卷 <b></b>　›')}<span></span></div>
 <div class="teamKeys">${[...s.team, s.pet]
   .map((id, i) =>
     btn(
       i === 3 ? 'summon' : 'skill:' + i,
       art(id) +
         '<strong>' +
         names[id] +
         '</strong><div class="vital"><i></i></div><div class="energy"><i></i></div><small></small>',
       'castKey' + (i === 3 ? ' spiritKey' : ''),
     ),
   )
   .join('')}</div>
 </div>
 <div class="decision" hidden></div></section>`;
  const wrap = root.firstElementChild,
    find = (q) => wrap.querySelector(q);
  const painter = battlePainter(find('canvas'), f);
  const controls = [...wrap.querySelectorAll('.castKey')].map((el) => ({
    el,
    hp: el.querySelector('.vital i'),
    energy: el.querySelector('.energy i'),
    text: el.querySelector('small'),
  }));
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
      '.scrollStrip b',
      '.scrollStrip span',
    ].map((k) => [k, find(k)]),
  );
  const menu = find('.decision');
  const queue = [];
  find('.raidPause').setAttribute('aria-label', '暂停');
  function toggleQueue(i) {
    const n = queue.indexOf(i);
    if (n < 0) queue.push(i);
    else queue.splice(n, 1);
  }
  function flushQueue() {
    if (f.time < f.lock || !queue.length) return;
    const i = queue[0];
    if (f.units[i]?.hp === 0 || release(f, i)) queue.shift();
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
        ? '破防 · 全队追击'
        : f.freeze > f.time
          ? '冰封'
          : boss
            ? '韧性耗尽触发破防'
            : foes.length + ' 名敌人';
    if (f.awake) alert += '　狂暴';
    if (f.guard > f.time) alert += '　减伤';
    if (f.buff > f.time) alert += '　强攻';
    if (f.weak > f.time) alert += '　蝶毒';
    set(hud['.forecast'], hp ? alert : '');
    hud['.forecast'].classList.toggle('warn', !!windup);
    hud['.comboCount'].hidden = f.combo < 2;
    set(hud['.comboCount b'], f.combo);
    set(hud['.scrollStrip b'], f.scrolls.length);
    set(hud['.scrollStrip span'], auto ? '自动施放奥义与通灵' : '蓄满后点击头像释放奥义或通灵');
    controls.forEach(({ el, hp, energy, text }, i) => {
      const u = f.units[i],
        n = u ? u.energy : f.charge,
        ready = n >= 100,
        dead = u && !u.hp;
      el.classList.toggle('charged', ready && !dead);
      el.classList.toggle('downed', !!dead);
      bar(hp, u ? u.hp / u.max : 1);
      bar(energy, n / 100);
      set(
        text,
        dead
          ? '倒下'
          : queue.includes(i)
            ? '待连携'
            : ready
              ? u
                ? heroes[u.id][2]
                : petInfo(f.pet)[1]
              : (u ? '奥义 ' : '通灵 ') + Math.floor(n) + '%',
      );
    });
  }
  function sheet(title, sub, body) {
    menu.innerHTML = `<div class="raidSheet"><div class="kicker">第 ${f.wave} 波　◆　${stageInfo.name}</div><h2>${title}</h2><p>${sub}</p>${body}</div>`;
    menu.hidden = false;
  }
  function pauseMenu() {
    paused = true;
    sheet(
      '万象忍法帖',
      '战斗暂停 · 本局秘卷与觉醒在离场后重置',
      `<div class="archive"><p>普攻自动蓄力。3 秒内由不同忍者接连释放奥义，可触发追击。连点不同头像可排队，再点取消。击破敌方韧性，全队追击并提高伤害。</p>
     ${f.units.map((u) => '<p>' + names[u.id] + '　' + u.hp + '/' + u.max + '　' + heroes[u.id][2] + ' · ' + heroes[u.id][3] + '<br>每 4 次普攻触发' + techniques[u.id] + '</p>').join('')}
     <p>${names[f.pet]} · ${petInfo(f.pet)[2]}</p>
     <div class="sealSummary">${seals.map(([n], i) => n + ' ×' + f.blessings[i]).join('　')}</div>
     ${f.scrolls.map((k) => '<div class="scrollRow">' + scrollRow(k) + '</div>').join('')}</div>
     <footer>${btn('retreat', '撤退', 'action')}${btn('resume', '继续战斗', 'action red')}</footer>`,
    );
  }
  function wheel(spinning = false) {
    const lit = new Set(f.lines.flatMap((l) => l.path));
    const summary = seals
      .map(([n], i) => {
        const count = f.lines.filter((l) => l.kind === i).length;
        return count ? n + ' ×' + count : '';
      })
      .filter(Boolean)
      .join('　');
    sheet(
      '转盘觉醒',
      '免费转动 · 横竖斜三连生效 · 星可替代任意印',
      `<div class="sealGrid">${f.board
        .map((k, i) =>
          btn(
            'seal:' + i,
            k === 3 ? star : seals[k][0],
            'seal s' +
              k +
              (lit.has(i) ? ' lit' : '') +
              (f.locked.has(i) ? ' fixed' : '') +
              (spinning && !f.locked.has(i) ? ' rolling' : ''),
            !f.rolls,
          ),
        )
        .join('')}</div>
     <div class="sealLegend">${seals.map(([n, desc]) => '<span>' + n + '<small>' + desc + '</small></span>').join('')}</div>
     <div class="sealSummary">${f.lines.length ? summary + (f.lines.length >= 3 ? '　通灵蓄满' : '') : '未连线 · 全员奥义蓄满'}</div>
     <p>${f.rolls ? '点格子锁定或解锁，还能免费重转一次' : '转盘已停，连线加成持续至本局结束'}</p>
     <footer>${f.rolls ? btn('reroll', '免费重转', 'action', f.locked.size === 9) : ''}${btn('take', '收下觉醒', 'action red')}</footer>`,
    );
    if (!spinning || !f.rolls) menu.firstElementChild.style.animation = 'none';
    if (spinning) {
      rolling = true;
      rolledAt = performance.now();
      sound(3);
      menu.querySelectorAll('button').forEach((b) => (b.disabled = true));
    }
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
    if (rolling) return;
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
    if (f.phase === 'wheel') {
      if (key === 'seal' && f.rolls) {
        if (f.locked.has(i)) f.locked.delete(i);
        else f.locked.add(i);
        wheel();
      }
      if (key === 'reroll' && f.rolls) {
        spinSeals(f);
        wheel(true);
      }
      if (key === 'take') {
        takeSeals(f);
        choices();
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
      set(find('[data-do=auto]'), auto ? '自动中' : '自动');
    }
    if (key === 'speed') {
      speed = 3 - speed;
      set(find('[data-do=speed]'), speed + '×');
    }
    if (f.phase === 'battle' && (key === 'skill' || key === 'summon')) {
      const n = key === 'skill' ? i : 3;
      if (f.units[n]?.hp === 0) return toast('下波复起');
      if ((n === 3 ? f.charge : f.units[n].energy) < 100) return toast('尚未蓄满');
      if (queue.length || !release(f, n)) toggleQueue(n);
      refresh();
    }
  }
  function update(ms) {
    const dt = last ? Math.min(0.09, (ms - last) / 1000) : 0;
    last = ms;
    if (rolling && ms - rolledAt > 620) {
      rolling = false;
      wheel();
      sound(1);
    }
    if (!paused && !document.hidden && ['battle', 'clear'].includes(f.phase)) {
      if (!painter.frozen()) {
        let seconds = dt * speed * (f.phase === 'clear' && f.next - f.time > 0.78 ? 0.48 : 1);
        while (seconds > 0) {
          const slice = Math.min(1 / 60, seconds);
          if (f.phase === 'battle') flushQueue();
          stepFight(f, slice, auto && !queue.length);
          seconds -= slice;
        }
      }
      if (f.phase !== 'battle') queue.length = 0;
      painter.draw(dt * speed);
      refresh();
      if (f.phase === 'wheel') wheel(true);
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
