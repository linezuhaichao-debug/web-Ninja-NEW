'use strict';
let pickerScroll = 0;

/**
 * @param {{id:number,count:number}} stack 可操作的实际忍具及同级副本数。
 * @param {number|undefined} current 当前槽实例键。@param {number} bonus 当前加成。
 * @returns {string} 候选行。查看和换装是两个独立动作。
 */
function candidateRow({ id, count }, current, bonus) {
  const { kind, lv, owner } = s.equips[id];
  const value = gearValue(s, id);
  const diff = value - bonus;
  const change =
    current == null || !diff
      ? ''
      : `<span class="${diff > 0 ? 'better' : 'worse'}">${diff > 0 ? '↑' : '↓'}${Math.abs(diff)}</span>`;
  const worn = id === current;
  const transfer = owner != null && !worn;
  const action = worn ? '卸下' : transfer ? '转移' : current == null ? '装配' : '替换';
  const label = names[kind] + ' +' + lv;
  const ready = owner == null && hints.fillable[activeSlot].has(selected);
  const wornBy = owner == null ? '' : names[owner] + '穿戴';
  return `<div class="slotChoice">
    <button class="checkItem" data-do="copy:${id}" aria-label="查看${label} ${wornBy}">
      ${gearIcon(kind, count > 1 ? `<span class="copies">×${resourceAmount(count)}</span>` : '')}
    </button>
    <div class="choiceTitle" title="${wornBy}">${names[kind]}<b>+${lv}</b></div>
    <span class="choiceValue" title="${wornBy} ${gearSlots[activeSlot].stat} +${value}">
      ${owner == null ? statPic(gearSlots[activeSlot].stat) : roundFace(owner)}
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
    `<div class="slotSummary">${roundFace(selected)}${statPic(stat)}当前${stat} <b class="${slot === 1 ? 'better' : ''}">+${bonus}</b></div>
     <div class="candidates scrollPaper">${list || '<p>暂无' + type + '，可通过转盘获得</p>'}</div>`,
    'picker',
  );
  $('.candidates').scrollTop = pickerScroll;
}

/** @param {number} id 将被转移的实例键。@returns {void} 确认前只说明来源、去向和替换结果。 */
function confirmTransfer(id) {
  const { kind, lv, owner } = s.equips[id];
  const previous = equippedItem(s, selected, slotOf(id));
  const replacement = previous == null ? '确认后将从原装备者身上卸下' : '原' + gearSlots[slotOf(id)].type + '将放回背包';
  openSheet(
    'transfer',
    '转移忍具',
    `<div class="moveArt">${itemImage(kind)}</div>
      <div class="moveTitle">${names[kind]} <b>+${lv}</b></div>
      <div class="ownerSwap"><div title="${names[owner]}">${roundFace(owner)}<span class="srOnly">${names[owner]}</span></div>
        ${piece('trim.transfer')}<div title="${names[selected]}">${roundFace(selected)}<span class="srOnly">${names[selected]}</span></div></div>
      <p>${replacement}</p>
      <div class="twinKeys">${uiButton('close', '取消', 'blueKey')}${uiButton('wear:' + id, '确认转移', 'sunKey')}</div>`,
    'picker',
  );
}

/** @param {number} id 忍具实例键。@param {boolean} full 是否已满级。
 * @param {boolean} [confirm] 确认页并排列出当前和目标强化等级。
 * @returns {string} 概览和确认界面共用的属性对比。 */
function gearPreview(id, full, confirm = false) {
  const { kind, lv, owner } = s.equips[id];
  const { stat, type } = gearSlots[slotOf(id)];
  const value = gearValue(s, id);
  const next = value + gear[kind - 12][2];
  const name = confirm
    ? `<div class="trainCompare"><strong>${names[kind]}</strong><b>+${lv}${piece('trim.gain')}<em>+${lv + 1}</em></b></div>`
    : `<div class="trainName">${names[kind]} <b>+${lv}</b></div>`;
  const badge = !confirm && !full && owner != null ? `<div title="${names[owner]}穿戴">${roundFace(owner)}</div>` : '';
  const meta = `<span class="srOnly">${grade(kind)} ${type}，${owner == null ? '闲置' : names[owner] + '穿戴'}</span>`;
  return `<div class="trainArt">${itemImage(kind)}${badge}${meta}</div>
    ${name}
    <div class="trainStat">${statPic(stat)}${stat} <b>${full ? '+' : ''}${value}</b>
      ${full ? '' : piece('trim.gain') + '<strong>' + next + '</strong>'}</div>`;
}

/** @param {number} id 忍具实例键。@returns {void} 从背包和装配页共用强化预览。 */
function showGear(id) {
  inspectedGear = id;
  const u = gearUpgrade(s, id);
  const { kind, lv } = s.equips[id];
  const material = kind === 12 ? piece('mount.steel') : itemImage(kind);
  const expenses = u.full
    ? ''
    : `<div class="forgeCosts">
      <div>${material}闲置同名忍具 ${quantity(u.material, u.have, u.cost)}</div>
      <div>${piece('money.coin')}铜钱 ${quantity('铜钱', s.gold, u.gold)}</div>
    </div>`;
  const label = u.full ? `<span class="laurels">${piece('trim.laurel')}✓ 已满级${piece('trim.laurel')}</span>` : '强化' + gearDot(id);
  openSheet(
    'gear',
    '忍具养成',
    `${gearPreview(id, u.full)}<div class="trainProgress">强化进度 <b>${lv}/12</b>
      ${u.full ? starBar(6) + starBar(6) : starBar(lv, 12)}</div>
      ${expenses}${uiButton('upgrade:0', label, 'primary', u.full)}`,
    'train',
  );
}

/** 展示可消耗的闲置副本，默认选中最低级的一件，尚未扣除。@returns {void} */
function chooseMaterial() {
  const u = gearUpgrade(s, inspectedGear);
  if (u.missing) return toast(u.missing);
  const stacks = gearStacks(u.candidates);
  const first = stacks[0].id;
  const choices = stacks
    .map(({ id, count }) => {
      const { kind, lv } = s.equips[id];
      return `<button class="sacrifice" data-do="material:${id}" aria-pressed="${id === first}">
      <span class="materialIcon">${kind === 12 ? piece('mount.steel') : itemImage(kind)}<b>+${lv}</b></span>
      <strong>${names[kind]} <b>+${lv}</b></strong><b>×${resourceAmount(count)}</b><span class="checkMark"></span>
    </button>`;
    })
    .join('');
  openSheet(
    'consume',
    '确认强化',
    `${gearPreview(inspectedGear, false, true)}
     <div class="chooseOne">强化材料</div>
     <div class="materialList scrollPaper">${choices}</div>
     <div class="lossWarning" ${s.equips[first].lv === 1 ? 'hidden' : ''}>材料已强化，消耗后不返还投入</div>
     <div class="payment">${piece('money.coin')}消耗铜钱 <b>${fmt(u.gold)}</b></div>
     <div class="twinKeys">${uiButton('close', '取消', 'ivoryKey')}${uiButton('consume:' + first, '确认强化', 'sunKey')}</div>`,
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
  $('.lossWarning').hidden = s.equips[id].lv === 1;
  $('.trainSheet .sunKey').dataset.do = 'consume:' + id;
  choice.scrollIntoView({ block: 'nearest' });
}
