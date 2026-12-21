'use strict';
// 10L 的三卷和 10C 的三种禁术保留原画，其余卷轴均以秘卷 ID 命名。
const tomeImages = {
  fire: 'art.fire', bolt: 'art.bolt', guard: 'art.ice', sun: 'art.lotus',
  moon: 'art.luna', star: 'art.demon',
};

/** @param {string} key 已配置的秘卷或禁术 ID。@returns {string} 同一效果在所有入口使用的图标。 */
function tomeIcon(key) {
  return piece(tomeImages[key] ?? 'tome.' + key);
}

/** @param {object} f 当前战斗。@param {string} key 秘卷 ID。@returns {string} 需实时显示的叠加进度。 */
function tomeProgress(f, key) {
  if (key === 'fortune') return f.misses === 3 ? '下次必出三连' : `连续未中 ${f.misses} / 3`;
  if (key === 'rebound') return f.waveAwoke ? '本波已返还' : '本波可返还';
  return '';
}
// 09R 的水印只标注对应秘卷。其他条目留足空间显示各自的效果和进度。
const learnedTomes = {
  fire: ['tome.flame', '普攻点燃目标。'],
  guard: ['recap.shield', scrollBook.guard[2].replace('受到的伤害降低', '减伤')],
  sun: ['tome.rain', '忍者技能召唤火雨。'],
  fortune: ['tome.wind', ''],
};

/**
 * @param {string} key 本局秘卷 ID。
 * @param {number} [boss] 选卷时的首领 ID，已习得列表不显示克制标记。
 * @param {string} [progress] 本波效果或跨波计数。
 * @returns {string} 共用图标、卷名和完整数值说明。
 */
function scrollRow(key, boss, progress = '') {
  const [, name, desc] = scrollBook[key];
  const counter = bossTraits[boss]?.counters.includes(key);
  // 选卷显示完整效果，已习得的转运突出实时进度，避免长说明挤出第四行。
  const [mark, summary] = (!boss && learnedTomes[key]) || [null, desc];
  const text = summary.replace(/(\d+(?:\.\d+)?%?)/g, '<b>$1</b>');
  return `<span class="tomeArt">${tomeIcon(key)}</span>
    <span class="tomeText"><strong class="${name.length > 2 ? 'long' : ''}">${name}</strong>
      ${counter ? '<em>克制' + names[boss] + '</em>' : ''}
      <small title="${desc}">${text}${progress ? ' <b>' + progress + '</b>' : ''}</small></span>
    ${boss ? piece('glyph.next', 'pickArrow') : mark ? piece(mark, 'tomeMark') : ''}`;
}

/**
 * @param {object} f 当前战斗。@param {number} id 图鉴编号。
 * @param {object} [u] 忍者的实时战斗数据。通灵兽无独立血量。
 * @returns {string} 左侧头像与属性可展开，右侧双技能按钮独立于 summary，点击不会折叠列表。
 */
function memberRow(f, id, u) {
  const position = u ? laneNames[u.lane] : '通灵兽';
  const level = u ? `Lv.${s.roster[id].lv} · ${s.roster[id].star} 星` : `${s.pets[id].rank} 阶`;
  const stat = u ? `攻击 <b>${fmt(u.atk)}</b>` : `威力 <b>${fmt(f.value)}</b>`;
  const meter = u ? `<div class="vital"><i style="width:${clamp01(u.hp / u.max) * 100}%"></i></div>
    <span>${u.hp ? fmt(u.hp) : '倒下'} / ${fmt(u.max)}</span>` : `<span>${stat}</span>`;
  return `<li class="memberRow"><details>
    <summary>
      <div class="memberArt${u && !u.hp ? ' fallen' : ''}">${battlePortrait(id)}</div>
      <div class="memberHead"><strong>${names[id]}</strong>${meter}</div>
    </summary>
    <div class="moveInfo">${position}　${level}　${stat}
      <p><b>${slotSkill(id)}</b>　${abilityEffect(id, false)}</p>
      <p><b>觉醒技 · ${finisher(id)}</b>　${abilityEffect(id, true)}</p>
    </div></details>${abilityCards(id)}</li>`;
}

/**
 * @param {object} f 当前战斗。@param {number} boss 本关首领编号。
 * @returns {string[]} 波次、出手顺序与三连图解。头像取实际阵容，赤影以外的角色沿用自己的头像。
 */
function battleDiagrams(f, boss) {
  const head = id => '<span class="ruleFace">' + battlePortrait(id) + '</span>';
  const ids = battleOrder.map(k => slotId(f, k));
  const arrow = piece('guide.arrow', 'ruleArrow');
  const attention = icon => '<span class="ruleResult">' + icon + piece('guide.attention', 'ruleAlert') + '</span>';
  const foe = boss === nightBoss ? head(boss) : piece('guide.oni');
  const lead = ids[2];
  const awake = lead === 0 ? piece('battle.fightingface', 'uiFace') : battlePortrait(lead);
  return [
    piece('guide.mask', 'ruleMask').repeat(FINAL_WAVE - 1) + arrow + attention(foe),
    ids.map(head).join('') + arrow + attention(piece('guide.burst')),
    Array(3).fill(head(lead)).join(piece('guide.spark', 'ruleSpark')) + arrow +
      '<span class="ruleAwake">' + awake + '</span>',
  ];
}

/**
 * @param {object} f 暂停时的战斗快照。
 * @returns {string} 只列当前生效的临时效果，敌方按实际受影响的单位标明位置和剩余时间。
 */
function activeBattleEffects(f) {
  const lines = [];
  /** @param {string} label 对象和效果。@param {number} until 到期时刻。@returns {void} */
  function timed(label, until) {
    if (until > f.time) lines.push(label + '，剩余 ' + (Math.ceil((until - f.time) * 10) / 10).toFixed(1) + ' 秒');
  }
  timed('我方全队减伤 65%', f.guard);
  timed('我方全队攻击提高 35%', f.buff);
  for (const foe of living(f.enemies)) {
    const who = foe.boss ? names[foe.id] : laneNames[foe.lane] + '敌人';
    if (foe.boss && f.enraged) lines.push(who + '狂暴，出招间隔缩短');
    timed(who + '冰封', foe.frozenUntil);
    timed(who + '中蝶毒，受伤增加 45%', foe.weakUntil);
  }
  return [...new Set(lines)].join('<br>');
}

/** @param {object} f 本局数据。@returns {string} 用当前队伍和本关首领演示三种规则。 */
function battleRules(f) {
  const stageInfo = stages[f.index], starRate = reelStarPercent(f);
  const demo = battleDiagrams(f, stageInfo.boss);
  const rules = [
    ['连续五波', '前 <strong>4</strong> 波为普通敌人，第 <strong>5</strong> 波首领单独登场。'],
    ['从左到右', '依次出招，重复连放，倒下由分身代打。'],
    ['三连觉醒', '三个相同头像触发<strong>觉醒</strong>，出招时暂停战场时间。'],
    [
      '普攻蓄力',
      `命中 +${BASIC_GAIN + (f.scrolls.includes('focus') ? 4 : 0)} 查克拉，满 ${CHAKRA_MAX} 点转一次。只计全队普攻连击，超过 ${COMBO_WINDOW} 秒未命中或换波时断连。`,
    ],
    ['选敌顺序', '双方优先攻击同路对手。该路无人时选对手最多的一路，人数相同选最近的目标。'],
    ['攻击范围', '普攻打单体，攻击技能打一行。通灵兽选敌人最多的一行。攻击觉醒造成双倍技能伤害。雪樱和蛙仙治疗全队，觉醒时追加自身攻击或威力 1 倍的全体伤害。'],
    ['自动转动', '开启后有次数就转，次数可跨波保留。'],
    [
      '生命与韧性',
      `红条含援军生命，点按查看血量和守关进度。击倒小怪后援军陆续进场，击退一波自动回血。<br>
      金条代表首领韧性。<strong>霸体</strong>时受伤不会后仰或被击退，仍可冰封。打空金条可打断出招并<strong>破防 ${BREAK_DURATION} 秒</strong>，后续伤害提高 ${breakBonus(f)}%。`,
    ],
    ['秘卷三选一', `前 ${FORBIDDEN_WAVE - 1} 波各选一卷，第 ${FORBIDDEN_WAVE} 波结束后选禁术。`],
    ['万能星', '复制最左边的头像，三颗星由中路忍者觉醒。'],
    [names[stageInfo.boss] + '·' + bossTraits[stageInfo.boss].move, bossTraits[stageInfo.boss].hint],
    ['每格概率', `万能星 ${starRate}%，四种头像各 ${(100 - starRate) / 4}%。`],
  ];
  // 保留首屏的三个图解，紧接着展示本次暂停时仍然有效的状态。
  const effects = activeBattleEffects(f);
  if (effects) rules.splice(demo.length, 0, ['当前状态', effects]);
  return `<ol class="ruleList">${rules
    .map(([name, text], i) => `<li><b class="${name.length > 5 ? 'long' : ''}">${name}</b><p>${text}</p>
      ${demo[i] ? '<div class="ruleDemo">' + demo[i] + '</div>' : ''}</li>`)
    .join('')}</ol>
    <div class="raidStats">本局转动 ${f.spins} 次　觉醒 ${f.awakenings} 次</div>`;
}
