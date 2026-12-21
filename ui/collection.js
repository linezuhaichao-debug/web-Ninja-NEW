'use strict';

/**
 * 图鉴用绘马，换阵沿用品质框。两处共用肖像、锁和名字，锁定只压暗肖像。
 * @param {number} id 忍者或通灵兽编号。
 * @param {string} [progress] 绘马名签中的养成进度。换阵时省略。
 * @returns {string} 不包含出战或选中标记的角色牌。
 */
function characterPlaque(id, progress = '') {
  const tier = quality[id];
  const frame = progress ? piece('art.card', 'emaBorder') : piece('art.slot', 'portraitBorder');
  return `<span class="characterPlaque portraitFrame q${tier}" data-kind="${id}" data-tier="${tier}">
    <span class="cardCrop">${itemImage(id)}</span>
    ${frame}
    ${owned(id) ? '' : piece('trim.lock', 'lockSeal')}
    <span class="cardLine"><strong>${names[id]}</strong>${progress}</span>
    <span class="srOnly">${grade(id)}</span>
  </span>`;
}

/** @param {number} id 图鉴 ID。@returns {string} 从当前阵容、星阶与解锁进度组合的图鉴卡。 */
function rosterCard(id) {
  const hero = id < 6;
  const obj = owned(id);
  const stars = starBar(obj?.star ?? obj?.rank ?? 0, maxCharacterStars);
  const level = obj
    ? `<b class="cardLevel">${hero ? 'Lv.' + obj.lv : obj.rank + '阶'}</b>`
    : '<span class="srOnly">未获得</span>';
  const progress = hero ? level + stars : stars + level;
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
      ${growthDot(!i && hints.gear.size, '忍具可强化或升星')}</button>`,
    )
    .join('');
  return `<div class="moonUI catalog ${isBag ? 'stock' : 'rosterCatalog'} ${isBag && bag ? 'materialPage' : ''}">
    <h1 class="menuTitle">${tabs[page]}${count}</h1>
    ${isBag ? `<div class="stockFilters">${filters}</div>` : ''}
    <div class="collection ${isBag && !bag ? 'shelves' : 'scrollPaper'}">
      ${isBag ? (bag ? materials() : inventory()) : ids[page].map(rosterCard).join('')}
    </div></div>`;
}
