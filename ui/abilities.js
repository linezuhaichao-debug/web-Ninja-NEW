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
 * @param {number} id 角色编号。@param {number} [active] 弹窗内当前查看的下标，详情页省略。
 * @returns {string} 两个可独立点击的技能卡，锁定角色同样可以查阅。
 */
function abilityCards(id, active) {
  const buttons = [slotSkill(id), finisher(id)].map((name, i) => {
    const state = active == null ? 'aria-haspopup="dialog"' : `aria-pressed="${i === active}"`;
    return `<button data-do="ability:${i}" ${state}>
      <span class="abilityFrame">${skillIcon(id, i === 1)}</span>
      <span><small>${i ? '觉醒技' : '技能'}</small><strong>${name}</strong></span>
    </button>`;
  });
  return `<div class="abilityInfo" role="group" aria-label="查看招式效果">${buttons.join('')}</div>`;
}

/**
 * @param {number} index 0 为技能，1 为觉醒技。
 * @returns {void} 切换只更新效果和选中态，保留立绘、页签及键盘焦点。
 */
function inspectAbility(index) {
  if (modal === 'detail') {
    openSheet('ability', names[selected] + '的招式', abilityCards(selected, index) +
      '<div class="abilityEffect" aria-live="polite"></div>', 'account');
  }
  const sheet = $('[data-modal="ability"]');
  const buttons = sheet.querySelectorAll('.abilityInfo button');
  buttons.forEach((el, i) => el.setAttribute('aria-pressed', String(i === index)));
  const big = index === 1;
  const trigger = big ? '三连时施放，战场时间暂停' : '非三连时，按转盘顺序施放';
  const effect = abilityEffect(selected, big).replace(/(\d+(?:\.\d+)?%?)/g, '<b>$1</b>');
  sheet.querySelector('.abilityEffect').innerHTML = `<strong>${trigger}</strong><p>${effect}</p>`;
  buttons[index].focus({ preventScroll: true });
}

/** @returns {void} 撤下招式弹窗，焦点返回当前所看的技能图标。 */
function closeAbility() {
  const action = $('[data-modal="ability"] [aria-pressed="true"]').dataset.do;
  $('#overlay .veil').remove();
  modal = 'detail';
  $('.profile').inert = false;
  $('.profile [data-do="' + action + '"]').focus({ preventScroll: true });
}
