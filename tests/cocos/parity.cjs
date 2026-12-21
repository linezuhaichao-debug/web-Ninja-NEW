'use strict';
const assert = require('node:assert/strict');
const { ts, web, random, equal } = require('./domain.cjs');
const { capture } = require('./reference.cjs');
assert.deepEqual(capture(ts), require('./reference.json'));

/** @returns 无。完整穷举两种转盘，每个盘面逐条线与 Web 对照。 */
function reels() {
  for (let n = 0; n < 4 ** 9; n++) {
    const b = Array.from({ length: 9 }, (_, i) => n >> (i * 2) & 3);
    for (let j = 0; j < 8; j++) {
      if (ts.matchLine(b, ts.lines[j]) !== web.matchLine(b, web.lines[j])) assert.fail('盘面 ' + n + ' 线 ' + j);
    }
  }
  equal(ts.wheelOdds(), web.wheelOdds(), '概率');
  for (let n = 0; n < 125; n++) {
    const raw = [n % 5, Math.floor(n / 5) % 5, Math.floor(n / 25)];
    equal(ts.resolveIcons(raw), web.resolveIcons(raw), '三格 ' + n);
    for (const mods of [[], ['luck', 'trio', 'double', 'finale', 'rebound', 'starlight'], ['fortune', 'rebound']]) {
      const spin = rules => {
        const star = mods.includes('luck') ? 0.3 : 0.2;
        const q = raw.map(k => k === 4 ? 0 : star + (k + 0.1) * (1 - star) / 4);
        const f = rules.startFight(rules.initial(), 0, () => q.shift());
        f.scrolls = mods;
        f.chances = 1;
        f.misses = 3;
        assert(rules.startSpin(f));
        assert(!rules.startSpin(f));
        rules.settleReels(f, f.spin);
        return f;
      };
      equal(spin(ts), spin(web), '三格判定 ' + n);
    }
  }
  console.log('262144 盘 × 8 线，125 种战斗结果 × 3 组卷印', ts.wheelOdds());
}

/** @returns 无。保持一次确认一次落账，逐次对比历史、角色、碎片和独立实例。 */
function economy() {
  const a = ts.initial(), b = web.initial();
  const ra = random(9021), rb = random(9021);
  a.tickets = b.tickets = 10000;
  for (let i = 0; i < 120; i++) {
    const m = [1, 2, 5, 10][i % 4];
    equal(ts.draw(a, m, ra), web.draw(b, m, rb), '抽取 ' + i);
    equal(a, b, '进度 ' + i);
    ts.validate(a);
  }
  assert.equal(a.history.length, 60);
  for (const s of [a, b]) s.gold = s.stones = s.scrolls = 1000000;
  for (const id of [0, 1, 2, 8, 12, 13]) {
    for (const star of [false, true]) for (let i = 0; i < 21; i++) {
      const left = ts.improvement(a, id, star), right = web.improvement(b, id, star);
      assert.deepEqual(JSON.parse(JSON.stringify(left)), JSON.parse(JSON.stringify(right)));
      assert.equal(left.apply(left.candidates?.[0]), right.apply(right.candidates?.[0]));
      if (left.missing) break;
    }
    equal(a, b, '培养 ' + id);
  }
  for (const args of [[1, 0, 12], [1, 0, 14], [1, 0, null], [2, 1, 13], [1, 1, 12]]) {
    assert.equal(ts.setEquipment(a, ...args), web.setEquipment(b, ...args));
    equal(a, b, '装备 ' + args);
    assert.equal(ts.power(a), web.power(b));
  }
  equal(ts.gearGroups(a), web.gearGroups(b), '货架');
  for (const count of [0, 1, -1, 0.5, 7, 5, 1e20]) {
    assert.equal(ts.exchangeTickets(a, count), web.exchangeTickets(b, count));
    equal(a, b, '换券 ' + count);
  }
}

/** @param index 关卡。@param speed 倍速。@returns 无。每个分片都比对状态、事件顺序及引用关系。 */
function replay(index, speed) {
  const init = rules => {
    const s = rules.initial();
    s.cleared = index;
    for (const id of rules.ids[0]) s.roster[id] = { lv: 12, star: 1, shards: 0 };
    if (index % 2) s.team = [3, 4, 5];
    s.pet = 7 + index % 5;
    s.pets[s.pet] = rules.newPet();
    return { s, f: rules.startFight(s, index, random(810 + index)) };
  };
  const a = init(ts), b = init(web);
  let frame = 0, events = 0;
  while (!a.f.over && frame < 65000) {
    for (const [api, { f }] of [[ts, a], [web, b]]) {
      if (f.phase === 'draft') assert(api.chooseScroll(f, f.options[index % 3]));
      if (frame % 120 === 0) api.startSpin(f);
      api.stepFight(f, 1 / 60, true, 1 / 60 / speed);
    }
    equal(a.f, b.f, '关卡 ' + index + ' 帧 ' + frame);
    events += a.f.events.length;
    a.f.events.length = b.f.events.length = 0;
    frame++;
  }
  assert(a.f.over);
  equal(ts.settle(a.s, a.f), web.settle(b.s, b.f), '奖励');
  equal(a.s, b.s, '结算');
  console.log('关卡', index + 1, speed + '×', frame, '帧', events, '事件', a.f.over);
}

reels();
economy();
for (let i = 0; i < 6; i++) replay(i, 1 + i % 2);
