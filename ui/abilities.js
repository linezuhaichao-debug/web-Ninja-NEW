'use strict';

/**
 * 按角色编号取图，和战斗中的格位及图鉴排序无关。狐火沿用手册 04L 的原图。
 * @param {number} id 忍者或通灵兽编号。
 * @param {boolean} [big] 是否显示觉醒技。
 * @returns {string} 由所在界面决定尺寸和外框的正方形插画。
 */
function skillIcon(id, big = false) {
  const image = big ? 'awaken.' + id : id === 8 ? 'detail.spiritfire' : 'skill.' + id;
  return piece(image, 'skillIcon');
}

/** 觉醒附加效果按角色编号查找，治疗倍率为普通治疗的 3.4 倍。 */
const finisherExtras = {
  1: '为全队每人恢复相当于雪樱攻击力 425% 的生命。',
  2: '全队减伤 65%，持续 5 秒。',
  3: '全体敌人受到的伤害提高 45%，持续 6 秒，本次攻击也生效。',
  4: '对生命不高于一半的目标，伤害提高至攻击力的 560%。',
  5: '全队攻击提高 35%，持续 6 秒，本次攻击也生效。',
  9: '冰封全体敌人 4.5 秒。',
  10: '为全队每人恢复相当于蛙仙威力 340% 的生命。',
  11: '获得 55 点查克拉。',
};

/**
 * @param {number} id 角色编号。@param {boolean} big 是否查看觉醒技。
 * @returns {string} 图鉴与战斗暂停页共用的基础效果，不计入本局秘卷和临时增益。
 */
function abilityEffect(id, big) {
  if (!big) return id < 6 ? heroes[id][3] : petInfo(id)[2];
  const stat = id < 6 ? '攻击力' : '威力';
  const rate = Math.round(100 * skillFactor(id, true));
  return `对全体敌人造成${stat} ${rate}% 的伤害。${finisherExtras[id] || ''}`;
}

/**
 * @param {number} id 角色编号。@param {number} [active] 弹窗内当前查看的下标，入口处省略。
 * @returns {string} 详情和暂停列表共用的双技能入口。每组带自己的角色编号，独立于图鉴选中项。
 */
function abilityCards(id, active) {
  const buttons = [slotSkill(id), finisher(id)].map((name, i) => {
    const state = active == null ? 'aria-haspopup="dialog"' : `aria-pressed="${i === active}"`;
    const type = i ? '觉醒技' : '技能';
    return `<button data-do="ability:${i}" ${state} aria-label="${names[id]}的${type} · ${name}">
      <span class="abilityFrame">${skillIcon(id, i === 1)}</span>
      <span><small>${type}</small><strong>${name}</strong></span>
    </button>`;
  });
  return `<div class="abilityInfo" data-actor="${id}" role="group" aria-label="查看${names[id]}的招式效果">${buttons.join('')}</div>`;
}

/**
 * @param {number} id 当前查看的角色编号。
 * @param {number} index 0 为技能，1 为觉醒技。
 * @returns {void} 弹窗覆盖原页面，切换时只更新效果和选中态。战斗的暂停状态由原列表保持。
 */
function inspectAbility(id, index) {
  if (modal !== 'ability') {
    if (modal === 'fight') $('#overlay .raid').inert = true;
    openSheet('ability', names[id] + '的招式', abilityCards(id, index) +
      '<div class="abilityEffect" aria-live="polite"></div>', 'account');
  }
  const sheet = $('[data-modal="ability"]');
  const buttons = sheet.querySelectorAll('.abilityInfo button');
  buttons.forEach((el, i) => el.setAttribute('aria-pressed', String(i === index)));
  const big = index === 1;
  const trigger = big ? '三连时施放，战场时间暂停' : '非三连时，按转盘顺序施放';
  const effect = abilityEffect(id, big).replace(/(\d+(?:\.\d+)?%?)/g, '<b>$1</b>');
  sheet.querySelector('.abilityEffect').innerHTML = `<strong>${trigger}</strong><p>${effect}</p>`;
  buttons[index].focus({ preventScroll: true });
}

/** @returns {void} 只关招式弹窗，保留原列表的展开项和滚动位置，焦点回到同一角色的当前招式。 */
function closeAbility() {
  const sheet = $('[data-modal="ability"]');
  const id = sheet.querySelector('.abilityInfo').dataset.actor;
  const action = sheet.querySelector('[aria-pressed="true"]').dataset.do;
  sheet.closest('.veil').remove();
  const source = $('#overlay .raid, #overlay .profile');
  modal = source.classList.contains('raid') ? 'fight' : 'detail';
  source.inert = false;
  source.querySelector(`.abilityInfo[data-actor="${id}"] [data-do="${action}"]`).focus({ preventScroll: true });
}
