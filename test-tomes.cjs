'use strict';
// 先运行 node bundle.cjs。固定战斗时钟，记录实际画到战场上的禁术原画和底板卷名。
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(require.resolve('playwright-core', { paths: [__dirname, path.join(__dirname, '.test')] }));

/** @returns {void} 比较两种落雷在起势与淡出阶段的实际路径、变换和透明度。 */
function checkLightning() {
  const ctx = document.createElement('canvas').getContext('2d');
  const frames = [];
  const stroke = ctx.stroke.bind(ctx);
  ctx.stroke = path => {
    if (path instanceof Path2D) {
      frames.push({ path, matrix: ctx.getTransform().toString(), alpha: ctx.globalAlpha });
      stroke(path);
    } else stroke();
  };
  for (const reduced of [false, true]) {
    const effects = createTomeEffects(ctx, { scrolls: ['bolt', 'storm'] }, reduced);
    for (const kind of ['bolt', 'storm']) {
      const event = { kind, pos: { x: 180, y: 220, size: 1 } };
      frames.length = 0;
      for (const t of [.08, .28, .38]) effects.paint(event, t, false);
      const [a, b] = frames;
      if (frames.length !== 2 || a.path !== b.path || a.matrix !== b.matrix || !(a.alpha > b.alpha && b.alpha > 0))
        throw Error(kind + ' 应保持原形淡出');
    }
  }
}

/** @returns {Promise<number>} 脱机运行真实战斗画笔，返回通过判定的卷印种数。 */
async function checkTomes() {
  const signs = Object.entries(forbiddenArt.signs);
  await Promise.all([document.fonts.ready, battleAtlas.decode(), spiritAtlas.decode(),
    ...signs.map(([, img]) => img.decode())]);
  s.sound = false;
  document.querySelector('#app').classList.remove('moon');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) document.documentElement.style.filter = 'grayscale(1)';
  let frame;
  window.requestAnimationFrame = (callback) => { frame = callback; return 1; };
  const f = startFight(initial(), 1, () => .95);
  f.wave = FINAL_WAVE - 1;
  f.enemies = [];
  f.incoming = [];
  sendReinforcements(f);
  const boss = f.enemies[0], hero = f.units[1];
  boss.x = 265;
  for (const u of [...f.units, boss]) u.cd = Infinity;
  modal = 'fight';
  raidAction = battleUI(f, () => {});
  const ctx = document.querySelector('.duel canvas').getContext('2d');
  const sky = document.querySelector('.forbiddenSky'), backdrop = sky.querySelector('image');
  const sheet = Object.assign(new Image(), { src: backdrop.href.baseVal });
  await sheet.decode();
  if (sheet.naturalWidth !== 1536 || sheet.naturalHeight !== 1024 || sheet.src === clanRealms.src)
    throw Error('禁术三格图集错误');
  const painted = [], covered = new Set(), captions = new Set(), cues = [];
  let titleY;
  const sound = forbiddenStage.sound;
  forbiddenStage.sound = key => { cues.push(key); sound(key); };
  const fill = ctx.fillText.bind(ctx);
  ctx.fillText = (text, ...args) => {
    captions.add(text);
    if (text === '禁') titleY = ctx.getTransform().f / ctx.canvas.height;
    fill(text, ...args);
  };
  const draw = ctx.drawImage.bind(ctx);
  ctx.drawImage = (source, ...args) => {
    if (source === clanRealms && !f.awake) throw Error('禁术不能复用忍者觉醒背景');
    for (const [key, img] of signs) if (img === source) {
      if (args[2] < 100) throw Error('禁术主图过小 ' + key);
      painted.push(key);
    }
    draw(source, ...args);
  };
  /** @param {...string} keys 习得顺序 @returns {void} 跳过上一组的余辉，不推进自动攻击。 */
  function equip(...keys) {
    f.time += 2;
    f.scrolls = keys;
    f.rng = () => .95;
    f.lastCaster = null;
    f.lastCast = -Infinity;
    f.chakra = 10;
  }
  /** @param {...string} keys 这一帧预期亮起的全部卷印 @returns {void} 禁术群攻只能展开一幅主图。 */
  function expect(...keys) {
    painted.length = 0;
    captions.clear();
    const before = [f.total, f.combo, f.chakra].join();
    frame(0);
    if (before !== [f.total, f.combo, f.chakra].join()) throw Error('画笔重复结算');
    const lit = [...document.querySelectorAll('.orders [data-lit]')].map(el => el.dataset.lit).sort();
    const wanted = keys.map(k => scrollBook[k][1]).sort();
    if (lit.join() !== wanted.join()) throw Error('卷印应为 ' + wanted + '，实际为 ' + lit);
    const crests = keys.filter(k => forbiddenArt.signs[k]);
    if (painted.join() !== crests.join()) throw Error('禁术应为 ' + crests + '，实际为 ' + painted);
    if (captions.has('禁') !== !!crests.length || sky.hidden !== !crests.length)
      throw Error('换景或落印次数错误');
    if (crests.length) {
      const game = document.querySelector('.raid').getBoundingClientRect(), bg = sky.getBoundingClientRect();
      if (['left', 'top', 'right', 'bottom'].some(edge => Math.abs(game[edge] - bg[edge]) > .5))
        throw Error('场景应延伸到安全区和转盘后方');
      const art = backdrop.getBoundingClientRect();
      const col = ['sun', 'moon', 'star'].indexOf(crests[0]);
      const left = art.left + col * art.width / 3;
      if (Math.abs(art.width / art.height - 1.5) > .001 || left > bg.left || left + art.width / 3 < bg.right ||
          art.top > bg.top || art.bottom < bg.bottom)
        throw Error('禁术场景跨格、变形或未铺满');
    }
    if (crests.length && !(captions.has('术') && captions.has(scrollBook[crests[0]][1]))) throw Error('缺禁术招名');
    for (const k of keys) covered.add(k);
  }
  /** @param {number} combo 命中前的连击数 @returns {void} 按真实普攻路径派发命中事件。 */
  function attack(combo) {
    f.combo = combo;
    f.lastHit = f.time;
    hero.action = { target: boss, basic: 'close' };
    impact(f, hero, hero.action);
    hero.action = null;
  }
  const cast = () => castImpact(f, { u: hero, id: hero.id, slot: 1, target: boss, power: 1 });
  equip('fire', 'bolt', 'focus', 'star');
  f.strikes = 1;
  attack(6);
  expect('fire', 'bolt', 'focus');
  boss.action = { start: f.time, hit: f.time + 1.18, end: f.time + 1.55, target: hero, basic: 'close', all: true };
  stepFight(f, .23);
  expect('fire', 'bolt', 'focus', 'star');
  const canvas = ctx.canvas.getBoundingClientRect(), warning = document.querySelector('.forecast');
  if (!warning.innerText.includes('全体重击') || canvas.top + titleY * canvas.height < warning.getBoundingClientRect().bottom + 14)
    throw Error('禁术题字未让开重击预警');
  if (f.combo !== 7) throw Error('追击不应增加连击');
  const frozen = f.sceneTime;
  raidAction('tome', 3);
  frame(1000);
  frame(2000);
  if (f.sceneTime !== frozen) throw Error('查看禁术时演出应暂停');
  raidAction('resume');
  expect('fire', 'bolt', 'focus', 'star');
  boss.action = null;
  f.time += .8;
  expect();

  equip('rush', 'crit', 'drain');
  f.rng = () => 0;
  hero.hp -= 30;
  attack(7);
  expect('rush', 'crit', 'drain');
  equip('guard', 'crush');
  hurt(f, boss, hero, 10, 'enemy');
  boss.poise = boss.breakMax - 1;
  hurt(f, hero, boss, 1, 'ult', 28);
  expect('guard', 'crush');

  equip('storm', 'flare', 'chain', 'sun');
  f.bolts = f.burns = 2;
  f.lastCaster = f.units[0];
  f.lastCast = f.time;
  const extra = { ...boss, x: 332, lane: 2 };
  f.enemies.push(extra);
  cast();
  expect('storm', 'sun');
  boss.tick = f.time + .1;
  stepFight(f, .23);
  expect('storm', 'sun', 'flare', 'chain');
  f.enemies.pop();
  equip('shade', 'echo', 'guard', 'moon');
  cast();
  expect('moon');
  if (f.chakra !== 20) throw Error('水月回气应为 10');
  stepFight(f, .29);
  expect('moon', 'shade');
  stepFight(f, .25);
  expect('moon', 'shade', 'echo');
  // 只经过切镜，不推进战斗时钟。退出后不能补画旧月轮和卷名。
  f.banner = { cast: { u: hero, slot: 1, id: hero.id, target: boss, super: true }, elapsed: 0 };
  advanceAwakening(f, BANNER_DURATION);
  expect();
  f.awake = null;
  expect();

  equip('double', 'finale', 'pact');
  f.spin = { ...resolveIcons([3, 3, 1]), start: 0, index: 0, next: 0, slot: -1 };
  for (let i = 0; i < 3; i++) {
    f.activeTime = Math.max(2, f.spin.next);
    f.time += 2;
    spinStep(f);
    if (i < 2) expect('double', 'pact');
    else expect('finale');
  }
  f.spin = null;
  equip('trio', 'luck', 'starlight');
  settleReels(f, resolveIcons([0, 1, 2]));
  expect('trio');
  f.time++;
  settleReels(f, resolveIcons([SLOT_STAR, 0, 2]));
  expect('luck', 'starlight');
  equip('nova', 'rebound', 'fortune');
  f.waveAwoke = false;
  f.misses = 3;
  f.chances = 1;
  startSpin(f);
  settleReels(f, f.spin);
  expect('nova', 'rebound', 'fortune');
  if (cues.join() !== 'star,sun,moon') throw Error('群攻或重复绘制时禁术音效次数错误 ' + cues);
  if (covered.size !== Object.keys(scrollBook).length) throw Error('卷印覆盖不完整');
  return covered.size;
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    for (const [file, width, height, reducedMotion] of [
      ['index.html', 390, 844, 'no-preference'],
      ['NinjaWars.html', 360, 640, 'no-preference'],
      ['NinjaWars.html', 360, 640, 'reduce'],
    ]) {
      const page = await browser.newPage({ viewport: { width, height }, offline: true, reducedMotion });
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.goto(pathToFileURL(path.join(__dirname, file)).href);
      await page.evaluate(checkLightning);
      const count = await page.evaluate(checkTomes);
      assert.deepEqual(errors, []);
      await page.close();
      console.log(file, reducedMotion, count, '种卷印、落雷淡出、禁术全屏背景和追击时序通过');
    }
  } finally {
    await browser.close();
  }
})();
