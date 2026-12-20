const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const {
  growthHints,
  gearUpgrade,
  gearStarUp,
  restoreGear,
  addGear,
  slotCandidates,
  gearGroups,
  equippedItem,
  setEquipment,
  initial,
  draw,
  improvement,
  stats,
  startFight,
  stepFight,
  chooseScroll,
  startSpin,
  resolveIcons,
  gainChakra,
  awakeningTiming,
  AWAKEN_DURATION,
  LOTUS_DURATION,
  LOTUS_HIT,
  scrollBook,
  waveHealth,
  waveStatus,
  settle,
  stageRewards,
  stages,
  petValue,
  matchLine,
  lines,
  itemOdds,
  ids,
  quality,
  qualityOdds,
  names,
  symbolOdds,
  wheelOdds,
  weighted,
} = vm.runInNewContext(
  fs.readFileSync(__dirname + '/game.js', 'utf8') +
    '\n' +
    fs.readFileSync(__dirname + '/battle.js', 'utf8') +
    '\n({growthHints,gearUpgrade,gearStarUp,restoreGear,addGear,slotCandidates,gearGroups,equippedItem,setEquipment,initial,draw,improvement,stats,startFight,stepFight,chooseScroll,startSpin,resolveIcons,gainChakra,awakeningTiming,AWAKEN_DURATION,LOTUS_DURATION,LOTUS_HIT,scrollBook,waveHealth,waveStatus,settle,stageRewards,stages,petValue,matchLine,lines,itemOdds,ids,quality,qualityOdds,names,symbolOdds,wheelOdds,weighted})',
);
// Reminders depend on what the player can afford right now.
{
  const data = initial();
  setEquipment(data, 1, 0, 14);
  setEquipment(data, 1, 1, 15);
  assert.deepEqual([...growthHints(data).heroes], [0, 1, 2]);
  assert.equal(growthHints(data).pets.size, 0);
  data.scrolls = 0;
  assert.equal(growthHints(data).heroes.size, 0);
  data.roster[1].shards = data.pets[8].shards = 10;
  data.gold = 299;
  assert.equal(growthHints(data).pets.size, 0);
  data.gold = 300;
  assert.deepEqual([...growthHints(data).pets], [8]);
  data.gold = 499;
  assert.equal(growthHints(data).heroes.size, 0);
  data.gold = 500;
  assert.deepEqual([...growthHints(data).star], [1]);
  assert.ok(improvement(data, 1, true).apply());
  assert.equal(growthHints(data).pets.size, 0);
  data.gold = 10000;
  data.scrolls = 20;
  data.roster[1].lv = 20;
  data.roster[1].star = 5;
  // 旧存档的五星忍者可以继续逐星进阶，沿用每星消耗和满星后的红点判定。
  data.roster[1].shards = 5 + 6 + 7;
  data.gold = 500 * data.roster[1].shards;
  for (let star = 5; star < 8; star++) {
    assert.ok(growthHints(data).star.has(1));
    const next = improvement(data, 1, true);
    assert.deepEqual([next.cost, next.gold], [star, 500 * star]);
    assert.ok(next.apply());
    assert.equal(data.roster[1].star, star + 1);
  }
  assert.deepEqual([data.roster[1].shards, data.gold], [0, 0]);
  data.gold = 10000;
  data.roster[1].shards = 10;
  assert.equal(improvement(data, 1, true).apply(), false);
  data.pets[8].rank = 8;
  assert.deepEqual([...growthHints(data).heroes], [0, 2]);
  assert.equal(growthHints(data).pets.size, 0);
}
// A single spare lights every matching empty slot until used, even with no gold.
{
  const data = initial();
  data.gold = data.scrolls = 0;
  let hints = growthHints(data);
  assert.deepEqual([...hints.fillable[0]], [1, 2]);
  assert.deepEqual([...hints.fillable[1]], [0, 1]);
  assert.deepEqual([...hints.heroes].sort(), [0, 1, 2]);
  assert.equal(hints.gear.size, 0);
  setEquipment(data, 1, 0, 14);
  hints = growthHints(data);
  assert.equal(hints.fillable[0].size, 0);
  assert.deepEqual([...hints.heroes], [0, 1]);
  setEquipment(data, 1, 1, 15);
  assert.equal(growthHints(data).heroes.size, 0);
  setEquipment(data, 2, 0, 14);
  assert.equal(growthHints(data).heroes.size, 0);
  setEquipment(data, 2, 0, null);
  assert.deepEqual([...growthHints(data).heroes], [1, 2]);
  setEquipment(data, 0, 0, 14);
  assert.deepEqual([...growthHints(data).heroes], [1, 2]);
}
// Never mark idle gear, even if several copies share the same kind.
{
  const data = initial();
  data.scrolls = 0;
  addGear(data, 14);
  assert.equal(growthHints(data).gear.size, 0);
  const second = addGear(data, 12);
  data.gold = 0;
  assert.deepEqual([...growthHints(data).gear], [12]);
  assert.deepEqual([...growthHints(data).owners], [0]);
  setEquipment(data, 1, 0, 12);
  assert.deepEqual([...growthHints(data).owners], [1]);
  setEquipment(data, 2, 0, second);
  assert.equal(growthHints(data).gear.size, 0);
  const spare = addGear(data, 12);
  data.gold = 10000;
  assert.deepEqual([...growthHints(data).gear], [12, second]);
  data.equips[second].star = 5;
  assert.deepEqual([...growthHints(data).gear], [12]);
  data.equips[second].star = 1;
  assert.ok(gearStarUp(data, 12).apply(spare));
  assert.equal(growthHints(data).gear.size, 0);
  assert.equal(growthHints(data).owners.size, 0);
  assert.ok(growthHints(data).fillable[0].has(0));
}
// The last spare can be used either to equip another ninja or to raise a worn copy by one star.
{
  const data = initial();
  data.scrolls = 0;
  setEquipment(data, 1, 0, 14);
  setEquipment(data, 1, 1, 15);
  const spare = addGear(data, 12);
  assert.deepEqual([...growthHints(data).heroes], [0, 2]);
  assert.ok(gearStarUp(data, 12).apply(spare));
  assert.equal(growthHints(data).heroes.size, 0);
}
// v2 没有星级字段。迁移不改变旧装备战力，反复读取不重置新存档。
{
  const data = initial();
  data.equips[12].lv = 7;
  delete data.stones;
  for (const item of Object.values(data.equips)) delete item.star;
  restoreGear(data);
  assert.equal(stats(data, 0).atk, 43 + 9 * 7);
  assert.equal(gearUpgrade(data, 12).missing, '强化石不足');
  data.stones = 7;
  data.gold = 1399;
  assert.equal(gearUpgrade(data, 12).missing, '铜钱不足');
  assert.equal(growthHints(data).gear.has(12), false);
  data.gold++;
  assert.ok(growthHints(data).gear.has(12));
  const quoted = gearUpgrade(data, 12);
  data.stones--;
  assert.ok(!quoted.apply());
  assert.equal(data.gold, 1400);
  data.stones++;
  data.gold--;
  assert.ok(!quoted.apply());
  assert.equal(data.stones, 7);
  data.gold++;
  assert.ok(quoted.apply());
  assert.deepEqual([data.gold, data.stones, data.equips[12].lv, data.equips[12].star], [0, 0, 8, 1]);
  for (let star = 2; star <= 5; star++) {
    const copy = addGear(data, 12);
    assert.ok(gearStarUp(data, 12).apply(copy));
    assert.equal(data.equips[12].star, star);
  }
  const spare = addGear(data, 12);
  assert.ok(!gearStarUp(data, 12).apply(spare));
  assert.ok(data.equips[spare]);
  data.stones = 80;
  data.gold = 16000;
  assert.ok(!quoted.apply());
  for (let level = 8; level < 12; level++) {
    const u = gearUpgrade(data, 12);
    assert.deepEqual([u.cost, u.gold], [level, 200 * level]);
    assert.ok(u.apply());
  }
  assert.ok(!gearUpgrade(data, 12).apply());
  const saved = restoreGear(JSON.parse(JSON.stringify(data)));
  assert.deepEqual([saved.stones, saved.gold, saved.equips[12].lv, saved.equips[12].star], [42, 8400, 12, 5]);
  assert.equal(stats(saved, 0).atk, 43 + 9 * 16);
  assert.ok(saved.equips[spare]);
}
// The bag mixes both slot types and has no selected hero to pin.
{
  const bag = initial();
  const orange = addGear(bag, 21),
    blue = addGear(bag, 15);
  const white = addGear(bag, 12),
    purple = addGear(bag, 20);
  bag.equips[12].lv = 12;
  bag.equips[white].lv = 12;
  bag.equips[15].lv = 3;
  setEquipment(bag, 1, 1, orange);
  setEquipment(bag, 2, 0, blue);
  const groups = gearGroups(bag);
  assert.deepEqual([...groups.equipped], [orange, blue, 12, 13]);
  assert.deepEqual([...groups.idle], [purple, 15, 14, white]);
  setEquipment(bag, 0, 0, null);
  assert.deepEqual([...gearGroups(bag).idle], [purple, 15, 14, 12, white]);
}
// Equipped gear comes first. A higher enhancement cannot outrank a higher tier.
for (const slot of [0, 1]) {
  const state = initial();
  const white = 12 + slot,
    green = 14 + slot,
    blue = addGear(state, 15 + 4 * slot);
  const purple = addGear(state, 16 + 4 * slot),
    orange = addGear(state, 17 + 4 * slot);
  const spare = addGear(state, white);
  const spare2 = addGear(state, white);
  state.equips[green].lv = 12;
  state.equips[spare2].lv = 12;
  assert.ok(setEquipment(state, 0, slot, white));
  assert.ok(setEquipment(state, 1, slot, green));
  assert.ok(setEquipment(state, 2, slot, orange));
  const list = slotCandidates(state, 0, slot);
  assert.equal(list.current, white);
  assert.deepEqual([...list.equipped], [white, orange, green]);
  assert.deepEqual([...list.idle], [purple, blue, spare2, spare]);
  assert.ok(setEquipment(state, 0, slot, null));
  const empty = slotCandidates(state, 0, slot);
  assert.equal(empty.current, undefined);
  assert.deepEqual([...empty.equipped], [orange, green]);
  assert.deepEqual([...empty.idle], [purple, blue, spare2, white, spare]);
}
for (const [group, pool] of ids.entries()) {
  const odds = itemOdds[group];
  assert.equal(
    odds.reduce((sum, x) => sum + x, 0),
    100,
  );
  for (const [tier, total] of qualityOdds.entries()) {
    const weights = odds.filter((_, i) => quality[pool[i]] === tier);
    assert.equal(
      weights.reduce((sum, x) => sum + x, 0),
      total,
    );
    assert.equal(new Set(weights).size, 1);
    if (tier > 0) {
      assert.ok(total < qualityOdds[tier - 1]);
      assert.ok(weights[0] < odds.find((_, i) => quality[pool[i]] === tier - 1));
    }
  }
}
for (const weights of [symbolOdds, ...itemOdds]) {
  const observed = weights.map(() => 0);
  for (let i = 0; i < 100; i++) observed[weighted(weights, () => (i + 0.5) / 100)]++;
  assert.deepEqual([...observed], [...weights]);
}
for (const line of lines)
  for (let a = 0; a < 4; a++)
    for (let b = 0; b < 4; b++)
      for (let c = 0; c < 4; c++) {
        const board = Array(9).fill(3);
        const trio = [a, b, c];
        line.forEach((x, i) => (board[x] = trio[i]));
        const distinct = [...new Set(trio.filter((x) => x !== 3))];
        assert.equal(matchLine(board, line), distinct.length > 1 ? -1 : (distinct[0] ?? 3));
      }
assert.equal(new Set(lines.map((line) => line.join(''))).size, 8);
assert.ok(Math.abs(wheelOdds().hit - 0.698030676303413) < 1e-10);
assert.ok(wheelOdds().perLine.every((p) => Math.abs(p - 0.0466133333333333) < 1e-10));
const s = initial();
function spin(board, extra = []) {
  const stream = [...board.map((i) => [0, 0.32, 0.64, 0.96][i]), ...extra];
  return draw(s, 1, () => stream.shift() ?? 0).rewards;
}
assert.equal(spin([1, 2, 0, 0, 3, 1, 2, 0, 2]).length, 0);
assert.equal(s.scrolls, 12);
const cross = spin([0, 2, 1, 1, 3, 2, 1, 2, 0]);
assert.deepEqual(
  Array.from(cross, (r) => r.line),
  [4, 6, 7],
);
assert.equal(s.roster[0].shards, 1);
assert.equal(s.pets[8].shards, 1);
assert.equal(improvement(s, 12, true).have, 1);
assert.ok(improvement(s, 0, true).apply());
assert.equal(s.roster[0].star, 2);
assert.equal(s.roster[0].shards, 0);
assert.ok(!improvement(s, 0, true).apply());
const atk = stats(s, 0).atk;
assert.ok(improvement(s, 0).apply());
assert.ok(stats(s, 0).atk > atk);
assert.ok(improvement(s, 8).apply());
assert.equal(s.pets[8].shards, 0);
assert.ok(petValue(s, 8) > petValue(initial(), 8));
assert.ok(improvement(s, 12, true).apply(cross[0].picks[0].copy));
assert.equal(improvement(s, 12, true).have, 0);
assert.equal(s.equips[12].star, 2);
assert.equal(s.equips[12].lv, 1);
assert.equal(s.equips[12].owner, 0);
assert.equal(s.gold, 11900);
const wild = spin(Array(9).fill(3), [0.1, 0.99, 0.5, 0.99, 0.9, 0.99]);
assert.equal(wild.length, 8);
assert.deepEqual(
  Array.from(wild.slice(0, 3), (r) => r.picks[0].id),
  [5, 7, 21],
);
const before = s.roster[0].shards;
const ten = draw(s, 10, () => 0.15);
assert.equal(ten.multiple, 10);
assert.equal(ten.rewards.length, 8);
assert.equal(s.roster[0].shards, before + 80);
assert.equal(s.scrolls, 11);
assert.equal(s.tickets, 17);
assert.equal(s.history[0].num, 4);
for (const m of [1, 2, 5, 10]) {
  const data = initial();
  const cross = [0, 0.66, 0.45, 0.4, 0.99, 0.77, 0.5, 0.71, 0];
  const r = draw(data, m, () => cross.shift() ?? 0.99);
  assert.equal(r.rewards.length, 3);
  assert.equal(data.count, 1);
  assert.equal(data.tickets, 30 - m);
  assert.equal(data.roster[5].shards, m - 1);
  assert.equal(data.pets[7].shards, m - 1);
  assert.equal(Object.values(data.equips).filter((x) => x.kind === 21).length, m);
  const miss = [0.4, 0.7, 0, 0, 0.96, 0.4, 0.7, 0, 0.7];
  assert.equal(draw(data, m, () => miss.shift()).rewards.length, 0);
  assert.equal(data.tickets, 30 - 2 * m);
  assert.equal(data.count, 2);
  data.tickets = m - 1;
  const snapshot = JSON.stringify(data);
  assert.equal(draw(data, m), undefined);
  assert.equal(JSON.stringify(data), snapshot);
}
assert.equal(draw(s, 3), undefined);
assert.equal(s.count, 4);

function fight(state, i) {
  let seed = 810;
  const rng = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const f = startFight(state, i, rng);
  const snapshot = JSON.stringify(state);
  let drafts = 0;
  assert.equal(f.scrolls.length, 0);
  for (let r = 0; r < 60000 && !f.over; r++) {
    if (f.phase === 'draft') {
      drafts++;
      assert.equal(new Set(f.options).size, 3);
      for (const k of f.options) {
        assert.ok(!f.scrolls.includes(k));
        assert.equal(scrollBook[k][0] === '禁', drafts === 4);
      }
      assert.equal(chooseScroll(f, 'invalid'), false);
      assert.equal(f.phase, 'draft');
      assert.equal(chooseScroll(f, f.options[0]), true);
    }
    stepFight(f, 1 / 60, true);
    f.events.length = 0;
  }
  assert.ok(f.over);
  if (f.over === '胜利') {
    assert.equal(f.wave, 5);
    assert.ok(f.spins > 0);
    assert.equal(drafts, 4);
    assert.equal(f.scrolls.length, 4);
    assert.equal(f.enraged, true);
    assert.ok(f.casts > 0);
    assert.equal(
      f.total,
      Array.from({ length: 5 }, (_, w) => waveHealth(i, w + 1)).reduce((a, b) => a + b),
    );
  }
  assert.equal(JSON.stringify(state), snapshot);
  return f;
}
const base = initial();
const first = fight(base, 0);
assert.equal(first.over, '胜利');
assert.ok(settle(base, first).first);
assert.equal(settle(base, first), undefined);
assert.equal(base.tickets, 36);
assert.equal(settle(base, fight(base, 0)).tickets, 0);
assert.equal(base.cleared, 1);
const lost = fight(base, 5);
assert.equal(lost.over, '败北');
assert.equal(settle(base, lost), undefined);
assert.deepEqual([base.gold, base.rubies, base.stones, base.scrolls, base.tickets], [14000, 680, 6, 18, 36]);
assert.equal(base.cleared, 1);
const all = initial();
for (const hero of Object.values(all.roster)) hero.lv = 12;
for (const i of stages.keys()) {
  const preview = stageRewards(all, i);
  const f = fight(all, i);
  assert.equal(f.over, '胜利');
  assert.deepEqual({ ...settle(all, f) }, { first: true, ...preview });
  const replay = stageRewards(all, i);
  assert.equal(replay.rubies, 0);
  assert.equal(replay.tickets, 0);
  assert.deepEqual({ ...preview }, { gold: 600 + i * 200, scrolls: 3 + i, stones: 3 + i, tickets: 6, rubies: 0 });
  assert.deepEqual({ ...replay }, { ...preview, tickets: 0, rubies: 0 });
  assert.deepEqual({ ...settle(all, fight(all, i)) }, { first: false, ...replay });
  console.log('Stage ' + (i + 1) + ' cleared in ' + Math.round(f.time) + ' seconds with level 12 starters');
}
assert.equal(all.cleared, 6);
assert.deepEqual([all.tickets, all.rubies, all.gold, all.scrolls, all.stones], [66, 680, 26000, 78, 66]);

// One board, one winning ninja line, five independent choices.
const many = initial();
const oneLine = [0, 0, 0, 0.34, 0.65, 0.65, 0.65, 0.34, 0.34];
const randoms = [...oneLine, 0, 0.3, 0.93, 0.93, 0.6];
const five = draw(many, 5, () => randoms.shift());
assert.equal(randoms.length, 0);
assert.equal(five.rewards.length, 1);
assert.deepEqual(
  Array.from(five.rewards[0].picks, (x) => x.id),
  [0, 1, 4, 4, 2],
);
assert.deepEqual(
  Array.from(five.rewards[0].picks, (x) => x.first),
  [false, false, true, false, false],
);
assert.equal(many.roster[4].shards, 1);
assert.equal(many.tickets, 25);
assert.equal(many.count, 1);
assert.ok(improvement(many, 4, true).apply());
assert.equal(many.roster[4].shards, 0);
assert.equal(many.roster[0].shards, 1);
assert.ok(!improvement(many, 4, true).apply());
const beasts = [...oneLine.map((x) => (x === 0 ? 0.38 : x === 0.34 ? 0.1 : x)), 0.01, 0.62, 0.62, 0.79, 0.91];
const petRoll = draw(many, 5, () => beasts.shift());
assert.deepEqual(
  Array.from(petRoll.rewards[0].picks, (x) => x.id),
  [8, 9, 9, 10, 11],
);
assert.equal(many.pets[9].shards, 1);
assert.equal(many.pets[10].shards, 0);
assert.ok(!improvement(many, 10).apply());
assert.ok(improvement(many, 9).apply());
assert.equal(many.pets[8].shards, 1);
assert.equal(many.pets[9].shards, 0);
// All wilds choose one group per line. Each line still draws five times.
const stars = [
  ...Array(9).fill(0.98),
  ...Array.from({ length: 8 }, (_, i) => [(i % 3) * 0.4, 0.1, 0.3, 0.5, 0.7, 0.9]).flat(),
];
const multi = draw(many, 5, () => stars.shift());
assert.equal(stars.length, 0);
assert.equal(multi.rewards.length, 8);
for (const reward of multi.rewards) {
  assert.equal(reward.picks.length, 5);
  assert.ok(reward.picks.every(({ id }) => ids[reward.group].includes(id)));
}
assert.equal(Object.keys(many.equips).length, 14);
assert.equal(many.tickets, 15);
// Each of six heroes can wear the same pair of item types independently.
const army = initial();
for (let i = 3; i < 6; i++) army.roster[i] = { star: 1, lv: 1, shards: 0 };
for (let i = 0; i < 6; i++) {
  assert.ok(setEquipment(army, i, 0, i === 0 ? 12 : addGear(army, 12)));
  assert.ok(setEquipment(army, i, 1, i === 2 ? 13 : addGear(army, 13)));
}
for (const slot of [0, 1]) {
  const copies = Array.from({ length: 6 }, (_, i) => equippedItem(army, i, slot));
  assert.equal(new Set(copies).size, 6);
  assert.ok(copies.every((key) => army.equips[key].kind === 12 + slot));
}
assert.equal(improvement(army, 12, true).have, 0);
const spare = addGear(army, 12);
const armor = addGear(army, 13);
const item = equippedItem(army, 1, 0);
const upgrade = improvement(army, item, true);
const snap = JSON.stringify(army);
for (const invalid of [undefined, item, armor, 12]) assert.equal(upgrade.apply(invalid), false);
assert.equal(JSON.stringify(army), snap);
assert.ok(upgrade.apply(spare));
assert.equal(army.equips[spare], undefined);
assert.equal(army.equips[12].lv, 1);
assert.equal(army.equips[item].star, 2);
assert.equal(stats(army, 1).atk, 47);
assert.equal(stats(army, 0).atk, 52);
assert.equal(army.gold, 12800);
assert.equal(improvement(army, armor, true).have, 0);
assert.ok(setEquipment(army, 1, 1, armor));
assert.equal(improvement(army, armor, true).have, 1);
const other = addGear(army, 12);
const stale = improvement(army, item, true);
setEquipment(army, 0, 0, other);
assert.ok(!stale.apply(other));
assert.equal(army.equips[other].owner, 0);
assert.ok(improvement(army, item, true).apply(12));
assert.equal(stats(army, 1).atk, 56);
assert.equal(army.equips[other].lv, 1);
const saved = JSON.parse(JSON.stringify(army));
assert.equal(stats(saved, 1).atk, 56);
assert.equal(equippedItem(saved, 1, 1), armor);
assert.ok(addGear(saved, 12) > other);
saved.gold = 0;
assert.ok(improvement(saved, item, true).apply(saved.nextGear - 1));
console.log('Six independent loadouts, matching spare consumption and persistence passed');

const loadout = initial();
for (const hero of [0, 1, 2]) {
  assert.ok(setEquipment(loadout, hero, 0, 12));
  assert.ok(setEquipment(loadout, hero, 1, 13));
  assert.equal(equippedItem(loadout, hero, 0), 12);
  assert.equal(equippedItem(loadout, hero, 1), 13);
}
assert.equal(setEquipment(loadout, 3, 0, 12), false);
assert.equal(setEquipment(loadout, 1, 0, 13), false);
assert.equal(setEquipment(loadout, 1, 1, 12), false);
assert.equal(setEquipment(loadout, 1, 1, 14), false);
assert.equal(equippedItem(loadout, 2, 0), 12);
assert.equal(equippedItem(loadout, 2, 1), 13);
setEquipment(loadout, 1, 0, 12);
assert.equal(stats(loadout, 2).hp, 310);
assert.equal(stats(loadout, 2).atk, 26);
setEquipment(loadout, 1, 1, 13);
assert.equal(stats(loadout, 2).hp, 265);
assert.equal(stats(loadout, 1).atk, 38);
assert.equal(stats(loadout, 1).hp, 211);

const weaponCopy = addGear(loadout, 12);
assert.ok(improvement(loadout, 12, true).apply(weaponCopy));
const armorCopy = addGear(loadout, 13);
assert.ok(improvement(loadout, 13, true).apply(armorCopy));
const fighter = startFight(loadout, 0).units.find((unit) => unit.id === 1);
assert.equal(fighter.atk, 47);
assert.equal(fighter.hp, 256);
assert.equal(fighter.max, 256);
assert.ok(setEquipment(loadout, 1, 0, null));
assert.equal(stats(loadout, 1).atk, 29);
assert.equal(stats(loadout, 1).hp, 256);
assert.equal(loadout.equips[12].star, 2);
assert.equal(loadout.equips[12].owner, null);
assert.equal(loadout.equips[13].owner, 1);
console.log('Slot type, transfer, independent removal and battle bonuses passed');
const full = initial();
for (const [index, kind] of ids[2].entries()) {
  const copy = addGear(full, kind),
    slot = index % 2;
  const prev = equippedItem(full, 0, slot);
  assert.equal(setEquipment(full, 0, 1 - slot, copy), false);
  assert.ok(setEquipment(full, 0, slot, copy));
  if (prev != null) assert.equal(full.equips[prev].owner, null);
  assert.equal(equippedItem(full, 0, slot), copy);
  assert.ok(!improvement(full, copy, true).apply(addGear(full, kind === 12 ? 14 : 12)));
  const spare = addGear(full, kind);
  assert.ok(improvement(full, copy, true).apply(spare));
}
assert.equal(stats(full, 0).atk, 43 + 2 * 28);
assert.equal(stats(full, 0).hp, 168 + 2 * 140);
full.pets[7] = { rank: 1, shards: 1 };
full.pet = 7;
assert.equal(names[stages[1].boss], '夜叉');
assert.equal(petValue(full, 7), 180);
assert.ok(improvement(full, 7).apply());
function runFor(f, seconds) {
  for (let i = 0; i < Math.round(seconds * 60); i++) stepFight(f, 1 / 60);
}
function reelTest(state, icons) {
  const f = startFight(state, 0, () => 0.8);
  for (const u of [...f.units, ...f.enemies]) u.cd = 99;
  for (const v of f.enemies) v.hp = v.max = 100000;
  assert.equal(startSpin(f), false);
  gainChakra(f, 100);
  roll(f, icons);
  return f;
}
function roll(f, icons) {
  const star = f.scrolls.includes('luck') ? 0.3 : 0.2;
  const draws = icons.map((k) => (k === 4 ? 0.02 : star + ((1 - star) * (k + 0.5)) / 4));
  f.rng = () => draws.shift() ?? 0.8;
  assert.equal(startSpin(f), true);
  assert.equal(startSpin(f), false);
}
// Sample each half-percent interval once, including the four equal portrait bands.
for (const luck of [false, true]) {
  const counts = [0, 0, 0, 0, 0];
  for (let i = 0; i < 200; i++) {
    const f = startFight(initial(), 0, () => (i + 0.5) / 200);
    if (luck) f.scrolls.push('luck');
    gainChakra(f, 100);
    startSpin(f);
    counts[f.spin.raw[0]]++;
  }
  assert.deepEqual(counts, luck ? [35, 35, 35, 35, 60] : [40, 40, 40, 40, 40]);
}
{
  const f = reelTest(initial(), [0, 1, 3]);
  f.scrolls.push('trio', 'finale', 'fortune', 'starlight', 'rebound');
  runFor(f, 1.8);
  assert.equal(f.pending.power, 1.5);
  runFor(f, 2.51); // 岩藏和赤影依次收招，最后一格获得压轴。
  assert.equal(f.pending.power, 2.7);
  // 压轴是狐火。等它收势，下一转才能开始。
  runFor(f, f.spin.next - f.activeTime + 1 / 60);
  assert.equal(f.spin, null);
  for (let i = 0; i < 2; i++) {
    gainChakra(f, 100);
    roll(f, [4, 1, 2]);
    runFor(f, 6); // 星牌补成两次焰雨阵，等第三格收招后再转。
    assert.equal(f.result.trio, false);
  }
  assert.equal(f.chakra, 50);
  assert.equal(f.misses, 3);
  gainChakra(f, 100);
  roll(f, [4, 3, 2]);
  assert.deepEqual([...f.spin.raw], [4, 3, 3]);
  runFor(f, 4.3);
  assert.equal(f.chakra, 75);
  assert.equal(f.misses, 0);
  assert.equal(f.chances, 1);
  roll(f, [4, 4, 4]);
  runFor(f, 4.3);
  assert.equal(f.awakenings, 2);
  assert.equal(f.chakra, 50);
  assert.equal(f.chances, 1); // chakra overflow only, no second refund this wave
}
console.log('Battle star rates, matching bonuses, guaranteed triples and once-per-wave refund passed');
const drummer = reelTest(full, [3, 2, 1]);
runFor(drummer, 2.12);
assert.equal(drummer.total, 0); // 旧版命中时间，当前仍在举槌。
runFor(drummer, drummer.pending.impactAt - drummer.activeTime + 1 / 60);
assert.ok(drummer.events.some((e) => e.type === 'summon' && e.id === 7));
// 开场两名敌人分居两路，太鼓狸只应命中其中一人。
assert.equal(drummer.total, petValue(full, 7));
assert.equal(drummer.events.filter((e) => e.kind === 'pet').length, 1);
const { combatRig, combatIds } = require('./combatRig');
for (const id of combatIds) {
  const rig = combatRig(id),
    parents = new Set();
  assert.deepEqual(
    JSON.parse(JSON.stringify(rig)),
    JSON.parse(fs.readFileSync(__dirname + '/spine/combat-' + id + '.json', 'utf8')),
  );
  if (id < 6) {
    const awake = combatRig(id,'awaken');
    assert.deepEqual(JSON.parse(JSON.stringify(awake)),
      JSON.parse(fs.readFileSync(__dirname + '/spine/awaken-' + id + '.json', 'utf8')));
    assert.notDeepEqual(rig.animations.attack.bones.arm, rig.animations.skill.bones.arm);
    assert.notDeepEqual(awake.animations.awaken.bones.arm, rig.animations.skill.bones.arm);
    assert.equal(awake.animations.awaken.bones.arm.rotate.at(-1).time, AWAKEN_DURATION);
  }
  for (const bone of rig.bones) {
    if (bone.parent) assert.ok(parents.has(bone.parent));
    parents.add(bone.name);
  }
  const normal = new Set(Object.values(require('./poseData')[id].base).map(([key]) => key));
  for (const slot of rig.slots) {
    assert.ok(parents.has(slot.bone));
    const piece = rig.skins[0].attachments[slot.name][slot.name];
    assert.ok(piece && normal.has(piece.path));
  }
  for (const clip of Object.values(rig.animations))
    for (const [name, tracks] of Object.entries(clip.bones)) {
      assert.ok(parents.has(name));
      for (const keys of Object.values(tracks))
        assert.ok(keys.every((key, j) => Number.isFinite(key.time) && (!j || key.time > keys[j - 1].time)));
    }
}
console.log('Combat skeletons, five waves, draft, reel icons, awakening and payouts passed');
console.log('Tier odds, ten gear kinds and drummer summon passed');

// Portraits share atlas sheets but each skeleton has its own weighted mesh.
const portraitRig = require('./rig.js');
for (const id of [...ids[0], ...ids[1]]) {
  const rig = portraitRig(id);
  const mesh = rig.skins[0].attachments.figure.figure;
  const joints = new Set();
  for (const bone of rig.bones) {
    if (bone.parent) assert.ok(joints.has(bone.parent));
    joints.add(bone.name);
    for (const clip of Object.values(rig.animations)) {
      const keys = clip.bones[bone.name].rotate;
      assert.ok(keys.every((key, i) => Number.isFinite(key.angle) && (!i || key.time > keys[i - 1].time)));
      assert.ok(Math.abs(keys[0].angle - keys.at(-1).angle) < 1e-6);
    }
  }
  assert.ok(mesh.uvs.every((n) => n >= 0 && n <= 1));
  assert.ok(mesh.triangles.every((i) => i >= 0 && i < mesh.uvs.length / 2));
  let p = 0;
  for (let v = 0; v < mesh.uvs.length; v += 2) {
    let count = mesh.vertices[p++],
      sum = 0;
    for (let j = 0; j < count; j++) {
      assert.ok(rig.bones[mesh.vertices[p]]);
      sum += mesh.vertices[p + 3];
      p += 4;
    }
    assert.ok(Math.abs(sum - 1) < 1e-6);
  }
  assert.equal(p, mesh.vertices.length);
  assert.ok(fs.existsSync(__dirname + '/assets/' + mesh.path + '.png'));
}
console.log('Eleven skeletons, atlas bounds, weights and animation tracks passed');

// Alternate rosters, all five companions, including the healer and freeze effects.
for (const pet of ids[1]) {
  const party = initial();
  party.pet = pet;
  party.pets[pet] = { rank: 3, shards: 0 };
  party.team = [3, 4, 5];
  for (const id of party.team) party.roster[id] = { lv: 10, star: 2, shards: 0 };
  const run = reelTest(party, [3, 2, 1]);
  run.units.forEach((u) => (u.hp -= 50));
  runFor(run, 2.12);
  assert.equal(run.casts, 0);
  const cast = run.pending;
  runFor(run, cast.impactAt - run.activeTime + 1 / 60);
  assert.equal(run.casts, 1);
  assert.equal(cast.targets.length, pet === 10 ? 0 : 1);
  if (pet === 9) assert.equal(run.enemies.filter((v) => v.frozenUntil > run.time).length, 1);
  if (pet === 10) assert.ok(run.units.every((u) => u.hp === u.max));
  if (pet === 11) assert.equal(run.chakra, 35);
  assert.equal(fight(party, 0).over, '胜利');
}
// Form depends on equipment and range, even if the target falls mid-swing.
for (const id of [0, 1, 2, 3, 4, 5]) {
  const fan = id === 1 || id === 5;
  for (const far of [false, true]) {
    const state = initial();
    state.team[0] = id;
    state.roster[id] ??= { lv: 1, star: 1, shards: 0 };
    const f = startFight(state, 0, () => 0.75);
    const [u] = f.units;
    const [first, next] = f.enemies;
    f.units = [u];
    u.cd = 0;
    u.x = 146;
    first.x = u.x + (far ? 180 : 95);
    next.x = 355;
    stepFight(f, 0);
    assert.equal(u.action.basic, fan ? 'fan' : far ? 'distant' : 'close');
    assert.equal(u.action.hit, 0.29);
    assert.ok(Math.abs(u.action.end - 0.66) < 1e-9);
    first.hp = first.dead = 0;
    next.x = u.x + (far ? 95 : 180);
    runFor(f, 0.28);
    assert.equal(f.chakra, 0);
    assert.equal(u.action.target, next);
    const form = fan ? 'fan' : far ? 'close' : 'distant';
    assert.equal(u.action.basic, form);
    runFor(f, 0.4);
    assert.equal(u.action, null);
    const hits = f.events.filter((e) => e.kind === 'cut');
    assert.equal(hits.length, 1);
    assert.equal(hits[0].target, next);
    assert.equal(hits[0].basic, form);
    assert.equal(hits[0].amount, u.atk);
    assert.equal(f.chakra, 12.5);
  }
}
console.log('Six basic attacks, both ranges, mid-swing retargeting and single impact passed');
// Baseline is strictly basic hits. Banked attempts and overflow are independent of summon tickets.
{
  const s = initial(),
    f = startFight(s, 0, () => 0.75);
  runFor(f, 9);
  const hits = f.events.filter((e) => e.type === 'hit' && !e.u.enemy);
  assert.ok(hits.length >= 16 && hits.every((e) => e.kind === 'cut'));
  assert.equal(f.chances, Math.floor(hits.length / 8));
  assert.equal(f.chakra, (hits.length % 8) * 12.5);
  assert.equal(f.casts, 0);
  assert.equal(f.awakenings, 0);
  assert.ok(startSpin(f));
  assert.equal(f.chances, Math.floor(hits.length / 8) - 1);
  assert.equal(startSpin(f), false);
  assert.equal(s.tickets, 30);
}
for (let a = 0; a < 5; a++)
  for (let b = 0; b < 5; b++)
    for (let c = 0; c < 5; c++) {
      const raw = [a, b, c],
        r = resolveIcons(raw),
        nonStars = raw.filter((v) => v !== 4);
      assert.equal(r.triple, new Set(nonStars).size <= 1);
      assert.deepEqual(
        [...r.icons],
        raw.map((v) => (v === 4 ? (nonStars[0] ?? 0) : v)),
      );
    }
{
  const f = reelTest(initial(), [1, 4, 3]);
  runFor(f, 1.54);
  assert.equal(f.casts, 0);
  assert.equal(f.spin.index, 0);
  assert.equal(f.banner, null);
  assert.equal(f.pending, undefined);
  runFor(f, 4.20); // 两次焰雨阵先后完整施放，最后一格狐火在 0.60 秒命中。
  assert.equal(f.casts, 3);
  assert.equal(f.awakenings, 0);
  assert.deepEqual(
    Array.from(
      f.events.filter((e) => e.title && ['cast', 'summon'].includes(e.type)),
      (e) => e.id,
    ),
    [0, 0, 8],
  );
}
// 连续两个狐火都要完整收势；以一帧为采样误差，分别核对命中、换格和伤害次数。
{
  const f = reelTest(initial(), [3, 3, 0]);
  const hits = [];
  for (let frame = 0; frame < 264; frame++) {
    const start = f.events.length;
    stepFight(f, 1 / 60);
    for (const e of f.events.slice(start))
      if (e.kind === 'pet') hits.push({ at: f.time, target: e.target });
  }
  const turns = f.events.filter(e => e.type === 'summon' || e.type === 'cast');
  assert.deepEqual(Array.from(turns, e => e.id), [8, 8, f.units[0].id]);
  for (let i = 0; i < 2; i++) {
    const { at, cast } = turns[i];
    assert.ok(Math.abs(cast.impactAt - at - .60) < 1e-6);
    const gap = turns[i + 1].at - at;
    assert.ok(gap >= 1.28 - 1e-6 && gap < 1.28 + 1 / 60);
    const impacts = hits.filter(e => e.at >= at && e.at < turns[i + 1].at);
    assert.ok(impacts.length && impacts.length === cast.targets.length);
    assert.ok(cast.targets.every(target => impacts.some(e => e.target === target)));
    assert.ok(impacts.every(e => Math.abs(e.at - cast.impactAt) <= 1 / 60 + 1e-6));
  }
}
// 六名忍者、五只通灵兽和全星保底都在横幅结束后冻结战场。
for (const id of [...ids[0], ...ids[1], -1]) {
  const party = initial();
  let slot = 4;
  if (id >= 7) {
    party.pet = id;
    party.pets[id] = { rank: 1, shards: 0 };
    slot = 3;
  } else if (id >= 0) {
    party.roster[id] = { lv: 1, star: 1, shards: 0 };
    slot = party.team.indexOf(id);
    if (slot === -1) {
      slot = 0;
      party.team[0] = id;
    }
  }
  const f = reelTest(party, [slot, 4, slot]);
  runFor(f, 1.04);
  assert.equal(f.banner.cast.id, id === -1 ? party.team[0] : id);
  assert.equal(f.awake, null);
  const winningCast = f.banner.cast;
  const before = f.time;
  runFor(f, 1);
  assert.equal(f.banner, null);
  assert.equal(f.awake.cast, winningCast);
  const inScene = f.time;
  assert.ok(inScene > before && inScene < before + 1);
  const {hit, duration} = awakeningTiming(winningCast.id);
  runFor(f, hit - f.awake.elapsed - 0.03);
  assert.equal(f.time, inScene);
  assert.equal(f.awakenings, 0);
  assert.ok(f.awake.elapsed < hit);
  runFor(f, 0.05);
  assert.ok(f.awake.landed);
  assert.equal(f.awakenings, 1);
  runFor(f, duration - f.awake.elapsed - 0.03);
  assert.ok(f.awake.landed);
  assert.equal(f.time, inScene);
  runFor(f, 0.05);
  assert.equal(f.awake, null);
  assert.equal(f.casts, 1);
  assert.equal(f.events.filter((e) => e.type === 'hit').length, f.enemies.length);
  assert.ok(f.events.filter((e) => e.type === 'hit').every((e) => e.kind === 'awakening'));
  f.units[0].cd = f.time;
  runFor(f, 0.41);
  assert.equal(f.events.filter((e) => e.kind === 'cut').length, 1);
  gainChakra(f, 100);
  roll(f, [3, 0, 2]);
  runFor(f, 4.23);
  assert.equal(f.casts, 4);
  assert.equal(f.awakenings, 1);
}
console.log(
  'All 125 reel outcomes, double casts, live awakening, single impact and normal resumption passed',
);

// Each scroll opens a target-free interval. Only wave 5 is a boss.
for (const speed of [1, 2]) {
  const f = startFight(initial(), 4, () => 0.75);
  f.total = 8000;
  const tick = () => stepFight(f, 1 / 60, false, 1 / (60 * speed));
  for (let wave = 1; wave <= 5; wave++) {
    const all = [...f.enemies, ...f.incoming];
    assert.equal(all.length, [6, 6, 7, 7, 1][wave - 1]);
    const max = waveHealth(f.index, wave);
    assert.equal(f.phase, 'battle');
    assert.equal(f.wave, wave);
    assert.equal(f.transition, null);
    assert.equal(waveStatus(f).hp, max);
    assert.equal(waveStatus(f).max, max);
    assert.equal(waveStatus(f).progress, 0);
    assert.equal(waveStatus(f).solo, wave === 5);
    assert.ok(all.every((e) => e.wave === wave && e.boss === (wave === 5)));
    if (wave === 5) {
      assert.equal(all.length, 1);
      assert.equal(waveStatus(f).boss, all[0]);
      assert.equal(waveStatus(f).name, names[stages[f.index].boss]);
      all[0].hp = max / 2;
      assert.equal(waveStatus(f).progress, 50);
      break;
    }
    assert.ok(all.length >= 2 && all.every((e) => e.id === 12));
    const limit = [2, 4, 3, 3][wave - 1];
    const active = () => f.enemies.filter((e) => e.hp);
    const defeat = (e) => {
      e.hp = 0;
      e.dead = f.sceneTime;
    };
    for (const u of f.units) u.cd = Infinity;
    for (const e of all) e.frozenUntil = Infinity;
    f.enemies[0].hp -= 1000;
    assert.equal(waveStatus(f).hp, max - 1000);
    runFor(f, 3);
    assert.equal(active().length, limit);
    assert.equal(f.incoming.length, all.length - limit);
    assert.equal(waveStatus(f).hp, max - 1000);
    while (f.incoming.length) {
      const reserve = f.incoming[0];
      const waiting = f.incoming.length;
      if (wave > 1) {
        defeat(active()[0]);
        runFor(f, 1);
        assert.equal(f.incoming.length, waiting);
      }
      defeat(active()[0]);
      const hp = waveStatus(f).hp;
      runFor(f, 0.2);
      assert.equal(f.incoming.length, waiting);
      runFor(f, 0.15);
      assert.equal(f.incoming.length, waiting - 1);
      assert.ok(active().includes(reserve));
      assert.ok(reserve.cd > reserve.spawn && reserve.spawn <= f.time);
      runFor(f, 1);
      assert.equal(active().length, limit);
      assert.equal(waveStatus(f).hp, hp);
      assert.equal(f.phase, 'battle');
    }
    for (const e of active()) defeat(e);
    all.at(-1).hp = 1;
    tick();
    assert.equal(f.wave, wave);
    assert.equal(waveStatus(f).progress, 99);
    assert.ok(f.enemies.every((e) => e.wave === wave));
    assert.equal(f.incoming.length, 0);
    all.at(-1).hp = 0;
    all.at(-1).dead = f.sceneTime;
    tick();
    assert.equal(f.phase, 'fall');
    assert.equal(waveStatus(f).progress, 100);
    for (let i = 0; i < 60 * speed; i++) tick();
    assert.equal(f.phase, 'draft');
    assert.equal(waveStatus(f).hp, 0);
    assert.equal(f.options.length, 3);
    assert.ok(f.options.every((key) => (scrollBook[key][0] === '禁') === (wave === 4)));
    if (wave === 4) assert.deepEqual([...f.options].sort(), ['moon', 'star', 'sun']);
    const choice = f.options[0];
    assert.ok(chooseScroll(f, choice));
    assert.equal(chooseScroll(f, choice), false);
    const frozen = [f.time, f.activeTime, f.chakra, f.casts, f.total, f.combo];
    for (let i = 0; i < 64 * speed; i++) {
      tick();
      assert.equal(f.phase, 'transition');
      assert.equal(f.transition.wave, wave + 1);
      assert.equal(f.wave, wave);
      assert.equal(f.enemies.length + f.incoming.length, 0);
      assert.deepEqual([f.time, f.activeTime, f.chakra, f.casts, f.total, f.combo], frozen);
    }
    for (let i = 0; i < 4 * speed && f.phase === 'transition'; i++) tick();
  }
}
console.log('26 raiders, staggered reinforcements after losses, four scroll choices and one final boss passed');

// An area hit can wipe the field, but cannot hit reserves or force an early draft.
{
  const f = startFight(initial(), 0, () => 0.7);
  for (const u of f.units) u.cd = Infinity;
  const [next, following] = f.incoming;
  f.queue.push({ at: 0, kind: 'shadow', u: f.units[0], target: f.enemies[0], base: 99999, all: true });
  stepFight(f, 1 / 60);
  assert.equal(f.phase, 'battle');
  assert.equal(f.cleared, 0);
  assert.equal(f.enemies.filter((e) => e.hp).length, 1);
  assert.ok(f.enemies.includes(next));
  assert.equal(next.hp, next.max);
  runFor(f, 0.5);
  assert.equal(f.incoming[0], following);
  runFor(f, 0.1);
  assert.ok(f.enemies.includes(following));
  assert.notEqual(next.lane, following.lane);
}

// 焰雨阵清场时，选卷要等留刃和淡出播完。倒地时钟不能带动下一格提前出手。
{
  const f = reelTest(initial(), [1, 2, 3]);
  f.incoming.length = 0;
  f.enemies = [f.enemies[0]];
  f.enemies[0].hp = 1;
  runFor(f, 2.3);
  assert.equal(f.phase, 'fall');
  const hit = f.time;
  runFor(f, 0.97);
  assert.equal(f.phase, 'fall');
  runFor(f, 0.1);
  assert.equal(f.phase, 'draft');
  assert.equal(f.time, hit);
  assert.equal(f.casts, 1);
}

// A reel survives the last fall, the paused choice and the wave announcement.
{
  const f = startFight(initial(), 0, () => 0.7);
  f.incoming.length = 0; // Only the final pair remains.
  const [front, rear] = f.enemies;
  const startX = front.x;
  runFor(f, 0.5);
  assert.ok(front.x < startX && f.units[0].x > 83);
  f.chances = 1;
  roll(f, [1, 2, 3]);
  const spin = f.spin;
  // The next wave cannot arrive early, even at very low health.
  front.hp = rear.hp = Math.ceil(front.max * 0.1);
  runFor(f, 0.05);
  assert.equal(f.wave, 1);
  front.hp = rear.hp = 100;
  f.combo = 19;
  f.lastHit = f.time;
  runFor(f, 0.05);
  assert.equal(f.wave, 1);
  assert.ok(f.enemies.includes(front) && f.enemies.every((e) => e.wave === 1));
  front.hp = rear.hp = 0;
  front.dead = rear.dead = f.time;
  runFor(f, 0.05);
  assert.equal(f.cleared, 1);
  assert.equal(f.spin, spin);
  assert.equal(f.combo, 19);
  assert.equal(f.phase, 'fall');
  const hit = f.time;
  runFor(f, 0.85);
  assert.equal(f.options.length, 0);
  assert.ok(f.enemies.includes(front) && f.enemies.includes(rear));
  assert.equal(f.time, hit);
  assert.ok(f.sceneTime - front.dead > 0.75);
  runFor(f, 0.12);
  assert.equal(f.time, hit);
  assert.ok(!f.enemies.some((e) => e.wave === 1));
  assert.equal(f.options.length, 3);
  const still = f.time;
  assert.equal(f.phase, 'draft');
  const active = f.activeTime;
  const enemyPositions = f.enemies.map((e) => e.x);
  for (let i = 0; i < 3600; i++) stepFight(f, 1 / 30, true);
  assert.equal(f.time, still);
  assert.equal(f.activeTime, active);
  assert.deepEqual(
    f.enemies.map((e) => e.x),
    enemyPositions,
  );
  assert.equal(f.combo, 19);
  assert.equal(chooseScroll(f, f.options[0]), true);
  assert.equal(f.phase, 'transition');
  runFor(f, 1);
  assert.equal(f.phase, 'transition');
  assert.equal(f.time, still);
  assert.equal(f.activeTime, active);
  assert.equal(f.spin, spin);
  assert.equal(f.enemies.length, 0);
  stepFight(f, 0.11);
  assert.equal(f.phase, 'battle');
  assert.equal(f.wave, 2);
  assert.equal(f.combo, 0);
  assert.equal(f.time, still);
  assert.equal(f.spin, spin);
  runFor(f, 4.75); // 换波后继续原转盘，末格狐火的命中由 0.38 秒顺延至 0.60 秒。
  assert.equal(f.casts, 3);
  assert.equal(f.phase, 'battle');
}
// A pending attack cannot resolve during the transition or start a new spin.
{
  const f = startFight(initial(), 0, () => 0.79);
  f.incoming.length = 0;
  for (const e of f.enemies) e.hp = e.dead = 0;
  stepFight(f, 1 / 60);
  runFor(f, 1);
  assert.equal(f.phase, 'draft');
  assert.ok(chooseScroll(f, f.options[0]));
  const still = f.time;
  f.chances = 1;
  const pending = { at: still + 0.03, kind: 'shadow', u: f.units[0], target: { hp: 0 }, base: 5 };
  f.queue.push(pending);
  assert.equal(startSpin(f), false);
  for (let i = 0; i < 60; i++) stepFight(f, 1 / 60, true);
  assert.equal(f.queue[0], pending);
  assert.equal(f.time, still);
  assert.equal(f.spins, 0);
  assert.equal(f.chances, 1);
  runFor(f, 0.2);
  assert.equal(f.phase, 'battle');
  assert.equal(f.total, 5);
  assert.equal(f.queue.length, 0);
  assert.equal(startSpin(f), true);
}
// A terminal hit locks the outcome. The original scene plays through the
// landing before the title, and only the end of the title permits settlement.
for (const speed of [1, 2]) {
  for (const lost of [false, true]) {
    const state = initial();
    const f = startFight(state, 0, () => 0.7);
    f.wave = 5;
    f.cleared = 4;
    f.scrolls = ['fire', 'guard', 'rush', 'moon'];
    f.enemies.length = 1;
    f.incoming.length = 0;
    const enemy = f.enemies[0];
    enemy.wave = 5;
    enemy.hp = lost ? 300 : 1;
    enemy.x = 240;
    for (const u of f.units) {
      u.x = 150 - u.slot * 45;
      if (lost) u.hp = 1;
    }
    const attacker = lost ? enemy : f.units[0];
    attacker.action = {
      start: -0.28, hit: 0.01, end: 0.38, basic: 'close', all: lost, target: lost ? f.units[0] : enemy,
    };
    const tick = () => stepFight(f, 1 / 60, true, 1 / (60 * speed));
    tick();
    assert.equal(f.phase, 'clear');
    assert.equal(f.lost, lost);
    const before = [f.activeTime, f.total, f.casts, f.spins, f.chakra];
    const finished = () => f.events.filter((e) => e.type === 'finish').length;
    f.chances = 1;
    assert.equal(startSpin(f), false);
    for (let i = 1; i <= 165 * speed; i++) {
      tick();
      const seconds = i / (60 * speed);
      assert.deepEqual([f.activeTime, f.total, f.casts, f.spins, f.chakra], before);
      assert.equal(f.options.length, 0);
      if (seconds <= 0.05) assert.equal(f.time, f.outro.start);
      if (seconds === 1) assert.ok(f.time - f.outro.start > 0.3 && f.time - f.outro.start < 0.55);
      if (seconds < 1.78) assert.equal(finished(), 0);
      if (seconds > 1.8) {
        assert.equal(finished(), 1);
        assert.ok(f.time - f.outro.start >= 0.95);
        assert.equal(attacker.action, null);
      }
      if (seconds < 2.68) {
        assert.equal(f.over, '');
        assert.equal(settle(state, f), undefined);
      }
    }
    assert.equal(f.phase, 'end');
    assert.equal(f.over, lost ? '败北' : '胜利');
    assert.equal(!!settle(state, f), !lost);
    tick();
    assert.equal(finished(), 1);
    assert.equal(settle(state, f), undefined);
  }
}
console.log('Wave fade, final slow motion and one-time settlement passed at 1x and 2x');
// 冻结期间不能偷跑冷却。清场后也必须等觉醒收势才允许切换波次。
assert.equal(LOTUS_HIT, 1.41);
assert.equal(LOTUS_DURATION, 2.5);
for (const speed of [1, 2]) {
  for (const id of [0, 7, 8, 9, 10, 11]) checkAwakeningClock(id, speed);
}
/**
 * @param {number} id 赤影或通灵兽编号。
 * @param {number} speed 战斗倍速，觉醒时只推进现实时间。
 * @returns {void} 核对命中拍、时停、清场和每位敌人的结算次数。
 */
function checkAwakeningClock(id, speed) {
  const state = initial();
  if (id !== 0) {
    state.pet = id;
    state.pets[id] = { rank: 1, shards: 0 };
  }
  const f = reelTest(state, Array(3).fill(id === 0 ? state.team.indexOf(0) : 3));
  const tick = () => stepFight(f, 1 / 60, false, 1 / (speed * 60));
  for (let i = 0; i < 240 && !f.awake; i++) tick();
  assert.equal(f.awake.cast.id, id);
  f.units[0].cd = f.time;
  f.incoming.length = 0;
  for (const v of f.enemies) v.hp = 1;
  const stateOfArena = () => [f.time, f.sceneTime, f.activeTime, f.units[0].x, f.units[0].cd];
  const held = stateOfArena();
  const chakra = f.chakra;
  const first = f.awake.elapsed;
  const hit = id === 0 ? LOTUS_HIT : 1.31, duration = id === 0 ? LOTUS_DURATION : 2;
  for (let i = 1; i <= duration * speed * 60 && f.awake; i++) {
    tick();
    assert.equal(!!f.awake, first + i / (speed * 60) < duration - 1e-9);
    assert.deepEqual(stateOfArena(), held);
    assert.equal(f.chakra, chakra + (id === 11 ? 55 * f.awakenings : 0));
    if (f.awake) {
      assert.equal(f.phase, 'battle');
      assert.ok(Math.abs(f.awake.elapsed - first - i / (60 * speed)) < 1e-8);
      assert.equal(f.awakenings, Number(f.awake.elapsed >= hit));
    }
  }
  assert.equal(f.awake, null);
  assert.equal(f.casts, 1);
  assert.equal(f.phase, 'fall');
  assert.equal(f.events.filter((e) => e.kind === 'awakening').length, f.enemies.length);
}
// At 2x, only the reveal advances attacks. The ninja cut-in uses real seconds.
// An enemy killed during the wind-up is never hit by the finisher.
{
  const party = initial();
  const f = reelTest(party, Array(3).fill(party.team.indexOf(1)));
  const step = (n) => {
    for (let i = 0; i < n; i++) stepFight(f, 1 / 60, false, 1 / 120);
  };
  step(60);
  f.units[0].cd = f.time;
  step(120);
  assert.ok(f.awake && f.awake.elapsed < 0.04);
  assert.ok(f.chakra > 0);
  const dead = f.awake.cast.target;
  dead.hp = 0;
  dead.dead = f.time;
  const other = f.enemies[1];
  step(140);
  assert.equal(f.awake.cast.target, other);
  assert.equal(f.awakenings, 0);
  step(Math.ceil((awakeningTiming(1).hit - f.awake.elapsed) * 120) + 1);
  assert.equal(f.awakenings, 1);
  const hits = f.events.filter((e) => e.kind === 'awakening');
  assert.equal(hits.length, 1);
  assert.equal(hits[0].target, other);
  assert.ok(f.incoming.length > 0); // 镜头中不能推进增援。
  assert.ok(!hits.some((hit) => hit.target === dead));
  assert.ok(other.x > 0 && other.pushedUntil > f.time);
  step(Math.ceil((awakeningTiming(1).duration - f.awake.elapsed) * 120) + 1);
  assert.equal(f.awake, null);
  assert.equal(f.spin, null);
}
console.log('Wave transitions, paused scroll choices, active allies at 2x and retargeting passed');
