'use strict';

/** @param {string} id 10-match 切图 ID。@returns {string} 网页相对路径或离线包 Blob URL。 */
function uiSource(id) {
  return window.moonriseImages?.[id] || 'assets/ui/' + id + '.webp';
}

/** @param {string} id 美术资源 ID。@param {string} cls 布局类。@returns {string} 无交互的装饰图。 */
function piece(id, cls = '') {
  return `<img class="uiPic ${cls}" alt="" draggable="false" src="${uiSource(id)}">`;
}

/** @param {number} value 原始库存量。@returns {string} 向下截断的顶栏数字，比较和扣费仍用整数。 */
function resourceAmount(value) {
  const units = ['', 'K', 'M', 'B', 'T'];
  let base = 1,
    tier = 0;
  while (value >= base * 1000 && tier < units.length - 1) {
    base *= 1000;
    tier++;
  }
  if (!tier) return String(value);
  const whole = Math.floor(value / base);
  const tenth = whole < 100 ? Math.floor((value % base) / (base / 10)) : 0;
  return String(whole) + (tenth ? '.' + tenth : '') + units[tier];
}

/** @param {number} id 图鉴编号。@returns {string} 动态头像与忍具图，编号不受背包实例键影响。 */
function itemImage(id) {
  if (id === stoneId) return '<span class="uiGear stoneArt"><svg viewBox="0 0 100 100" aria-hidden="true"><use href="#forgeStone"/></svg></span>';
  if (id < 12) {
    // 图鉴大卡与碎片小图同源。没有单独切图的通灵兽按图鉴编号取图集格子。
    const head = id < 4 ? 'v10.head' + id : {
      4: 'face.04', 5: 'face.05', 8: 'v10.beast0', 9: 'v10.beast1',
    }[id];
    return head ? piece(head, 'uiFace') : panels.portrait(id, 'uiFace');
  }
  const named = { 12: 'v10.shuriken', 14: 'v10.fanleaf', 18: 'v10.bloomcloak' };
  return piece(named[id] || 'item.' + id, 'uiGear');
}

/** @returns {string} 顶栏和玩家资料共用入口图标，图鉴与战斗仍按角色编号取图。 */
function playerFace() {
  const src = document.querySelector('link[rel="icon"]').href;
  return `<span class="coinFace"><img class="uiPic uiFace" alt="" draggable="false" src="${src}"></span>`;
}

/** @param {number} value 已点亮数量。@param {number} max 星槽数。@returns {string} 兼容灰度的星级指示。 */
function starBar(value, max = value) {
  return `<span class="starBar" role="img" aria-label="星级 ${value}/${max}">${Array.from(
    { length: max },
    (_, i) => piece('symbol.star', i < value ? '' : 'unlit'),
  ).join('')}</span>`;
}

/** @param {string} action 业务动作。@param {string} label 操作文字和图标。
 * @param {string} skin 按键外观。@param {boolean} disabled 禁用状态。@returns {string} 可聚焦按钮。 */
function uiButton(action, label, skin = 'primary', disabled = false) {
  return btn(action, label, 'uiButton ' + skin, disabled);
}

/** @param {string} label 材料名称。@param {number} have 当前库存。@param {number} need 消耗量。
 * @returns {string} 保留精确数值及不足标志的数量标签。 */
function quantity(label, have, need) {
  const description = label + '，持有 ' + fmt(have) + '，需要 ' + fmt(need);
  return `<strong class="quantity" aria-label="${description}" title="${description}"><b class="${have < need ? 'lacking' : ''}">${resourceAmount(have)}</b> / ${resourceAmount(need)}</strong>`;
}

/**
 * 在当前业务页面上方打开纸面弹窗。装配时保留人物和装配栏，避免每次选材料都重建立绘。
 * @param {string} id 弹窗 ID。@param {string} title 标题。@param {string} body 动态内容。
 * @param {string} [skin] 共用底框名。@param {string} [crown] 标题上方的插画。@returns {void}
 */
function openSheet(id, title, body, skin = id, crown = '') {
  modal = id;
  $('#toast').classList.remove('show');
  const detail = $('#overlay .profile');
  // 开奖和回看统一从底部返回，避免关闭章覆盖中奖标题。
  const dismiss = id === 'replay' || id === 'result'
    ? ''
    : `<button class="sealClose" data-do="close" aria-label="关闭">${piece('art.token')}${piece('mark.cross')}</button>`;
  if (detail) detail.inert = true;
  const parent = id === 'swap' && $('#overlay .partySheet');
  if (parent) parent.inert = true;
  else $('#overlay .backdrop')?.remove();
  $('#overlay').insertAdjacentHTML(
    'beforeend',
    `<div class="backdrop veil" data-do="close">
      <section role="dialog" tabindex="-1" aria-modal="true" aria-label="${title}" data-modal="${id}" class="panel sheet ${skin}Sheet">
        ${crown}<h2 class="sheetHeading">${title}</h2>
        ${dismiss}
        <div class="sheetInside">${body}</div>
      </section>
    </div>`,
  );
  const sheet = $('#overlay .sheet:not([inert])');
  const focus = dismiss || document.activeElement?.matches(':focus-visible')
    ? sheet.querySelector('button[data-do="close"]')
    : sheet;
  focus.focus({ preventScroll: true });
}

/**
 * 对照纸卷中可见范围绘制滚动位置，短列表自动收起指示。仅持有当前弹窗的滚动区。
 * @param {HTMLElement} list 已插入页面的可滚动列表。
 * @returns {void} 列表本身保留浏览器原生触摸、滚轮与键盘滚动。
 */
function markScrollPosition(list) {
  const track = document.createElement('span');
  track.className = 'paperTrack';
  track.setAttribute('aria-hidden', 'true');
  list.after(track);
  function sync() {
    const height = list.clientHeight;
    const max = list.scrollHeight - height;
    track.hidden = max <= 1;
    if (track.hidden) return;
    const portion = Math.max(.06, height / list.scrollHeight);
    track.style.setProperty('--length', portion * 100 + '%');
    track.style.setProperty('--offset', Math.max(0, Math.min(1, list.scrollTop / max)) * (1 - portion) * 100 + '%');
  }
  list.addEventListener('scroll', sync, { passive: true });
  const bounds = new ResizeObserver(() => {
    if (!list.isConnected) bounds.disconnect();
    else sync();
  });
  bounds.observe(list);
  sync();
}
