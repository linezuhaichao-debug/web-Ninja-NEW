'use strict';

/**
 * 同一个编号在详情、装配和放大时使用相应构图。没有独立原画的藏品继续播放现有角色画布。
 * @param {number} id 图鉴编号。@returns {string} 对应角色的分层立绘或动态画布。
 */
function characterArt(id) {
  const layers = {
    0: [['art.hero', 'heroBust'], ['v10.equipduo', 'equippedPose'], ['art.akafull', 'fullHero']],
    8: [['art.fox', 'foxRest'], ['v10.wispfox', 'fullFox']],
  }[id];
  if (!layers) return `<canvas class="figure" role="img" aria-label="${names[id]}动态立绘"></canvas>`;
  return `<div class="characterArt" role="img" aria-label="${names[id]}立绘">
    ${layers.map(([art, cls]) => piece(art, cls)).join('')}</div>
    <button class="poseToggle" data-do="pose" aria-label="切换动态立绘" aria-pressed="false"></button>`;
}

/** @param {number} value 实际阶级或技能威力。@returns {string} 使用独立数字切片，读屏保留原值。 */
function spiritNumber(value) {
  const digits = String(value).split('').map(n => piece('spirit.digit' + n)).join('');
  return `<span class="spiritDigits"><span class="srOnly">${value}</span>${digits}</span>`;
}

/** @param {number} id 角色编号。@returns {string} 名签、职业和当前成长状态。 */
function profileInfo(id) {
  const obj = owned(id);
  const tier = quality[id];
  const gem = `<svg class="qualityGem q${tier}" data-kind="${id}" data-tier="${tier}" viewBox="0 0 24 24"
    role="img" aria-label="${qualityNames[tier]}色品质"><use href="#tierJewel"/></svg>`;
  if (id >= 7 || profileTab === 3) {
    return `<div class="nameScroll">${gem}${names[id]}</div>` + (obj?.rank ? starBar(obj.rank) : '');
  }
  return `<div class="nameInk">${names[id]}</div>
    <div class="heroLabels"><b>${gem}${heroes[id][1]}</b>
      ${obj ? `<div><strong>Lv. ${obj.lv}</strong>${starBar(obj.star)}</div>` : ''}
    </div>`;
}

/** @param {string} name 属性名称。@returns {string} 与装配、养成共用的属性图。 */
function statPic(name) {
  return piece({ 攻击: 'nav.battle', 生命: 'trim.heart', 等级: 'trim.levelUp' }[name], 'statPic');
}

/** @param {number} id 忍者或通灵兽 ID。@returns {string} 已穿戴加成后的属性、技能及可用操作。 */
function profileOverview(id) {
  const obj = owned(id),
    hero = id < 6;
  const [, skill, desc, base] = hero ? heroes[id].slice(1) : petInfo(id);
  const { atk, hp } = hero ? (obj ? stats(s, id) : { atk: base, hp: heroes[id][5] }) : {};
  const attributes = hero
    ? `<div class="heroStats"><div>${statPic('攻击')}攻击<b>${atk}</b></div>
        <div>${statPic('生命')}生命<b>${hp}</b></div></div>`
    : `<div class="spiritValue"><span class="srOnly">威力</span>${piece('spirit.power')}${spiritNumber(obj ? petValue(s, id) : base)}</div>`;
  const action = !obj
    ? uiButton('nav:2', '前往转盘')
    : hero
      ? ''
      : uiButton('pet:' + id, inTeam(id) ? '已出战' : '设为出战', 'primary', inTeam(id));
  const image =
    id === 0 || id === 8 ? piece(id === 0 ? 'detail.flamecut' : 'detail.spiritfire') : skillIcon(skill);
  return `${attributes}<div class="abilityInfo">
    <span class="abilityFrame">${image}</span><div><strong>${skill}</strong><p>${desc}</p></div>
    </div>${action}`;
}

/** @param {string} stat 属性名。@param {number} now 当前值。@param {number} after 下一值。
 * @returns {string} 属性和箭头，无变化时不标上升。 */
function statChange(stat, now, after) {
  if (stat === '阶级' || stat === '技能威力') {
    const label = stat === '阶级' ? 'spirit.rank' : 'spirit.skillPower';
    return `<div class="changeRow"><span><span class="srOnly">${stat}</span>${piece(label)}</span>
      <b>${spiritNumber(now)}</b>${piece('detail.step')}<strong>${spiritNumber(after)}</strong></div>`;
  }
  const label = stat === '星级' ? stat : statPic(stat) + stat;
  return `<div class="changeRow"><span>${label}</span><b>${now}</b>${piece('detail.step')}<strong>${after}</strong>
    <span>${after > now ? '↑' : ''}</span></div>`;
}

/**
 * 只替换副本内目标角色的一个成长字段，预览和实际扣费复用 game.js 的属性与消耗计算。
 * @param {number} id 角色编号。@param {boolean} star 是否进阶。@returns {string} 成长预览及材料。
 */
function growthView(id, star) {
  const u = improvement(s, id, star);
  const hero = id < 6;
  const key = hero ? (star ? 'star' : 'lv') : 'rank';
  const label = hero ? (star ? '星级' : '等级') : '阶级';
  const source = hero ? 'roster' : 'pets';
  const obj = owned(id),
    next = { ...obj, [key]: obj[key] + Number(!u.full) };
  const preview = { ...s, [source]: { ...s[source], [id]: next } };
  let changes =
    hero && star && !u.full
      ? `<div class="starChange">${starBar(obj.star)}${piece('detail.step')}${starBar(next.star)}</div>`
      : statChange(label, obj[key], next[key]);
  if (hero) {
    const a = stats(s, id),
      b = stats(preview, id);
    changes += statChange('攻击', a.atk, b.atk) + statChange('生命', a.hp, b.hp);
  } else changes += statChange('技能威力', petValue(s, id), petValue(preview, id));
  const rows = `<div class="changeList ${u.full ? 'atLimit' : ''}">${changes}</div>`;
  if (u.full) return rows + `<strong class="growthCap">已达最高${label}</strong>`;
  return `${rows}
    ${hero ? `<strong class="expenseName">${u.title}消耗</strong>` : ''}
    <div class="materialCosts">
      <div>${qualityIcon(star ? id : scrollId, { shard: star })}<span>${u.material}${quantity(u.material, u.have, u.cost)}</span></div>
      <div>${currencyFrame('gold')}<span>铜钱${quantity('铜钱', s.gold, u.gold)}</span></div>
    </div>
    ${uiButton('upgrade:' + Number(star), '确认' + u.title + growthDot(!u.missing, '可' + u.title))}`;
}

/** @param {number} hero 忍者编号。@returns {string} 装配后的总属性、两个独立槽位和操作提示。 */
function loadout(hero) {
  const { atk, hp } = stats(s, hero);
  const slots = gearSlots
    .map(({ type, stat }, slot) => {
      const key = equippedItem(s, hero, slot);
      const item = s.equips[key];
      const label = item ? names[item.kind] + ' ' + item.star + '星 +' + item.lv : type;
      const tip = type + '，' + (item ? label + '，' + stat + ' +' + gearValue(s, key) : '点击装配');
      const image = item ? qualityIcon(item.kind, { stars: item.star }) : piece('mount.plus');
      return `<button data-do="slot:${slot}" class="mountSlot ${item ? 'filled' : ''}" aria-label="${tip}" title="${tip}">
      ${image}<strong>${item ? names[item.kind] + ' <b>+' + item.lv + '</b>' : label}</strong>
      ${item ? gearDot(key) : growthDot(hints.fillable[slot].has(hero), '可装配' + type)}</button>`;
    })
    .join('');
  return `<h3>忍具装配</h3>
    <div class="mountedStats">${statPic('攻击')}攻击<b>${atk}</b><i></i>${statPic('生命')}生命<b>${hp}</b></div>
    <div class="mountSlots">${slots}</div>`;
}

/** @param {number} id 图鉴编号。@returns {string} 根据角色类型和拥有状态限制页签及其红点。 */
function profilePanel(id) {
  const hero = id < 6;
  const keys = hero ? [0, 1, 2, 3] : [0, 2];
  const titles = ['详情', '升级', '进阶', '装配'];
  const canEquip = hints.fillable.some((slot) => slot.has(id));
  const dot = [
    false,
    hints.level.has(id),
    (hero ? hints.star : hints.pets).has(id),
    canEquip || hints.owners.has(id),
  ];
  const content =
    profileTab === 0
      ? profileOverview(id)
      : profileTab === 3
        ? loadout(id)
        : growthView(id, profileTab === 2);
  const controls = keys
    .map(
      (key) =>
        `<button data-do="profile:${key}" aria-pressed="${key === profileTab}" ${!owned(id) && key ? 'disabled' : ''}>${titles[key]}
      ${growthDot(dot[key], key === 3 && !canEquip ? '忍具可强化或升星' : '可' + titles[key])}</button>`,
    )
    .join('');
  const locked = `<strong class="lockedSeal">${piece('trim.lock')}未获得</strong>`;
  const tabs = `<div class="paperTabs">${controls}</div>`;
  return (
    `<div class="infoPaper">${!hero && !owned(id) ? locked : ''}${content}</div>` +
    (hero && !owned(id) ? locked : tabs)
  );
}

/** 仅在切换藏品时挂载立绘，页签和培养操作复用已在播放的画布。@returns {void} */
function showDetail() {
  if (selected >= 12) return showGear(selected);
  modal = 'detail';
  const current = $('#overlay .profile');
  if (current?.dataset.id === String(selected)) {
    $('#overlay .veil')?.remove();
    current.inert = false;
    changeProfileTab(profileTab);
    current.querySelector('[data-do="slot:' + activeSlot + '"]')?.focus({ preventScroll: true });
    return;
  }
  const hero = selected < 6;
  $('#overlay').innerHTML =
    `<section role="dialog" aria-modal="true" aria-label="${names[selected]}" data-id="${selected}"
    class="profile moonUI ${hero ? 'heroPage' : 'spiritPage'} ${owned(selected) ? '' : 'lockedPage'}">
    <div class="portraitScene">
      ${characterArt(selected)}
      <div class="portraitLabel"></div>
    </div>
    <div class="portraitBar">
      <button data-do="backProfile" aria-label="返回">${piece('mount.arrow')}<span>返回</span></button>
      ${hero ? '' : '<strong>通灵兽收藏</strong>'}
      <button data-do="viewFigure" class="viewFigure" aria-label="查看完整立绘" aria-pressed="false">
        ${piece('mount.lens')}<span>放大</span></button>
    </div>
    <div class="dossier"></div>
  </section>`;
  changeProfileTab(profileTab);
  if ($('.figure')) animateFigure($('.figure'), selected);
}

/** @param {number} tab 0 详情，1 升级，2 进阶，3 装配。@returns {void} */
function changeProfileTab(tab) {
  profileTab = tab;
  $('.profile').dataset.tab = tab;
  $('.dossier').innerHTML = profilePanel(selected);
  $('.portraitLabel').innerHTML = profileInfo(selected);
  $('#toast').classList.remove('show');
}

/** 立绘展示时优先返回当前页签。@returns {void} */
function returnProfile() {
  if ($('.profile').classList.contains('viewing')) return toggleFigure();
  closeModal();
}

/**
 * 在原画上轻触可切换原有动态收藏。离开全屏就卸下画布，原动画播放器会自动停止。
 * @returns {void} 不修改图鉴所选角色和培养状态。
 */
function togglePortraitMotion() {
  const toggle = $('.profile.viewing .poseToggle');
  if (!toggle) return;
  const figure = $('.portraitScene .figure');
  toggle.setAttribute('aria-pressed', String(!figure));
  if (figure) return figure.remove();
  const canvas = document.createElement('canvas');
  canvas.className = 'figure';
  $('.portraitScene').append(canvas);
  animateFigure(canvas, selected);
  canvas.click();
}

/** 切换全屏立绘和浏览面板，保留选中的角色和页签。@returns {void} */
function toggleFigure() {
  if ($('.poseToggle[aria-pressed="true"]')) togglePortraitMotion();
  const viewing = $('.profile').classList.toggle('viewing');
  $('.viewFigure').setAttribute('aria-pressed', viewing);
  $('.viewFigure').setAttribute('aria-label', viewing ? '退出立绘展示' : '查看完整立绘');
  $('.viewFigure img').src = uiSource(viewing ? 'glyph.expand' : 'mount.lens');
}
