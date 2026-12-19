'use strict';
let pickerScroll = 0;

/**
 * @param {{id:number,count:number}} stack 可操作的实际忍具及同级副本数。
 * @param {number|undefined} current 当前槽实例键。@param {number} bonus 当前加成。
 * @returns {string} 候选行。查看和换装是两个独立动作。
 */
function candidateRow({ id, count }, current, bonus) {
  const { kind, lv, star, owner } = s.equips[id];
  const value = gearValue(s, id);
  const diff = value - bonus;
  const change =
    current == null || !diff
      ? ''
      : `<span class="${diff > 0 ? 'better' : 'worse'}">${diff > 0 ? '↑' : '↓'}${Math.abs(diff)}</span>`;
  const worn = id === current;
  const transfer = owner != null && !worn;
  const action = worn ? '卸下' : transfer ? '转移' : current == null ? '装配' : '替换';
  const label = names[kind] + ' ' + star + '星 +' + lv;
  const ready = owner == null && hints.fillable[activeSlot].has(selected);
  const wornBy = owner == null ? '' : names[owner] + '穿戴';
  return `<div class="slotChoice">
    <button class="checkItem" data-do="copy:${id}" aria-label="查看${label}，${qualityNames[quality[kind]]}色品质 ${wornBy}">
      ${qualityIcon(kind, { stars: star, badges: count > 1 ? `<span class="copies">×${resourceAmount(count)}</span>` : '' })}
    </button>
    <div class="choiceTitle" title="${wornBy}">${names[kind]}<b>+${lv}</b></div>
    <span class="choiceValue" title="${wornBy} ${gearSlots[activeSlot].stat} +${value}">
      ${owner == null ? statPic(gearSlots[activeSlot].stat) : wearerFace(owner)}
      <b class="${owner == null ? '' : 'srOnly'}">+${value} ${change}</b></span>
    ${uiButton('copy:' + id, '养成' + gearDot(id), 'smallJade')}
    ${uiButton((transfer ? 'transfer:' : 'wear:') + id, action + growthDot(ready, '可装配'), worn ? 'smallRed' : 'smallGold')}
  </div>`;
}

/** @param {number} slot 武器 0、护具 1。@returns {void} 按装备状态排序并恢复原滚动位置。 */
function openSlot(slot) {
  activeSlot = slot;
  const { type, stat } = gearSlots[slot];
  const { equipped, idle, current } = slotCandidates(s, selected, slot);
  const bonus = current == null ? 0 : gearValue(s, current);
  const list = [equipped, idle]
    .map((keys, i) =>
      !keys.length
        ? ''
        : `<section class="slotGroup"><h3>${i ? '闲置' : '装备中'}</h3>
      ${gearStacks(keys)
        .map((stack) => candidateRow(stack, current, bonus))
        .join('')}</section>`,
    )
    .join('');
  openSheet(
    'candidates',
    '选择' + type,
    `<div class="slotSummary">${wearerFace(selected)}${statPic(stat)}当前${stat} <b class="${slot === 1 ? 'better' : ''}">+${bonus}</b></div>
     <div class="candidates scrollPaper">${list || '<p>暂无' + type + '，可通过转盘获得</p>'}</div>`,
    'picker',
  );
  $('.candidates').scrollTop = pickerScroll;
}

/** @param {number} id 将被转移的实例键。@returns {void} 确认前只说明来源、去向和替换结果。 */
function confirmTransfer(id) {
  const { kind, lv, star, owner } = s.equips[id];
  const previous = equippedItem(s, selected, slotOf(id));
  const replacement = previous == null ? '确认后将从原装备者身上卸下' : '原' + gearSlots[slotOf(id)].type + '将放回背包';
  openSheet(
    'transfer',
    '转移忍具',
    `<div class="moveArt">${itemImage(kind)}</div>${starBar(star, maxGearStars)}
      <div class="moveTitle">${names[kind]} <b>+${lv}</b></div>
      <div class="ownerSwap"><div title="${names[owner]}">${wearerFace(owner)}<span class="srOnly">${names[owner]}</span></div>
        ${piece('trim.transfer')}<div title="${names[selected]}">${wearerFace(selected)}<span class="srOnly">${names[selected]}</span></div></div>
      <p>${replacement}</p>
      <div class="twinKeys">${uiButton('close', '取消', 'blueKey')}${uiButton('wear:' + id, '确认转移', 'sunKey')}</div>`,
    'picker',
  );
}

/**
 * @param {number} id 忍具实例键。@param {boolean} full 两种进度都已满。
 * @param {boolean} [confirm] 升星确认时显示变化前后的星级。
 * @returns {string} 养成总览及确认页共用属性预览，与穿戴后实际加成同源。
 */
function gearPreview(id, full, confirm = false) {
  const { kind, lv, star, owner } = s.equips[id];
  const { stat, type } = gearSlots[slotOf(id)];
  const name = confirm
    ? `<div class="trainCompare"><strong>${names[kind]}</strong><b>${star} 星${piece('trim.gain')}<em>${star + 1} 星</em></b></div>`
    : `<div class="trainName">${names[kind]} <b>+${lv}</b></div>${starBar(star, maxGearStars)}`;
  const badge = !confirm && owner != null ? `<div title="${names[owner]}穿戴">${wearerFace(owner)}</div>` : '';
  const meta = `<span class="srOnly">${grade(kind)} ${type}，${owner == null ? '闲置' : names[owner] + '穿戴'}</span>`;
  return `<div class="trainArt">${itemImage(kind)}${badge}${meta}</div>
    ${name}
    <div class="trainStat">${statPic(stat)}${stat} <b>${full ? '+' : ''}${gearValue(s, id)}</b>
      ${full ? '' : piece('trim.gain') + '<strong>' + gearValue(s, id, 1) + '</strong>'}</div>`;
}

/** @param {number} id 忍具实例键。@returns {void} 两条养成路径独立报价，任一满级后仍可操作另一条。 */
function showGear(id) {
  inspectedGear = id;
  const { kind, lv, star } = s.equips[id];
  const level = gearUpgrade(s, id);
  const rank = gearStarUp(s, id);
  const materials = level.full
    ? `<strong>强化 +${lv} / ${maxGearLevel}</strong>`
    : `<div>${qualityIcon(stoneId)}强化石 ${quantity(level.material, level.have, level.cost)}</div>
       <div>${piece('money.coin')}铜钱 ${quantity('铜钱', s.gold, level.gold)}</div>`;
  const spare = rank.full
    ? `<strong>星级 ${star} / ${maxGearStars}</strong>`
    : `<div>${qualityIcon(kind)}同名忍具 ${quantity(rank.material, rank.have, rank.cost)}</div>`;
  openSheet(
    'gear',
    '忍具养成',
    `${gearPreview(id, level.full && rank.full)}
     <div class="forgeRow"><div class="forgeCosts">${materials}</div>
       ${uiButton('upgrade:0', level.full ? level.missing : level.title + growthDot(!level.missing, '可强化'), 'smallGold', level.full)}
     </div>
     <div class="forgeRow"><div class="forgeCosts">${spare}</div>
       ${uiButton('upgrade:1', rank.full ? rank.missing : rank.title + growthDot(!rank.missing, '可升星'), 'smallJade', rank.full)}
     </div>`,
    'train',
  );
}

/**
 * @param {number} [material] 升星确认选中的闲置实例键，强化时不传。
 * @returns {void} 重新核对库存，成功后同步装备栏、红点、货架与本地存档。
 */
function trainGear(material) {
  const rank = material != null;
  const u = improvement(s, inspectedGear, rank);
  if (!u.apply(material)) {
    const hint = u.full || rank ? '' : '，通关可获得';
    return toast((u.missing || '无法消耗这件忍具') + hint);
  }
  save();
  refreshDetail();
  showGear(inspectedGear);
  sound(1);
  const item = s.equips[inspectedGear];
  toast(rank ? '升星成功 ' + item.star + ' 星' : '强化成功 +' + item.lv);
}

/** @param {number} id 材料实例键。@returns {boolean} 消耗后是否会损失额外投入。 */
function investedGear(id) {
  const { lv, star } = s.equips[id];
  return lv > 1 || star > 1;
}

/** 展示可消耗的闲置同名忍具，默认选中最低星、最低强化的一件，尚未扣除。@returns {void} */
function chooseMaterial() {
  const u = gearStarUp(s, inspectedGear);
  if (u.missing) return toast(u.full ? u.missing : u.missing + '，转盘可获得');
  const stacks = gearStacks(u.candidates);
  const first = stacks[0].id;
  const choices = stacks
    .map(({ id, count }) => {
      const { kind, lv, star } = s.equips[id];
      return `<button class="sacrifice" data-do="material:${id}" aria-pressed="${id === first}">
      ${qualityIcon(kind)}
      <strong>${names[kind]} <b>+${lv}</b>${starBar(star, maxGearStars)}</strong><b>×${resourceAmount(count)}</b><span class="checkMark"></span>
    </button>`;
    })
    .join('');
  openSheet(
    'consume',
    '确认升星',
    `${gearPreview(inspectedGear, false, true)}
     <div class="chooseOne">消耗一件同名忍具</div>
     <div class="materialList scrollPaper">${choices}</div>
     <div class="lossWarning" ${investedGear(first) ? '' : 'hidden'}>已培养，消耗后不返还投入</div>
     <div class="twinKeys">${uiButton('close', '取消', 'ivoryKey')}${uiButton('consume:' + first, '确认升星', 'sunKey')}</div>`,
    'train',
  );
}

/** @param {number} id 选中材料的实例键。@returns {void} 仅切换勾选、投入预警与提交键。 */
function selectMaterial(id) {
  if (modal !== 'consume') return;
  const choice = $('.sacrifice[data-do="material:' + id + '"]');
  if (!choice) return;
  $('.sacrifice[aria-pressed="true"]').setAttribute('aria-pressed', 'false');
  choice.setAttribute('aria-pressed', 'true');
  $('.lossWarning').hidden = !investedGear(id);
  $('.trainSheet .sunKey').dataset.do = 'consume:' + id;
  choice.scrollIntoView({ block: 'nearest' });
}
