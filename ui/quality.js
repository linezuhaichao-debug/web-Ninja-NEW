'use strict';

// 120 单位的方形底座。底纹、金属包角和星托各定义一次，页面只引用需要的层。
// 同一套路径覆盖 30px 的记录缩略图到 160px 的宽屏背包。颜色由使用处的品质变量继承。
document.body.insertAdjacentHTML('afterbegin', `
  <svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" aria-hidden="true" style="position:absolute">
    <defs>
      <g id="itemField">
        <path fill="var(--ink)" d="M16 2H104L118 16V104L104 118H16L2 104V16Z"/>
        <path fill="var(--shade)" d="M17 4H103L116 17V103L103 116H17L4 103V17Z"/>
        <path fill="var(--glaze)" d="M11 19L19 11H101L109 19V101L101 109H19L11 101Z"/>
      </g>
      <g id="cloudField">
        <path fill="var(--tier)" d="M11 32L19 17L51 11H101L109 19V59L96 75L79 85L49 94L11 94Z"/>
        <path fill="white" opacity=".34" d="M12 56L46 42L22 14L48 29L43 11H53L61 27L75 11H83L76 31L108 21L82 45L109 46L91 56L107 68L77 66L86 87L59 74L39 95L42 70L12 83L32 60Z"/>
        <path fill="white" opacity=".4" d="M13 25L24 14H46Q24 20 14 44ZM26 78Q45 63 66 64L38 74L76 68Q37 83 17 89Z"/>
        <path fill="var(--shade)" opacity=".35" d="M11 90Q14 74 27 75C38 75 39 87 30 87Q24 87 24 81Q28 86 31 82C28 74 12 86 26 91L48 91L40 97H11ZM109 66Q101 57 94 63Q85 68 91 76Q99 81 101 72Q96 77 94 72Q94 65 103 68C114 85 78 88 63 91H109Z"/>
      </g>
      <!-- 橙档用金黄放射切面衬托主图，左右两道亮缘让小尺寸和灰度下也能辨认。 -->
      <g id="sunField">
        <path fill="var(--tier)" d="M11 19L19 11H101L109 19V66L91 87L63 95L11 81Z"/>
        <path fill="var(--gold)" d="M11 26L41 34L26 11H49L57 30L75 11H94L78 36L109 25V41L89 53L109 66L80 67L94 88L68 74L59 99L46 74L15 84L32 65L11 63L26 45Z"/>
        <path fill="var(--paper)" d="M13 41L43 48L27 22L60 44L99 17L76 51L101 55L69 63L60 86L46 62L21 69L38 54Z"/>
        <path fill="var(--shade)" d="M11 86L30 95L24 91L65 101L109 78V101L101 109H19L11 101Z"/>
        <path fill="var(--paper)" d="M15 21L23 14H44L25 18L15 28Z"/>
      </g>
      <g id="sunGlints">
        <path fill="var(--paper)" d="M30 5H58L46 9H25ZM73 5H82L77 9H67ZM4 48L9 33V54L4 64ZM111 75L116 64V87L111 95ZM65 111H91L83 116H57Z"/>
        <path fill="white" d="M18 25L21 34L29 36L21 38L18 49L16 38L9 36L16 34ZM104 59L106 66L113 68L106 70L104 79L102 70L96 68L102 66Z"/>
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
        <path fill="none" stroke="var(--ink)" stroke-width="2.3" d="M19 10H101L110 19V101L101 110H19L10 101V19Z"/>
        <path fill="var(--metal,var(--tier))" d="M4 17L17 4H103L116 17V103L103 116H17L4 103ZM9 19V101L19 111H101L111 101V19L101 9H19Z"/>
        <path fill="var(--shade)" opacity=".55" d="M116 17V103L103 116H17L14 113H102L113 102Z"/>
        <path fill="white" opacity=".86" d="M6 62L4 21L19 4H71L59 6H20L7 20ZM83 4H102L111 14L101 6Z"/>
        <path fill="var(--glaze)" d="M20 8H100L111 19L99 10H18ZM8 91L6 74V35L8 24Z"/>
        <use href="#itemCorner"/>
        <use href="#itemCorner" transform="translate(120 0) scale(-1 1)"/>
        <use href="#itemCorner" transform="translate(0 120) scale(1 -1)"/>
        <use href="#itemCorner" transform="translate(120 120) scale(-1)"/>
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
      <!-- 只重映射原金框的金属色。每行 RGB 系数之和为 1，保留黑色墨线、白色反光以及透明度。 -->
      <filter id="rimSilver" color-interpolation-filters="sRGB">
        <feColorMatrix values=".36 .55 .09 0 0   .52 .44 .04 0 0   .77 .23 0 0 0   0 0 0 1 0"/>
      </filter>
      <filter id="rimJade" color-interpolation-filters="sRGB">
        <feColorMatrix values="0 .31 .69 0 0   .53 .47 0 0 0   .09 .77 .14 0 0   0 0 0 1 0"/>
      </filter>
      <filter id="rimSky" color-interpolation-filters="sRGB">
        <feColorMatrix values="0 .41 .59 0 0   .23 .77 0 0 0   1 0 0 0 0   0 0 0 1 0"/>
      </filter>
      <filter id="rimViolet" color-interpolation-filters="sRGB">
        <feColorMatrix values=".49 .46 .05 0 0   0 .67 .33 0 0   1 0 0 0 0   0 0 0 1 0"/>
      </filter>
      <!-- 强化石。用深蓝晶簇和金色月箍区分红玉，缩小后仍能看到轮廓。 -->
      <g id="forgeStone" stroke-linejoin="round">
        <path fill="var(--slate)" stroke="var(--ink)" stroke-width="5" d="M20 83L6 47L10 26L30 33L44 61L74 41L95 38L90 59L58 90L37 95Z"/>
        <path fill="var(--sky)" d="M11 29L21 45L27 68L9 46ZM72 47L92 41L82 53L62 67Z"/>
        <path fill="white" d="M11 29L28 35L20 41ZM78 46L92 41L83 49Z"/>
        <path fill="var(--sky)" stroke="var(--ink)" stroke-width="5" d="M23 62L41 20L74 5L80 40L58 82L37 92Z"/>
        <path fill="var(--slate)" d="M74 8L78 39L57 80L42 83L60 36Z"/>
        <path fill="var(--night)" d="M60 36L78 39L67 44L47 80L42 81Z"/>
        <path fill="white" d="M26 61L43 22L72 8L55 27L44 29ZM40 62L61 31L51 55L44 58Z"/>
        <path fill="var(--jade)" d="M45 29L70 12L59 34Z"/>
        <path fill="var(--amber)" stroke="var(--ink)" stroke-width="4" d="M15 65L29 53L63 67L73 83L55 92L24 81Z"/>
        <path fill="var(--gold)" d="M18 65L30 56L61 69L68 79L53 84Z"/>
        <path fill="var(--paper)" d="M19 65L29 56L52 66L33 62L26 68Z"/>
        <path fill="var(--night)" d="M38 61A12 12 0 1 0 54 73A10 10 0 0 1 38 61Z"/>
        <path fill="white" d="M24 10L27 20L37 23L27 26L24 36L21 26L11 23L21 20Z"/>
      </g>
      <g id="itemStars" stroke-linejoin="round">
        <path fill="var(--night)" stroke="var(--ink)" stroke-width="2"
          d="M11 93L23 89H97L109 93V100L100 109H20L11 100Z"/>
        <path fill="var(--tier)" d="M13 94L24 90H96L107 94L88 92H32Z"/>
        <path fill="var(--gold)" d="M12 95L17 98L13 101ZM108 95L103 98L107 101Z"/>
      </g>
    </defs>
  </svg>`);

// 顺序与顶栏、每日补给保持一致。货币仅使用道具品质色，不参与抽取或升星。
const currencies = {
  gold: { name: '铜钱', icon: 'money.coin', tier: 0 },
  rubies: { name: '红玉', icon: 'money.ruby', tier: 4 },
  tickets: { name: '抽卡券', icon: 'money.ticket', tier: 4 },
};
const walletKeys = Object.keys(currencies);

/**
 * @param {string} art 主图。@param {number|undefined} tier 图鉴品质，通用材料无品质。
 * @param {boolean} [shard] 是否使用碎片框。@param {number} [stars] 忍具当前星数。
 * @returns {string} 道具和货币共用的底纹、切角包边及可选星托。
 */
function itemLayers(art, tier, shard = false, stars = 0) {
  return `<svg viewBox="0 0 120 120" aria-hidden="true"><use href="#itemField"/><use href="#${tier === 4 ? 'sunField' : 'cloudField'}"/></svg>
    ${art}
    <svg viewBox="0 0 120 120" aria-hidden="true"><use href="#${shard ? 'faceRim' : 'itemRim'}"/>${tier === 4 ? '<use href="#sunGlints"/>' : ''}${stars ? '<use href="#itemStars"/>' : ''}</svg>
    ${stars ? starBar(stars, maxGearStars) : ''}${shard ? piece('art.stamp', 'shardSeal') : ''}`;
}

/**
 * @param {'gold'|'rubies'|'tickets'} key 货币字段。@param {string} [cls] 所在控件的图标样式。
 * @returns {string} 顶栏、转盘、补给和任务默认使用透明切图。
 */
function currencyIcon(key, cls = '') {
  return piece(currencies[key].icon, 'currencyArt ' + cls);
}

/** @param {'gold'|'rubies'|'tickets'} key 货币字段。@returns {string} 仅用于养成消耗与关卡奖励的品质框。 */
function currencyFrame(key) {
  const { name, tier } = currencies[key];
  const label = name + ' · ' + qualityNames[tier] + '色品质';
  return `<span class="itemFrame moneySquare q${tier}" data-currency="${key}" data-tier="${tier}"
    title="${label}" role="img" aria-label="${label}">${itemLayers(currencyIcon(key, 'uiGear'), tier)}</span>`;
}

/**
 * @param {number} id 图鉴编号。忍具实例必须先取 kind，不用实例键、强化等级或奖池次序推断品质。
 * @param {object} [options] 实例图标可显示星级、强化等级和堆叠数量。
 * @param {number} [options.stars] 实例星级。未指定时不画星托。
 * @param {number} [options.level] 忍具强化等级。奖池和通用材料不传此值。
 * @param {boolean} [options.shard] 碎片沿用头像和图鉴品质，但使用带拼图片的道具框。
 * @param {string} [options.badges] 业务层提供的角标。@returns {string} 方形品质图标。
 */
function qualityIcon(id, { stars = 0, level = 0, shard = false, badges = '' } = {}) {
  const tier = quality[id];
  const equipment = id >= 12 && id < scrollId;
  const rank = equipment && stars;
  // 卷轴和强化石是无品质的通用消耗品，使用雾蓝底座，不虚构品质或星级。
  const resource = id === stoneId ? 'stoneSquare' : id === scrollId ? 'scrollSquare' : '';
  const portrait = !shard && id < 12;
  const classes = resource || 'q' + tier + (equipment ? ' gearSquare' : portrait ? ' portraitFrame' : ' shardSquare');
  const label = names[id] + (shard ? '碎片' : '') + (resource ? '' : ' · ' + qualityNames[tier] + '色品质') +
    (rank ? ' · ' + stars + '星' : '') + (level ? ' · 强化 +' + level : '');
  const attrs = `data-kind="${id}" data-tier="${tier ?? 'none'}" title="${label}" role="img" aria-label="${label}"`;
  if (portrait) return `<span class="itemFrame ${classes}" ${attrs}>
    ${itemImage(id)}${piece('art.slot', 'portraitBorder')}${badges}
  </span>`;
  return `<span class="itemFrame ${classes}${rank ? ' ranked' : ''}" ${attrs}>
    ${itemLayers(itemImage(id), tier, shard, rank)}${badges}${level ? gearLevel(level) : ''}
  </span>`;
}

/** @param {number} level 忍具当前强化等级。@returns {string} 方形图标和忍具大图共用的右上角标。 */
function gearLevel(level) {
  return `<b class="levelTag" aria-label="强化 +${level}">+${level}</b>`;
}

/**
 * @param {number} id 忍具实例键。@param {object} [options] 左上角标的显示方式。
 * @param {number} [options.count] 同星同强化的闲置堆叠数。@param {boolean} [options.showOwner] 是否在图标上显示穿戴者。
 * @returns {string} 背包、装配槽和候选列表共用的忍具图标，星级与强化等级始终取自同一实例。
 */
function gearIcon(id, { count = 1, showOwner = false } = {}) {
  const { kind, lv, star, owner } = s.equips[id];
  let badges = '';
  if (showOwner && owner != null) badges = wearerFace(owner);
  else if (count > 1) badges = `<span class="copies${count >= 100 ? ' many' : ''}" title="共 ${count} 件">×${resourceAmount(count)}</span>`;
  return qualityIcon(kind, { stars: star, level: lv, badges });
}

/** @param {number} id 忍具穿戴者。@returns {string} 与出战小队同款的品质头像。 */
function wearerFace(id) {
  return `<span class="coinFace wearerFace">${qualityIcon(id)}</span>`;
}
