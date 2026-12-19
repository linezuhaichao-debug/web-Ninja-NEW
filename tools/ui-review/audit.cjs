'use strict';
/**
 * 只检查当前屏最上层。纸内长列表允许纵滚，货架允许横滑，固定栏必须完整可见。
 * @param {string} id 手册画面编号。@returns {void} 超出容器或热区不足时报出节点与画面号。
 */
module.exports = function auditScene(id) {
  const dialog = document.querySelector('.raidSheet') || document.querySelector('.raid') || document.querySelector('.sheet:not([inert]),.profile:not([inert]),.recapPage');
  const root = dialog || document.getElementById(id === '14L' ? 'opening' : 'app');
  const content = [
    '.sheetInside', '.infoPaper', '.abilityInfo', '.quest', '.cardLine', '.materialCosts>div',
    '.changeRow', '.entryBody>div', '.sacrifice', '.choiceValue', '.starChange', '.shardCell',
    '.settingRow', '.playerCard', '.holding', '.trainStat', '.grantList', '.twinKeys',
    '.rarityList', '.symbolChances', '.drawSummary', '.chances h3', '.spinExample', '.ruleIcons',
    '.raidTools', '.memberHead', '.inspectTabs', '.scrollRow', '.tomeText', '.ownedScrolls',
    '.partyMembers', '.partyLoot', '.scoutInfo', '.pickState', '.topStats', '.moreStats', '.recapKeys',
  ].join(',');
  const errors = [];
  if (id === '16C' || id === '16R') {
    const scene = root.querySelector('.portraitScene');
    if (!root.matches('.profile.viewing') || root.querySelector('.dossier').getClientRects().length ||
        !scene.querySelector(id === '16C' ? '.fullHero' : '.fullFox')?.getClientRects().length)
      errors.push('全屏立绘未显示或详情仍占位');
  }
  // 以设置弹窗的蒙黑为基准。调整阵容时，底层出战卷轴不能再叠加一层。
  if (root.matches('.sheet')) {
    const veils = [...document.querySelectorAll('#overlay .veil')];
    const masks = veils.map(el => getComputedStyle(el, '::before')).filter(style => style.content !== 'none');
    const active = root.closest('.veil');
    if (masks.length !== 1 || masks[0].backgroundColor !== 'rgba(8, 14, 39, 0.627)' ||
        masks[0].pointerEvents !== 'none' || getComputedStyle(active, '::before').content === 'none' ||
        Math.abs(parseFloat(masks[0].width) - active.clientWidth) > 1 ||
        Math.abs(parseFloat(masks[0].height) - active.clientHeight) > 1)
      errors.push('弹窗蒙黑重叠、缺失或与游戏设置不一致');
  }
  for (const el of root.querySelectorAll('button,.scrollPaper,' + content)) {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    const label = el.dataset.do || el.className || el.tagName;
    if (el.matches('button')) {
      if (r.width < 43.99 || r.height < 43.99) errors.push(label + ' 热区小于 44 像素');
      if (!el.closest('.rackTrack') && (r.left < -1 || r.right > innerWidth + 1))
        errors.push(label + ' 超出屏幕宽度');
      if (!el.closest('.scrollPaper') && (r.top < -1 || r.bottom > innerHeight + 1))
        errors.push(label + ' 超出屏幕高度');
    } else {
      if (el.scrollWidth > el.clientWidth + 1) errors.push(label + ' 横向溢出');
      // MoonDigits 的字形外框超出行高，普通文本行以子项布局框判断，裁剪层按实际卷动高度校验。
      if (!el.matches('.scrollPaper') && el.scrollHeight > el.clientHeight + 1) {
        const clipped = getComputedStyle(el).overflowY !== 'visible';
        const exceeds = [...el.children].some(item => item.getBoundingClientRect().bottom > r.bottom + 1);
        if (clipped || exceeds || el.matches('.sheetInside,.infoPaper')) errors.push(label + ' 纵向溢出');
      }
    }
  }
  if (id === '13L' && root.querySelector('.rarityList').getBoundingClientRect().bottom >
    root.querySelector('.chances').getBoundingClientRect().bottom + 1) errors.push('品质概率超出首屏');
  if (errors.length) throw Error([innerWidth, id, ...new Set(errors)].join(' '));
};
