'use strict';

/**
 * @param {{id:number,count:number}} stack 已穿戴的单件或同级闲置堆。
 * @returns {string} 框色表示品质，星托显示实例星级，右上角显示独立的强化等级。
 */
function bagTile({ id, count }) {
  const { kind, lv, star, owner } = s.equips[id];
  const title = owner == null ? '闲置 ×' + count : names[owner] + '穿戴';
  const label = `${names[kind]}，${qualityNames[quality[kind]]}色，${star}星，强化 +${lv}，${title}`;
  const extra =
    owner != null
      ? wearerFace(owner)
      : count > 1
        ? `<span class="copies${count >= 100 ? ' many' : ''}" title="共 ${count} 件">×${resourceAmount(count)}</span>`
        : '';
  const marks = `${extra}<b class="levelTag">+${lv}</b>`;
  return `<button data-do="select:${id}" class="stockTile" aria-label="${label}" title="${label}">
    ${qualityIcon(kind, { stars: star, badges: marks })}<strong>${names[kind]}</strong>${gearDot(id)}
  </button>`;
}

/**
 * 同名、同星、同强化等级的闲置副本先合并，每三格为一个可横滑的整页，两个分组独立翻页。
 * @param {number[]} keys 排序后的忍具实例键。@param {number} index 0 装备中，1 闲置。
 * @returns {string} 保留组名、总件数和空状态的整层货架。
 */
function gearRack(keys, index) {
  const heading = index ? '闲置' : '装备中';
  const stacks = gearStacks(keys);
  const rows = [];
  for (let i = 0; i < stacks.length; i += 3) {
    const label = `第 ${rows.length + 1} 页，共 ${Math.ceil(stacks.length / 3)} 页`;
    rows.push(`<div class="stockGrid" role="group" aria-label="${label}">
      ${stacks
        .slice(i, i + 3)
        .map(bagTile)
        .join('')}</div>`);
  }
  const buttons =
    rows.length < 2
      ? ''
      : [-1, 1]
          .map(
            (step) =>
              `<button class="shelfArrow" data-do="shelf:${step}" aria-label="${heading}${step < 0 ? '上一页' : '下一页'}">
       ${piece('mark.chevron')}
     </button>`,
          )
          .join('');
  return `<section class="rack ${buttons ? 'paged' : ''}" aria-label="${heading}共 ${keys.length} 件">
    <h3 title="共 ${keys.length} 件">${heading}</h3>${buttons}
    <div class="rackTrack">${rows.join('') || '<p>暂无忍具</p>'}</div>
  </section>`;
}

/** @returns {string} 已穿戴按忍者图鉴顺序集中展示，闲置继续按品质、星级及强化等级排序。 */
function inventory() {
  const { equipped, idle } = gearGroups(s);
  equipped.sort((a, b) => s.equips[a].owner - s.equips[b].owner || s.equips[a].kind - s.equips[b].kind);
  return [equipped, idle].map(gearRack).join('');
}

/**
 * @param {HTMLButtonElement} button 所在层的翻页按钮。@param {number} step 左右方向。
 * @returns {void} 读取实际滚动位置，保证指尖横滑和按钮翻页共用同一页码。
 */
function turnShelf(button, step) {
  const track = button.closest('.rack').querySelector('.rackTrack');
  const count = track.children.length;
  const current = Math.round(track.scrollLeft / track.clientWidth);
  const next = (current + step + count) % count;
  const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
  track.scrollTo({ left: track.children[next].offsetLeft, behavior });
}

/**
 * @param {number} id 忍具实例键。@returns {void} 强化改变排序时，定位到新位置或其同级堆。
 */
function revealGear(id) {
  const item = s.equips[id];
  const key =
    item.owner == null
      ? gearGroups(s).idle.find((k) => s.equips[k].kind === item.kind && s.equips[k].star === item.star && s.equips[k].lv === item.lv)
      : id;
  const row = $('.stockTile[data-do="select:' + key + '"]')?.closest('.stockGrid');
  if (row) row.parentElement.scrollLeft = row.offsetLeft;
}

/** @param {number} id 忍者或通灵兽编号。@returns {string} 碎片头像、名称和真实库存。 */
function shardCell(id) {
  return `<div class="shardCell">
    ${qualityIcon(id, { shard: true })}
    <strong>${names[id]}碎片</strong><b>持有 ${fmt(owned(id).shards)}</b>
  </div>`;
}

/**
 * @param {number} id 材料编号。@param {number} count 实际持有量。
 * @param {number} page 入口页签。@param {string} action 跳转说明。@returns {string} 材料格和快捷入口。
 */
function supplyCell(id, count, page, action) {
  return `<button class="supplyCell" data-do="nav:${page}" aria-label="${names[id]} ${fmt(count)}，${action}">
    ${qualityIcon(id)}<span><strong>${names[id]}</strong><b>×${resourceAmount(count)}</b>${action}</span>
  </button>`;
}

/**
 * @param {'gold'|'rubies'|'tickets'} key 货币字段。@param {number} index 对应的货币详情页编号。
 * @returns {string} 背包内独立的货币物品格，数量直接读取钱包。
 */
function currencyCell(key, index) {
  const label = currencies[key].name;
  return `<button class="currencyCell" data-do="wallet:${index}" aria-label="${label} ${fmt(s[key])}，查看详情">
    ${currencyFrame(key)}<strong>${label}</strong><b>${resourceAmount(s[key])}</b>
  </button>`;
}

/** @returns {string} 卷轴、强化石、碎片和货币库存，超出纸面的内容可纵向滚动。 */
function materials() {
  const shards = (group) => ids[group].filter(owned).map(shardCell).join('');
  return `<div class="materialsBook">
    <section><h3>养成材料</h3>
      <div class="supplies">
        ${supplyCell(scrollId, s.scrolls, 0, '忍者升级')}
        ${supplyCell(stoneId, s.stones, 4, '通关获取')}
      </div>
    </section>
    <section><h3>忍者碎片</h3><div class="shardList">${shards(0)}</div></section>
    <section><h3>通灵兽碎片</h3><div class="shardList petShards">${shards(1)}</div></section>
    <section><h3>货币</h3><div class="currencyList">${walletKeys.map(currencyCell).join('')}</div></section>
  </div>`;
}
