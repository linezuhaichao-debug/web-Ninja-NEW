'use strict';

/** @param {number} id 图鉴 ID。@returns {string} 从当前阵容、星阶与解锁进度组合的绘马。 */
function rosterCard(id) {
  const hero = id < 6;
  const obj = owned(id);
  const image = id < 4 ? piece('v10.head' + id) : itemImage(id);
  const progress = !obj
    ? '<span>未获得</span>'
    : hero
      ? `<span>Lv.${obj.lv}</span>${starBar(obj.star, 5)}`
      : `${starBar(obj.rank)}<span>${obj.rank}阶</span>`;
  const hint = (hero ? hints.heroes : hints.pets).has(id);
  return btn(
    'select:' + id,
    `<span class="cardCrop">${image}</span>
      ${obj ? '' : piece('trim.lock', 'lockSeal')}
      ${inTeam(id) ? '<span class="teamSeal">出战</span>' : ''}
      <span class="cardLine"><strong>${names[id]}</strong>${progress}</span>
      ${grade(id)}${growthDot(hint)}`,
    'rosterCard' + (obj ? '' : ' unowned'),
  );
}

/** @param {{id:number,count:number}} stack 同款同级的闲置堆或单件已装备忍具。@returns {string} 背包物品。 */
function bagTile({ id, count }) {
  const { kind, lv, owner } = s.equips[id];
  const badge = owner != null ? roundFace(owner) : count > 1 ? `<span class="copies">×${count}</span>` : '';
  return btn(
    'select:' + id,
    `<span class="gearSquare q${quality[kind]}">${itemImage(kind)}${badge}<b>+${lv}</b></span>
      <strong>${names[kind]}</strong>${starBar(lv, 12)}
      ${owner != null ? `<span class="wornBy">${names[owner]}穿戴</span>` : ''}
      ${gearDot(id)}`,
    'stockTile',
  );
}

/** @returns {string} 分组排序后才堆叠，每排三件；空组也保留标题和数量。 */
function inventory() {
  const { equipped, idle } = gearGroups(s);
  return [equipped, idle]
    .map(
      (keys, i) =>
        `<section class="rack"><h3>${i ? '闲置' : '装备中'} <small>${keys.length}</small></h3>
      <div class="stockGrid">${gearStacks(keys).map(bagTile).join('') || '<p>暂无忍具</p>'}</div>
    </section>`,
    )
    .join('');
}

/** @returns {string} 卷轴、已解锁角色的专属碎片及数量。不依赖图鉴的显示顺序。 */
function materials() {
  const fragments = (index) =>
    ids[index]
      .filter(owned)
      .map(
        (id) =>
          `<div class="shardCell"><span>${itemImage(id)}${piece('art.stamp', 'shardSeal')}</span>
      ${names[id]}碎片<b>持有 ${fmt(owned(id).shards)}</b></div>`,
      )
      .join('');
  return `<div class="materialsBook">
    <h3>修行卷轴</h3><div class="scrollStock">${itemImage(scrollId)}
      <div><strong>修行卷轴 ×${fmt(s.scrolls)}</strong>用于提升忍者等级</div>
      ${uiButton('nav:0', '忍者', 'smallGold')}</div>
    <h3>忍者碎片</h3><div class="shardList">${fragments(0)}</div>
    <h3>通灵兽碎片</h3><div class="shardList">${fragments(1)}</div>
  </div>`;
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
    <div class="collection scrollPaper">
      ${isBag ? (bag ? materials() : inventory()) : ids[page].map(rosterCard).join('')}
    </div></div>`;
}
