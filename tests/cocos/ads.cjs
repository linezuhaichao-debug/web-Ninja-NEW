'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const root = path.resolve(__dirname, '../..');
const dir = path.join(root, 'cocos/local/ad-test');
const editor = process.env.COCOS_CREATOR || 'C:/ProgramData/cocos/editors/Creator/3.8.8/CocosCreator.exe';
const tsc = path.join(path.dirname(editor), 'resources/resources/3d/engine/node_modules/typescript/lib/tsc.js');
execFileSync(process.execPath, [tsc, '--target', 'es2019', '--module', 'commonjs', '--strict', '--skipLibCheck',
  '--outDir', dir, 'cocos/assets/scripts/platform/RewardedVideo.ts'], { cwd: root, stdio: 'inherit', windowsHide: true });
const { RewardedVideo } = require(path.join(dir, 'platform/RewardedVideo.js'));
const { RewardLedger } = require(path.join(dir, 'platform/RewardLedger.js'));
const { SaveStore } = require(path.join(dir, 'platform/SaveStore.js'));
const tick = () => new Promise(resolve => setImmediate(resolve));

/**
 * @returns 测试独占的广告实例、监听计数和可注入存储错误的独立内存档。
 * 不启动微信，不发送广告请求，测试代码和广告位均在 assets 外。
 */
function harness() {
  const hooks = {};
  const data = { shows: 0, loads: 0, failed: 0, full: false, brokenRead: false, value: new Map() };
  const store = {
    getItem(key) {
      if (data.brokenRead) throw Error('read');
      return data.value.get(key) ?? null;
    },
    setItem(key, value) {
      if (data.full) throw Error('full');
      data.value.set(key, value);
      data.brokenRead = !!data.breakAfterWrite;
    },
  };
  const ad = {
    load() { data.loads++; return data.deferLoad || Promise.resolve(); },
    show() {
      data.shows++;
      if (data.failed-- > 0) return Promise.reject(Error('show'));
      return Promise.resolve();
    },
  };
  for (const name of ['Close', 'Error', 'Load']) {
    ad['on' + name] = fn => { assert.equal(hooks[name], undefined); hooks[name] = fn; };
    ad['off' + name] = fn => { assert.equal(hooks[name], fn); delete hooks[name]; };
  }
  const api = {
    createRewardedVideoAd(options) {
      assert.deepEqual(options, { adUnitId: 'adunit-test', disableFallbackSharePage: true });
      return ad;
    },
  };
  const ledger = new RewardLedger(new SaveStore(store));
  const create = (unit = 'adunit-test') => new RewardedVideo(ledger, () => {}, unit, api);
  return { data, hooks, ledger, create, ad };
}

/** @returns 回调前后、重载、错误与重复发奖验证，任一断言失败就让进程失败。 */
async function check() {
  const { data, hooks, ledger, create, ad } = harness();
  const empty = create('');
  empty.activate();
  assert.equal(empty.snapshot().phase, 'disabled');
  assert.equal(data.shows, 0);
  const service = create();
  const phase = value => assert.equal(service.snapshot().phase, value);
  const amount = value => assert.equal(ledger.read().rubies, value);
  try {
    await tick();
    phase('ready');
    service.activate();
    service.activate();
    assert.equal(data.shows, 1);
    await tick();
    amount(680);
    service.leave(); // 播放导致切后台，返回不能自行发奖。
    amount(680);
    hooks.Close({ isEnded: true });
    hooks.Close({ isEnded: true });
    await tick();
    amount(1680);
    phase('ready');
    for (const closed of [{ isEnded: false }, undefined, {}, { isEnded: 1 }]) {
      service.activate();
      hooks.Close(closed);
      await tick();
      amount(1680);
    }
    hooks.Load({ useFallbackSharePage: true });
    phase('unavailable');
    hooks.Close({ isEnded: true });
    amount(1680);
    service.activate();
    await tick();
    hooks.Error({ errCode: 1004 });
    phase('unavailable');
    service.activate();
    await tick();
    data.failed = 2;
    const before = data.shows;
    service.activate();
    await tick();
    phase('unavailable');
    assert.equal(data.shows, before + 2);
    amount(1680);
    service.activate();
    await tick();
    data.failed = 1;
    let resume;
    data.deferLoad = new Promise(r => { resume = r; });
    service.activate();
    await tick();
    phase('retry');
    service.leave();
    resume();
    await tick();
    assert.equal(data.shows, before + 3);
    phase('unavailable');
    service.activate();
    await tick();
    data.full = true;
    service.activate();
    phase('blocked');
    assert.equal(data.shows, before + 3);
    data.full = false;
    service.activate();
    data.full = true;
    hooks.Close({ isEnded: true });
    phase('pending');
    amount(1680);
    data.full = false;
    data.breakAfterWrite = true;
    service.activate();
    phase('pending');
    data.brokenRead = data.breakAfterWrite = false;
    service.activate();
    await tick();
    amount(2680);
    assert.equal(data.shows, before + 4);
    assert.equal(ledger.credit(2), 2680);
    assert.deepEqual(ledger.read(), { last: 2, rubies: 2680 });
    for (const key of data.value.keys()) data.value.set(key, '{');
    service.activate();
    phase('blocked');
    assert([...data.value.values()].every(v => v === '{'));
    const old = hooks.Close;
    service.dispose();
    old({ isEnded: true });
    assert([...data.value.values()].every(v => v === '{'));
    assert.deepEqual(hooks, {});
    for (let i = 0; i < 10; i++) {
      const next = create();
      next.dispose();
      assert.deepEqual(hooks, {});
    }
    ad.load = () => Promise.reject(Error('offline'));
    const failed = create();
    await tick();
    assert.equal(failed.snapshot().phase, 'unavailable');
    failed.dispose();
  } finally { service.dispose(); }
  console.log('激励视频回调通过。完整观看、连点、提前退出、缺参、重复关闭、分享兜底、1004、重试、退场、坏档、写满、回读失败、监听清理。');
}
check().catch(error => { console.error(error); process.exitCode = 1; });
