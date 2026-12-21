'use strict';
const assert = require('node:assert/strict');
const { ts, random } = require('./domain.cjs');
const { saves } = require('./reference.cjs');
const { HEAD, BACKUP, LEGACY } = ts;

/** @param data 共享存储模拟进程重启。@returns 可注入写满、中断或无声截断的存档端口。 */
function player(data = new Map()) {
  const port = {
    date: '2026-12-21',
    getItem: k => data.get(k) ?? null,
    setItem(k, v) {
      if (k === port.fail) throw Error('full');
      if (k === port.drop) return;
      data.set(k, v);
      if (k === port.cut) throw Error('interrupt');
    },
    removeItem: k => data.delete(k),
  };
  const store = new ts.SaveStore(port);
  const game = new ts.GameSession(store, random(810), () => port.date);
  return { data, port, store, game, read: () => game.read().progress,
    act: order => game.submit(game.read().revision, order) };
}

/** @returns 无。校验 Web 旧档导入、坏引用拒写、过期操作、跨日、累计任务和进程重启。 */
function economy() {
  const { old, fresh, full } = saves(ts);
  const imported = s => player(new Map([[LEGACY, JSON.stringify(s)]]));
  assert.deepEqual(imported(full).read(), full);
  const legacy = imported(old);
  assert.equal(legacy.read().equips[12].star, 1);
  assert.equal(legacy.read().equips[12].lv, 7);
  for (const edit of [s => s.tickets = -1, s => s.nextGear = 14, s => s.team[1] = 2,
    s => s.equips[12].owner = 5, s => s.equips[14].owner = 0, s => s.pets[8].rank = 9,
    s => s.equips[12].kind = 1, s => s.history.push({}), s => s.gold = 0.5]) {
    const invalid = structuredClone(fresh);
    edit(invalid);
    assert.throws(imported(invalid).read);
  }
  const { act, game, port, read, data } = player();
  assert.deepEqual(read(), fresh);
  const day = { type: 'daily' };
  assert(act(day));
  assert(!act(day));
  assert(!game.submit(0, { type: 'exchange', count: 1 }));
  assert.equal(read().tickets, 35);
  port.date = '2026-12-22';
  assert(act(day));
  assert.equal(read().tickets, 40);
  assert(act({ type: 'exchange', count: 8 }));
  assert(!act({ type: 'exchange', count: 1 }));
  assert.equal(read().rubies, 80);
  assert(act({ type: 'deploy', id: 1, slot: 0 }));
  assert.deepEqual(read().team, [1, 0, 2]);
  assert(!act({ type: 'deploy', id: 8, slot: 1 }));
  assert(act({ type: 'grow', id: 0, star: false }));
  assert(act({ type: 'equip', hero: 1, slot: 0, item: 12 }));
  for (let i = 0; i < 10; i++) assert(act({ type: 'draw', multiple: 1 }));
  assert(act({ type: 'task', id: 0 }));
  assert(!act({ type: 'task', id: 0 }));
  assert.equal(read().tickets, 43);
  assert.deepEqual(player(data).read(), read());
  const ledger = new ts.RewardLedger(game.store);
  const id = ledger.prepare();
  ledger.credit(id);
  const restart = new ts.RewardLedger(player(data).store);
  assert.equal(restart.credit(id), 1080);
  assert.equal(read().count, 10);
  assert.equal(read().equips[12].owner, 1);
}

/** @returns 无。分别在备份、新块、指针前后杀进程。恢复时只允许整笔出现或整笔缺失。 */
function failures() {
  const seed = player();
  seed.act({ type: 'exchange', count: 1 });
  for (const key of [BACKUP, LEGACY + '.b.0', HEAD]) {
    for (const mode of ['fail', 'cut', 'drop']) {
      const { port, data, act } = player(new Map(seed.data));
      port[mode] = key;
      assert.throws(() => act({ type: 'draw', multiple: 5 }));
      const state = player(data).read();
      const paid = mode === 'cut' && key === HEAD;
      assert.equal(state.count, paid ? 1 : 0);
      assert.equal(state.tickets, paid ? 26 : 31);
      assert.equal(state.history.length, state.count);
    }
  }
  for (const key of [HEAD, LEGACY + '.b.0']) {
    const { data, game, act } = player(new Map(seed.data));
    assert(act({ type: 'daily' }));
    data.set(key, '{');
    assert(game.read().recovered);
    assert.deepEqual(game.read().progress, seed.read());
    assert(act({ type: 'daily' }));
    assert.equal(game.read().progress.tickets, 36);
    data.set(HEAD, '{');
    data.set(BACKUP, '{');
    assert.throws(() => game.read());
  }
}

/** @returns 无。超单键快照拆分，模拟中途写满，保留上次有效的 60 盘与完整货架。 */
function capacity() {
  const large = ts.initial();
  large.tickets = 1000;
  for (let i = 0; i < 20000; i++) ts.addGear(large, 12 + i % 10);
  for (let i = 0; i < 61; i++) ts.draw(large, 10, () => 0.7);
  const { data, act, port, read } = player(new Map([[LEGACY, JSON.stringify(large)]]));
  assert(act({ type: 'daily' }));
  const { count } = JSON.parse(data.get(HEAD));
  assert(count > 1);
  data.delete(LEGACY);
  assert([...data.values()].every(text => Buffer.byteLength(text) <= ts.CHUNK));
  port.fail = LEGACY + '.b.2';
  assert.throws(() => act({ type: 'draw', multiple: 1 }));
  const loaded = player(data).read();
  assert.deepEqual(loaded, read());
  assert.equal(loaded.history.length, 60);
  assert.equal(loaded.history[59].num, 2);
  assert.deepEqual(loaded.equips, large.equips);
  console.log(Object.keys(large.equips).length, '件，60 盘，', Buffer.byteLength(JSON.stringify(large)), '字节，', count, '块');
}

/** @returns 无。暂停、选卷、撤退、重启、领奖写满和重试，不带回任何局内临时资源。 */
function battle() {
  const { game, data, read, port, act } = player();
  assert(!game.start(1));
  const trial = game.start(0);
  trial.frame(1);
  trial.frame(2000);
  assert(trial.fight.time <= 0.091);
  trial.pause(true);
  const at = trial.fight.time;
  trial.frame(3000);
  trial.pause(false);
  trial.frame(9000);
  assert.equal(trial.fight.time, at);
  assert(!act({ type: 'daily' }));
  game.leave();
  assert(!trial.claim());
  assert.deepEqual(read(), ts.initial());
  const win = game.start(0);
  win.auto = true;
  for (let step = 1; step < 30000 && !win.fight.over; step++) {
    if (win.fight.phase === 'draft') {
      assert.deepEqual(player(data).read(), ts.initial());
      assert(win.choose(win.fight.options[0]));
    }
    win.frame(1000 * step / 60);
    win.fight.events.length = 0;
  }
  assert.equal(win.fight.over, '胜利');
  port.fail = HEAD;
  assert.throws(() => win.claim());
  assert.deepEqual(read(), ts.initial());
  port.fail = null;
  assert(win.claim().first);
  assert(!win.claim());
  assert.equal(read().tickets, 36);
  assert.equal(read().count, 0);
  assert.equal(read().wins, 1);
}
economy();
failures();
capacity();
battle();
console.log('存档、养成、跨日、广告与战斗事务通过');
