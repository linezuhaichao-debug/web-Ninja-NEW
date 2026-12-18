// Run with node test.cjs. No packages required.
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const math = Object.create(Math);
const api = vm.runInNewContext(
  fs.readFileSync(__dirname + '/game.js', 'utf8') +
    '\n({initial,draw,improvement,stats,startFight,turn,settle,stages,petValue})',
  { Math: math },
);
const { initial, draw, improvement, stats, startFight, turn, settle, stages, petValue } = api;
const s = initial();
math.random = () => 0.99;
draw(s, 9);
assert.equal(s.pity, 9);
const result = draw(s, 1)[0];
assert.ok(result.forced && result.id === 5 && s.roster[5]);
assert.equal(s.pity, 0);
assert.equal(s.scrolls, 57);
math.random = () => 0;
draw(s, 1);
assert.equal(s.roster[0].soul, 1);
assert.ok(improvement(s, 0, true).apply());
assert.equal(s.roster[0].star, 2);
assert.equal(s.roster[0].soul, 0);
assert.ok(!improvement(s, 0, true).apply());
const atk = stats(s, 0).atk;
assert.ok(improvement(s, 0).apply());
assert.ok(stats(s, 0).atk > atk);
math.random = () => 0.23;
draw(s, 1);
assert.equal(s.pets[8].jade, 1);
assert.ok(improvement(s, 8).apply());
assert.equal(s.pets[8].rank, 2);
assert.equal(s.pets[8].jade, 0);
assert.ok(petValue(s, 8) > petValue(initial(), 8));
math.random = () => 0.45;
draw(s, 1);
assert.equal(s.equips[12].extra, 1);
assert.ok(improvement(s, 12).apply());
assert.equal(s.equips[12].extra, 0);
assert.equal(s.equips[12].lv, 2);
assert.equal(s.equips[12].owner, 0);
assert.equal(s.tickets, 17);
assert.equal(s.gold, 11700);
s.tickets = 0;
assert.equal(draw(s, 1), undefined);
assert.equal(s.count, 13);
function fight(state, i) {
  const f = startFight(state, i);
  for (let r = 0; r < 100 && !f.over; r++) turn(f, state.team, true);
  return f;
}
const base = initial();
const first = fight(base, 0);
assert.equal(first.over, '胜利');
assert.ok(settle(base, first).first);
assert.equal(settle(base, first), undefined);
assert.equal(base.tickets, 36);
assert.equal(settle(base, fight(base, 0)).tickets, 1);
assert.equal(base.cleared, 1);
const lost = fight(base, 5);
assert.equal(lost.over, '败北');
assert.equal(settle(base, lost), undefined);
assert.equal(base.cleared, 1);
const all = initial();
for (const hero of Object.values(all.roster)) hero.lv = 12;
for (const i of stages.keys()) {
  const f = fight(all, i);
  assert.equal(f.over, '胜利');
  assert.ok(settle(all, f).first);
  console.log('Stage ' + (i + 1) + ' cleared in ' + f.round + ' rounds with level 12 starters');
}
assert.equal(all.cleared, 6);
console.log('All checks passed');
