// Run with node test-art.cjs [index.html|转个忍者.html] after an art batch.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(
  require.resolve('playwright-core', { paths: [__dirname, path.join(__dirname, '.test')] }),
);
const { pigment } = require('./art');
const local = (name) => pathToFileURL(path.join(__dirname, name)).href;

function luminance(hex) {
  const rgb = hex
    .slice(1)
    .match(/../g)
    .map((value) => parseInt(value, 16) / 255);
  return rgb.reduce(
    (sum, x, i) =>
      sum + [0.2126, 0.7152, 0.0722][i] * (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4),
    0,
  );
}
for (const [light, dark, min] of [
  ['paper', 'ink', 4.5],
  ['paper', 'night', 4.5],
  ['paper', 'wine', 4.5],
  ['gold', 'wine', 4.5],
  ['mist', 'night', 4.5],
  ['red', 'ink', 3],
  ['jade', 'night', 3],
  ['sky', 'ink', 3],
]) {
  const ratio = (luminance(pigment[light]) + 0.05) / (luminance(pigment[dark]) + 0.05);
  assert.ok(ratio >= min, light + '/' + dark + ' contrast ' + ratio);
}
for (const [name, size] of Object.entries({
  legends: [1536, 1024],
  heroes: [1536, 1024],
  cabinet: [992, 1586],
  grove: [1254, 1254],
  master: [1254, 1254],
  workbench: [1254, 1254],
  pass: [1254, 1254],
  badges: [1254, 1254],
  faces: [1448, 1086],
  deck: [1448, 1086],
  wanderers: [1536, 1024],
  spirits: [1536, 1024],
  'spirit-actions': [2400, 3480],
  combat: [1827, 1890],
  duel: [3072, 3072],
  beasts: [1827, 1890],
  signs: [1448, 1448],
  moonlegends: [1536, 1024],
  moonwanderers: [1536, 1024],
  moonspirits: [1536, 1024],
  items: [1254, 1254],
  rarities: [1254, 1254],
  skills: [1448, 1086],
  stages: [1024, 1536],
})) {
  const png = fs.readFileSync(path.join(__dirname, 'assets', name + '.png'));
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], size, name);
  if (name.startsWith('moon') || ['duel', 'beasts', 'signs', 'legends', 'heroes', 'badges', 'wanderers', 'spirits', 'combat', 'spirit-actions'].includes(name))
    assert.equal(png[25], 6, name + ' RGBA');
}
for (const id of ['concept', 7, 8, 9, 10, 11]) {
  const png = fs.readFileSync(path.join(__dirname, 'design', 'spirit-' + id + '.png'));
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1536, 1024], 'spirit-' + id);
  if (id !== 'concept') assert.equal(png[25], 6, 'spirit-' + id + ' RGBA');
}

// Sample the same bones and paint as the battlefield. A fixed hip alone
// doesn't guarantee contact if the sandal was packed above its anchor.
async function checkStances(page) {
  const png = fs.readFileSync(path.join(__dirname, 'assets', 'duel.png')).toString('base64');
  await page.evaluate(async (src) => {
    const atlas = Object.assign(new Image(), { src });
    await atlas.decode();
    const canvas = document.createElement('canvas');
    canvas.width = 540;
    canvas.height = 402;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.setTransform(3, 0, 0, 3, 270, 390);
    for (const id of combatIds) {
      const draw = createPuppet(id, atlas);
      ctx.clearRect(-90, -130, 180, 134);
      const guard = structuredClone(draw(ctx, 'idle', 0));
      if (id !== 1 && id !== 5) {
        // Screen Y increases downwards. Check the painted tip, not just the wrist.
        const tip = (clip, time) => {
          const [dx, dy] = bladeTipOffset(id, clip) ?? [id === 12 ? 34 : 60, 0];
          const edge = draw(null, clip, time).edge;
          return edge.y + edge.s * dx + edge.c * dy;
        };
        const above = tip('attack', 0.22 / 0.66);
        const hit = tip('attack', 0.29 / 0.66);
        const below = tip('attack', 0.35 / 0.66);
        if (hit - above < 30 || below - hit < 16) throw Error('Reversed cut on ' + id);
        // 烈火斩先压刀。岩藏先向肩后收锤，方钉绕过盔顶才下劈，两段都要连续。
        if (id === 2) {
          const back = structuredClone(draw(null, 'attack', 185 / 660));
          const raised = structuredClone(draw(null, 'attack', 235 / 660));
          const contact = draw(null, 'attack', 290 / 660);
          if (back.edge.c > -0.85 || back.edge.x > back.head.x - 8 ||
              contact.arm.x - back.arm.x < 25 || contact.hand.y - raised.hand.y < 20 ||
              contact.edge.x - back.edge.x < 52 || contact.edge.y - raised.edge.y < 45)
            throw Error('岩藏收锤或肩肘挥幅不足');
          if (Math.abs(hit + 47) > 5 || contact.edge.s > -0.2 || contact.edge.s < -0.55)
            throw Error('岩藏下劈角度或命中高度异常');
          for (let ms = 205; ms <= 235; ms += 5)
            if (tip('attack', ms / 660) >= tip('attack', (ms - 5) / 660)) throw Error('岩藏举锤中途回落');
        }
        for (let ms = id === 0 ? 255 : id === 2 ? 240 : 225; ms <= 345; ms += 5) {
          if (tip('attack', ms / 660) < tip('attack', (ms - 5) / 660) - 0.25)
            throw Error('Blade reversal on ' + id + ' at ' + ms);
        }
        if (id < 6) {
          for (const [clip, lift, strike, follow] of [
            ['skill', 0.81, 0.93, 1.18],
            ['awaken', 1.18, 1.31, 1.52],
          ]) {
            if (id === 0 && clip === 'skill') {
              const { foot, backFoot, grip } = draw(null, clip, 0.6);
              if (foot.y > -50 || backFoot.y > -45 || grip.y > -105) throw Error('焰雨阵腾空幅度不足');
              const pose = draw(null, clip, strike);
              if (pose.grip.y < -11 || pose.grip.y > -5 || pose.grip.x < pose.foot.x + 12)
                throw Error('焰雨阵掌印未落在前脚外侧');
              continue;
            }
            const contact = tip(clip, strike);
            // 夜蝶留镰在后，以副手放蝶。雷牙常态举刃落雷，觉醒平刺。
            if (id === 3 || id === 4) {
              const pose = draw(null, clip, strike);
              if (id === 3 && (clip === 'skill' ? pose.offGrip.x < pose.edge.x + 25 : pose.edge.c > -.85))
                throw Error('夜蝶出手方向错误 ' + clip);
              if (id === 4 && (clip === 'skill' ? contact > -105 : pose.edge.x < 45 || pose.edge.c < .95))
                throw Error('雷牙出手方向错误 ' + clip);
              continue;
            }
            if (contact - tip(clip, lift) < 30 || tip(clip, follow) < contact - 1 || contact > 0)
              throw Error('Invalid ' + clip + ' contact on ' + id);
          }
        }
      }
      for (const x of [0, 270]) {
        const pixels = ctx.getImageData(x, 378, 270, 24).data;
        let bottom = -1;
        for (let i = 3; i < pixels.length; i += 4)
          if (pixels[i] > 127) bottom = Math.floor(i / (270 * 4)) + 1;
        if (Math.abs(bottom - 12) > 2) throw Error('Sole off ground ' + id + ' side ' + x);
      }
      for (const [clip, length] of [
        ['idle', 2.08],
        ['attack', 1],
        ['hurt', 0.28],
        ['win', 1.2],
      ]) {
        for (let i = 0; i <= 64; i++) {
          const current = draw(ctx, clip, (i * length) / 64);
          for (const name of ['foot', 'backFoot']) {
            const a = current[name],
              b = guard[name];
            if (id === 2 && name === 'backFoot') {
              // 岩藏的后脚抬跟，前掌承重。金扣会绕前掌移动，桥面上的鞋尖应留在原位。
              const dx = a.x - b.x + 12.2 * (a.c - b.c) - 7.3 * (a.s - b.s);
              const dy = a.y - b.y + 12.2 * (a.s - b.s) + 7.3 * (a.c - b.c);
              const limit = clip === 'idle' ? 0.001 : 0.5;
              if (Math.hypot(dx, dy) > limit || a.r < 0.62 || a.r > 0.97)
                throw Error(['岩藏后脚前掌偏移', clip, i, dx, dy, a.r].join(' '));
              continue;
            }
            const drift = Math.hypot(a.x - b.x, a.y - b.y);
            if (drift > (clip === 'attack' ? 0.5 : 0.001) || Math.abs(a.s - b.s) > 0.001)
              throw Error([id, clip, i, name, 'drift', drift].join(' '));
          }
        }
      }
    }
  }, 'data:image/png;base64,' + png);
}

// Ignore inactive layers behind dialogs and ornamental overhangs on the tab ink.
async function inspect(page, screen) {
  const failures = await page.evaluate(() => {
    const scope =
      document.querySelector('.decision:not([hidden]),#overlay .panel,#overlay .profile') ||
      document.querySelector('#overlay .raid') ||
      document.querySelector('#app');
    const errors = [];
    for (const el of scope.querySelectorAll('*')) {
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height || rect.top >= innerHeight || rect.bottom <= 0) continue;
      if (
        el.matches('button') &&
        (rect.width < 43.99 || rect.height < 43.99 || rect.left < -1 || rect.right > innerWidth + 1)
      ) {
        errors.push([el.dataset.do || el.className, rect.width, rect.height, rect.left]);
      }
      if (!el.matches('svg *') && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) {
        const size = parseFloat(getComputedStyle(el).fontSize);
        const minimum = el.matches('.content p,.skillLine p,.ruleList li,.moveInfo,.scrollRow small')
          ? 14
          : 12;
        if (size < minimum) errors.push([el.className, el.textContent.slice(0, 10), size]);
      }
      if (
        el.matches('.row,.slotMessage:not(.srOnly),.content,.book,.candidate,header,.raidTools,.stageList') &&
        el.scrollWidth > el.clientWidth + 1
      )
        errors.push([el.className, 'overflow']);
    }
    return errors;
  });
  assert.deepEqual(failures, [], screen);
}

/**
 * @param {object} page 已暂停的战斗页面。
 * @returns {Promise<void>} 检查八个独立热区，实点忍者和通灵兽的招式，关闭后不应自动继续战斗。
 */
async function checkPauseSkills(page) {
  const team = page.locator('#teamView');
  const buttons = team.locator('.abilityInfo button');
  const sheet = page.locator('[data-modal="ability"]');
  const before = await team.evaluate(async panel => {
    if (panel.scrollHeight > panel.clientHeight + 1 || panel.scrollWidth > panel.clientWidth + 1)
      throw Error('暂停列表未能在首屏显示四名队员');
    const f = window.testFight;
    const ids = [...f.units.map(u => u.id), f.pet];
    for (const [i, group] of panel.querySelectorAll('.abilityInfo').entries()) {
      const id = ids[i];
      const keys = group.querySelectorAll('button');
      if (Number(group.dataset.actor) !== id || keys.length !== 2) throw Error('暂停列表队员或招式顺序错误');
      for (const [index, key] of keys.entries()) {
        const icon = key.querySelector('img');
        await icon.decode();
        const rect = icon.getBoundingClientRect();
        if (key.dataset.do !== 'ability:' + index || !key.contains(document.elementFromPoint(
            rect.left + rect.width / 2, rect.top + rect.height / 2)))
          throw Error(names[id] + ' 招式图标不可点击');
      }
    }
    return [f.time, f.activeTime, selected];
  });
  assert.equal(await buttons.count(), 8);
  await buttons.nth(2).tap();
  assert.match(await sheet.innerText(), /赤影的招式[\s\S]*200%/);
  await sheet.locator('[data-do="ability:1"]').tap();
  assert.match(await sheet.innerText(), /红莲一闪[\s\S]*400%/);
  await page.keyboard.press('Escape');
  assert.equal(await buttons.nth(3).evaluate(el => el === document.activeElement), true);
  assert.equal(await team.locator('details[open]').count(), 0);
  await team.locator('summary').first().tap();
  await team.evaluate(el => { el.scrollTop = el.scrollHeight; });
  const top = await team.evaluate(el => el.scrollTop);
  await buttons.last().tap();
  assert.match(await sheet.innerText(), /稻荷狐的招式[\s\S]*九尾流火[\s\S]*200%/);
  await page.touchscreen.tap(5, 5);
  assert.equal(await team.locator('details[open]').count(), 1);
  assert.equal(await team.evaluate(el => el.scrollTop), top);
  assert.equal(await buttons.last().evaluate(el => el === document.activeElement), true);
  assert.deepEqual(await page.evaluate(() => [testFight.time, testFight.activeTime, selected]), before);
}

async function check(browser, width, height, reducedMotion) {
  const page = await browser.newPage({
    viewport: { width, height },
    offline: true,
    hasTouch: true,
    isMobile: true,
    reducedMotion,
  });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.setDefaultTimeout(8000);
  await page.goto(local('ArtBible.html'));
  const proof = await page.evaluate(async () => {
    await readyForPrint;
    if (
      document.documentElement.lang !== 'zh-CN' ||
      document.querySelector('h1').textContent.trim() !== '转个忍者'
    )
      throw Error('手册需使用简体中文');
    return {
      width: document.body.scrollWidth,
      chips: [...document.querySelectorAll('#chips code')].map((el) => el.textContent),
    };
  });
  assert.deepEqual(proof, { width, chips: Object.values(pigment) });
  await page.goto(local(process.argv[2] || 'index.html'));
  await page.evaluate(() => document.fonts.ready);
  assert.equal(await page.title(), '转个忍者');
  const icon = await page.locator('link[rel=icon]').getAttribute('href');
  const avatar = await page.locator('header .player img.uiFace').evaluate(async img => {
    await img.decode();
    return [img.src, img.naturalWidth, img.naturalHeight];
  });
  const source = 'output/wechat-avatar-144.png';
  const expectedIcon = path.basename(process.argv[2] || 'index.html') === 'index.html' ? source :
    'data:image/png;base64,' + fs.readFileSync(path.join(__dirname, source), 'base64');
  assert.ok(icon === expectedIcon, '网页和离线包应使用同一张赤影图标');
  assert.ok(await page.locator('link[rel=apple-touch-icon]').getAttribute('href') === icon);
  assert.ok(avatar[0] === new URL(icon, page.url()).href);
  assert.deepEqual(avatar.slice(1), [144, 144]);
  if (width === 390) await checkStances(page);
  const tap = (a) =>
    page
      .locator('button[data-do="' + a + '"]')
      .last()
      .tap();
  const view = async (a) => {
    await tap(a);
    await page.waitForFunction(
      () =>
        !document
          .querySelector('#overlay .panel,.profile,.raidSheet')
          ?.getAnimations()
          .some((anim) => anim.playState === 'running'),
    );
    await inspect(page, a);
  };
  assert.equal(await page.locator('#opening').count(), 0);
  assert.equal(await page.locator('.face').count(), 9);
  await inspect(page, 'summon');
  for (const a of ['player', 'pool', 'daily', 'tasks', 'settings']) {
    if (a === 'tasks') await view('daily');
    await view(a);
    await tap('close');
  }
  for (const a of ['nav:0', 'select:0', 'profile:1', 'profile:3', 'slot:0']) await view(a);
  await tap('close');
  await tap('backProfile');
  for (const a of ['nav:1', 'nav:3', 'bag:1', 'nav:4', 'stage:0']) await view(a);
  // Seed only this browser context. Check the same visible cues with and without motion.
  await page.evaluate(() => {
    const original = startFight;
    startFight = (...args) => {
      const f = original(...args);
      window.testFight = f;
      f.chances = 2;
      f.scrolls.push('trio');
      return f;
    };
  });
  await view('start');
  async function checkWaveBar(wave, solo) {
    const data = await page.evaluate(() => {
      const f = window.testFight;
      const wave = f.wave;
      const hp = [...f.enemies, ...f.incoming].reduce((sum, e) => sum + (e.wave === wave ? e.hp : 0), 0);
      const total = waveHealth(f.index, wave);
      const bar = document.querySelector('.foeHp');
      // 按内芯的实际像素宽度验证血量，外框和两端留白不参与计算。
      const style = getComputedStyle(bar);
      const track = bar.getBoundingClientRect().width - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      const fill = bar.firstElementChild.getBoundingClientRect().width;
      const [left, center, right] = ['.waveInfo span', '.waveTarget', '.waveInfo small'].map((selector) =>
        document.querySelector(selector).getBoundingClientRect(),
      );
      return {
        wave,
        fits: left.right < center.left && center.right < right.left,
        hp,
        total,
        fill, track,
        health: fmt(hp) + ' / ' + fmt(total),
        label: document.querySelector('.waveInfo small').textContent,
        numbers: document.querySelector('.waveTarget em').textContent,
        poise: !document.querySelector('.poise').hidden,
      };
    });
    assert.equal(data.wave, wave);
    assert.equal(data.fits, true);
    assert.ok(data.track > 0 && Math.abs(data.fill - data.track * data.hp / data.total) < .1);
    assert.equal(data.poise, solo);
    assert.equal(data.numbers, solo ? '' : data.health);
    const progress = Math.floor((100 * (data.total - data.hp)) / data.total);
    assert.equal(data.label, solo ? data.health : '守关 ' + progress + '%');
  }
  assert.equal(await page.locator('.waveInfo span').textContent(), '第 1 / 5 波');
  await checkWaveBar(1, false);
  await view('pause');
  await checkPauseSkills(page);
  await view('inspect:rules');
  assert.match(await page.locator('#rulesView').textContent(), /前 3 波各选一卷，第 4 波结束后选禁术/);
  await tap('resume');
  const spin = async (values) => {
    await page.evaluate((nums) => {
      // A damage roll can consume a value before the tap reaches the reel.
      let index = 0;
      window.testFight.rng = () => nums[index++ % nums.length];
    }, values);
    await tap('battleSpin');
  };
  await spin([0.3, 0.5, 0.7]);
  await page.locator('.slotWindow.litReel .skillFace:visible').waitFor();
  assert.equal(await page.evaluate(() => window.testFight.result.trio), true);
  await page.locator('.spent').first().waitFor();
  assert.equal(await page.locator('.spent .reelTape').first().isVisible(), false);
  assert.equal(await page.locator('.spent .skillFace b').first().isVisible(), true);
  await inspect(page, 'in combat');
  await page.evaluate(() => window.testFight.scrolls.splice(0, 1));
  await page.locator('.spinKey:enabled').waitFor();
  // 按实际站位指定赤影，二倍速和暂停都不能让战场时钟越过演出。
  const slot = await page.evaluate(() => window.testFight.units.findIndex((u) => u.id === 0));
  assert.ok(slot >= 0);
  const field = page.locator('.duel canvas'), deck = page.locator('.raid .orders');
  const normalBounds = await field.boundingBox();
  await spin(Array(3).fill(0.3 + slot * 0.2));
  await page.locator('.awakeStrip:visible').waitFor();
  assert.ok(await deck.isVisible(), '觉醒横幅期间仍应显示三连结果');
  await page.locator('.casting.closeUp .duel canvas:visible').waitFor();
  assert.equal(await page.locator('.raid canvas').count(), 1);
  const start = await page.evaluate(() => window.testFight.time);
  assert.ok(await deck.isHidden(), '专属背景期间应隐藏底板');
  assert.ok(await page.locator('.manaFill').isHidden(), '查克拉内芯不能单独浮在特写上');
  assert.ok(await page.locator('.raidHead').isHidden(), '特写不应叠加顶部工具、血条或招式提示');
  assert.deepEqual(await field.boundingBox(), await page.locator('.raid').boundingBox(), '特写应铺满战斗界面');
  // 红巾掀起后先恢复原战场，敌人现身到收势期间不能再改变画布尺寸。
  await page.locator('.casting:not(.closeUp) .raidPause').waitFor();
  assert.equal(await page.evaluate(() => window.testFight.awake.landed), false, '命中前就应恢复界面');
  assert.ok(await deck.isVisible());
  assert.deepEqual(await field.boundingBox(), normalBounds);
  await view('pause');
  const paused = await page.evaluate(() => window.testFight.awake.elapsed);
  await page.waitForTimeout(100);
  assert.equal(await page.evaluate(() => window.testFight.awake.elapsed), paused);
  await tap('resume');
  await page.waitForFunction(() => window.testFight.awake?.landed);
  const [caster, current] = await page.evaluate(() => [window.testFight.awake.cast.id, window.testFight.time]);
  assert.equal(caster, 0);
  assert.equal(current, start);
  assert.deepEqual(await field.boundingBox(), normalBounds, '命中时不能改变敌人的站位参照');
  // 画布外的暗幕要盖过上方安全区和下方露出的桥面，不能改变画布或界面的位置。
  await field.evaluate(canvas => {
    const style = getComputedStyle(canvas);
    const spread = parseFloat(style.boxShadow.split(' ').at(-1));
    const raid = canvas.closest('.raid').getBoundingClientRect(), box = canvas.getBoundingClientRect();
    if (!(spread >= Math.max(box.top - raid.top, raid.bottom - box.bottom)) ||
        !style.getPropertyValue('--awakening-shade').startsWith(pigment.ink))
      throw Error('觉醒暗幕未覆盖整个战斗界面');
  });
  await inspect(page, 'live awakening');
  await checkWaveBar(1, false);
  assert.equal(await page.evaluate(() => window.testFight.awakenings), 1);
  // Time, movement, skills and reels must all hold until the player chooses.
  await page.evaluate(() => (window.testFight.rng = () => 0.75));
  await page.waitForFunction(() => !window.testFight.awake);
  assert.ok(await deck.isVisible(), '收招后应恢复操作面板');
  assert.deepEqual(await field.boundingBox(), normalBounds, '收招后应恢复原战场尺寸');
  assert.equal(await field.evaluate(canvas => getComputedStyle(canvas).boxShadow), 'none', '收招后不应残留暗幕');
  const choices = page.locator('.decision [role="dialog"] .choices');
  // 只转两次，单行技能与新版觉醒后由普攻收尾，固定种子实测还需约 49 秒。
  await page.waitForFunction(() => window.testFight.phase === 'fall', null, { timeout: 75000 });
  assert.equal(await choices.count(), 0);
  const landing = await page.evaluate(() => window.testFight.time);
  await choices.waitFor();
  assert.equal(await page.evaluate(() => window.testFight.time), landing);
  await checkWaveBar(1, false);
  assert.equal(await page.locator('.waveInfo small').textContent(), '守关 100%');
  assert.equal(await page.evaluate(() => window.testFight.enemies.some((e) => !e.hp)), false);
  assert.equal(await choices.locator('button small').count(), 3);
  assert.equal(await page.locator('.raid > [inert]').count(), 2);
  assert.match(await page.locator('#draftHint').textContent(), /已暂停/);
  await inspect(page, 'scroll choices');
  const snapshot = () =>
    page.evaluate(() => {
      const f = window.testFight;
      return [
        f.time,
        f.activeTime,
        f.awake?.elapsed,
        f.spins,
        f.spin?.index,
        f.combo,
        f.chakra,
        f.enemies.map((e) => [e.x, e.hp]),
        f.units.map((u) => [u.x, u.hp]),
      ];
    });
  const held = await snapshot();
  await page.keyboard.press('Escape');
  await page.touchscreen.tap(8, 8);
  await page.waitForTimeout(350);
  assert.deepEqual(await snapshot(), held);
  const options = () => choices.locator('button').evaluateAll(items => items.map(item => item.dataset.do));
  const offered = await options();
  await page.locator('.ownedScrolls').tap();
  assert.equal(await page.locator('.inspection.scrolls').isVisible(), true);
  assert.equal(await page.locator('.raid > [inert]').count(), 2);
  await tap('resume');
  assert.deepEqual(await options(), offered, '查看秘卷不能重抽或跳过选卷');
  assert.deepEqual(await snapshot(), held);
  const chosen = offered[0];
  await tap(chosen);
  assert.equal(await page.evaluate(() => window.testFight.scrolls[0]), chosen.split(':')[1]);
  assert.equal(await page.evaluate(() => window.testFight.phase), 'transition');
  assert.equal(await page.locator('.decision').isVisible(), false);
  assert.equal(await page.locator('.raid > [inert]').count(), 0);
  await page.waitForFunction(() => window.testFight.transition?.elapsed > 0.25);
  assert.equal(await page.locator('.waveIntro').isVisible(), true);
  assert.equal(await page.locator('.waveHeading b').textContent(), '第 2 波');
  assert.equal(await page.locator('.waveHeading strong').textContent(), '夜行众');
  assert.equal(await page.locator('.castCue').isVisible(), false);
  assert.equal(await page.locator('.spinKey').isDisabled(), true);
  assert.equal(await page.evaluate(() => window.testFight.enemies.length + window.testFight.incoming.length), 0);
  assert.deepEqual(await snapshot(), held);
  await inspect(page, 'next wave');
  await view('pause');
  const stoppedAt = await page.evaluate(() => window.testFight.transition.elapsed);
  await page.waitForTimeout(180);
  assert.equal(await page.evaluate(() => window.testFight.transition.elapsed), stoppedAt);
  await tap('resume');
  await page.waitForFunction((time) => window.testFight.time > time, held[0]);
  assert.equal(await page.locator('.waveIntro').isVisible(), false);
  assert.equal(await page.evaluate(() => window.testFight.phase), 'battle');
  await checkWaveBar(2, false);
  await view('tome:0');
  const effect = await page.evaluate(() => scrollBook[window.testFight.scrolls[0]]);
  assert.ok((await page.locator('#tomeTitle').innerText()).includes(effect[1]));
  assert.ok((await page.locator('#tomeEffect').textContent()).includes(effect[2]));
  const stopped = await snapshot();
  await view('tome:3');
  assert.match(await page.locator('#tomeTitle').innerText(), /未习得禁术/);
  assert.deepEqual(await snapshot(), stopped, '切换卷印查看效果时必须保持暂停');
  await tap('resume');
  // Exercise the last strike, both result panels and the real retry button.
  for (const lost of [true, false]) {
    if (width === 360) await tap('speed');
    await page.evaluate((lost) => {
      const f = window.testFight;
      f.wave = f.cleared = FINAL_WAVE - 1;
      f.scrolls = ['guard', 'crit', 'nova', 'moon'];
      f.enemies = [];
      f.incoming = [];
      f.queue = [];
      f.pending = f.spin = f.awake = f.banner = null;
      sendReinforcements(f);
      const boss = f.enemies[0];
      boss.hp = lost ? 1000 : 1;
      boss.x = 265;
      for (const u of f.units) {
        u.action = null;
        u.hp = lost ? 1 : u.max;
        u.cd = f.time + 10;
      }
      const attacker = lost ? boss : f.units[0];
      attacker.action = {
        target: lost ? f.units[0] : boss, basic: 'close', all: lost,
        start: f.time - 0.28, hit: f.time + 0.01, end: f.time + 0.38,
      };
    }, lost);
    const panel = page.locator('[data-modal=end]');
    await page.waitForFunction(() => window.testFight.outro?.elapsed > 1);
    await checkWaveBar(5, true);
    assert.equal(await panel.count(), 0);
    assert.equal(await page.evaluate(() => s.wins), 0);
    await page.waitForFunction(() => window.testFight.outro?.elapsed > 1.9);
    assert.equal(await panel.count(), 0);
    await panel.waitFor();
    await page.waitForFunction(() => !document.querySelector('[data-modal=end]').getAnimations().length);
    assert.equal(await panel.locator('h2').textContent(), lost ? '战斗败北' : '战斗胜利');
    assert.equal(await page.evaluate(() => s.wins), lost ? 0 : 1);
    await inspect(page, lost ? 'defeat' : 'victory');
    if (lost) {
      await tap('start');
      assert.equal(await page.evaluate(() => window.testFight.wave), 1);
    } else {
      assert.equal(await panel.locator('.stageLoot > div').count(), 4);
      await tap('nextRaid');
      assert.equal(await page.evaluate(() => stage), 1);
    }
  }
  assert.deepEqual(errors, []);
  console.log(width + ' × ' + height, reducedMotion, 'passed');
  await page.close();
}
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    await Promise.all([check(browser, 360, 640, 'reduce'), check(browser, 390, 844, 'no-preference')]);
  } finally {
    await browser.close();
  }
})();
