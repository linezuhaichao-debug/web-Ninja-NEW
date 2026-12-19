'use strict';

/**
 * 在临时浏览器里装载存档片段，走线上渲染函数。每组状态相互独立，转盘记录来自手册。
 * @param {string} id 手册编号。@returns {void} 仅改变临时页的内存状态。
 */
module.exports = function visitScene(id) {
  s = initial();
  profileTab = 0;
  multiple = 5;
  modal = '';
  $('#overlay').replaceChildren();
  $('#toast').classList.remove('show');
  const inventory = /^(02R|06.|17R)$/.test(id);
  const profile = /^(03.|05.|16C|17C)$/.test(id);
  const beast = /^(02C|04.|16R)$/.test(id);
  if (inventory || profile || beast || id === '02L' || id === '13R') {
    [8, 8, 8, 6, 5].slice(0, id === '06L' ? 4 : 5).forEach((lv, i) => {
      s.roster[i] = { lv, star: [3, 4, 5, 4, 3][i], shards: [20, 17, 24, 9, 0][i] };
    });
    s.pets[9] = { rank: 2, shards: 12 };
    s.pets[8] = { rank: 3, shards: 5 };
    s.equips[12].lv = 2;
    Object.assign(s.equips[14], { lv: 3, owner: 1 });
    s.equips[addGear(s, 15)].lv = 3;
    addGear(s, 19);
  }
  if (inventory) {
    s.scrolls = 18;
    s.stones = 12;
    s.equips[12].star = 3;
    s.equips[14].star = 2;
    s.roster[0].shards = 32;
    s.pets[8].shards = 28;
    s.equips[13].lv = 2;
    if (id === '06C' || id === '06R') {
      addGear(s, 12);
      addGear(s, 12);
      s.equips[addGear(s, 12)].lv = 2;
    }
    if (id === '17R') {
      s.equips[15].lv = 12;
      addGear(s, s.equips[15].kind);
    }
    navigate(3);
    if (id === '06L') { bag = 1; render(); }
    if (id === '06C' || id === '06R') showGear(12);
    if (id === '06R') chooseMaterial();
    if (id === '17R') { showGear(15); toast('强化成功 +12', 'forge'); }
    return;
  }
  if (profile || id === '02L') {
    if (id === '17C') {
      s.equips[13].owner = null;
      s.equips[Object.keys(s.equips).find(key => s.equips[key].kind === 19)].owner = 2;
    }
    navigate(0);
    if (!profile) return;
    profileTab = id.startsWith('05') || id === '17C' ? 3 : id === '03C' ? 1 : id === '03R' ? 2 : 0;
    selected = 0;
    showDetail();
    if (id === '16C') toggleFigure();
    if (id === '05C' || id === '05R') openSlot(0);
    if (id === '05R') confirmTransfer(14);
    if (id === '17C') openSlot(1);
    return;
  }
  if (beast) {
    s.pets[10] = { rank: 2, shards: 0 };
    s.pets[11] = newPet();
    if (id !== '02C') s.pet = 9;
    navigate(1);
    if (id === '02C') return;
    selected = id === '04R' ? 7 : 8;
    profileTab = id === '04C' ? 2 : 0;
    showDetail();
    if (id === '16R') toggleFigure();
    return;
  }
  if (id.startsWith('07') || id === '16L' || id.startsWith('11')) {
    navigate(4);
    if (id.startsWith('11')) {
      // 仅在临时存档中调用原结算入口，不修改或加速关卡内的战斗。
      const won = id === '11L';
      const max = waveHealth(0, FINAL_WAVE);
      $('#overlay').innerHTML = '<div class="raid"></div>';
      endRaid({
        index: 0, wave: FINAL_WAVE, over: won ? '胜利' : '败北', record: won ? 36 : 18,
        total: won ? 12800 : 9200, spins: won ? 8 : 6, awakenings: won ? 2 : 1, scrolls: Array(4),
        enemies: won ? [] : [{ id: stages[0].boss, boss: true, max, hp: Math.round(max * .12) }],
      });
      return;
    }
    s.cleared = 1;
    for (const i of ids[0]) s.roster[i] = newHero();
    for (const i of [8, 9, 10, 11]) s.pets[i] = { rank: 4, shards: 0 };
    render();
    if (id !== '07L') showFormation(0);
    if (id === '07R') swap(0);
    if (id === '16L') swap(8);
    return;
  }
  if (id.startsWith('12')) {
    s.history = reviewSpins.slice(id === '12C' ? 1 : 0);
    s.count = s.history[0].num;
    multiple = s.history[0].multiple;
  }
  if (id === '13R') Object.assign(s, { count: 10, cleared: 1, wins: 4, tasks: [1] });
  if (id === '14C') s.cleared = 1;
  if (id === '17L') s.tickets = 0;
  navigate(2);
  if (id === '12R') historyList();
  else if (id.startsWith('12')) showResult(s.history[0]);
  else if (id.startsWith('15')) wallet('LCR'.indexOf(id.at(-1)));
  else if (id === '17L') toast('抽卡券不足');
  else ({ '13L': pool, '13C': daily, '13R': taskList, '14C': playerInfo, '14R': settings })[id]?.();
};
