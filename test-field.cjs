// Run after node bundle.cjs with Chrome and playwright-core installed.
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(
  require.resolve('playwright-core', { paths: [__dirname, path.join(__dirname, '.test')] }),
);

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 577, height: 927 }, offline: true });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(pathToFileURL(path.join(__dirname, 'NinjaWars.html')).href);
    // 在实际战场上对照两种命中。副刃和火浪只出现在技能里，前后多帧特效只扣一次血。
    const strikes = await page.evaluate(async () => {
      await Promise.all([emberRain.image.decode(), battleAtlas.decode(), lotusEdge.image.decode(), lotusInk.image.decode()]);
      if (!emberRain.image.src.startsWith('data:image/webp') || emberRain.image.naturalWidth !== 1254 ||
          emberRain.image.naturalHeight !== 1254) throw Error('焰雨阵图集未正确打包');
      const result = [];
      // 单人和双人同路的刀数、火浪数及覆盖宽度必须相同。
      for (const count of [0, 1, 2]) {
        const f = startFight(initial(), 0, () => 0.8);
        const u = f.units.find((p) => p.id === 0);
        for (const p of [...f.units, ...f.enemies]) p.cd = 10;
        if (count === 2) f.enemies[0].lane = u.lane;
        if (count) {
          f.spin = { start: 0, next: 0, icons: [u.slot, 0, 2], index: 0 };
          f.result = f.spin;
          spinStep(f);
        } else {
          // 让下路赤影自动选敌。上路敌人更近，但下路在射程内时应优先命中下路。
          u.x = 145;
          u.cd = 0;
          stepFight(f, 0);
        }
        const canvas = Object.assign(document.createElement('canvas'), { width: 400, height: 650 });
        const painter = battlePainter(canvas, f);
        const ctx = canvas.getContext('2d');
        const draw = ctx.drawImage.bind(ctx);
        let blades, waves, widest = 0, peakBlades = 0, peakWaves = 0, fire = false;
        const hits = [];
        ctx.drawImage = (img, ...args) => {
          if (img === emberRain.image && args[0] === 0 && args[1] === 0) blades++;
          if (img === lotusInk.image && args[1] === 719) fire = true;
          if (img === emberRain.image && args[1] === 748) {
            waves++;
            widest = Math.max(widest, ctx.getTransform().a * args[2]);
          }
          draw(img, ...args);
        };
        for (let n = 1; n <= (count ? 74 : 46); n++) {
          blades = waves = 0;
          stepFight(f, 1 / 60);
          for (const e of f.events) if (e.type === 'hit') hits.push([n, e.kind, f.enemies.indexOf(e.target)]);
          painter.draw(1 / 60);
          peakBlades = Math.max(peakBlades, blades);
          peakWaves = Math.max(peakWaves, waves);
          if (count && f.spin.index !== 1) throw Error('火阵收势前抢放下一招');
        }
        if (count) {
          stepFight(f, 1 / 60);
          if (f.spin.index !== 2) throw Error('焰雨阵归位后未接下一招');
        }
        painter.stop();
        result.push({ hits, peakBlades, peakWaves, fire, fullRow: widest >= 200 });
      }
      return result;
    });
    assert.deepEqual(strikes, [
      { hits: [[18, 'cut', 1]], peakBlades: 0, peakWaves: 0, fire: true, fullRow: false },
      { hits: [[38, 'ult', 1]], peakBlades: 3, peakWaves: 1, fire: true, fullRow: true },
      { hits: [[38, 'ult', 0], [38, 'ult', 1]], peakBlades: 3, peakWaves: 1, fire: true, fullRow: true },
    ]);
    // 一个敌人阵亡、一个存活。记录真实战斗画布上的数字，单次扣血和跳字必须在同一帧出现。
    const slash = await page.evaluate(async () => {
      // 单文件必须自带场景与两张透明图集。阻止丢图的离线包只靠战斗数值通过。
      for (const img of [lotusMoon, lotusInk.image, lotusEdge.image]) {
        await img.decode();
        if (!img.src.startsWith('data:image/webp') || img.naturalWidth !== 1024 || img.naturalHeight !== 1536)
          throw Error('红莲镜头图集未正确打包');
      }
      await battleAtlas.decode();
      const f = startFight(initial(), 0, () => 0.75);
      const u = f.units.find((p) => p.id === 0);
      const canvas = document.createElement('canvas');
      canvas.width = 400;
      canvas.height = 650;
      const painter = battlePainter(canvas, f);
      const ctx = canvas.getContext('2d');
      let numbers;
      const fill = ctx.fillText.bind(ctx);
      ctx.fillText = (str, ...args) => {
        if (/^\d+$/.test(str)) numbers.push(Number(str));
        fill(str, ...args);
      };
      f.enemies[0].hp = 73;
      const initialHP = f.enemies.map((p) => p.hp);
      f.awake = { cast: { id: 0, slot: u.slot, u, super: true }, elapsed: 0, landed: false };
      /** @param {number} dt 真实秒数 @returns {object} 当帧数字和各目标累计失血量 */
      function frame(dt) {
        numbers = [];
        stepFight(f, dt);
        painter.draw(dt);
        return { numbers: numbers.sort(), lost: f.enemies.map((p, i) => initialHP[i] - p.hp).sort() };
      }
      // 从穿阵开始绘制，让角色姿势有上一帧的采样记录。细刀光停留 20 帧，期间不扣血、不跳字。
      frame(1.02);
      const dash = canvas.toDataURL();
      const hold = frame(LOTUS_HIT - 20 / 60 + 0.001 - f.awake.elapsed);
      const blade = canvas.toDataURL();
      let frozen = dash !== blade;
      for (let i = 1; i < 20; i++) {
        const before = frame(1 / 60);
        frozen &&= blade === canvas.toDataURL() && !before.numbers.length && before.lost.every((n) => !n);
      }
      // 命中首帧就要扣血、跳字。逐帧覆盖旧定格区间，斩痕与火莲连续变化，伤害只结算一次。
      const hit = frame(1 / 60);
      const impact = new Set([canvas.toDataURL()]);
      let last;
      for (let i = 0; i < 21; i++) {
        last = frame(1 / 60);
        impact.add(canvas.toDataURL());
      }
      frame(AWAKEN_DURATION - f.awake.elapsed);
      const bloom = !!f.awake?.landed;
      frame(LOTUS_DURATION - AWAKEN_DURATION);
      const after = frame(0.1);
      painter.stop();
      return { hold, hit, last, frozen, moving: impact.size, bloom, after, casts: f.awakenings };
    });
    assert.deepEqual(slash.hold, { numbers: [], lost: [0, 0] });
    assert.equal(slash.casts, 1);
    assert.ok(slash.hit.lost.includes(73));
    assert.deepEqual(slash.hit.numbers, slash.hit.lost);
    assert.deepEqual(slash.last, slash.hit);
    assert.ok(slash.frozen, '只在穿阵后的细刀光停顿，保留目标血量');
    assert.equal(slash.moving, 22, '从跳字到火莲展开，命中画面必须逐帧变化');
    assert.ok(slash.bloom, '火莲尚未散尽时，不能提前切回战斗');
    assert.deepEqual(slash.after.numbers, []);
    const count = await page.evaluate(() => {
      s.cleared = stages.length;
      return stages.length;
    });
    const click = (action) => page.locator('[data-do="' + action + '"]').first().click({ timeout: 4000 });
    await click('nav:4');
    for (let i = 0; i < count; i++) {
      await click('stage:' + i);
      await click('start');
      await page.locator('.duel').evaluate(async (el) => {
        for (const layer of [null, '::after']) {
          const bg = getComputedStyle(el, layer).backgroundImage;
          const src = bg.match(/url\("([^"]+)"\)/)?.[1];
          if (!src || !/^(blob|data):/.test(src)) throw Error('Missing offline image on ' + (layer || '.duel'));
          const image = new Image();
          image.src = src;
          await image.decode();
          if (!image.naturalWidth || !image.naturalHeight) throw Error('Empty scenery');
        }
      });
      console.log(await page.locator('.raidTools h2').innerText(), 'background and floor passed');
      await click('pause');
      assert.equal(await page.locator('#teamView .memberRow:visible').count(), 4);
      if (i === 0) {
        await click('inspect:rules');
        assert.equal(await page.locator('#rulesView .ruleList li:visible').count(), 12);
        assert.match(await page.locator('#rulesView').innerText(), /普攻打单体[\s\S]*通灵兽选敌人最多的一行/);
        assert.match(await page.locator('#rulesView').innerText(), /崩山锤[\s\S]*削韧翻倍/);
        assert.match(await page.locator('#rulesView').innerText(), /前 4 波为普通敌人，第 5 波首领单独登场/);
        assert.equal(await page.locator('#teamView').isVisible(), false);
        assert.equal(await page.locator('.decision .scrollRow').count(), 0);
        await click('resume');
        await click('scrolls');
        assert.equal(await page.locator('.emptyScrolls').isVisible(), true);
        assert.equal(await page.locator('.decision [role=tab], .decision [data-do=retreat]').count(), 0);
        await click('resume');
        await click('pause');
        assert.equal(await page.locator('#teamTab').getAttribute('aria-selected'), 'true');
        assert.equal(await page.locator('#teamView').isVisible(), true);
      }
      await click('retreat');
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})();
