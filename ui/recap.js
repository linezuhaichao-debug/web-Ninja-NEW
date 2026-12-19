'use strict';

/** @param {object} fight 本局最终战报。@returns {string} 数量过长时缩写，保留原始数值。 */
function outcomeStats(fight) {
  const value = n => `<b title="${fmt(n)}">${n > 99999 ? resourceAmount(n) : n}</b>`;
  return `<div class="topStats"><span>最高 ${value(fight.record)} 连击</span>
    <span>累计伤害 ${value(fight.total)}</span></div>
    <div class="moreStats"><span>转盘 ${value(fight.spins)} 次</span>
    <span>觉醒 ${value(fight.awakenings)} 次</span><span>秘卷 ${value(fight.scrolls.length)} 卷</span></div>`;
}

/** @param {object[]} enemies 仍在场的敌人。@returns {string} 只有进到首领波才绘制生命条。 */
function remainingFoes(enemies) {
  const boss = enemies.find(e => e.boss);
  if (!boss) return `<div class="foesLeft">场上还剩 <b>${enemies.length}</b> 名敌人</div>`;
  const percent = Math.min(100, Math.max(1, Math.round(boss.hp * 100 / boss.max)));
  const label = names[boss.id] + '剩余生命';
  return `<div class="bossLeft" title="${fmt(boss.hp)} / ${fmt(boss.max)}">
    <span class="bossFace">${boss.id === nightBoss ? '<i class="nightRaider"></i>' : piece('guide.oni')}</span>
    <span>${label}<span class="lifeTrack" role="meter" aria-label="${label}" aria-valuemin="0"
      aria-valuenow="${boss.hp}" aria-valuemax="${boss.max}"><i style="width:${percent}%"></i></span></span>
    <b>${percent}%</b></div>`;
}

/**
 * 关卡退出后用结算结果作画，发奖与解锁仍由 settle 负责。
 * @param {object} f 已结束的关卡。@returns {void} 不变更关卡内运行状态和播放时序。
 */
function endRaid(f) {
  raidAction = null;
  const reward = settle(s, f);
  if (reward) {
    save();
    sound(1);
    // 首通推荐下一关，复刷后留在原关，便于连续收集养成材料。
    stage = reward.first ? Math.min(stages.length - 1, f.index + 1) : f.index;
  }
  const report = reward
    ? `<div class="stageLoot">${stageLoot(reward)}<strong>${reward.first ? '首次通关' : '通关奖励'}</strong></div>`
    : remainingFoes(living(f.enemies));
  const actions = reward
    ? uiButton('nextRaid', stage === f.index ? '再战一次' : '挑战下一关', 'go')
    : uiButton('nav:0', '培养忍者', 'backRoad') + uiButton('start', '再战一次', 'go');
  modal = 'end';
  $('#app').classList.add('moon');
  const title = '战斗' + f.over;
  $('#overlay').innerHTML = `<section role="dialog" aria-modal="true" aria-label="${title}" data-modal="end"
    tabindex="-1" class="moonUI recapPage ${reward ? 'recapWin' : 'recapLoss'}">
    <div class="recapWave">${stages[f.index].name} · 第${f.wave}/${FINAL_WAVE}波</div>
    ${reward ? piece('recap.cheerPose','cheerPose') + piece('recap.confetti','confetti') : piece('recap.restPose','restPose')}
    <div class="recapScroll">
      <h2><span class="srOnly">${title}</span>${piece(reward ? 'recap.victoryMark' : 'recap.defeatMark')}</h2>
      ${piece('art.moon','recapMoon')}
      <div class="recapContent">${outcomeStats(f)}${report}</div>
      <div class="recapKeys">${uiButton('close','返回关卡','backRoad')}${actions}</div>
    </div>
  </section>`;
  const target = document.activeElement?.matches(':focus-visible') ? $('.recapKeys .go') : $('.recapPage');
  target.focus({ preventScroll: true });
}
