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
    // 确保离线包有五幅画面。按实际绘制路径验证五个独立镜头都能冻结战场并回到原战斗。
    const scenes = await page.evaluate(async () => {
      await Promise.all([battleAtlas.decode(), clanRealms.decode()]);
      if (!clanRealms.src.startsWith('data:image/webp')) throw Error('离线版缺少五人觉醒场景');
      const petals = [sakuraDance];
      if (!petals.every(img => img.src.startsWith('data:image/webp'))) throw Error('离线版缺少雪樱花浪');
      await Promise.all(petals.map(img => img.decode()));
      const views = new Set();
      if (clanRealms.width !== 3840 || clanRealms.height !== 1152) throw Error('觉醒背景图集未更新');
      for (const id of [1, 2, 3, 4, 5]) {
        const state = initial();
        state.roster[id] = newHero();
        state.team = [id, ...state.team.filter((n) => n !== id)].slice(0, 3);
        const f = startFight(state, 0, () => 0.75);
        for (const u of f.units) u.hp -= 18;
        const canvas = Object.assign(document.createElement('canvas'), { width: 400, height: 500 });
        const painter = battlePainter(canvas, f);
        const c = canvas.getContext('2d');
        const paint = c.drawImage.bind(c);
        c.drawImage = (img, ...args) => {
          if (img === clanRealms) views.add(args[0]);
          paint(img, ...args);
        };
        const u = f.units[0];
        f.awake = { cast: { id, u, slot: u.slot, super: true }, elapsed: 0, landed: false };
        const tick = (dt) => {
          stepFight(f, dt);
          return painter.draw(dt);
        };
        const { hit, duration } = awakeningTiming(id);
        // 每个角色都应在真正扣血前与敌人同框完成动作。采样骨架而不绘制时也会传 null，
        // 故须检查画布、透明度和画面内的原点，不能仅凭 player 被调用判定角色可见。
        const preview = document.createElement('canvas');
        preview.width = 400;
        preview.height = 320;
        const ctx = preview.getContext('2d');
        const puppet = puppets.get(id);
        // 实战和动作册都要先给眼神特写，再连续退到全身。取实际绘制矩阵检查眼睛是否在画内。
        for (const quiet of [false, true]) {
          let close = false;
          const eye = (g, ...args) => {
            const pose = puppet(g, ...args);
            if (g && g.globalAlpha > 0.8) {
              const { x, y, c, s, size } = pose.head;
              const [u, v] = clanCuts[id].eye;
              const m = g.getTransform();
              const pixel = m.transformPoint({x: x + size * (u*c-v*s), y: y + size * (u*s+v*c)});
              close ||= m.a > 5 && pixel.x > 115 && pixel.x < 248 && pixel.y > 139 && pixel.y < 220;
            }
            return pose;
          };
          const intro = id === 4 ? 0.12 : 0.22;
          clanScene(ctx, battleAtlas, eye, id, intro, 400, 320, quiet, null, { targets: [] });
          if (!close) throw Error('开场特写未对准眼睛 ' + id);
        }
        const sample = (time, quiet = false) => {
          let actor, victim = false;
          const player = (g, clip, t, ...args) => {
            if (g && g.globalAlpha > 0.6) {
              const { a, e, f } = g.getTransform();
              if (e > 0 && e < 400 && f > 0 && f < 400) actor = { a, e, f, t };
            }
            return puppet(g, clip, t, ...args);
          };
          const target = {
            x: 248, y: 216, size: 1, amount: 50,
            paint(g) { if (g.globalAlpha > 0.6) victim = true; },
          };
          ctx.clearRect(0, 0, 400, 320);
          clanScene(ctx, battleAtlas, player, id, time, 400, 320, quiet, null, { targets: [target] });
          if (!actor || !victim) throw Error('出手前缺少同框动作 ' + id + ' @' + time);
          return actor;
        };
        const lead = [0, 2.14, 1.59, 1.085, 1.487, 1.61][id];
        const first = sample(lead);
        if (id === 1) {
          // 扇骨先折后展，双股花风先行，命中后才从花心展开五瓣。回拖也要撤回花瓣。
          const draw = ctx.drawImage.bind(ctx);
          const fan = boardFrames[combatRig(1, 'awaken').skins[0].attachments.edge.edge.path];
          const check = (at) => {
            let panels = 0, crest = 0, bloom = 0, wave = 0;
            ctx.drawImage = (img, ...args) => {
              if (img === battleAtlas && args[0] === fan.x && args[1] === fan.y) panels++;
              if (img === sakuraDance && args[0] === sakuraCells.silk[0]) crest++;
              if (img === sakuraDance && args[0] === sakuraCells.veil[0]) wave++;
              if (img === sakuraDance && args[0] === sakuraCells.petal[0]) bloom++;
              draw(img, ...args);
            };
            clanScene(ctx, battleAtlas, puppet, 1, at, 400, 320, false, null, { targets: [] });
            ctx.drawImage = draw;
            return { panels, crest, bloom, wave };
          };
          const open = check(1.18);
          if (check(0.75).panels <= 1 || open.panels !== 1 || !open.crest || !open.wave)
            throw Error('雪樱折扇或两股花风丢失');
          if (check(hit + 0.2).bloom !== 5 || check(hit - 0.01).bloom)
            throw Error('雪樱花冠与全队结算未对齐');
        }
        if (id === 2) {
          if (first.t !== sample(1.68).t || first.t >= sample(hit).t) throw Error('落锤停留或屈膝时序异常');
          // 动作册和手机竖屏的取景倍率不同，前端检查锤头，后端对准提起的鞋跟。
          for (const h of [320, 576]) for (let frame = 44; frame <= 92; frame++) {
            let seen = false;
            const track = (g, ...args) => {
              const world = puppet(g, ...args);
              if (!g || g.globalAlpha < 0.9) return world;
              const m = g.getTransform();
              const { head, edge, backFoot } = world;
              for (const [joint, u, v] of [[head, 0, 0], [edge, 34, 0], [edge, 65, 0], [backFoot, -3.6, 7.5]]) {
                const point = m.transformPoint({ x: joint.x + u * joint.c - v * joint.s, y: joint.y + u * joint.s + v * joint.c });
                if (point.x < 10 || point.x > 390 || point.y < 12 || point.y > h - 5)
                  throw Error(['岩藏越出镜头', frame, h, point.x, point.y].join(' '));
              }
              seen = true;
              return world;
            };
            clanScene(ctx, battleAtlas, track, id, frame / 60, 400, h, false, null, { targets: [] });
            if (!seen) throw Error('举锤或下砸丢帧 ' + frame);
          }
        }
        if (id === 3 && first.a * sample(1.51).a >= 0) throw Error('第二斩未折返');
        sample(hit, true);
        if (JSON.stringify(first) !== JSON.stringify(sample(lead))) throw Error('回拖后动作不同 ' + id);
        if (!clanNotes[id].some(([at]) => at === hit)) throw Error('缺少同步命中音 ' + id);
        if (!tick(0.45)) throw Error('专属背景未隐藏界面 ' + id);
        if (tick(hit - 0.46)) throw Error('命中前未恢复战场 ' + id);
        if (f.time !== 0 || f.total !== 0) throw Error('命中前结算 ' + id);
        tick(0.011);
        const damage = f.total;
        if (!damage || !f.enemies.every((v) => v.hp < v.max)) throw Error('觉醒漏打 ' + id);
        if (id === 1 && !f.units.every((u) => u.hp === u.max)) throw Error('雪樱漏治');
        tick(0.12);
        tick(duration - hit - 0.121);
        if (f.awake || damage !== f.total || f.awakenings !== 1) throw Error('重复命中或未收招 ' + id);
        tick(0.01);
        if (!(f.time > 0)) throw Error('战场未恢复');
        painter.stop();
      }
      return views.size;
    });
    assert.equal(scenes, 5);
    // 在实际战场上对照两种命中。副刃和火浪只出现在技能里，前后多帧特效只扣一次血。
    const strikes = await page.evaluate(async () => {
      await Promise.all([
        emberRain.image.decode(),
        battleAtlas.decode(),
        lotusEdge.image.decode(),
        lotusInk.image.decode(),
      ]);
      if (
        !emberRain.image.src.startsWith('data:image/webp') ||
        emberRain.image.naturalWidth !== 1254 ||
        emberRain.image.naturalHeight !== 1254
      )
        throw Error('焰雨阵图集未正确打包');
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
        let blades,
          waves,
          widest = 0,
          peakBlades = 0,
          peakWaves = 0,
          fire = false;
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
        const lastFrame = count ? Math.ceil(emberTiming.duration * 60) - 1 : 46;
        for (let n = 1; n <= lastFrame; n++) {
          blades = waves = 0;
          stepFight(f, 1 / 60);
          for (const e of f.events) if (e.type === 'hit') hits.push([n, e.kind, f.enemies.indexOf(e.target)]);
          painter.draw(1 / 60);
          // 桥面由 CSS 延伸到画布外。命中时允许局部火花，但底边必须仍有透明区域。
          if (count && n === Math.ceil(emberTiming.hit * 60)) {
            const edge = ctx.getImageData(0, canvas.height - 1, canvas.width, 1).data;
            if (!edge.some((value, i) => i % 4 === 3 && value === 0)) throw Error('焰雨阵蒙黑了整条战场底边');
          }
          peakBlades = Math.max(peakBlades, blades);
          peakWaves = Math.max(peakWaves, waves);
          if (count && f.spin.index !== 1) throw Error('火阵收势前抢放下一招');
          if (count && n >= 62 && n <= 88 && (blades !== 3 || waves)) throw Error('退焰后未完整留刃');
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
      {
        hits: [
          [38, 'ult', 0],
          [38, 'ult', 1],
        ],
        peakBlades: 3,
        peakWaves: 1,
        fire: true,
        fullRow: true,
      },
    ]);
    // 从实战画笔读取贴图四边形，排除震屏位移。停刀时刀尖不动，退焰时只允许透明度下降。
    const rain = await page.evaluate(() => {
      const ctx = document.createElement('canvas').getContext('2d');
      const brush = inkEffects(ctx);
      const area = { x: 290, y: 400, width: 212, size: 1 };
      return [-0.58, -0.5, -0.35, -0.16, 0.21, 0.34, 0.4, 0.85, 0.95, 1.05].map((t) => {
        const blades = [];
        let wave,
          seals = 0;
        ctx.drawImage = (image, sx, sy, sw, sh) => {
          if (image !== emberRain.image) return;
          const { a, b, c, d, e, f } = ctx.getTransform();
          // 召唤印和地面火阵共用贴图，只统计悬在空中的火印。
          if (sx === 688 && f < area.y - 60) seals++;
          if (sx !== 0) return;
          const size = [Math.round(sw * Math.hypot(a, b)), Math.round(sh * Math.hypot(c, d))];
          if (sy === 0) blades.push({ size, x: e, y: f, alpha: ctx.globalAlpha });
          if (sy === 748) wave = { size, alpha: ctx.globalAlpha };
        };
        brush.rainLine(area, t, false);
        return { blades, wave, seals };
      });
    });
    const [summon, forming, raised, held, peak, fading, planted, still, leaving, gone] = rain;
    assert.equal(summon.blades.length, 0);
    assert.equal(summon.seals, 3);
    assert.equal(forming.seals, 3);
    assert.equal(forming.blades.length, 3);
    assert.ok(forming.blades.every((p) => p.alpha > 0 && p.alpha < 1));
    assert.equal(raised.seals, 0);
    assert.deepEqual(
      raised.blades.map((p) => p.size[1]),
      [73, 73, 112],
    );
    assert.deepEqual(raised.blades, held.blades);
    assert.deepEqual(peak.blades, planted.blades);
    assert.deepEqual(still, planted);
    assert.ok(planted.blades.length === 3 && planted.blades.every((p) => p.alpha === 1));
    assert.ok(leaving.blades.length === 3 && leaving.blades.every((p) => p.alpha > 0 && p.alpha < 1));
    assert.deepEqual(gone.blades, []);
    assert.deepEqual(peak.wave.size, fading.wave.size);
    assert.ok(fading.wave.alpha > 0 && fading.wave.alpha < peak.wave.alpha);
    assert.equal(planted.wave, undefined);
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
    await checkBattlePages(page, true);
    await page.goto(pathToFileURL(path.join(__dirname, 'index.html')).href);
    await page.evaluate(() => battleAtlas.decode());
    await checkBattlePages(page, false);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})();

/**
 * @param {object} page 当前游戏页。@param {boolean} offline 是否要求所有图像内嵌。
 * @returns {Promise<void>} 逐关核对远景、桥面、战场投影以及暂停和返回。
 */
async function checkBattlePages(page, offline) {
  const count = await page.evaluate(async (embedded) => {
    // 遍历全图鉴，避免抽样三选一漏掉仍使用方形技能图或未内嵌的卷轴。
    const original = { guard: 'art.ice', fire: 'art.fire', bolt: 'art.bolt',
      sun: 'art.lotus', moon: 'art.luna', star: 'art.demon' };
    const seen = new Set();
    const sample = document.createElement('div');
    sample.innerHTML = Object.keys(scrollBook).map(key => scrollRow(key)).join('');
    const images = sample.querySelectorAll('.tomeArt img');
    await Promise.all(Object.keys(scrollBook).map(async (key, i) => {
      const icon = images[i];
      const expected = uiSource(original[key] || 'tome.' + key);
      if (icon?.getAttribute('src') !== expected || seen.has(expected) ||
          (embedded && !expected.startsWith('blob:'))) throw Error(key + ' 秘卷图标不符');
      seen.add(expected);
      await icon.decode();
    }));
    sample.innerHTML = tomeButtons(['guard', 'finale', 'rebound', 'sun']);
    const buttons = sample.querySelectorAll('.tomeKey');
    for (const [i, key] of ['guard', 'finale', 'rebound', 'sun'].entries()) {
      if (buttons[i].classList.contains('rareTome') !== (i === 3) ||
          buttons[i].querySelector('img').getAttribute('src') !== uiSource(original[key] || 'tome.' + key))
        throw Error(key + ' 底板与已习得列表图标或顺序不符');
    }
    s.cleared = stages.length;
    return stages.length;
  }, offline);
  const click = (action) =>
    page
      .locator('[data-do="' + action + '"]')
      .first()
      .click({ timeout: 4000 });
  await click('nav:4');
  for (let i = 0; i < count; i++) {
    // 分别覆盖截图比例、短屏和带额外安全区的长屏，轮换六个关卡远景。
    const [width, height] = [[583, 924], [360, 640], [390, 844]][i % 3];
    await page.setViewportSize({ width, height });
    await click('stage:' + i);
    await click('start');
    await page.locator('.duel').evaluate(async (el, embedded) => {
      // 取一帧真实投影的上下沿，按画布矩阵换算回 CSS 像素。不能只检查背景已加载。
      const canvas = el.querySelector('canvas');
      const ctx = canvas.getContext('2d'), { ellipse, fillRect, clearRect } = ctx;
      const shadows = [], bars = [];
      // 只采集最后一帧的敌我血条。颜色在独立小画布读取，网页版的跨文件贴图不参与读回。
      ctx.clearRect = function (...args) {
        bars.length = 0;
        return clearRect.apply(this, args);
      };
      ctx.fillRect = function (x, y, w, h) {
        if (h === 3 && w > 0 && w <= 38) bars.push({ x, y, color: this.fillStyle });
        return fillRect.call(this, x, y, w, h);
      };
      ctx.ellipse = function (x, y, rx, ry, ...rest) {
        if (Math.abs(rx / ry - 37 / 7) < .001) {
          const matrix = ctx.getTransform();
          const at = dy => (matrix.d * dy + matrix.f) * canvas.clientHeight / canvas.height;
          shadows.push([at(y - ry), at(y + ry)]);
        }
        return ellipse.call(this, x, y, rx, ry, ...rest);
      };
      try {
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      } finally {
        Object.assign(ctx, { ellipse, fillRect, clearRect });
      }
      const sample = document.createElement('canvas').getContext('2d');
      const allies = bars.filter(({ color }) => {
        sample.fillStyle = color;
        sample.fillRect(0, 0, 1, 1);
        const [r, g, b] = sample.getImageData(0, 0, 1, 1).data;
        return g > r && g > b;
      });
      if (allies.length !== 3 || bars.length < 5) throw Error('敌我头顶血条数量或颜色异常 ' + JSON.stringify(bars));
      if (bars.some((a, i) => bars.slice(i + 1).some(b => Math.abs(a.x - b.x) < 40 && Math.abs(a.y - b.y) < 5)))
        throw Error('头顶血条相互覆盖');
      const bgStyle = getComputedStyle(el);
      // 手册 bridgefield 原图中，第一排桥面木板从图高的 61.6% 开始。
      const top = parseFloat(bgStyle.backgroundPositionY);
      const bgHeight = parseFloat(bgStyle.backgroundSize.split(' ')[1]);
      const floor = top + bgHeight * .616 - canvas.offsetTop;
      if (!Number.isFinite(floor) || shadows.length < 5 ||
          shadows.some(([back, front]) => back < floor - 1 || front > canvas.clientHeight + 1))
        throw Error('投影离开木桥 ' + JSON.stringify({ floor, shadows }));
      const layers = [null, '::after'];
      if (el.closest('.raid').dataset.stage !== '0') layers.push('::before');
      for (const layer of layers) {
        const bg = getComputedStyle(el, layer).backgroundImage;
        const src = bg.match(/url\("([^"]+)"\)/)?.[1];
        if (!src || (embedded && !/^(blob|data):/.test(src))) throw Error('Missing image on ' + (layer || '.duel'));
        const image = new Image();
        image.src = src;
        await image.decode();
        if (!image.naturalWidth || !image.naturalHeight) throw Error('Empty scenery');
      }
    }, offline);
    await page.locator('.raid').evaluate(raid => {
      if (raid.querySelector('.raidTeam,.raidAlly,.headCoin')) throw Error('操作区重复显示忍者队伍');
      for (const selector of ['.spinKey span', '.waveBadge']) {
        const el = raid.querySelector(selector);
        if (!el.textContent.trim() || el.clientHeight < 12 || el.scrollWidth > el.clientWidth + 1)
          throw Error('战斗操作区文字缺失或被裁切 ' + selector);
      }
      const rect = selector => raid.querySelector(selector).getBoundingClientRect();
      const key = rect('.spinKey'), deck = rect('.orders'), badge = rect('.waveBadge'), hp = rect('.foeHp');
      if (hp.left <= rect('.enemyCoin').right || !parseFloat(getComputedStyle(raid.querySelector('.foeHp i')).borderTopRightRadius))
        throw Error('敌方总血条被遮挡或内芯缺少圆头');
      if (Math.abs(key.width * 317 / 954 - key.height) > 1 || key.width > deck.width * .56 ||
          key.top <= rect('.reelBox').bottom || key.bottom > deck.bottom)
        throw Error('转动按钮变形、过大或超出底座');
      const pause = rect('.raidPause'), speed = rect('.raidTools [data-do=speed]');
      if (badge.left <= pause.right || badge.left - pause.right > raid.clientWidth * .03 ||
          badge.right >= speed.left || badge.bottom > rect('.waveInfo').top)
        throw Error('波次应紧靠暂停键右侧，不能遮挡倍速或敌方信息');
      // 比较实际可见的胶囊，按钮的触摸区域高于图案。
      const frame = getComputedStyle(raid.querySelector('.waveBadge'));
      for (const pill of raid.querySelectorAll('.raidTools button b')) {
        const box = pill.getBoundingClientRect(), style = getComputedStyle(pill);
        if (Math.abs(box.width - badge.width) > .5 || Math.abs(box.height - badge.height) > .5 ||
            Math.abs(box.top - badge.top) > .5 ||
            style.borderImageSource === 'none' || style.borderImage !== frame.borderImage)
          throw Error('暂停、波次、倍速与自动的胶囊应等宽等高、对齐且两端弧度一致');
      }
      const mana = rect('.manaGauge use'), seals = [...raid.querySelectorAll('.orders .tomeKey')];
      if (raid.querySelector('.bookKey') || seals.length !== 4 || !seals[3].classList.contains('rareTome'))
        throw Error('底板应有三枚秘卷和一枚禁术');
      if (Math.abs(mana.left + mana.right - deck.left - deck.right) > 1 || mana.bottom >= rect('.reelBox').top ||
          getComputedStyle(raid.querySelector('.manaFill use')).strokeLinecap !== 'round')
        throw Error('查克拉弧槽未居中、压住转盘或内芯缺少圆头');
      for (const [i, seal] of seals.entries()) {
        const r = seal.getBoundingClientRect();
        if (r.width < 44 || r.height < 44 || r.top >= deck.top || r.bottom >= mana.top ||
            (i && r.left < seals[i - 1].getBoundingClientRect().right - .1))
          throw Error('卷印应在柜顶独立可点且不压住查克拉槽');
      }
      if (rect('.manaRow b').width > 1 || rect('.slotMessage').width > 1 || raid.querySelector('.reelName'))
        throw Error('查克拉数值、转盘说明或头像下方名称重复展示');
    });
    console.log(offline ? '离线版' : '网页版', await page.locator('.raidTools h2').innerText(), 'background, floor and meters passed');
    await click('pause');
    assert.equal(await page.locator('#teamView .memberRow:visible').count(), 4);
    await click('inspect:rules');
    await page.locator('#rulesView').evaluate(panel => {
      const header = panel.querySelector('li > b').getBoundingClientRect();
      const last = panel.querySelector('li:nth-child(3)').getBoundingClientRect();
      if (Math.abs(header.height - header.width * 196 / 1776) > 1 || last.bottom > panel.getBoundingClientRect().bottom + 1)
        throw Error('说明标题变形或三连图解超出首屏');
      const tabs = document.querySelector('.inspectTabs');
      if (tabs.scrollWidth > tabs.clientWidth + 1) throw Error('暂停页签横向溢出');
    });
    if (i === 0) {
      assert.equal(await page.locator('#rulesView .ruleList li:visible').count(), 12);
      assert.match(await page.locator('#rulesView').innerText(), /普攻打单体[\s\S]*通灵兽选敌人最多的一行/);
      assert.match(await page.locator('#rulesView').innerText(), /崩山锤[\s\S]*削韧翻倍/);
      assert.match(await page.locator('#rulesView').innerText(), /前 4 波为普通敌人，第 5 波首领单独登场/);
      assert.equal(await page.locator('#teamView').isVisible(), false);
      assert.equal(await page.locator('.decision .scrollRow').count(), 0);
      await click('resume');
      await click('tome:3');
      const forbidden = await page.evaluate(() => FORBIDDEN_WAVE);
      assert.equal(await page.locator('#tomeEffect').textContent(), `通过第 ${forbidden} 波后，可选择禁术。`);
      assert.equal(await page.locator('.decision [role=tab], .decision [data-do=retreat]').count(), 0);
      await click('resume');
      assert.equal(await page.evaluate(() => document.activeElement.dataset.do), 'tome:3');
      await click('pause');
      assert.equal(await page.locator('#teamTab').getAttribute('aria-selected'), 'true');
      assert.equal(await page.locator('#teamView').isVisible(), true);
    }
    await click('retreat');
  }
}
