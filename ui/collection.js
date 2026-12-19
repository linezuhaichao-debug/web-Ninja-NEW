'use strict';

/**
 * 图鉴和替换阵容共用绘马。选中、出战、锁定与品质分层，锁定只处理画面，保留框色。
 * @param {number} id 忍者或通灵兽编号。@param {string} [progress] 图鉴中的等级与养成星阶。
 * @returns {string} 可缩放的角色卡，选择器自行在卡外标注候选状态。
 */
function characterPlaque(id, progress = '') {
  const tier = quality[id];
  return `<span class="characterPlaque q${tier}" data-kind="${id}" data-tier="${tier}">
    <span class="cardCrop">${itemImage(id)}</span>
    <svg viewBox="0 0 160 138" preserveAspectRatio="none" aria-hidden="true"><use href="#portraitRim"/></svg>
    ${owned(id) ? '' : piece('trim.lock', 'lockSeal')}
    <span class="cardLine"><strong>${names[id]}</strong>${progress}</span>
    <span class="srOnly">${grade(id)}</span>
  </span>`;
}

/** @param {number} id 图鉴 ID。@returns {string} 从当前阵容、星阶与解锁进度组合的绘马。 */
function rosterCard(id) {
  const hero = id < 6;
  const obj = owned(id);
  const progress = !obj
    ? (hero ? '<span>Lv.1</span>' : '') + starBar(0, 5) + '<span class="srOnly">未获得</span>'
    : hero
      ? `<span>Lv.${obj.lv}</span>${starBar(obj.star, 5)}`
      : `${starBar(obj.rank, Math.max(5, obj.rank))}<span>${obj.rank}阶</span>`;
  const hint = (hero ? hints.heroes : hints.pets).has(id);
  return btn(
    'select:' + id,
    `${characterPlaque(id, progress)}
      ${inTeam(id) ? '<span class="teamSeal">出战</span>' : ''}${growthDot(hint)}`,
    'rosterCard' + (obj ? '' : ' unowned'),
  );
}

/** @returns {string} 固定图鉴标题和页签，仅滚动藏品区域。 */
function collection() {
  const isBag = page === 3;
  const count = isBag ? '' : `<small>${ids[page].filter(owned).length}/${ids[page].length}</small>`;
  const filters = ['忍具', '养成道具']
    .map(
      (label, i) =>
        `<button data-do="bag:${i}" aria-pressed="${i === bag}">${piece(i ? 'nav.bag' : 'symbol.blade')}${label}
      ${growthDot(!i && hints.gear.size, '忍具可强化')}</button>`,
    )
    .join('');
  return `<div class="moonUI catalog ${isBag ? 'stock' : 'rosterCatalog'} ${isBag && bag ? 'materialPage' : ''}">
    <h1>${tabs[page]}${count}</h1>
    ${isBag ? `<div class="stockFilters">${filters}</div>` : ''}
    <div class="collection ${isBag && !bag ? 'shelves' : 'scrollPaper'}">
      ${isBag ? (bag ? materials() : inventory()) : ids[page].map(rosterCard).join('')}
    </div></div>`;
}
