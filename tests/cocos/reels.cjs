'use strict';
// 在仓库根运行。COCOS_WEB_MOBILE 可指向独立构建的 web-mobile 目录。
const assert = require('node:assert/strict');
const { open } = require('../../tools/cocos/skin/source.cjs');
const { check, player } = require('./player.cjs');
const battle = require('./reels-battle.cjs');

/** @param page HTML 原版。@param distance 390 逻辑像素下的位移。@param cancel 是否模拟中断。@returns 无。 */
async function pull(page, distance, cancel) {
  const box = await page.locator('.lever').boundingBox();
  const session = await page.context().newCDPSession(page);
  const send = (type, dy) => session.send('Input.dispatchTouchEvent', {type,
    touchPoints: dy == null ? [] : [{x: box.x + box.width / 2,
      y: box.y + box.height / 2 + (dy - 54) * page.viewportSize().width / 390, id: 1}]});
  await send('touchStart', 0);
  for (let i = 1; i <= 6; i++) await send('touchMove', distance * i / 6);
  await send(cancel ? 'touchCancel' : 'touchEnd');
  await session.detach();
}

/** @param web 原版页面。@param game Cocos 页面。@returns 无。相同触摸序列比对球头、杆身中心、长度与过线提示。 */
async function handle(web, game) {
  const b = await web.locator('.lever').boundingBox();
  const sessions = await Promise.all([web, game].map(page => page.context().newCDPSession(page)));
  const move = (type, y) => Promise.all(sessions.map(c => c.send('Input.dispatchTouchEvent', {type,
    touchPoints: y == null ? [] : [{x: b.x + b.width / 2, y: b.y + b.height / 2 + (y - 54) * web.viewportSize().width / 390, id: 1}]})));
  await move('touchStart', 0);
  for (const y of [30, 60, 90, 120, 150, 180]) {
    await move('touchMove', y);
    const [e, a] = await Promise.all([
      web.evaluate(async () => {
        await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
        const grip = $('.grip').getBoundingClientRect(), arm = $('.pullArm').getBoundingClientRect();
        const root = $('.lever').getBoundingClientRect();
        const dy = box => (root.y + root.height/2 - box.y - box.height/2) * 390/innerWidth;
        return [dy(grip), dy(arm), arm.height * 390 / innerWidth, $('.lever').classList.contains('ready')];
      }),
      game.evaluate(async () => {
        await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
        const lever = window.find('Game/Cabinet/Lever');
        const grip = lever.getChildByName('lever.ball'), arm = lever.getChildByName('lever.arm');
        return [grip.position.y, arm.position.y, Math.abs(arm.scale.y) * arm.getComponent(window.ccGame.UITransform).height,
          grip.getChildByName('Ready').active];
      }),
    ]);
    for (let i = 0; i < 3; i++) assert(Math.abs(a[i] - e[i]) < 1.5, '摇杆位移 ' + y + '，原版 ' + e + '，Cocos ' + a);
    assert.equal(a[3], e[3], '摇杆过线 ' + y);
  }
  await move('touchCancel');
  await Promise.all(sessions.map(c => c.detach()));
}

/** @param seed 同步随机序列。@returns 无。让原版 Web Animations 可逐帧定位，保留原 CSS、DOM、手势和支付代码。 */
function webInstall(seed) {
  const native = Element.prototype.animate;
  window.strips = [];
  window.notes = [];
  sound = n => window.notes.push(n);
  Math.random = () => seed.shift() ?? 0.35;
  Element.prototype.animate = function(...args) {
    const a = native.apply(this, args);
    if (this.matches('.strip')) { a.pause(); a.currentTime = 0; window.strips.push(a); }
    return a;
  };
  const timeout = window.setTimeout;
  window.setTimeout = (callback, ms, ...rest) => {
    if (ms !== 650) return timeout(callback, ms, ...rest);
    window.finishSpin = callback;
    return 0;
  };
}

/** @param times 毫秒采样点。@returns HTML 各列实际可见的符号、首格位移、停轮反馈和结算。 */
async function webRead(times) {
  const frames = [];
  for (const ms of times) {
    window.strips.forEach(a => {
      const end = a.effect.getTiming().duration;
      if (ms >= end && a.playState !== 'finished') a.finish();
      else if (ms < end) a.currentTime = ms;
    });
    for (let i = 0; i < 8; i++) await Promise.resolve();
    const reels = [...document.querySelectorAll('.reel')].map(reel => {
      const rect = reel.getBoundingClientRect(), h = rect.height / 3;
      const faces = [...reel.querySelectorAll('.face')];
      const offset = (rect.y - faces[0].getBoundingClientRect().y) / h;
      const first = Math.floor(offset + .001);
      return { keys: faces.slice(first, first + 3).map(f => Number(f.dataset.symbol)),
        dy: (offset - first) * h };
    });
    frames.push({ reels, notes: [...window.notes] });
  }
  window.finishSpin();
  await Promise.resolve();
  await Promise.resolve();
  return { frames, notes: window.notes, tickets: s.tickets, draw: s.history[0], shown: modal === 'result' };
}

/** @param seed 同步随机序列。@returns 无。暂停渲染时钟，只通过正式的 tick 调用采样。 */
function nativeInstall(seed) {
  const app = window.app = window.ccGame.find('Canvas').components.find(c => c.play?.session).play;
  app.hidden = true;
  app.session.random = () => seed.shift() ?? 0.35;
  window.notes = [];
  app.page.sound = n => window.notes.push(n);
}

/** @param times 毫秒采样点。@returns Web Mobile 实际 SpriteFrame 对应的符号、位置、反馈和入账记录。 */
function nativeRead(times) {
  const app = window.app, cc = window.ccGame;
  const board = window.find('Game/Cabinet/Board'), h = board.getComponent(cc.UITransform).height / 3;
  const cells = board.children.filter(n => n.name === 'Cell');
  const symbols = ['ninja', 'fox', 'blade', 'star'].map(id => app.art.get('symbol.' + id));
  let last = 0;
  const frames = times.map(ms => {
    app.board.tick((ms - last) / 1000);
    last = ms;
    const reels = [0,1,2].map(i => {
      const tiles = cells.slice(i * 4, i * 4 + 3);
      return { keys: tiles.map(tile => symbols.indexOf(tile.children[1].getComponent(cc.Sprite).spriteFrame)),
        dy: (tiles[0].position.y - h) * innerWidth / 390 };
    });
    return { reels, notes: [...window.notes] };
  });
  app.board.tick(0.649);
  if (window.find('Game/Result')) throw Error('结算提前弹出');
  app.board.tick(0.002);
  return { frames, notes: window.notes, tickets: window.save().tickets,
    draw: window.save().history[0], shown: !!window.find('Game/Result') };
}

/** @param web 原版。@param ui 真实构建。@returns 无。检查收下、记录、回看、返回，核对前景及柜体复位。 */
async function ledger(web, ui) {
  const tap = (selector, path) => Promise.all([web.locator(selector).click(), ui.tap('Game/' + path)]);
  const expected = await web.evaluate(() => structuredClone(s.history));
  const verify = async name => {
    const e = await web.evaluate(() => {
      const rect = q => $(q).getBoundingClientRect();
      const mid = q => rect(q).y + rect(q).height / 2;
      return [!!rect('.summonCast').height, !!rect('.cost').height,
        mid('.windows'), rect('.windows').height, mid('.lever'), mid('.ratePlate'), rect('.ratePlate').width];
    });
    const a = await ui.page.evaluate(() => {
      const cc = window.ccGame;
      const get = path => window.find('Game/Cabinet/' + path);
      const factor = innerWidth / cc.view.getVisibleSize().width;
      const mid = n => innerHeight - n.getComponent(cc.UITransform).convertToWorldSpaceAR(new cc.Vec3()).y * factor;
      const panel = get('Board'), rate = get('Rates/Rate1/trim.ticket');
      return [get('ui.twins').active, get('Fare').active, mid(panel), panel.getComponent(cc.UITransform).height * panel.scale.y * factor,
        mid(get('Lever')), mid(rate), rate.getComponent(cc.UITransform).width * rate.scale.x * factor];
    });
    assert.deepEqual(a.slice(0, 2), e.slice(0, 2), name + ' 立绘和票价');
    for (let i = 2; i < e.length; i++) assert(Math.abs(a[i] - e[i]) < 1, name + ' 柜体原版 ' + e + '，Cocos ' + a);
  };
  const close = () => tap('.uiButton[data-do="close"]', 'Result/Border/Sheet/Done');
  await verify('结算');
  // 保持弹窗停留足够久，检验回到新盘时中奖线会重新亮起。
  await ui.page.evaluate(() => window.app.board.tick(2));
  await close();
  await verify('关闭结算');
  assert.equal(await ui.page.evaluate(() => window.find('Game/Cabinet/Board/Lines').active), !!expected[0].rewards.length);
  await tap('[data-do="pool"]', 'Cabinet/pool');
  await tap('[data-do="history"]', 'Odds/Border/Sheet/Log');
  await verify('记录');
  await tap('[data-do="record:0"]', 'History/Border/Sheet/Records/List/Draw0/Details');
  await verify('回看');
  await close();
  await verify('返回记录');
  await tap('.sealClose', 'History/Border/Sheet/Close');
  await verify('返回召集');
  assert.deepEqual((await ui.read()).history, expected, '回看不得重复入账');
}

/** @param browser Chrome。@param width 宽度。@param fast 减少动态效果。@returns 无。比较同档、同串的真实触摸与滚筒。 */
async function summon(browser, width, fast) {
  const {page: web, load} = await open(browser, width);
  const ui = await player(browser, width, width === 390 ? 844 : 640);
  const motion = {reducedMotion: fast ? 'reduce' : 'no-preference'};
  await Promise.all([web.emulateMedia(motion), ui.page.emulateMedia(motion)]);
  await Promise.all([load('01'), ui.start()]);
  for (const rate of [1, 2, 10, 5]) {
    await Promise.all([web.locator('[data-do="rate:' + rate + '"]').tap(), ui.tap('Game/Cabinet/Rates/Rate' + rate)]);
    assert.equal(await ui.page.evaluate(() => window.textAt('Game/Cabinet/Fare')), await web.locator('.cost b').textContent());
  }
  await Promise.all([pull(web, 60), ui.drag(60)]);
  assert.equal(await ui.page.evaluate(() => window.textAt('Toast/Message')), await web.locator('#toast').textContent());
  await handle(web, ui.page);
  assert.equal(await ui.read(), null);
  assert.equal(await web.evaluate(() => s.count), 0);
  const rolls = fast ? [.5,.8,.1,.1,.98,.5,.8,.1,.8] : [.1,.98,.1,.8,.5,.5,.8,.5,.1];
  await Promise.all([web.evaluate(webInstall, rolls), ui.page.evaluate(nativeInstall, rolls)]);
  await Promise.all([pull(web, 180), ui.drag(180)]);
  const times = fast ? [0] : [0, 50, 100, 175, 250, 335, 400, 500, 559, 560, 600, 700, 724, 725, 800, 860, 889, 890];
  const [expected, actual] = await Promise.all([web.evaluate(webRead, times), ui.page.evaluate(nativeRead, times)]);
  assert.deepEqual(actual.draw, expected.draw);
  assert.equal(actual.tickets, expected.tickets);
  assert.equal(actual.shown, expected.shown);
  assert.equal(actual.shown, true);
  assert.deepEqual(actual.notes, expected.notes);
  let max = 0;
  times.forEach((ms, t) => {
    const a = actual.frames[t], e = expected.frames[t];
    assert.deepEqual(a.notes, e.notes, '停轮音效 ' + ms);
    a.reels.forEach(({ keys, dy }, i) => {
      const target = e.reels[i];
      // 接近单元边界时 CSS 和引擎的取整可能选择相邻首格，按实际像素位置配对。
      const shift = Math.round((dy - target.dy) / (width === 390 ? 72 : 61.68));
      const gap = Math.abs(dy - target.dy - shift * (width === 390 ? 72 : 61.68));
      max = Math.max(gap, max);
      assert(gap < 0.5, ms + 'ms 第' + i + '列位移偏差 ' + gap);
      for (let k = 0; k < 3; k++) if (k - shift >= 0 && k - shift < 3)
        assert.equal(keys[k], target.keys[k - shift], ms + 'ms 第' + i + '列第' + k + '格');
    });
  });
  await ledger(web, ui);
  console.log('召集', width, motion.reducedMotion, times.length, '帧，最大位移偏差', max.toFixed(3), 'px，命中', actual.draw.rewards.length);
  await Promise.all([ui.close(), web.close()]);
}

check(async browser => {
  for (const width of [390, 360]) for (const fast of [false, true]) {
    await summon(browser, width, fast);
    await battle(browser, width, fast);
  }
}).catch(error => { console.error(error); process.exitCode = 1; });
