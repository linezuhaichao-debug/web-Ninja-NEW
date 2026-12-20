'use strict';

const partyPositions = [...teamLanes.map((lane) => laneNames[lane]), '通灵兽'];
// 仅在调整页存在候选人，确认之前不改存档或计算战力。
let memberChoice;

/** @returns {string} 月隐之境选关页。仅首个未通关的关卡显示挑战旗，通关后仍可重玩。 */
function battlePage() {
  const roads = stages.map(({ name }, i) => {
    const passed = i < s.cleared;
    const locked = i > s.cleared;
    const current = i === s.cleared;
    const status = locked ? '未解锁' : passed ? '已通关' : '可挑战';
    const number = i + 1;
    const badge = locked ? `<span class="roadLock">${piece('trim.lock')}</span>`
      : passed ? `<span class="roadClear">已通关${piece('road.tick')}</span>`
      : `<span class="roadChallenge">挑战${piece('nav.battle')}</span>`;
    return `<button data-do="stage:${i}" class="roadCard" ${locked ? 'disabled' : ''}
      aria-label="第${number}关，${name}，${status}" ${current ? 'aria-current="step"' : ''}>
      ${piece('road.scene' + number, 'roadScene')}
      <span class="roadName"><b>${String(number).padStart(2, '0')}</b>${name}</span>${badge}
    </button>`;
  });
  return `<section class="moonUI journey">
    <h1 class="menuTitle">月隐之境<small><span class="srOnly">已通关</span>${s.cleared}/${stages.length}</small></h1>
    <div class="roadList scrollPaper">${roads.join('')}</div>
  </section>`;
}

/**
 * @param {object} rewards 开战前的预览或已结算的实发奖励。
 * @returns {string} 常规材料靠前，仅给首次通关发放的抽卡券加角标。
 */
function stageLoot(rewards) {
  const rows = [
    ['gold', currencies.gold.name, rewards.gold],
    [scrollId, '卷轴', rewards.scrolls],
    [stoneId, '强化石', rewards.stones],
    ['tickets', currencies.tickets.name, rewards.tickets, true],
  ];
  return rows.filter(([, , amount]) => amount > 0)
    .map(([image, label, amount, first]) => `<div>
      ${typeof image === 'number' ? qualityIcon(image) : currencyFrame(image)}
      ${first ? '<em class="firstDrop">首通</em>' : ''}<span>${label}</span><b>×${amount}</b>
    </div>`)
    .join('');
}

/** @param {number} index 关卡下标。@returns {string} 点击首领图即可核对数值、招式与应对方法。 */
function scoutCard(index) {
  const { boss, atk } = stages[index];
  const trait = bossTraits[boss];
  const counter = boss === nightBoss
    ? '上挑后现身 1.2 秒，受伤 +35%<br>分身或接力追击可直接破防'
    : '蓄力时削韧翻倍，破防打断重击';
  const scene = boss === nightBoss
    ? piece('road.scene' + (index + 1)) + '<span class="nightRaider"></span>'
    : piece('road.ogre');
  return `<button class="scout" data-do="scout" aria-expanded="false" aria-label="${names[boss]}，查看首领情报">
    ${scene}<strong>${names[boss]}</strong><span class="scoutMark" aria-hidden="true">?</span>
    <span class="scoutInfo">
      <b>第${FINAL_WAVE}波 · ${trait.move}</b>
      <span>生命 ${fmt(waveHealth(index, FINAL_WAVE))}　攻击 ${atk}</span>
      <span>${counter}</span>
    </span>
  </button>`;
}

/** @param {number} id 已有角色编号。@returns {string} 职业和实际等级，或通灵兽阶级。 */
function memberLevel(id) {
  return id < 6 ? heroes[id][1] + ' Lv.' + owned(id).lv : owned(id).rank + '阶';
}

/** @param {number} index 已解锁关卡。@returns {void} 无效入口保持当前页不变。 */
function showFormation(index) {
  if (!stages[index] || index > s.cleared) return;
  stage = index;
  memberChoice = null;
  $('#overlay').replaceChildren();
  const members = [...s.team, s.pet].map((id, slot) => {
    const text = partyPositions[slot];
    const label = text + ' · ' + names[id] + ' ' + memberLevel(id);
    return `<button data-do="swap:${id}" title="${label}" aria-label="${label}，调整出战">
      ${qualityIcon(id)}${text}</button>`;
  });
  openSheet('formation', stages[index].name,
    `${scoutCard(index)}
     <h3>出战小队</h3>
     <div class="partyPower">${piece('road.swords')}战力 <b>${power(s)}</b></div>
     <div class="partyMembers">${members.join('')}</div>
     <h3>通关奖励</h3>
     <div class="partyLoot">${stageLoot(stageRewards(s, index))}</div>
     ${uiButton('start', '开始战斗')}`, 'party');
}

/**
 * @param {number} id 候选图鉴编号。@returns {string} 金勾标记预选，出战签始终对应已保存阵容。
 */
function choiceCard(id) {
  const pet = id >= 7;
  const obj = owned(id);
  const label = names[id] + (obj ? ' ' + memberLevel(id) : ' 未获得');
  return `<button class="memberCard" data-do="replace:${id}" ${obj ? '' : 'disabled'}
    aria-label="${label}${inTeam(id) ? '，出战中' : ''}" title="${label}" aria-pressed="${id === memberChoice.pick}">
    ${characterPlaque(id)}
    ${!pet && inTeam(id) ? '<span class="pickTag">出战</span>' : ''}
    ${piece('trim.check','pickCheck')}
    ${pet ? starBar(obj?.rank || 0, maxCharacterStars) : ''}
  </button>`;
}

/** @param {number} id 被调整的角色。@returns {void} 保持底层阵容可见，关闭选择器即取消。 */
function swap(id) {
  if (modal !== 'formation' || !inTeam(id)) return;
  const pet = id === s.pet;
  const slot = pet ? 3 : s.team.indexOf(id);
  memberChoice = { id, slot, pet, pick: id };
  // 优先显示已签约通灵兽。第五只保持可滚动和键盘可达，避免晚获得的太鼓狸被藏在锁定卡之后。
  const choices = pet
    ? ids[1].slice().sort((a, b) => Number(!!owned(b)) - Number(!!owned(a)))
    : ids[0];
  openSheet('swap', pet ? '选择通灵兽' : '调整阵容',
    `<div class="pickGrid scrollPaper">${choices.map(choiceCard).join('')}</div>
     ${pet ? '' : '<div class="pickState" aria-live="polite"></div>'}
     ${uiButton('confirmTeam', pet ? '确认出战' : '出战')}`, pet ? 'petPick' : 'heroPick');
  pickMember(id);
  const grid = $('.pickGrid');
  if (pet) markScrollPosition(grid);
  const active = grid.querySelector('[aria-pressed="true"]');
  if (active.getBoundingClientRect().bottom > grid.getBoundingClientRect().bottom + 1)
    grid.scrollTop = grid.scrollHeight;
}

/** @param {number} id 已获得的候选角色。@returns {void} 只预览换位或替换，保留滚动位置。 */
function pickMember(id) {
  if (modal !== 'swap' || !ids[memberChoice.pet ? 1 : 0].includes(id) || !owned(id)) return;
  const { slot, pet } = memberChoice;
  memberChoice.pick = id;
  for (const card of document.querySelectorAll('.memberCard'))
    card.setAttribute('aria-pressed', String(card.dataset.do === 'replace:' + id));
  const confirm = $('[data-do="confirmTeam"]');
  if (pet) {
    confirm.setAttribute('aria-label', '确认出战 ' + names[id] + ' ' + memberLevel(id));
    return;
  }
  const switching = id !== memberChoice.id && inTeam(id);
  $('.pickState').innerHTML = `${id === memberChoice.id ? '当前出战' : '准备出战'}<b>${names[id]}</b>
    ${memberLevel(id)}<strong>${partyPositions[slot]}</strong>`;
  confirm.textContent = switching ? '交换位置' : '出战';
}

/** @returns {void} 同队互换站位，替补只覆盖当前槽位，通灵兽独立保存。 */
function confirmMember() {
  if (modal !== 'swap' || !memberChoice) return;
  const { slot, id, pick, pet } = memberChoice;
  if (pick !== id) {
    if (pet) s.pet = pick;
    else {
      const other = s.team.indexOf(pick);
      if (other >= 0) s.team[other] = id;
      s.team[slot] = pick;
    }
    save();
  }
  showFormation(stage);
}
