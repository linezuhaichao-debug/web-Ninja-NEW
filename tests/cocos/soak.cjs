'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { player, check } = require('./player.cjs');

/**
 * @param browser Chrome。@returns 无。记录软件渲染进程中的真实帧间隔和 GC 后堆大小。
 * 只检查本地监听、引擎对象、分包生命周期，不将结果用作手机性能或 GPU 峰值。
 */
async function soak(browser) {
  const startAt = Date.now();
  const ui = await player(browser, 390, 844);
  const { page, tap, wait, start, close } = ui;
  await start();
  const startupMs = Date.now() - startAt;
  const cdp = await page.context().newCDPSession(page);
  const liveCount = async expression => {
    const group = 'Spine-check';
    const { result } = await cdp.send('Runtime.evaluate', { expression, objectGroup: group });
    try {
      const { objects } = await cdp.send('Runtime.queryObjects', { prototypeObjectId: result.objectId, objectGroup: group });
      const count = await cdp.send('Runtime.callFunctionOn', { objectId: objects.objectId,
        functionDeclaration: 'function(){return this.length}', returnByValue: true });
      return count.result.value;
    } finally { await cdp.send('Runtime.releaseObjectGroup', { objectGroup: group }); }
  };
  const rows = [];
  const errors = [];
  const frames = [];
  await page.evaluate(() => {
    const cc = window.ccGame;
    const app = window.live = cc.find('Canvas').components.find(c => c.play?.session).play;
    window.instance = app.video;
    window.tones = app.tones;
    window.times = [];
    let previous;
    const frame = now => {
      if (previous && app.encounter && !app.encounter.dialog) window.times.push(now - previous);
      previous = now;
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
  const rounds = Math.max(10, Number(process.env.SOAK_ROUNDS || 10));
  for (let i = 0; i < rounds; i++) {
    await tap('Game/Dock/Tab4');
    await tap('Game/Stage0');
    const before = Date.now();
    await tap('Game/Formation/Border/Sheet/Start');
    await wait('Battle/Deck/Spin');
    const battleMs = Date.now() - before;
    if (!i) {
      await page.waitForFunction(() => window.live.encounter.raid.fight.chances > 0);
      await tap('Battle/Deck/Spin');
      assert.equal(await page.evaluate(() => window.live.encounter.raid.fight.spins), 1);
      await page.evaluate(() => {
        const { game, Game } = window.ccGame;
        game.emit(Game.EVENT_HIDE);
        game.emit(Game.EVENT_SHOW);
      });
      await wait('Battle/Pause');
      const a = await page.evaluate(() => window.live.encounter.raid.fight.time);
      await page.waitForTimeout(250);
      assert.equal(await page.evaluate(() => window.live.encounter.raid.fight.time), a);
      await tap('Battle/Pause/Border/Sheet/Resume');
    }
    await tap('Battle/Hud/Auto');
    await tap('Battle/Hud/Speed');
    await page.waitForTimeout(i === 0 ? 2200 : 450);
    await tap('Battle/Hud/Pause');
    await tap('Battle/Pause/Border/Sheet/Retreat');
    await wait('Game/Stage0');
    await page.waitForFunction(() => !['arena', 'scenery'].some(k => window.ccGame.assetManager.getBundle(k)));
    await cdp.send('HeapProfiler.collectGarbage');
    const heap = await cdp.send('Runtime.getHeapUsage');
    const result = await page.evaluate(() => {
      const cc = window.ccGame;
      const canvas = cc.find('Canvas');
      const all = n => 1 + n.children.reduce((sum, child) => sum + all(child), 0);
      return { times: window.times.splice(0), video: window.live.video === window.instance,
        tones: window.live.tones.size, sources: canvas.getComponents(cc.AudioSource).length,
        assets: cc.assetManager.assets.count, nodes: all(canvas), actors: canvas.getComponentsInChildren(cc.sp.Skeleton).length,
        battle: !!window.live.encounter || !!window.live.session.active || !!window.find('Battle') };
    });
    frames.push(...result.times);
    delete result.times;
    if (!result.video || result.sources !== 1 || result.tones !== 4 || result.actors || result.battle) errors.push(result);
    const { jsEventListeners, nodes } = await cdp.send('Memory.getDOMCounters');
    const skeletons = await liveCount('window.ccGame.sp.Skeleton.prototype');
    const liveNodes = await liveCount('window.ccGame.Node.prototype');
    rows.push({ round: i + 1, battleMs, heap: heap.usedSize, jsEventListeners, dom: nodes, skeletons, liveNodes, ...result });
  }
  assert.deepEqual(errors, []);
  assert.equal(await ui.read(), null);
  assert.equal(new Set(rows.map(r => r.nodes)).size, 1);
  assert(rows.at(-1).assets <= rows[1].assets + 1);
  assert(frames.length);
  const sorted = frames.sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)];
  const p95 = sorted[Math.floor(sorted.length * 0.95)];
  const report = { startupMs, totalFrames: frames.length, median, p95, rows };
  fs.writeFileSync('cocos/local/soak.json', JSON.stringify(report, null, 2));
  assert(rows.at(-1).jsEventListeners <= rows[1].jsEventListeners + 1);
  assert(rows.at(-1).skeletons <= rows[1].skeletons);
  console.log(rounds, '次进出通过', startupMs, median, p95, rows[0], rows.at(-1));
  await close();
}
check(soak).catch(e => { console.error(e); process.exitCode = 1; });
