'use strict';

// 120 单位的方形底座。底纹、金属包角和星托各定义一次，页面只引用需要的层。
// 同一套路径覆盖 30px 的记录缩略图到 160px 的宽屏背包。颜色由使用处的品质变量继承。
document.body.insertAdjacentHTML('afterbegin', `
  <svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" aria-hidden="true" style="position:absolute">
    <defs>
      <g id="itemField">
        <path fill="var(--ink)" d="M16 2H104L119 17V103L104 119H16L1 103V17Z"/>
        <path fill="var(--shade)" d="M17 5H103L116 18V102L103 115H17L4 102V18Z"/>
        <path fill="var(--glaze)" d="M11 19L19 11H101L109 19V99L101 107H19L11 99Z"/>
        <path fill="var(--tier)" d="M11 32L19 17L51 11H101L109 19V59L96 75L79 85L49 94L11 94Z"/>
        <path fill="white" opacity=".34" d="M12 56L46 42L22 14L48 29L43 11H53L61 27L75 11H83L76 31L108 21L82 45L109 46L91 56L107 68L77 66L86 87L59 74L39 95L42 70L12 83L32 60Z"/>
        <path fill="white" opacity=".4" d="M13 25L24 14H46Q24 20 14 44ZM26 78Q45 63 66 64L38 74L76 68Q37 83 17 89Z"/>
        <path fill="var(--shade)" opacity=".35" d="M11 90Q14 74 27 75C38 75 39 87 30 87Q24 87 24 81Q28 86 31 82C28 74 12 86 26 91L48 91L40 97H11ZM109 66Q101 57 94 63Q85 68 91 76Q99 81 101 72Q96 77 94 72Q94 65 103 68C114 85 78 88 63 91H109Z"/>
      </g>
      <g id="itemCorner">
        <path fill="#6c361d" stroke="#241622" stroke-width="2.1" d="M2 28L1 16L16 1L30 2L24 8L16 10L9 17L8 23Z"/>
        <path fill="var(--gold)" d="M2 23V16L16 2H28L21 6L14 7L6 16Z"/>
        <path fill="var(--paper)" d="M3 17L16 2H25L17 4L9 13Z"/>
        <path fill="#df801e" d="M6 16L15 7L23 6L15 9L9 15L7 22Z"/>
        <path fill="var(--ink)" d="M8 10L11 7L14 10L11 13Z"/>
        <path fill="var(--paper)" d="M9 9L11 7L13 9L11 11Z"/>
      </g>
      <g id="itemRim" stroke-linejoin="round">
        <path fill="none" stroke="var(--ink)" stroke-width="2.3" d="M19 10H101L110 19V99L101 108H19L10 99V19Z"/>
        <path fill="var(--tier)" d="M4 18L17 4H103L116 18V101L103 113H17L4 101ZM9 19V99L19 109H101L111 99V19L101 9H19Z"/>
        <path fill="var(--shade)" opacity=".8" d="M116 17V101L104 114H17L8 104L20 110H100L111 99Z"/>
        <path fill="white" opacity=".86" d="M6 62L4 21L19 4H71L59 6H20L7 20ZM83 4H102L111 14L101 6Z"/>
        <path fill="var(--glaze)" d="M20 8H100L111 19L99 10H18ZM8 91L6 74V35L8 24Z"/>
        <use href="#itemCorner"/>
        <use href="#itemCorner" transform="translate(120 0) scale(-1 1)"/>
        <use href="#itemCorner" transform="translate(0 118) scale(1 -1)"/>
        <use href="#itemCorner" transform="translate(120 118) scale(-1)"/>
        <path fill="white" d="M26 3L27 5L33 6L27 7L26 12L25 7L20 6L25 5Z"/>
      </g>
      <!-- 头像画面通常铺满方框，额外留一圈珐琅色带，避免被角色服饰的固有色干扰。 -->
      <g id="faceRim">
        <use href="#itemRim"/>
        <path fill="var(--tier)" stroke="var(--ink)" stroke-width="1.5" fill-rule="evenodd"
          d="M10 19L19 10H101L110 19V99L101 109H19L10 99ZM14 22L22 14H98L106 22V96L98 105H22L14 96Z"/>
      </g>
      <g id="tierJewel" stroke-linejoin="round">
        <path fill="var(--gold)" stroke="var(--ink)" stroke-width="1.6" d="M12 1L23 12L12 23L1 12Z"/>
        <path fill="var(--tier)" stroke="var(--ink)" stroke-width="1.6" d="M12 4L20 12L12 20L4 12Z"/>
        <path fill="white" opacity=".85" d="M6 12L12 6L11 10Z"/>
        <path fill="var(--shade)" d="M7 14L14 14L18 11L12 19Z"/>
      </g>
      <!-- 绘马保留斜肩和吊扣，珐琅面与方框继承同一品质色，底角共用金属包边。 -->
      <g id="portraitRim" stroke-linejoin="round">
        <path fill="var(--shade)" stroke="var(--ink)" stroke-width="2" fill-rule="evenodd"
          d="M1 32L7 25L80 7L153 25L159 32V123L146 137H14L1 123ZM9 35L14 31L80 15L146 31L151 35V119L142 128H18L9 119Z"/>
        <path fill="var(--tier)" fill-rule="evenodd"
          d="M2 31L7 26L80 8L153 26L158 31V121L146 133H14L2 121ZM7 34L13 29L80 13L147 29L153 34V120L144 129H16L7 120Z"/>
        <path fill="white" opacity=".88" d="M2 74V32L8 26L70 10L49 18L9 28L4 33ZM89 11L152 26L156 30L148 27Z"/>
        <path fill="var(--glaze)" d="M156 40L157 118L151 125L154 119ZM17 131H144L141 134H19Z"/>
        <use href="#itemCorner" transform="translate(0 137) scale(.88 -.88)"/>
        <use href="#itemCorner" transform="translate(160 137) scale(-.88)"/>
        <path fill="var(--gold)" stroke="var(--ink)" stroke-width="1.6"
          d="M2 52V31L8 25L28 20L21 27L12 30L7 36L6 45ZM158 52V31L152 25L132 20L139 27L148 30L153 36L154 45Z"/>
        <path fill="var(--paper)" d="M3 39V32L9 26L25 22L10 28L5 33ZM137 22L151 26L157 32L152 29Z"/>
        <path fill="var(--ink)" d="M8 28L11 25L14 28L11 31ZM146 28L149 25L152 28L149 31Z"/>
        <use href="#tierJewel" x="68"/>
      </g>
      <g id="itemStars" stroke-linejoin="round">
        <path fill="var(--night)" stroke="var(--ink)" stroke-width="2"
          d="M8 96L25 92H95L112 96L106 104L109 109L96 113H24L11 109L14 104Z"/>
        <path fill="var(--tier)" d="M10 97L26 93H94L110 97L88 95H32ZM17 109L37 111H83L103 109L94 112H26Z"/>
        <path fill="var(--gold)" d="M10 97L18 100L15 104ZM110 97L102 100L105 104Z"/>
      </g>
    </defs>
  </svg>`);

/**
 * @param {number} id 图鉴编号。忍具实例必须先取 kind，不用实例键、强化等级或奖池次序推断品质。
 * @param {object} [options] 大图标可显示品质星级，小图标可附加数量或首获标记。
 * @param {boolean} [options.stars] 是否在下沿显示五档品质。
 * @param {boolean} [options.shard] 碎片沿用角色框，额外标注拼图片。
 * @param {string} [options.badges] 业务层提供的角标。@returns {string} 方形品质图标。
 */
function qualityIcon(id, { stars = false, shard = false, badges = '' } = {}) {
  const tier = quality[id];
  const equipment = id >= 12 && id < scrollId;
  const rank = equipment && stars;
  // 卷轴是无品质的通用消耗品，使用雾蓝底座，不虚构品质或星级。
  const scroll = id === scrollId;
  const classes = scroll ? 'scrollSquare' : 'q' + tier + (equipment ? ' gearSquare' : ' portraitSquare');
  const label = names[id] + (shard ? '碎片' : '') + (scroll ? '' : ' · ' + qualityNames[tier] + '色品质');
  return `<span class="itemFrame ${classes}${rank ? ' ranked' : ''}" data-kind="${id}" data-tier="${tier ?? 'none'}" title="${label}" role="img" aria-label="${label}">
    <svg viewBox="0 0 120 120" aria-hidden="true"><use href="#itemField"/></svg>
    ${itemImage(id)}
    <svg viewBox="0 0 120 120" aria-hidden="true"><use href="#${id < 12 ? 'faceRim' : 'itemRim'}"/>${rank ? '<use href="#itemStars"/>' : ''}</svg>
    ${rank ? starBar(tier + 1, qualityNames.length) : ''}${shard ? piece('art.stamp', 'shardSeal') : ''}${badges}
  </span>`;
}

/** @param {number} id 忍具穿戴者。@returns {string} 与出战小队同款的品质头像。 */
function wearerFace(id) {
  return `<span class="coinFace wearerFace">${qualityIcon(id)}</span>`;
}
