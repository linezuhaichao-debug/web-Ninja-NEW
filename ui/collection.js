'use strict';

/** @param {number} id 图鉴编号。@returns {string} 图鉴与出战选择器共用同一张头像。 */
function rosterPortrait(id) {
  const head = id < 4 ? 'v10.head' + id : { 5: 'v10.ninjaside', 8: 'v10.beast0', 9: 'v10.beast1' }[id];
  return head ? piece(head) : itemImage(id);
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
    `<span class="cardCrop">${rosterPortrait(id)}</span>
      ${obj ? '' : piece('trim.lock', 'lockSeal')}
      ${inTeam(id) ? '<span class="teamSeal">出战</span>' : ''}
      <span class="cardLine"><strong>${names[id]}</strong>${progress}</span>
      <span class="srOnly">${grade(id)}</span>${growthDot(hint)}`,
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
