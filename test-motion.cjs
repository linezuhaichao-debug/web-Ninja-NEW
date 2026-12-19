'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(
  require.resolve('playwright-core', { paths: [__dirname, path.join(__dirname, '.test')] }),
);

/**
 * 每秒取 60 个采样点，检查真实渲染的身体与轮廓。关闭弹道、镜头和背景，以免特效掩盖静止的角色。
 * @param {string[]} sources 两张原始战斗图集的数据网址，避免 file 协议下画布无法读取像素
 * @returns {Promise<object[]>} 每人的不同画面数、头部姿态数及相邻帧最大轮廓差异
 */
async function inspect(sources) {
  const images = await Promise.all(
    sources.map(async (src) => {
      const img = Object.assign(new Image(), { src });
      await img.decode();
      return img;
    }),
  );
  const canvas = Object.assign(document.createElement('canvas'), { width: 360, height: 260 });
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.translate(155, 210);
  // 捕获纹理采样区域。即使两个姿势轮廓相近，中途改换附件也会被检出。
  const paint = ctx.drawImage.bind(ctx);
  const parts = [];
  ctx.drawImage = (...args) => {
    parts.push(args.slice(1, 5).join(','));
    paint(...args);
  };
  return [...document.querySelectorAll('nav [data-key]')].map((btn) => {
    const id = Number(btn.dataset.key);
    const beast = id >= 7 && id <= 11;
    const render = createPuppet(id, images[Number(beast)], true);
    const hashes = new Set(),
      heads = new Set();
    let textures,
      last,
      peak = 0,
      at = 0;
    for (let f = 0; f <= 120; f++) {
      parts.length = 0;
      ctx.clearRect(-155, -210, 360, 260);
      const joints = render(ctx, 'awaken', f / 60);
      const { x, y, r } = joints[beast ? 'pose_head' : 'head'];
      heads.add([x, y, r].map((v) => v.toFixed(3)).join(','));
      textures ??= parts.join('|');
      if (!textures || textures !== parts.join('|')) throw Error('附件跳变 ' + id + ' 帧 ' + f);
      const pixels = new Uint32Array(ctx.getImageData(0, 0, 360, 260).data.buffer);
      let hash = 2166136261,
        area = 0,
        delta = 0;
      for (let i = 0; i < pixels.length; i++) {
        hash = Math.imul(hash ^ pixels[i], 16777619);
        const a = Number(pixels[i] >>> 24 >= 64);
        const b = last ? Number(last[i] >>> 24 >= 64) : a;
        area += a + b;
        delta += a ^ b;
      }
      if (area < 500) throw Error('角色不可见 ' + id + ' 帧 ' + f);
      if (delta / area > peak) {
        peak = delta / area;
        at = f;
      }
      hashes.add(hash);
      last = pixels;
    }
    return { id, frames: hashes.size, heads: heads.size, peak: +peak.toFixed(3), at };
  });
}

/**
 * @param {string} src 实战人形图集
 * @returns {Promise<void>} 测试两次换装。任意帧均可直接定位，无需提前触发入场事件。
 */
async function checkSwitch(src) {
  const image = Object.assign(new Image(), { src });
  await image.decode();
  const c = Object.assign(document.createElement('canvas'), { width: 360, height: 260 }).getContext('2d', {
    willReadFrequently: true,
  });
  c.translate(155, 210);
  const paint = c.drawImage.bind(c),
    names = new Map();
  for (const [key, { x, y }] of Object.entries(boardFrames)) names.set(x + ',' + y, key);
  const visible = new Set();
  c.drawImage = (...args) => {
    if (c.globalAlpha > 0.01) visible.add(names.get(args[1] + ',' + args[2]));
    paint(...args);
  };
  for (const id of combatIds) {
    const render = createPuppet(id, image, true);
    for (const reduced of [false, true]) {
      for (const time of [0, 0.033, 0.12, 0.2, 0.27, 1.31, 1.73, 1.88, 1.97, 2, 0.12]) {
        c.clearRect(-155, -210, 360, 260);
        visible.clear();
        render(c, 'awaken', time, undefined, undefined, reduced);
        const edge = Math.min(time, 2 - time);
        if (id === 0) {
          // 独立演出在首尾也只使用空中骨架，绝不切回常态脸和站姿靴。
          if (!visible.has('strike0_head') || visible.has('c0_focus') || visible.has('c0_stance'))
            throw Error('红莲演出混入常态 ' + time);
        } else if (Math.abs(edge - 0.12) < 1e-4) {
          if (visible.size || c.getImageData(155, 158, 1, 1).data[3] < 245)
            throw Error('换装点缺少遮挡 ' + id + ' ' + time);
        }
      }
    }
  }
}
/**
 * 在实际播放器里连续取样，检查持刀慢跑和空手疾跑的支撑期、腾空期与手脚姿势。
 * @returns {object[]} 按动作列出两腿错开半周期后的最大偏差和支撑脚滑移，单位同战场坐标
 */
function inspectStride() {
  const draw = createPuppet(0, null, true);
  const ctx = document.createElement('canvas').getContext('2d');
  const { c0_foot: side, c0_edge: blade, c0_wrap: wrap, c0_trail: open } = boardFrames;
  let boots = 0,
    swords = 0,
    grips = 0,
    palms = 0;
  ctx.drawImage = (_, x, y) => {
    if (x === side.x && y === side.y) boots++;
    if (x === blade.x && y === blade.y) swords++;
    if (x === wrap.x && y === wrap.y) grips++;
    if (x === open.x && y === open.y) palms++;
  };
  const idle = draw(null, 'idle', 0);
  if (
    idle.head.size >= 1 ||
    idle.lock.size !== idle.head.size ||
    draw(null, 'awaken', 1.31).head.size !== idle.head.size
  )
    throw Error('赤影的头部、后发与觉醒比例不一致');
  /**
   * @param {number} phase 慢跑周期中的位置，0 为远脚落地，0.5 为持刀侧落脚
   * @returns {object} 肘、拳心的横坐标，拳心相对髋部的高度和刀刃的顺时针角度
   */
  function swordPose(phase) {
    const { hand, edge, hip } = draw(null, 'walk', phase * swordsmanGait.walk.period);
    return { elbow: hand.x - hip.x, fist: edge.x - hip.x, height: hip.y - edge.y, angle: edge.r };
  }
  // 分开量肘和拳心，避免只转刀或随身体起伏也能通过摆臂检查。
  const back = swordPose(0.5),
    front = swordPose(0),
    beforeLanding = swordPose(0.875);
  if (back.elbow > -6 || Math.abs(back.fist) > 4 || back.angle <= 0)
    throw Error('慢跑收刀时肘尖应在髋后，拳心靠近腰带，刀尖稍沉');
  if (front.elbow - back.elbow < 7 || front.fist - back.fist < 16 || front.height - back.height < 3)
    throw Error('慢跑时持刀臂没有随对侧腿向前上方摆出');
  if (front.elbow >= beforeLanding.elbow || front.angle >= beforeLanding.angle || front.angle > -Math.PI / 6)
    throw Error('慢跑收肘时刀尖应稍晚换向');
  return Object.entries(swordsmanGait).map(([clip, { period, speed }]) => {
    const frames = 256;
    const swordTravel = [],
      freeTravel = [],
      swordAngles = [],
      freeAngles = [];
    let drift = 0,
      mismatch = 0,
      start,
      airborne = 0,
      double = false;
    // 把侧靴底部的脚跟或前掌换算到地面坐标，转脚时允许踝关节绕支撑点移动。
    const contact = (foot) => {
      const pivot = foot.s > 0 ? 10.9 : -2.4;
      return [foot.x + pivot * (foot.c - 1) - 7.75 * foot.s, foot.y + pivot * foot.s + 7.75 * foot.c];
    };
    for (let i = 0; i < frames; i++) {
      const t = (period * i) / frames;
      boots = swords = grips = palms = 0;
      const { leg, shin, backShin, foot, backFoot, hip, body, head, arm, hand, grip, edge, offArm, offGrip } =
        draw(ctx, clip, t);
      if (clip === 'run') {
        // 肩到腕的水平投影应始终朝后，腾空最高点仍保持低姿。
        if (body.r < Math.PI / 3 || hip.y < -46) throw Error('赤影疾跑时起身过高 ' + i);
        if (arm.x - grip.x < 20 || offArm.x - offGrip.x < 20) throw Error('疾跑时手臂前摆 ' + i);
        if (swords || palms !== 2 || offGrip.y - grip.y < 10) throw Error('疾跑应空手且右掌在上 ' + i);
      } else {
        // 世界角顺时针为正。肘内角取肩到肘、肘到腕两段方向差的补角。
        const lift = (-edge.r * 180) / Math.PI;
        const elbow = 180 - ((arm.r - hand.r) * 180) / Math.PI;
        if (swords !== 1 || grips !== 1 || palms || lift < -15 || lift > 42)
          throw Error('慢跑正握刀的俯仰角异常 ' + i);
        if (elbow < 65 || elbow > 100 || grip.x <= hand.x) throw Error('慢跑时持刀侧应屈肘，前臂朝前 ' + i);
        // 用髋部作为参照点，区分整身前移、上臂转动与拳心实际的前后摆幅。
        swordTravel.push(edge.x - hip.x);
        freeTravel.push(offGrip.x - hip.x);
        swordAngles.push(arm.r);
        freeAngles.push(offArm.r);
        if (body.r < Math.PI / 6 || body.r > Math.PI / 4) throw Error('慢跑前倾角异常 ' + i);
        // 接地前小腿先摆回接近竖直，随后才屈膝承重。避免脚掌过早缩回膝后。
        if (i === 0 && Math.abs(shin.r) > Math.PI / 12) throw Error('慢跑落脚时小腿过度后折');
        // 头骨锚点位于下颌内。整个摆臂周期中，近肩都应在它下方，避免耸肩遮住颈部。
        if (arm.y - head.y < 5) throw Error('赤影慢跑时近肩抬得太高 ' + i);
        if (i === frames / 2 && (offGrip.x - edge.x < 24 || edge.y - offGrip.y < 8))
          throw Error('收刀时副手应向前摆到胸前');
        // 收刀时刀柄从膝盖上方经过。分别量拳心和柄尾到两膝的平面距离，防止交叉步穿膝。
        for (const knee of [shin, backShin]) {
          const dx = edge.x - knee.x,
            dy = edge.y - knee.y;
          const pommel = Math.hypot(dx - 9 * edge.c, dy - 9 * edge.s);
          if (Math.hypot(dx, dy) < 13 || pommel < 13) throw Error('慢跑时刀柄太靠近膝盖 ' + i);
        }
        // 蹬地末端支撑腿应向后展开，不能只靠提跟和脚尖转动凑出步幅。
        if (i === (frames * 6) / 16 && (hip.x - foot.x < 26 || ((shin.r - leg.r) * 180) / Math.PI > 50))
          throw Error('慢跑后蹬不足');
      }
      if (boots !== 2 || foot.c <= 0 || backFoot.c <= 0) throw Error(clip + ' 脚尖朝向异常 ' + i);
      const [x, y] = contact(foot);
      const rear = contact(backFoot)[1];
      double ||= y > -0.4 && rear > -0.4;
      if (y < -1 && rear < -1) airborne++;
      // 每半圈八拍，慢跑支撑六拍后离地，疾跑提前一拍蹬出。
      if (i <= (frames * (clip === 'walk' ? 6 : 5)) / 16) {
        start ??= x;
        drift = Math.max(drift, Math.abs(x + speed * t - start), Math.abs(y));
      }
      const length = Math.hypot(shin.x - foot.x, shin.y - foot.y);
      if (Math.abs(length - 23) > 0.15 || shin.r < leg.r || Math.abs(shin.r - foot.r) > 0.7)
        throw Error(clip + ' 膝或踝异常 ' + i);
      // 播放器复用关节对象，采下一帧前先保留本帧的膝、踝坐标。
      const positions = [shin.x, shin.y, foot.x, foot.y];
      const other = draw(null, clip, t + period / 2);
      const mirrored = [other.backShin.x, other.backShin.y, other.backFoot.x, other.backFoot.y];
      positions.forEach((v, j) => (mismatch = Math.max(mismatch, Math.abs(v - mirrored[j]))));
    }
    if (clip === 'walk') {
      /** @param {number[]} values 一个周期的拳心位置或上臂角度 @returns {number} 最大摆幅 */
      const span = (values) => Math.max(...values) - Math.min(...values);
      const travel = span(swordTravel),
        arc = (span(swordAngles) * 180) / Math.PI;
      if (travel < 18 || travel > 24 || Math.abs(travel - span(freeTravel)) > 0.5)
        throw Error('慢跑双拳前后摆幅超出范围或不一致');
      if (arc < 50 || arc > 65 || Math.abs(span(swordAngles) - span(freeAngles)) > Math.PI / 180)
        throw Error('慢跑上臂摆角超出范围或不一致');
    }
    if (double || airborne === 0 || (clip === 'walk' && airborne > frames / 4))
      throw Error(clip + ' 支撑节奏异常');
    if (mismatch > 0.01 || drift > 0.3)
      throw Error([clip, '左右偏差', mismatch, '支撑滑移', drift].join(' '));
    return { clip, frames, airborne, mismatch, drift };
  });
}

/** @returns {Promise<void>} 检查动作册的手机布局、逐帧键和慢放倍率，并在离线环境回放全员觉醒。 */
async function main() {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const page = await browser.newPage({
      viewport: { width: 360, height: 640 },
      offline: true,
      reducedMotion: 'reduce',
    });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(pathToFileURL(path.join(__dirname, 'Moonrise.html')).href);
    await page.waitForSelector('#plates canvas');
    // 独立演出的镜头和粒子都应可倒放、跳帧。穿阵后保持同一画面到命中，回拖到冲刺时须逐像素一致。
    await page.click('#clips [data-key="awaken"]');
    const lotus = page.locator('#plates canvas');
    const seek = async (ms) => {
      await page.locator('input').evaluate((bar, t) => {
        bar.value = t / LOTUS_DURATION;
        bar.dispatchEvent(new Event('input'));
      }, ms);
      return lotus.screenshot();
    };
    // 骨架时间由特写按 1.28 倍采样。验证上撩必须由刀臂带动，弧光只能在挥过的区域出现。
    const sweep = await page.evaluate(() => {
      const player = createPuppet(0, null, true);
      const c = Object.assign(document.createElement('canvas'), { width: 340, height: 320 }).getContext('2d');
      c.setTransform(2, 0, 0, 2, 100, 310);
      return [0.55, 0.62, 0.65, 0.694, 0.75, 0.79, 0.90].map((t) => {
        const pose = player(null, 'awaken', t);
        const a = pose.edge;
        c.clearRect(-50, -155, 170, 160);
        lotusFire(c, pose, t, true);
        const pixels = c.getImageData(0, 0, 340, 320).data;
        let upper = 0, lower = 0;
        for (let i = 3; i < pixels.length; i += 4) {
          if (pixels[i] < 100) continue;
          if (i < 160 * 340 * 4) upper++;
          else lower++;
        }
        return { t, wrist: pose.grip.y, x: a.x + 62 * a.c - 10 * a.s, tip: a.y + 62 * a.s + 10 * a.c, upper, lower };
      });
    });
    assert.equal(sweep[0].upper + sweep[0].lower, 0);
    assert.ok(sweep[1].lower > 500 && sweep[1].upper === 0);
    assert.ok(sweep[5].upper > 1500 && sweep[5].lower > 1500);
    for (let i = 1; i <= 5; i++) {
      assert.ok(sweep[i].wrist < sweep[i - 1].wrist && sweep[i].tip < sweep[i - 1].tip);
    }
    assert.ok(sweep[0].tip - sweep[5].tip > 100);
    // 刀尖在过腰时最快，举过头顶时刹住并略微回落。
    const speed = (a, b) => Math.hypot(b.x - a.x, b.tip - a.tip) / (b.t - a.t);
    const whip = speed(sweep[2], sweep[3]);
    assert.ok(whip > 3 * Math.max(speed(sweep[0], sweep[1]), speed(sweep[4], sweep[5])));
    assert.ok(sweep[6].tip > sweep[5].tip + 5);
    const rise = await seek(542);
    await seek(815);
    assert.ok(rise.equals(await seek(542)));
    const dash = await seek(1040);
    const hold = await seek(1150);
    assert.ok(!dash.equals(hold));
    assert.ok(hold.equals(await seek(1280)));
    assert.ok(!hold.equals(await seek(1310)));
    // 命中后 105 毫秒开始顿帧，持续约 233 毫秒。倒拖时不能把反白帧、定格帧和收刀帧混在一起。
    const peak = await seek(1420);
    assert.ok(peak.equals(await seek(1640)));
    assert.ok(!peak.equals(await seek(1680)));
    assert.ok(!(await seek(2050)).equals(await seek(2260)));
    // 刀痕与花瓣在同一帧解冻。飞瓣先冲出再持续减速，不能牵动回场镜头或提前截掉余焰。
    const [camera, petals] = await page.evaluate(() => {
      const release = AWAKEN_HIT + 0.105 + 14 / 60;
      const dt = (LOTUS_DURATION - release) / 60;
      return [false, true].map((flying) => {
        const ages = Array.from({ length: 61 }, (_, i) => lotusImpactAge(release + i * dt, flying));
        return {
          rates: ages.slice(1).map((t, i) => (t - ages[i]) / dt),
          start: ages[0],
          end: AWAKEN_HIT + ages.at(-1),
        };
      });
    });
    for (const track of [camera, petals]) {
      assert.ok(Math.abs(track.start - 0.105) < 1e-8);
      assert.ok(Math.abs(track.end - 2) < 1e-8);
    }
    assert.ok(camera.rates[0] > 0 && camera.rates[0] < 0.65);
    assert.ok(camera.rates.every((v, i, rates) => v <= 1 && (!i || v >= rates[i - 1])));
    assert.ok(petals.rates[0] > 2 && petals.rates.at(-1) < 0.5);
    assert.ok(petals.rates.every((v, i, rates) => v > 0 && (!i || v < rates[i - 1])));
    assert.ok(!peak.equals(await seek(1350)));
    assert.ok(peak.equals(await seek(1460)));
    assert.ok(dash.equals(await seek(1040)));
    await page.click('#clips [data-key="reel"]');
    await page.click('#hit');
    assert.equal(await page.textContent('#time'), '8.190 秒');
    for (const key of ['nav [data-key="10"]', '#clips [data-key="awaken"]', '#hit', '#back'])
      await page.locator(key).click();
    assert.equal(await page.textContent('#time'), '1.293 秒');
    assert.deepEqual(await page.locator('#clips button:visible').allTextContents(), [
      '对照',
      '立绘',
      '技能',
      '觉醒',
    ]);
    assert.equal(await page.getAttribute('#awakeJson', 'href'), 'spine/awaken-10.json');
    for (const key of ['#forward', '#forward', '#speed', '#speed']) await page.locator(key).click();
    assert.equal(await page.textContent('#time'), '1.327 秒');
    assert.equal(await page.textContent('#toggle'), '播放');
    assert.equal(await page.textContent('#speed'), '0.25×');
    await page.locator('#parts summary').click();
    const flask = page.locator('#pieces [data-slot="pose_flask"]');
    await flask.waitFor();
    const plate = page.locator('#plates canvas');
    const shot = async () => {
      await page.evaluate(() => window.scrollTo(0, 0));
      return plate.screenshot();
    };
    const full = await shot();
    await flask.click();
    assert.equal(await flask.getAttribute('aria-pressed'), 'false');
    assert.ok(!full.equals(await shot()), '隐藏葫芦后画面没有变化');
    await page.locator('#restore').click();
    assert.ok(full.equals(await shot()), '恢复后没有回到同一画面');
    assert.equal(await page.textContent('#time'), '1.327 秒');
    await page.click('nav [data-key="0"]');
    assert.equal(await page.textContent('#clips [data-key="walk"]'), '慢跑');
    await page.click('#clips [data-key="compare"]');
    assert.equal(await page.getAttribute('#flight', 'href'), 'design/moonrise/parts/0-flight.png');
    const raised = page.locator('#pieces [data-slot="pose_grip"]');
    assert.equal(await raised.textContent(), '觉醒举刀手');
    await raised.click();
    assert.equal(await raised.getAttribute('aria-pressed'), 'false');
    assert.equal(await page.getAttribute('#pieces [data-slot="grip"]', 'aria-pressed'), 'true');
    for (const [clip, hand, offHand] of [
      ['walk', 'wrap', 'inward'],
      ['run', 'trail', 'trail'],
      ['idle', 'wrap', 'inward'],
      ['attack', 'wrap', 'inward'],
      ['skill', 'wrap', 'inward'],
      ['hurt', 'wrap', 'inward'],
      ['break', 'wrap', 'inward'],
      ['down', 'wrap', 'inward'],
      ['win', 'wrap', 'inward'],
    ]) {
      await page.click('#clips [data-key="' + clip + '"]');
      assert.equal(await page.getAttribute('#pieces [data-slot="grip"]', 'title'), 'c0_' + hand + '.png');
      assert.equal(await page.getAttribute('#pieces [data-slot="offGrip"]', 'title'), 'c0_' + offHand + '.png');
      assert.equal(await page.locator('#pieces [data-slot="edge"]').count(), clip === 'run' ? 0 : 1);
      const moving = clip === 'walk' || clip === 'run';
      const boot = page.locator('#pieces [data-slot="backFoot"]');
      assert.equal(await boot.getAttribute('title'), moving ? 'c0_foot.png' : 'c0_stance.png');
      assert.equal(await page.locator('#pieces [data-slot="backCuff"]').count(), moving ? 0 : 1);
      if (clip === 'run') assert.ok(await page.isVisible('#hands'));
    }
    assert.ok(
      await page.evaluate(
        () =>
          document.body.scrollWidth <= innerWidth &&
          [...document.querySelectorAll('button:not([hidden])')].every(
            (b) => b.offsetHeight >= 44 && b.offsetWidth >= 44,
          ),
      ),
    );
    const sources = ['duel.png', 'beasts.png'].map(
      (file) => 'data:image/png;base64,' + fs.readFileSync(path.join(__dirname, 'assets', file), 'base64'),
    );
    const stats = await page.evaluate(inspect, sources);
    await page.evaluate(checkSwitch, sources[0]);
    console.table(await page.evaluate(inspectStride));
    console.table(stats);
    assert.equal(stats.length, 14);
    for (const s of stats) {
      assert.ok(s.frames >= 110 && s.heads >= 100, '姿势停滞 ' + s.id);
      assert.ok(s.peak < 0.4, '轮廓跳变 ' + s.id + ' 帧 ' + s.at);
    }
    // 用完整动态回拖，确保火莲燃尽的遮罩不会污染下一次起势或停刀。
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.reload();
    await page.click('#clips [data-key="awaken"]');
    const flame = await seek(1550);
    assert.ok(!flame.equals(await seek(1720)));
    assert.ok(!flame.equals(await seek(1310)));
    assert.ok((await seek(1150)).equals(await seek(1280)));
    assert.ok(flame.equals(await seek(1550)));
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
