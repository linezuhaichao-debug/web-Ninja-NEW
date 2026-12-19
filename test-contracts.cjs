'use strict';
const path = require('node:path');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');
const { chromium } = require(require.resolve('playwright-core', { paths: [__dirname, path.join(__dirname, '.test')] }));

/**
 * 在实际战斗图集上拆出指定物件和挡在前面的所有附件。使用实心像素计算可见面积，
 * 防止把藏在头后或衣物下的物件算作可见，也防止带粒子的战场掩盖骨架本身没有变化。
 * @param {string} source 本地动画图集的内联地址，允许离线逐像素检查
 * @returns {Promise<object[]>} 不含场景或外部特效的两招面积比与主要部件可见率
 */
async function compare(source) {
  const atlas = Object.assign(new Image(), { src: source });
  await atlas.decode();
  const canvas = Object.assign(document.createElement('canvas'), { width: 900, height: 520 });
  const c = canvas.getContext('2d', { willReadFrequently: true });
  const data = [];
  const items = [
    [7, ['hand','handFar','stick','stickFar'], ['hand','handFar','stick','stickFar','echo']],
    [10, ['hand','handFar'], ['flask','grip','palm','lotus']],
    [9, [], ['avatar', 'claw', 'clawFar', 'crystal']],
    [11, ['blade', 'bladeFar'], ['avatar', 'blade', 'bladeFar']],
  ];
  /**
   * @param {Function} draw 实战播放器 @param {object} rig 太鼓狸骨架 @param {string} clip 本次招式
   * @returns {void} 从画面上检查肩口、肘轴附近的实色覆盖，并验证下击阶段的大臂方向和肘角。
   */
  function checkSleeve(draw, rig, clip) {
    const big = clip === 'awaken', key = n => big ? 'pose_' + n : n;
    const hidden = new Set(rig.slots.map(s => s.name).filter(n => n !== key('arm')));
    const layer = Object.assign(document.createElement('canvas'), { width: 48, height: 48 });
    const pen = layer.getContext('2d', { willReadFrequently: true });
    const lift = big ? 1.018 : .48, hit = rig.animations[clip].events[0].time;
    const duration = rig.animations[clip].bones[key('body')].rotate.at(-1).time;
    const start = draw(null, clip, lift);
    let angle = start[key('arm')].r;
    const bend = start[key('fore')].r - angle;
    for (let i = 0; i <= Math.ceil(duration * 120); i++) {
      const t = Math.min(i / 120, duration), w = draw(null, clip, t);
      const b = w[key('body')], arm = w[key('arm')], e = w[key('fore')];
      if (t >= lift && t <= hit) {
        if (arm.r < angle - .001 || Math.abs(e.r - arm.r - bend) > .001)
          throw Error(clip + ' 挥槌方向或肘角错误 ' + t);
        angle = arm.r;
      }
      // 直接从衣服和前臂推算应覆盖的位置，避免袖骨整体漂移时自测仍然通过。
      const x = b.x + (5 * b.s - 19 * b.c) * b.size, y = b.y - (19 * b.s + 5 * b.c) * b.size;
      for (const [u, v, r] of [[x, y, 20], [e.x, e.y, 9]]) {
        pen.resetTransform();
        pen.clearRect(0, 0, 48, 48);
        pen.setTransform(4, 0, 0, 4, 24 - 4*u, 24 - 4*v);
        draw(pen, clip, t, null, hidden);
        const pixels = pen.getImageData(0, 0, 48, 48).data;
        for (let j = 0; j < 48 * 48; j++)
          if (pixels[4*j+3] < 128 && (j%48 - 23.5)**2 + (Math.floor(j/48) - 23.5)**2 < r*r)
            throw Error(clip + (r === 20 ? ' 肩口' : ' 肘部') + ' 露底 ' + t);
      }
    }
  }
  /**
   * 逐帧检查蓄势与回弹。画布的 y 轴向下，袖口的转点在肘，握持点在掌根。
   * @param {number} id 契约兽编号 @param {Function} draw 实战骨架采样器
   * @param {object} rig 当前招式的骨架 @param {string} clip 技能或觉醒
   * @returns {void} 手臂反折、槌头挡眼、帽沿偏离或托壶掌穿进壶腹时指出具体时间
   */
  function checkPose(id, draw, rig, clip) {
    const big = clip === 'awaken', prefix = big ? 'pose_' : '';
    const duration = rig.animations[clip].bones[prefix + 'body'].rotate.at(-1).time;
    if (id === 10 && big) {
      const seal = rig.skins[0].attachments.pose_palm.pose_palm;
      const order = rig.slots.map(slot => slot.name);
      // 手印的指圈朝向玉瓢。壶腹必须盖在手指上，红穗从掌后垂下。
      if (seal.scaleX !== 1) throw Error('胸前手印方向反了');
      if (order.indexOf('pose_tassel') < 0 || order.indexOf('pose_tassel') >= order.indexOf('pose_grip') ||
          order.indexOf('pose_grip') >= order.indexOf('pose_flask')) throw Error('托掌、红穗与玉瓢的遮挡顺序错误');
    }
    if (id === 7) {
      checkSleeve(draw, rig, clip);
      // 以原画中穿过拳头的金杆量握点。近手在右半边握杆，远手在左半边，禁止再次镜像。
      for (const side of ['', 'Far']) {
        const key = prefix + 'hand' + side, region = rig.skins[0].attachments[key][key];
        const axis = region.x + (side ? -.12 : .12) * region.width;
        if (region.path !== 'strike7_knuckles' + side || region.scaleX !== 1 || Math.abs(axis) > .25)
          throw Error(clip + ' 握拳方向或握柄位置错误 ' + key);
      }
    }
    for (let frame = 0; frame <= Math.ceil(duration * 60); frame++) {
      const t = Math.min(duration, frame / 60), world = draw(null, clip, t);
      const at = key => world[prefix + key];
      const fail = msg => { throw Error([id, clip, t.toFixed(3), msg].join(' ')); };
      const head = at('head');
      if (id === 7) {
        // 眼心在头部轴的右上方，按两张脸各自的局部高度取点。
        const height = big ? 15 : 13;
        const x = head.x + 15 * head.c + height * head.s;
        const y = head.y + 15 * head.s - height * head.c;
        for (const side of ['', 'Far']) {
          const ball = at(side ? 'other' : 'mallet'), hand = at('hand' + side), stick = at('stick' + side);
          if (Math.hypot(stick.x - hand.x, stick.y - hand.y) > .25 || hand.c * stick.c + hand.s * stick.s < .999)
            fail('槌柄脱离拳心或在手里反转' + side);
          if (Math.hypot(ball.x - x, ball.y - y) < (big ? 12 : 8)) fail('槌头遮眼' + side);
          if (big ? t < .89 || t > 1.045 : t < .40 || t > .49) continue;
          const shoulder = at('arm' + side), elbow = at('fore' + side);
          if ((elbow.x - shoulder.x) * (side ? 1 : -1) < 6 || elbow.y - hand.y < 10)
            fail('抬槌时肘部方向错误' + side);
        }
      } else {
        const hat = at('hat'), height = big ? 33 : 31;
        if (Math.abs(hat.r) > Math.PI / 18 ||
            Math.hypot(hat.x - head.x + head.c - height * head.s, hat.y - head.y + head.s + height * head.c) > 1)
          fail('笠沿偏离额头');
        for (const side of ['', 'Far']) {
          const hand = at(big ? (side ? 'grip' : 'palm') : 'hand' + side);
          if (at('foot' + side).y - Math.max(at('fore' + side).y, hand.y) < 6)
            fail('手臂与蹼足重叠' + side);
        }
        if (big) {
          // 莲台有大幅升降，以躯干、头部为参照，不能只检查落地的一帧。
          const chest = at('body'), seal = at('palm'), tip = at('sign');
          if (Math.abs(seal.x - chest.x) > 10 || Math.abs(seal.y - chest.y) > 9 ||
              seal.x - at('fore').x < 10 || tip.y > chest.y - 8 || tip.y < head.y + 2)
            fail('施印手离开胸前或指尖遮脸');
          if (at('tassel').c < .8) fail('红穗随壶翻转');
          const palm = at('grip'), flask = at('flask');
          if (palm.y - flask.y < 12 || flask.x - palm.x < 6 || flask.x - palm.x > 17)
            fail('掌根未托住玉瓢下沿');
        }
      }
    }
  }
  for (const [id, normal, awake] of items) {
    const draw = createPuppet(id, atlas, true);
    const sizes = [], visible = {};
    for (const [i, clip] of ['skill', 'awaken'].entries()) {
      const rig = spiritRig(id, clip);
      const keys = rig.slots.map(s => s.name);
      const hit = rig.animations[clip].events[0].time;
      /** @param {number} t 动作秒数 @param {string[]} hidden 隐去的附件 @returns {Uint8ClampedArray} 两倍采样 */
      function raster(t, hidden) {
        c.clearRect(0, 0, canvas.width, canvas.height);
        c.save();
        c.translate(279, 461);
        c.scale(2, 2);
        draw(c, clip, t, null, new Set(hidden));
        c.restore();
        return c.getImageData(0, 0, canvas.width, canvas.height).data;
      }
      /** @param {Uint8ClampedArray} pixels 原件 @param {Uint8ClampedArray} [front] 前景 @returns {number} 露出的像素数 */
      function area(pixels, front) {
        let count = 0;
        for (let j = 3; j < pixels.length; j += 4) if (pixels[j] >= 128 && (!front || front[j] < 128)) count++;
        return count;
      }
      // 首帧必须整只在画外，不能让刀尖或瓶口先闪出来。巨爪和祭鼓由显形段再展开。
      const show = spiritShows[id];
      const entry = show.arrive({ t: -show.lead, x: 122, size: 1, big: !!i, hidden: new Set() });
      const first = raster(entry.sample, entry.hidden);
      for (let j = 3; j < first.length; j += 4) {
        if (first[j] >= 128 && 122 + entry.dx + (((j >> 2) % canvas.width) - 279) / 2 >= 0)
          throw Error(id + ' ' + clip + ' 入场首帧露出附件');
      }
      if (id === 7 || id === 10) checkPose(id, draw, rig, clip);
      const world = draw(null, clip, hit);
      const at = key => world[i ? 'pose_' + key : key];
      if (id === 7) {
        const skin = at('skin');
        for (const name of i ? ['mallet','other'] : ['mallet']) {
          const dx = at(name).x - skin.x, dy = skin.y - at(name).y;
          const target = (i ? 12 : 9) * (name === 'mallet' ? -1 : 1);
          if (Math.abs(dx - target) > 1 || Math.abs(dy - (i ? 8 : 5)) > 1)
            throw Error(clip + ' 槌头未接触鼓面 ' + name);
        }
      }
      if (id === 10) {
        const a = at(i ? 'spout' : 'sign'), b = at(i ? 'base' : 'signFar');
        if (i ? a.x - b.x < 34 || a.y - b.y < 15 : Math.hypot(a.x - b.x, a.y - b.y) > 3)
          throw Error(clip + ' 瓶口未倾下或双指未合印');
      }
      sizes.push(area(raster(hit, [])));
      for (const part of (i ? awake : normal)) {
        const key = i ? 'pose_' + part : part;
        if (!keys.includes(key)) throw Error(id + ' 缺少附件 ' + key);
        /** @param {number} dt 距命中秒数 @param {string[]} ignore 暂时移开的前景 @returns {number} 实色可见百分比 */
        function visibility(dt, ignore = []) {
          const piece = raster(hit + dt, keys.filter(s => s !== key));
          const cover = raster(hit + dt, [...keys.slice(0, keys.indexOf(key) + 1), ...ignore]);
          return Math.round(100 * area(piece, cover) / Math.max(1, area(piece)));
        }
        const scores = [-.05, 0, .05].map(dt => visibility(dt));
        // 双槌交错时前槌回弹会扫过后拳。仅允许槌球短暂遮挡，移开前槌须完整露拳，
        // 同时核对原画面在 100 ms 和 125 ms 的可见程度，防止穿模或长时间盖住。
        const crossed = id === 7 && key === 'pose_handFar' && scores[2] < 55;
        const clear = crossed ? scores[2] >= 30 && visibility(.05, ['pose_stick']) >= 98 &&
          visibility(.10) >= 65 && visibility(.125) >= 95 : scores[2] >= 55;
        if (scores[0] < 55 || scores[1] < 65 || !clear) throw Error([id, key, '遮挡', ...scores].join(' '));
        visible[key] = scores[1];
      }
    }
    const ratio = +(sizes[1] / sizes[0]).toFixed(2);
    if (!(ratio > 1.5)) throw Error(id + ' 觉醒轮廓退化 ' + ratio);
    data.push({ id, ratio, ...visible });
  }
  return data;
}

/** @returns {Promise<void>} 离线加载动作册或游戏包，失败时保留异常和兽编号 */
async function main() {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const page = await browser.newPage({ offline: true, reducedMotion: 'reduce' });
    await page.goto(pathToFileURL(path.resolve(__dirname, process.argv[2] || 'Moonrise.html')).href);
    const sheet = fs.readFileSync(path.join(__dirname, 'assets/beasts.png'), 'base64');
    for (const row of await page.evaluate(compare, 'data:image/png;base64,' + sheet)) console.log(JSON.stringify(row));
  } finally {
    await browser.close();
  }
}
main();
