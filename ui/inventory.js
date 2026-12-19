'use strict';

/**
 * @param {{id:number,count:number}} stack 已穿戴的单件或同级闲置堆。
 * @returns {string} 框色表示品质，星托显示实例星级，右上角显示独立的强化等级。
 */
function bagTile({ id, count }) {
  const { kind, lv, star, owner } = s.equips[id];
  const title = owner == null ? '闲置 ×' + count : names[owner] + '穿戴';
  const label = `${names[kind]}，${qualityNames[quality[kind]]}色，${star}星，强化 +${lv}，${title}`;
  return `<button data-do="select:${id}" class="stockTile" aria-label="${label}" title="${label}">
    ${gearIcon(id, { count, showOwner: true })}<strong>${names[kind]}</strong>${gearDot(id)}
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

/**
 * @param {number} id 材料或角色编号。
 * @param {number} count 实际持有量，万件起缩写，悬停和读屏保留完整数量。
 * @param {boolean} shard 是否使用角色碎片的品质框与名称。
 * @returns {string} 只读库存格，材料和两类碎片共用名签。
 */
function materialCell(id, count, shard = false) {
  const holding = '持有 ' + fmt(count);
  return `<div class="${shard ? 'shardCell' : 'supplyCell'}">
    ${qualityIcon(id, { shard })}
    <div class="materialLabel" title="${holding}">
      <strong>${names[id]}${shard ? '碎片' : ''}</strong>
      <span class="srOnly">${holding}</span>
      <b aria-hidden="true">×${count < 10000 ? count : resourceAmount(count)}</b>
    </div>
  </div>`;
}

/** @returns {string} 06L 养成材料、四列忍者碎片及两列通灵兽碎片，超出纸面的内容可纵向滚动。 */
function materials() {
  const shards = (group) => ids[group].filter(owned).map(id => materialCell(id, owned(id).shards, true)).join('');
  return `<div class="materialsBook">
    <section><h3>养成材料</h3>
      <div class="supplies">
        ${materialCell(scrollId, s.scrolls)}
        ${materialCell(stoneId, s.stones)}
      </div>
    </section>
    <section><h3>忍者碎片</h3><div class="shardList">${shards(0)}</div></section>
    <section><h3>通灵兽碎片</h3><div class="shardList petShards">${shards(1)}</div></section>
  </div>`;
}
