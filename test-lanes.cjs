'use strict';
// 使用正式战斗逻辑，固定无暴击、无伤害截断的站位，单测结束后不写入存档。
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = ['game.js', 'battle.js'].map((p) => fs.readFileSync(path.join(__dirname, p), 'utf8'));
const { initial, startFight, stepFight, battleTarget, castImpact, spinStep, hurt } = vm.runInNewContext(
  source.join('\n') + '\n({initial,startFight,stepFight,battleTarget,castImpact,spinStep,hurt})',
);

/**
 * @param {number[]} lanes 各敌人所在行，排列顺序与距离无关
 * @returns {object} 冻结自动出手的战场，所有单位攻击或威力为 100，队友各缺 1000 生命
 */
function encounter(lanes) {
  const f = startFight(initial(), 0, () => 0.95);
  const pool = [...f.enemies, ...f.incoming];
  f.incoming = [];
  f.enemies = lanes.map((lane, i) =>
    Object.assign(pool[i], {
      x: 233 + i * 22,
      lane,
      max: 10000,
      hp: 10000,
      cd: Infinity,
    }),
  );
  for (const u of f.units)
    Object.assign(u, { x: 145 - 35 * u.slot, max: 2000, hp: 1000, atk: 100, cd: Infinity });
  f.value = 100;
  return f;
}

/**
 * @param {object} f 战斗 @param {number} id 角色编号 @param {boolean} big 是否觉醒
 * @returns {number[]} 每个目标本次实际失去的生命，保留未命中的零值
 */
function strike(f, id, big) {
  const u = f.units[0];
  if (id < 6) u.id = id;
  const before = f.enemies.map((v) => v.hp);
  const cast = { u, id, slot: id >= 7 ? 3 : u.slot, super: big, power: 1 };
  castImpact(f, cast);
  return f.enemies.map((v, i) => before[i] - v.hp);
}

// 连续六次出手覆盖两种首领技能周期，验证面具兵在第三、六击仍只普攻。
for (const [id, period] of [
  [12, 0],
  [6, 3],
  [23, 2],
]) {
  const f = encounter([1]);
  const enemy = f.enemies[0];
  Object.assign(enemy, { id, boss: id !== 12, attacks: 0 });
  for (let turn = 1; turn <= 6; turn++) {
    Object.assign(enemy, { cd: 0, action: null });
    stepFight(f, 1 / 60, false);
    assert.equal(enemy.action.all, !!period && turn % period === 0);
    assert.equal(enemy.action.target.lane, 1);
    assert.ok(!f.awake);
  }
}

// 中路只有一人，仍然优先于上路两人。同行清空后转向人数最多的行，忽略倒地者。
{
  const f = encounter([2, 0, 0, 1]);
  const [u] = f.units;
  const [near, first, next, same] = f.enemies;
  assert.equal(battleTarget(f.enemies, null), first);
  u.cd = 0;
  stepFight(f, 0);
  assert.equal(u.action.target, same);
  same.hp = 0;
  same.dead = 0;
  stepFight(f, 0.1);
  assert.equal(u.action.target, first);
  first.hp = 0;
  first.dead = f.time;
  stepFight(f, 0.2);
  assert.equal(u.action.target, near);
  assert.equal(near.max - near.hp, 100);
  assert.equal(next.hp, next.max);
  assert.equal(f.chakra, 12.5);
}

// 敌人必须能越过前排选中同路队友。前摇中目标倒下时，按同样的规则重选。
{
  const f = encounter([0, 2]);
  const [top, bottom] = f.enemies;
  const [lead, lower, upper] = f.units;
  top.cd = bottom.cd = 0;
  top.x = bottom.x = 242;
  stepFight(f, 0);
  assert.equal(top.action.target, upper);
  assert.equal(bottom.action.target, lower);
  upper.hp = 0;
  upper.dead = 0;
  stepFight(f, 0.79);
  assert.equal(top.action.target, lead);
  assert.ok(lead.hp < 1000 && lower.hp < 1000);
  lower.lane = 1;
  upper.hp = 1000;
  upper.lane = 2;
  upper.x = 190;
  assert.equal(battleTarget(f.units, top), lead);
}

// 攻击型通灵兽不继承代放者所在行。蓄力中人数改变时，范围与实际落点一起转移。
for (const id of [7, 8, 9, 11]) {
  const f = encounter([2, 0, 0, 1]);
  f.pet = id;
  f.spin = f.result = { start: 0, next: 0, icons: [3, 1, 2], index: 0 };
  spinStep(f);
  assert.equal(f.pending.target, f.enemies[1]);
  f.enemies[1].hp = 0;
  f.enemies[1].dead = 0;
  stepFight(f, 0.2);
  assert.equal(f.spin.lane, 2);
  assert.equal(f.pending.impactAt, 0.60);
  stepFight(f, 0.39);
  assert.equal(f.enemies[0].hp, 10000, '蓄力时提前命中 ' + id);
  stepFight(f, 0.02);
  assert.deepEqual(
    f.enemies.map((e) => e.hp),
    [9900, 0, 10000, 10000],
  );
}

// 夜蝶的 45% 易伤和空山的 35% 增攻均沿用先加状态再伤害的次序。雷牙对半血敌人逐个计算倍率。
for (const [id, damage] of [
  [0, 200],
  [2, 100],
  [3, 203],
  [4, 180],
  [5, 135],
  [7, 100],
  [8, 100],
  [9, 100],
  [11, 100],
]) {
  for (const big of [false, true]) {
    const f = encounter([1, 0, 0, 2]);
    f.enemies[3].hp = 5000;
    const hits = strike(f, id, big);
    const expected = big
      ? [2 * damage, 2 * damage, 2 * damage, id === 4 ? 560 : 2 * damage]
      : id >= 7
        ? [0, damage, damage, 0]
        : [damage, 0, 0, 0];
    assert.deepEqual(hits, expected, '编号 ' + id + (big ? ' 觉醒' : ' 技能'));
    assert.equal(f.events.filter((e) => e.type === 'hit').length, expected.filter(Boolean).length);
    if (id === 11) assert.equal(f.chakra, big ? 55 : 35);
    if (id === 9)
      assert.deepEqual(
        f.enemies.map((e) => e.frozenUntil),
        big ? [4.5, 4.5, 4.5, 4.5] : [0, 3, 3, 0],
      );
    if (id === 3)
      assert.deepEqual(
        f.enemies.map((e) => e.weakUntil),
        big ? [6, 6, 6, 6] : [4, 0, 0, 0],
      );
  }
}
{
  const f = encounter([1, 0, 1, 2]);
  f.enemies[2].hp = 5000;
  assert.deepEqual(strike(f, 4, false), [180, 0, 280, 0]);
  f.units[0].hp = 0;
  assert.deepEqual(strike(f, 0, false), [200, 0, 200, 0]);
}
{
  const f = encounter([1, 0, 0, 2]);
  f.scrolls.push('nova', 'pact');
  assert.deepEqual(strike(f, 7, true), [420, 420, 420, 420]);
  assert.equal(f.chakra, 15);
  const g = encounter([1, 0, 0, 2]);
  strike(g, 3, false);
  for (const v of g.enemies) hurt(g, g.units[0], v, 100, 'link');
  assert.deepEqual(
    g.enemies.map((v) => v.hp),
    [9652, 9900, 9900, 9900],
  );
}

// 两种治疗的普通技能不伤敌，全队均受益。觉醒伤害只取自身数值，不再加上其他队员的攻击。
for (const id of [1, 10]) {
  for (const big of [false, true]) {
    const f = encounter([2, 0, 1, 2]);
    f.units[1].atk = 999;
    f.units[0].atk = 160;
    f.value = 70;
    const base = id === 1 ? 160 : 70;
    assert.deepEqual(strike(f, id, big), Array(4).fill(big ? base : 0));
    const heal = (id === 1 ? 200 : 70) * (big ? 3.4 : 1);
    assert.ok(f.units.every((u) => u.hp === 1000 + heal));
  }
}
console.log('双方同行优先、转火、单行控制、全体觉醒倍率及全队治疗通过');
