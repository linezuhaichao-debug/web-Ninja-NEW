'use strict';

/**
 * @param {object} cast 实际出招记录，命中前可随选敌逻辑改换目标。
 * @returns {string} 普通技显示落点，首领战直接报名字，辅助技突出队伍收益。
 */
function castSummary(cast) {
  const { id, target, super: big } = cast;
  if (id === 1 || id === 10) return big ? '群攻＋全队治疗' : '全队治疗';
  const aim = big ? '全体' : target?.boss ? names[target.id] : laneNames[target?.lane] || '敌方';
  switch (id) {
    case 2: return '全队减伤 ' + (big ? 5 : 3) + '秒';
    case 3: return aim + '易伤 ' + (big ? 6 : 4) + '秒';
    case 4: return '对残血目标增伤';
    case 5: return '全队增攻 ' + (big ? 6 : 4) + '秒';
    case 9: return aim + '冰封 ' + (big ? 4.5 : 3) + '秒';
    case 11: return '查克拉 +' + (big ? 55 : 35);
    default: return '攻击' + aim;
  }
}

/**
 * @param {HTMLElement} root 本局战斗容器。
 * @param {object} f 战斗状态。提示只读战斗时钟，暂停、倍速和时停都跟随实际判定。
 * @returns {Function} 每帧传入本波首领，分别刷新我方出招和敌方全体重击。
 */
function battleCues(root, f) {
  const cue = root.querySelector('.castCue');
  const portrait = cue.querySelector('i');
  const warning = root.querySelector('.forecast b');
  let current = null;

  /** @returns {void} 命中后保留本招到收势。清场后只允许尚未命中的技能跨波继续提示。 */
  function refreshCast() {
    const cast = f.phase === 'battle' && f.spin?.index && !f.banner
      ? f.awake?.cast ?? f.pending ?? current
      : null;
    if (cast !== current) {
      cue.hidden = !cast;
      if (cast) {
        const { id } = cast;
        if (id !== current?.id) {
          portrait.innerHTML = battlePortrait(id);
          cue.style.setProperty('--move', castColors[id]);
        }
        cue.firstElementChild.textContent = cast.super ? finisher(id) : slotSkill(id);
      }
      current = cast;
    }
    if (!cast) return;
    const detail = castSummary(cast);
    if (cue.lastElementChild.textContent !== detail) cue.lastElementChild.textContent = detail;
  }

  /** @param {object|null} boss 在场首领。@returns {void} 普攻只用脚下红圈，重击被打断时立即撤下预警。 */
  return function refreshCues(boss) {
    refreshCast();
    const attack = boss?.action;
    const danger = f.phase === 'battle' && boss?.hp && attack?.all &&
      !attack.done && f.time >= attack.start && f.time < attack.hit;
    // 觉醒遮住预警时保留同一条蓄力，镜头结束后继续读进度，避免重复播报。
    const title = danger ? '全体重击' : '';
    if (warning.textContent !== title) warning.textContent = title;
    if (!danger) return;
    warning.style.setProperty('--charge', (f.time - attack.start) / (attack.hit - attack.start));
  };
}
