'use strict';

// 底板按习得顺序排列。前三格为秘卷，最后一格为首领战前的禁术。
const tomeWaves = Array.from({ length: FINAL_WAVE - 1 }, (_, i) => i + 1);

/**
 * @param {string[]} slots 本局已习得的秘卷和禁术，未解锁的位置仍可点击。
 * @param {number} [selected] 详情内已选中的位置。战斗时不显示选择指针。
 * @returns {string} 四枚可分别点击的印章；空位可以查看习得条件。
 */
function tomeButtons(slots, selected) {
  return tomeWaves.map((wave, i) => {
    const key = slots[i];
    const forbidden = wave === FORBIDDEN_WAVE;
    const type = forbidden ? '禁术' : '秘卷';
    const label = key ? type + ' ' + scrollBook[key][1] : '未习得' + type + '，第' + wave + '波后可选';
    const icon = key ? tomeIcon(key) : forbidden ? '' : piece('skill.scroll');
    const state = selected == null ? 'aria-haspopup="dialog"' : `aria-pressed="${selected === i}"`;
    return `<button data-do="tome:${i}" class="tomeKey${forbidden ? ' rareTome' : ''}${key ? '' : ' vacant'}"
      aria-label="${label}" ${state}><span class="tomeSeal" aria-hidden="true">${icon}</span></button>`;
  }).join('');
}

/**
 * @param {HTMLElement} rail 战斗底板的四枚卷印，不含详情弹窗里的切换按钮。
 * @param {object} f 当前战斗 @param {Map<string, number>} times 各秘卷最近一次触发的场景秒数
 * @param {boolean} reduced 减动模式只显示静态卷名和亮边。
 * @returns {void} 使用战斗画笔的时钟，暂停或查看卷轴时停在同一帧。
 */
function lightTomes(rail, f, times, reduced) {
  for (let i = 0; i < rail.children.length && i < f.scrolls.length; i++) {
    const key = f.scrolls[i];
    const el = rail.children[i];
    const age = f.sceneTime - times.get(key);
    const duration = scrollBook[key][0] === '禁' ? forbiddenStage.duration
      : ['rush', 'focus', 'fire'].includes(key) ? .36 : .65;
    const active = age < duration && !f.awake && !f.transition;
    if (!active) {
      if (el.dataset.lit) delete el.dataset.lit;
      continue;
    }
    if (!el.dataset.lit) el.dataset.lit = scrollBook[key][1];
    el.style.setProperty('--flare', reduced ? 1 : 1 - easePhase(age, duration * .55, duration));
    el.style.setProperty('--spread', reduced ? 1 : .78 + .35 * easePhase(age, 0, .22));
  }
}

/**
 * @param {object} f 正在暂停的战斗。
 * @param {number} index 点击的秘卷位置。
 * @returns {string} 完整技能说明，含实时返还、保底状态和可切换的其他印章。
 */
function tomeDetail(f, index) {
  const key = f.scrolls[index], wave = tomeWaves[index];
  const type = wave === FORBIDDEN_WAVE ? '禁术' : '秘卷';
  const title = key ? type + '·' + scrollBook[key][1] : '未习得' + type;
  const desc = key ? scrollBook[key][2] : `通过第 ${wave} 波后，可选择${type}。`;
  const progress = tomeProgress(f, key);
  // 优先在逗号处换行，避免“查克拉”“三连”等短语被拆到两行。
  const effect = desc.split('，').map((phrase, i, parts) => {
    const text = phrase.replace(/(\d+%?)/g, '<b>$1</b>');
    return `<span>${text}${i < parts.length - 1 ? '，' : ''}</span>`;
  }).join('');
  return `<div class="raidSheet tomeDetail" role="dialog" aria-modal="true" aria-labelledby="tomeTitle" aria-describedby="tomeEffect">
    <div class="tomeRail" role="group" aria-label="本局秘卷与禁术">${tomeButtons(f.scrolls, index)}</div>
    <h2 id="tomeTitle">${title}</h2>
    <p id="tomeEffect">${effect}${progress ? '<strong>' + progress + '</strong>' : ''}</p>
    ${btn('resume', '继续战斗', 'tomeReturn')}
  </div>`;
}

/**
 * 底板上下边沿的弧度不同。以两枚铜扣为锚点，内芯、高光和刻度共用一条曲线。
 * @returns {string} 按弧长归一到 100 的能量槽，保留读屏用数值。
 */
function chakraRail() {
  return `<div class="manaRow">
    <span class="srOnly">查克拉</span><b class="srOnly"></b>
    <svg class="manaGauge" viewBox="0 0 1000 190" preserveAspectRatio="none" aria-hidden="true"
      fill="none" stroke-linecap="round">
      <defs>
        <path id="chakraArc" pathLength="100" d="M105 145 Q500 90 895 145"/>
        <linearGradient id="chakraBrass">
          <stop stop-color="#a64e12"/><stop offset=".09" stop-color="#ffca47"/>
          <stop offset=".15" stop-color="#fff2cf"/><stop offset=".2" stop-color="#ed9c25"/>
          <stop offset=".49" stop-color="#ffdf71"/><stop offset=".77" stop-color="#dd8122"/>
          <stop offset=".86" stop-color="#fff2cf"/><stop offset="1" stop-color="#b56015"/>
        </linearGradient>
      </defs>
      <use href="#chakraArc" stroke="#101328" stroke-width="54" y="2"/>
      <use href="#chakraArc" stroke="#853314" stroke-width="49" y="2"/>
      <use href="#chakraArc" stroke="url(#chakraBrass)" stroke-width="47" y="-1"/>
      <use href="#chakraArc" stroke="#fff2cf" stroke-width="39" y="1"/>
      <use href="#chakraArc" stroke="#0b0d24" stroke-width="39" y="-1"/>
      <use href="#chakraArc" stroke="#183755" stroke-width="30" y="1"/>
      <g class="manaFill" stroke-dasharray="0 100" visibility="hidden">
        <use href="#chakraArc" stroke="#008ebc" stroke-width="28"/>
        <use href="#chakraArc" stroke="#04dfed" stroke-width="24" y="-2"/>
        <use href="#chakraArc" stroke="#73fbff" stroke-width="14" y="-6"/>
        <use href="#chakraArc" stroke="#e1ffff" stroke-width="5" y="-10"/>
      </g>
      <path stroke="#082441" stroke-width="4" stroke-linecap="butt" opacity=".65"
        d="M236 116l2 27 M368 107l1 27 M500 104v27 M632 107l-1 27 M764 116l-2 27"/>
    </svg>
    ${piece('road.energy', 'chakraSeal')}${piece('road.energy', 'chakraSeal')}
  </div>`;
}

/**
 * @param {SVGGElement} fill 查克拉槽的分层内芯。
 * @param {number} ratio 当前储量与上限的比值。
 * @returns {void} 每次只改弧长。空槽隐藏圆端，满槽的尾端由右铜扣收口。
 */
function setChakra(fill, ratio) {
  const value = clamp01(ratio) * 100;
  const dash = value + ' 100';
  if (fill.getAttribute('stroke-dasharray') === dash) return;
  fill.setAttribute('stroke-dasharray', dash);
  fill.setAttribute('visibility', value ? 'visible' : 'hidden');
}
