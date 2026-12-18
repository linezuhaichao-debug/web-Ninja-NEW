'use strict';

/**
 * 三处使用同一张图标底板，按图鉴编号匹配 02R 的底色和速度线。
 * @param {number} kind 忍具图鉴编号，与背包实例键独立。
 * @param {string} [badges] 当前页面的角标与星级。@returns {string} 方形忍具图。
 */
function gearIcon(kind, badges = '') {
  return `<span class="gearSquare" data-kind="${kind}">${itemImage(kind)}${badges}</span>`;
}

/**
 * @param {{id:number,count:number}} stack 已穿戴的单件或同级闲置堆。
 * @returns {string} 五颗星表示五档品质。强化值单独显示，详情页保留完整的十二级进度。
 */
function bagTile({ id, count }) {
  const { kind, lv, owner } = s.equips[id];
  const title = owner == null ? '闲置 ×' + count : names[owner] + '穿戴';
  const label = `${names[kind]}，${qualityNames[quality[kind]]}色，强化 +${lv}，${title}`;
  const extra =
    owner != null
      ? roundFace(owner)
      : count > 1
        ? `<span class="copies${count >= 100 ? ' many' : ''}" title="共 ${count} 件">×${resourceAmount(count)}</span>`
        : '';
  const marks = `${extra}<b class="levelTag">+${lv}</b>${starBar(quality[kind] + 1, qualityNames.length)}`;
  return `<button data-do="select:${id}" class="stockTile" aria-label="${label}" title="${label}">
    ${gearIcon(kind, marks)}<strong>${names[kind]}</strong>${gearDot(id)}
  </button>`;
}

/**
 * 同级闲置副本先合并，每三格为一个可横滑的整页，两个分组独立翻页。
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

/** @returns {string} 已穿戴按忍者图鉴顺序集中展示，闲置继续按品质及强化等级排序。 */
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
      ? gearGroups(s).idle.find((k) => s.equips[k].kind === item.kind && s.equips[k].lv === item.lv)
      : id;
  const row = $('.stockTile[data-do="select:' + key + '"]')?.closest('.stockGrid');
  if (row) row.parentElement.scrollLeft = row.offsetLeft;
}

/** @param {number} id 忍者或通灵兽编号。@returns {string} 碎片头像、名称和真实库存。 */
function shardCell(id) {
  const icon = id < 4 ? piece('v10.head' + id) : itemImage(id);
  return `<div class="shardCell">
    <span class="shardArt">${icon}${piece('art.stamp', 'shardSeal')}</span>
    <strong>${names[id]}碎片</strong><b>持有 ${fmt(owned(id).shards)}</b>
  </div>`;
}

/** @returns {string} 06L 卷轴、四列忍者碎片及两列通灵兽碎片，超出纸面的内容可纵向滚动。 */
function materials() {
  const shards = (group) => ids[group].filter(owned).map(shardCell).join('');
  return `<div class="materialsBook">
    <section><h3>修行卷轴</h3>
      <button class="scrollStock" data-do="nav:0" aria-label="修行卷轴 ${fmt(s.scrolls)}，前往忍者升级">
        <span>${itemImage(scrollId)}<b>×${resourceAmount(s.scrolls)}</b></span>
        <span><strong>修行卷轴</strong>忍者升级所需的修行道具。<br>点击前往忍者图鉴</span>
      </button>
    </section>
    <section><h3>忍者碎片</h3><div class="shardList">${shards(0)}</div></section>
    <section><h3>通灵兽碎片</h3><div class="shardList petShards">${shards(1)}</div></section>
  </div>`;
}
