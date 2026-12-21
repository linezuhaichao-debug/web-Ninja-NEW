'use strict';
// 参考输入与预期独立保存。后续 TS 规则只需要实现下列相同函数，即可用同一组输入复测。
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '../..');
const expected = path.join(__dirname, 'reference.json');
const source = ['game.js', 'battle.js'].map(f => fs.readFileSync(path.join(root, f), 'utf8')).join('\n');
const rules = vm.runInNewContext(source + '\n({initial,addGear,restoreGear,draw,startFight,stepFight,chooseScroll,settle})');

/**
 * @param {object} api Web 或迁移后的规则适配器。
 * @returns {object} 新档、星级缺失旧档和跨多页的满货架档。现版没有全局背包容量上限。
 */
function saves(api) {
  const fresh = api.initial();
  const old = api.initial();
  delete old.stones;
  for (const item of Object.values(old.equips)) delete item.star;
  old.equips[12].lv = 7;
  const full = api.initial();
  for (let i = 0; i < 30; i++) {
    const key = api.addGear(full, 12 + (i % 10));
    full.equips[key].lv = 2 + Math.floor(i / 10);
  }
  return { fresh, old, full };
}

/**
 * @param {object} api 规则函数。
 * @param {object} save 传入独立的新档，允许战后结算更新。
 * @returns {object} 固定随机序列下的选卷帧、战斗结果、结算和首通后的背包余额。
 */
function fight(api, save) {
  let seed = 810;
  const rng = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const f = api.startFight(save, 0, rng);
  const choices = [];
  let frame = 0;
  while (!f.over && frame < 60000) {
    if (f.phase === 'draft') {
      choices.push([frame, f.options[0]]);
      assert(api.chooseScroll(f, f.options[0]));
    }
    api.stepFight(f, 1 / 60, true);
    f.events.length = 0;
    frame++;
  }
  assert.equal(f.over, '胜利');
  const reward = api.settle(save, f);
  assert.equal(api.settle(save, f), undefined);
  const { gold, stones, scrolls, tickets, wins, cleared } = save;
  return { frame, choices, wave: f.wave, spins: f.spins, casts: f.casts, total: f.total,
    reward, balance: { gold, stones, scrolls, tickets, wins, cleared } };
}

/**
 * @param {object} api 待验证的规则函数。
 * @returns {object} 可序列化的结果，首通和复刷连续使用同一个档。
 */
function capture(api) {
  const { fresh, old, full } = saves(api);
  const restored = api.restoreGear(structuredClone(old));
  const copy = api.restoreGear(structuredClone(full));
  assert.deepEqual(JSON.parse(JSON.stringify(copy)), JSON.parse(JSON.stringify(full)));
  const draws = ['211000000', '211100100'].map(board => {
    const data = api.initial();
    const queue = [...board].map(i => Number(i) * 0.32 + 0.1);
    const result = api.draw(data, 5, () => queue.shift() ?? 0);
    return { board, tickets: data.tickets, lines: result.rewards.map(r => [r.line, r.group, r.picks.map(p => p.id)]) };
  });
  const data = api.initial();
  const first = fight(api, data);
  const replay = fight(api, data);
  return JSON.parse(JSON.stringify({
    fresh, restored: { stones: restored.stones, equips: restored.equips },
    full: { items: Object.keys(copy.equips).length, nextGear: copy.nextGear },
    draws, first, replay,
  }));
}

if (require.main === module) {
  const result = capture(rules);
  if (process.argv.includes('--write')) fs.writeFileSync(expected, JSON.stringify(result, null, 2) + '\n');
  assert.deepEqual(result, JSON.parse(fs.readFileSync(expected, 'utf8')));
  console.log('M0 新档、旧档、满货架、召集两线与空盘、首通和复刷一致');
}
module.exports = { capture, saves };
