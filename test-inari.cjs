'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');
const { chromium } = require(require.resolve('playwright-core', { paths: [__dirname, path.join(__dirname, '.test')] }));
const { spiritRig } = require('./spiritRig');

/**
 * 重新装配两份骨架，核对独立动画、层级、挂点与导出文件。每根尾尖只能跟随自己的尾巴。
 * @param {boolean} big 是否觉醒
 * @returns {void} 缺件、漏轨或多次命中时抛出断言错误
 */
function checkRig(big) {
  const clip = big ? 'awaken' : 'skill';
  const rig = spiritRig(8, clip);
  const exported = require('./spine/' + (big ? 'awaken' : 'combat') + '-8.json');
  assert.deepEqual(JSON.parse(JSON.stringify(rig)), exported);
  const name = key => big ? 'pose_' + key : key;
  const parents = new Map(rig.bones.map(b => [b.name, b.parent]));
  assert.equal(parents.size, big ? 40 : 25);
  assert.equal(rig.slots.length, big ? 30 : 23);
  assert.deepEqual(Object.keys(rig.animations), [clip]);
  const anim = rig.animations[clip];
  const pieces = key => rig.skins[0].attachments[name(key)];
  assert.equal(pieces('head')[name('head')].path, big ? 'strike8_head' : 'beast8_head');
  // 探出的近侧爪和承重的远侧爪使用各自的落地原画，离地后再沿同一关节展开。
  for (const [part, near, far, air] of [
    ['hand', 'beast8_reach', 'beast8_paw', 'beast8_pad'],
    ['heel', 'beast8_ankle', 'beast8_brace', 'strike8_kick'],
  ]) {
    for (const side of ['', 'Far']) {
      const key = name(part + side), flat = side ? far : near;
      for (const piece of Object.values(pieces(part + side))) assert.equal(piece.color, side ? 'ccccccff' : undefined);
      const layers = rig.slots.filter(slot => slot.bone === key);
      assert.deepEqual(layers.map(s => s.attachment), [key, key + 'Air']);
      assert.deepEqual(layers.map(s => rig.skins[0].attachments[s.name][s.attachment].path), [flat, air]);
      assert.equal(layers[1].color, 'ffffff00');
      const ground = anim.slots[key].color, jump = anim.slots[key + 'Air'].color;
      assert.deepEqual(jump.map(k => k.color), ['ffffff00', 'ffffff00', 'ffffffff', 'ffffffff', 'ffffff00']);
      assert.deepEqual(ground.map(k => k.time), jump.map(k => k.time));
      assert.ok(jump.every((k, i) => k.color !== ground[i].color));
      assert.ok(jump[2].time < anim.events[0].time && jump[3].time > anim.events[0].time);
    }
    // 两侧腾空时复用同宽的伸爪，避免转入侧面后小腿突然变细。
    assert.ok(Math.abs(pieces(part + 'Air')[name(part + 'Air')].width -
      pieces(part + 'FarAir')[name(part + 'FarAir')].width) <= 1);
  }
  // 检查导入时的支撑方向。前腿一前一后，后膝位于跗关节前方，四足之间留出腹线。
  const bone = part => rig.bones.find(b => b.name === name(part));
  assert.ok(bone('hand').x > 0 && bone('handFar').x < 0);
  assert.ok(bone('leg').x < 0 && bone('arm').x > 0);
  for (const side of ['', 'Far']) {
    assert.ok(bone('heel' + side).x < 0 && bone('calf' + side).y < 0);
    for (const key of ['leg', 'calf', 'heel', 'arm', 'hand']) {
      const angles = anim.bones[name(key + side)].rotate;
      assert.ok(angles[0].angle === 0 && angles.at(-1).angle === 0);
      assert.ok(Math.max(...angles.map(k => Math.abs(k.angle))) > 5);
    }
  }
  if (big) {
    const tails = rig.slots.filter(slot => slot.name.startsWith('pose_tail'));
    const alpha = tails.map(slot => anim.slots[slot.name]?.color);
    assert.equal(tails.length, 9);
    assert.equal(alpha.filter(keys => !keys || keys[0].color === 'ffffffff').length, 3);
    for (const keys of alpha.filter(Boolean)) {
      assert.equal(keys.findLast(k => k.time <= 1.31).color, 'ffffffff');
      assert.equal(keys.at(-1).color, 'ffffff00');
    }
  }
  assert.deepEqual(anim.events, [{ time: big ? 1.31 : .60, name: 'hit' }]);
  assert.equal(Math.max(...Object.values(anim.bones).flatMap(b => Object.values(b).map(k => k.at(-1).time))), big ? 2 : 1.28);
  const chains = { hand: 'arm', handFar: 'armFar', calf: 'leg', calfFar: 'legFar', heel: 'calf', heelFar: 'calfFar',
    head: 'neck', bell: 'neck', palm: 'hand', chime: 'bell' };
  if (big) Object.assign(chains, { eye: 'guardian', fang: 'guardian' });
  for (let i = 0; i < (big ? 9 : 3); i++) chains['tip' + i] = 'tail' + (i || '');
  for (const [child, parent] of Object.entries(chains)) assert.equal(parents.get(name(child)), name(parent));
}

/** @returns {void} 运行在浏览器中。转火以新行预演，命中后不把新补位的敌人当成原来的目标。 */
function checkTargets() {
  const a = { enemy: true, lane: 1, hp: 10 }, b = { ...a, lane: 0 }, extra = { ...b };
  const actors = [a, b, { ...a, hp: 0 }, { ...b, enemy: false }].map(u => ({ u }));
  const cast = { target: a };
  const check = (...wanted) => {
    const seen = castFoes(cast, actors);
    if (wanted.length !== seen.length || seen.some(({ u }, i) => u !== wanted[i])) throw Error('流火目标不符');
  };
  check(a);
  cast.target = b;
  check(b);
  cast.super = true;
  check(a, b);
  cast.targets = [a, b];
  b.hp = 0;
  actors.push({ u: extra });
  check(a, b);
  cast.targets = [];
  check();
}

/**
 * @param {boolean} reduced 减动模式同样要有完整行范围和单点反馈
 * @returns {void} 独立采样战场特效层，检查火浪覆盖、掌尖位置与受击边界
 */
function checkSweep(reduced) {
  const c = Object.assign(document.createElement('canvas'), { width: 400, height: 320 })
    .getContext('2d', { willReadFrequently: true });
  const lit = (x, y, w, h) => c.getImageData(x, y, w, h).data.some((v, i) => i % 4 === 3 && v > 24);
  const targets = [214, 279, 354].map(x => ({ x, y: 260, size: .76, u: { lane: 1 } }));
  const hit = skillTiming(8).hit;
  const frame = { big: false, hit, t: hit, age: 0, rowY: 260, h: 320, size: 1, preview: true, reduced };
  const draw = foes => {
    c.clearRect(0, 0, 400, 320);
    inariSweep.behind(c, { ...frame, foes });
    if (!lit(262, 200, 57, 22)) throw Error('狐火命中缺少身后卷焰');
    const rear = c.canvas.toDataURL();
    c.clearRect(0, 0, 400, 320);
    inariShow.row(c, { ...frame, foes });
    if (lit(185, 0, 215, 208)) throw Error('前景火焰侵入敌人面部');
    for (const x of [194, 278, 372])
      if (!lit(x, 246, 8, 17)) throw Error('狐火未覆盖整行 ' + x);
    return rear + c.canvas.toDataURL();
  };
  if (draw(targets) !== draw(targets.slice(1, 2))) throw Error('火浪不应随敌人数或站位改变');
  c.clearRect(0, 0, 400, 320);
  // 将所有挂点放在施法者一侧，单独检查前景，防止再次引入飞向敌阵的抛物线。
  for (const t of [.26, .34, hit, hit + .05])
    inariShow.over(c, { ...frame, foes: targets, t, age: t - hit }, () => ({ x: 100, y: 130 }));
  if (lit(185, 0, 215, 320)) throw Error('狐火普通技出现对敌弹道');
  c.clearRect(0, 0, 400, 320);
  const contact = age => inariShow.contact(c, 279, 218, .76, age, false, reduced);
  contact(-.01);
  contact(.25);
  if (lit(0, 0, 400, 320)) throw Error('受击火花提前出现或未按时消失');
  contact(0);
  if (!lit(275, 214, 8, 8) || lit(0, 244, 400, 76)) throw Error('受击火花应贴在胸口，不能重播地面火浪');
}

/**
 * @param {boolean} reduced 减动时仍显示范围，提前收净并省去飞散火星
 * @returns {void} 只采样两招的前后景，排除受击、狐灵和夜景对残影检测的干扰
 */
function checkDissipation(reduced) {
  const c = Object.assign(document.createElement('canvas'), { width: 400, height: 320 })
    .getContext('2d', { willReadFrequently: true });
  /** @param {number} x 横坐标 @param {number} y 纵坐标 @param {number} w 宽 @param {number} h 高
   * @returns {{area:number,solid:number}} 同时统计可见和实心像素，识别整片变淡的残影
   */
  function coverage(x = 0, y = 0, w = 400, h = 320) {
    const pixels = c.getImageData(x, y, w, h).data;
    let area = 0, solid = 0;
    for (let i = 3; i < pixels.length; i += 4) {
      if (pixels[i] > 24) area++;
      if (pixels[i] > 170) solid++;
    }
    return { area, solid };
  }

  for (const big of [false, true]) {
    const name = big ? '九尾流火' : '狐火';
    /** @param {number} age 命中后秒数 @returns {{area:number,solid:number}} 当前特效的覆盖与亮芯面积 */
    const sample = age => {
      c.clearRect(0, 0, 400, 320);
      const frame = { age, rowY: 260, h: 320, preview: true, reduced };
      if (big) {
        inariBlaze(c, frame, false);
        // 地纹只在后景，先查阵心再叠加可能经过阵心的前景余烬。
        if (age >= .18 && coverage(248, 242, 72, 42).area) throw Error('阵心仍有地纹');
        inariBlaze(c, frame, true);
      } else {
        inariSweep.behind(c, frame);
        inariSweep.row(c, frame);
        if (age >= .30 && coverage(150, 251, 250, 24).area) throw Error('脚边残留火浪');
      }
      return coverage();
    };

    const full = sample(0).area;
    if (!reduced) {
      if (!big && sample(.1).area < full * .65) throw Error('狐火定势时亮芯消失过早');
      const tips = sample(big ? .18 : .19);
      if (!tips.area || tips.area >= full / 2 || tips.solid < tips.area / 3)
        throw Error(name + '焰尾应收细并保留亮芯');
    }
    const late = big ? .31 : .30;
    const ash = sample(late);
    if (ash.area > full * .05 || (reduced ? ash.area : !ash.solid))
      throw Error(name + '收尾应只剩余烬，减动模式应已熄灭');
    const rewind = c.canvas.toDataURL();
    if (sample(big ? .51 : .53).area) throw Error(name + '收尾后仍有残影');
    sample(late);
    if (c.canvas.toDataURL() !== rewind) throw Error(name + '回拨后余烬位置不一致');
  }
}

/**
 * @param {boolean} reduced 减动时省去高抛和旋转，保留敌方三路的范围
 * @returns {void} 对比空场和不同编队的实际合成，校验范围特效不依赖目标坐标
 */
function checkBlaze(reduced) {
  const c = Object.assign(document.createElement('canvas'), { width: 400, height: 320 })
    .getContext('2d', { willReadFrequently: true });
  const hit = awakeningTiming(8).hit;
  const foes = [236, 265, 301].map((y, lane) => ({ x: 215 + 68 * lane, y, size: .76, u: { lane } }));
  const pin = () => ({ x: 80, y: 62 });
  const sample = (age, targets) => {
    const frame = { h: 320, t: hit + age, hit, age, x: 124, y: 206, size: .94,
      big: true, preview: true, inspect: true, foes: targets, reduced };
    c.clearRect(0, 0, 400, 320);
    inariShow.back(c, frame);
    inariShow.over(c, frame, pin);
    return c.canvas.toDataURL();
  };
  for (const age of [-.12, 0, .08]) {
    if (sample(age, []) !== sample(age, foes)) throw Error('觉醒出现逐人连线或重复铺设范围');
  }
  sample(0, foes);
  for (const { y } of foes) {
    const visible = c.getImageData(268, y - 2, 28, 4).data.some((v, i) => i % 4 === 3 && v > 90);
    if (!visible) throw Error('焰阵未覆盖目标行 ' + y);
  }
  // 入场不提前显示狐灵或额外六尾，不借用腾跃段的伤害事件。
  for (const big of [false, true]) {
    const shot = t => inariShow.arrive({ t, x: 124, size: 1, big, reduced });
    if (shot(-inariShow.lead).dx >= -200 || shot(0).dx !== 0 || shot(0).sample !== (big ? 2 : 1.28))
      throw Error('入场与原起手衔接失败');
    if (big && !shot(-.2).hidden.has('pose_guardian')) throw Error('入场提前召出狐灵');
  }
}

/**
 * @param {object} browser 本地浏览器
 * @param {number} width CSS 像素宽度
 * @param {number} height CSS 像素高度
 * @param {boolean} reduce 灰度、减少动态效果
 * @returns {Promise<void>} 离线进入动作册，检查定位、逐帧、骨骼开关及拆件复原
 */
async function checkPreview(browser, width, height, reduce) {
  const page = await browser.newPage({ viewport: { width, height }, offline: true,
    reducedMotion: reduce ? 'reduce' : 'no-preference' });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(pathToFileURL(path.join(__dirname, 'Moonrise.html')).href + '#inari');
  await page.waitForSelector('#plates canvas');
  if (reduce) await page.addStyleTag({ content: 'html{filter:grayscale(1)}' });
  await page.click('#hit');
  assert.equal(await page.textContent('h2'), '稻荷狐');
  assert.equal(await page.getAttribute('#board', 'href'), 'design/moonrise/inari.png');
  assert.equal(await page.locator('#plates canvas').count(), 2);
  assert.match(await page.textContent('#info'), /0\.6.+1\.31/);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.evaluate(checkTargets);
  // file 协议下先确认动作册按原路径加载成功，再用同一文件的内嵌副本做像素级对照。
  const texture = new URL('assets/inari-foxfire.webp', page.url());
  assert.equal(await page.evaluate(() => inariFire.image.currentSrc), texture.href);
  await page.evaluate(async src => {
    inariFire.image.src = src;
    await inariFire.image.decode();
  }, 'data:image/webp;base64,' + fs.readFileSync(texture).toString('base64'));
  await page.evaluate(checkSweep, reduce);
  await page.evaluate(checkBlaze, reduce);
  await page.evaluate(checkDissipation, reduce);
  // 操作下方的部件按钮会引起页面滚动，统一回到页首，消除亚像素合成位置差异。
  const still = async () => {
    await page.evaluate(() => scrollTo(0, 0));
    return page.locator('#plates').screenshot();
  };
  const hit = await still();
  await page.click('#forward');
  assert.equal(await page.textContent('#time'), '1.327 秒');
  await page.click('#back');
  assert.ok(hit.equals(await still()), '返回命中帧时应还原两套姿势与火道');
  await page.click('#parts summary');
  assert.ok(await page.isVisible('#paws'));
  // 对照模式中同一条腿只占一个开关，同时列出踏地和腾空两种爪形。
  for (const [part, paths] of [
    ['hand', 'beast8_reach.png / beast8_pad.png'], ['handFar', 'beast8_paw.png / beast8_pad.png'],
    ['heel', 'beast8_ankle.png / strike8_kick.png'], ['heelFar', 'beast8_brace.png / strike8_kick.png'],
    ['calf', 'beast8_shin.png'], ['calfFar', 'beast8_shin.png'],
  ]) {
    const button = page.locator('[data-slot="' + part + '"]');
    assert.equal(await button.count(), 1);
    assert.equal(await button.getAttribute('title'), paths);
  }
  await page.click('#skeleton');
  assert.equal(await page.getAttribute('#skeleton', 'aria-pressed'), 'true');
  const bones = await still();
  assert.ok(!bones.equals(hit));
  // 两个按钮都在手机视口下方，直接触发点击，以免逐次自动滚动改变栅格化位置。
  await page.dispatchEvent('[data-slot="pose_guardian"]', 'click');
  assert.ok(!bones.equals(await still()), '狐灵插槽应可独立关闭');
  await page.dispatchEvent('#restore', 'click');
  assert.ok(bones.equals(await still()));
  await page.click('[data-key="7"]');
  assert.ok(await page.isHidden('#paws'));
  assert.ok(await page.isVisible('#skeleton'));
  assert.ok(await page.isVisible('#elements'));
  assert.match(await page.getAttribute('#source', 'href'), /7-contract\.png$/);
  await page.click('[data-key="0"]');
  assert.ok(await page.isHidden('#elements'));
  assert.ok(await page.isHidden('#skeleton'));
  assert.deepEqual(errors, []);
  await page.close();
}

/** @returns {Promise<void>} 两种尺寸共用同一套真实贴图和独立骨架。 */
async function main() {
  checkRig(false);
  checkRig(true);
  const browser = await chromium.launch({ channel: 'chrome', args: ['--disable-accelerated-2d-canvas'] });
  try {
    await checkPreview(browser, 390, 844, false);
    await checkPreview(browser, 360, 640, true);
    console.log('稻荷狐双骨架、画外入场、整行狐火与余烬消散、全场焰阵分层消散与单点受击、转火与增援、离线逐帧和拆件状态通过');
  } finally {
    await browser.close();
  }
}
main();
