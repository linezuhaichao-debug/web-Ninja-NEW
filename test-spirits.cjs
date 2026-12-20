// Exercise both reel outcomes through the game's own clock, UI and canvas painter.
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(
  require.resolve('playwright-core', { paths: [__dirname, path.join(__dirname, '.test')] }),
);

async function check(browser, width, height, reduced) {
  const page = await browser.newPage({
    viewport: { width, height },
    offline: true,
    reducedMotion: reduced ? 'reduce' : 'no-preference',
  });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(pathToFileURL(path.resolve(__dirname, process.argv[2] || 'NinjaWars.html')).href);
  await page.evaluate(async (reduced) => {
    const texture = inariFire.image;
    const scenery = contractRealms.image;
    await Promise.all([document.fonts.ready, battleAtlas.decode(), spiritAtlas.decode(), texture.decode(),
      contractArt.image.decode(), scenery.decode(), inariShow.gate.decode()]);
    if (scenery.naturalWidth !== 3072 || scenery.naturalHeight !== 1152 ||
        (location.pathname.endsWith('NinjaWars.html') && !scenery.src.startsWith('data:image/webp')))
      throw Error('四兽觉醒场景尺寸或离线引用不符');
    if (contractArt.image.naturalWidth !== 1152 || contractArt.image.naturalHeight !== 1152 ||
        (location.pathname.endsWith('NinjaWars.html') && !contractArt.image.src.startsWith('data:image/webp')))
      throw Error('四兽元素图集尺寸或离线引用不符');
    if (texture.naturalWidth !== 1254 || texture.naturalHeight !== 1254 ||
        (location.pathname.endsWith('NinjaWars.html') && !texture.src.startsWith('data:image/webp')))
      throw Error('狐火图集尺寸或离线引用不符');
    if (reduced) document.documentElement.style.filter = 'grayscale(1)';
    window.requestAnimationFrame = (callback) => {
      window.stepUI = callback;
      return 1;
    };
    const draw = CanvasRenderingContext2D.prototype.drawImage;
    const keys = new Set(),
      poses = new Set();
    const regions = new Set();
    const views = new Set();
    let current;
    const pieces = new Map(
      Object.entries(spiritRegions).map(([key, p]) => [[p.x, p.y, p.w, p.h].join(','), key]),
    );
    CanvasRenderingContext2D.prototype.drawImage = function (img, ...args) {
      if (img === texture) regions.add(args.slice(0, 2).join(','));
      // 检查实际绘制，防止加载了四兽原画却继续从忍者图集取景。
      if (img === clanRealms) throw Error(current + ' 意外使用忍者背景');
      if (img === inariShow.gate) views.add('gate');
      if (img === scenery) {
        const [x, y, w, h] = args;
        const column = Math.floor(x / 768);
        if (x < 768 * column + 1 || x + w > 768 * (column + 1) - 1 || y < 1 || y + h > 1151)
          throw Error(current + ' 取景越过原画边界');
        views.add(column);
      }
      if (img === spiritAtlas) {
        const [sx, sy, w, h] = args;
        const key = pieces.get([sx, sy, w, h].join(','));
        if (!key?.startsWith('beast' + current + '_') && !key?.startsWith('strike' + current + '_'))
          throw Error('Wrong rig region ' + key);
        keys.add(key);
        if (key.endsWith('_head')) {
          const m = this.getTransform();
          poses.add([m.a, m.b, m.c, m.d].map((x) => x.toFixed(4)).join(','));
        }
      }
      return draw.call(this, img, ...args);
    };
    // 记录同一战斗时钟下的真实入场和逐人受击。暂停重画不能制造新的命中。
    const arrivals = [], impacts = [];
    for (const show of Object.values(spiritShows)) {
      const { arrive, contact } = show;
      show.arrive = frame => {
        const pose = arrive(frame);
        arrivals.push(frame.x + frame.size * pose.dx);
        return pose;
      };
      show.contact = (c, x, y, size, age, big, reduced) => {
        if (age === 0) impacts.push([x, y]);
        contact(c, x, y, size, age, big, reduced);
      };
    }
    window.testCast = (id, big) => {
      arrivals.length = impacts.length = 0;
      keys.clear();
      regions.clear();
      views.clear();
      poses.clear();
      current = id;
      s = initial();
      s.sound = false;
      s.pet = id;
      s.pets[id] = { rank: 1, shards: 0 };
      const f = startFight(s, 0, () => 0.75);
      f.chances = 1;
      f.units.forEach((u) => (u.hp -= 50));
      modal = 'fight';
      raidAction = battleUI(f, () => {});
      // file:// 网页版贴图不能读回像素，直接检查实战画布从入场到命中的整屏填色。
      const canvas = document.querySelector('.duel canvas');
      const ctx = canvas.getContext('2d');
      const fill = ctx.fillRect.bind(ctx);
      let veil = false;
      ctx.fillRect = (x, y, w, h) => {
        // 逻辑宽度固定为 400，画布取整后底边可能相差一个像素。
        if (ctx.globalAlpha > 0 && x <= 0 && y <= 0 && x + w >= 400 && y + h >= 400 * canvas.height / canvas.width - 1)
          veil = true;
        fill(x, y, w, h);
      };
      let time = 1;
      stepUI(time);
      const run = (n) => {
        for (let j = 0; j < n; j++) stepUI((time += 1000 / 60));
      };
      run(60);
      const roll = big ? [0.9, 0.9, 0.9] : [0.9, 0.3, 0.5];
      f.rng = () => roll.shift() ?? 0.75;
      raidAction('battleSpin');
      run(big ? 160 : 111);
      const casting = big ? f.awake?.cast : f.pending;
      if (casting?.id !== id || f.casts || !keys.size) throw Error('Wrong cast before contact ' + id);
      // 蓄势特写隐藏上下界面，敌阵重新显现时暂停按钮须已可用。
      const visible = selector => document.querySelector(selector).checkVisibility({ checkVisibilityCSS: true });
      if (visible('.raidPause') === big || visible('.orders') === big) throw Error(id + ' 召唤界面时机不符');
      if (big) run(12);
      if (!visible('.raidPause') || !visible('.orders')) throw Error(id + ' 敌阵显现时未恢复操作');
      if (!big) {
        // 从本格的收势时刻反推起手，校验伤害、Spine 事件和下一格的排期。
        const { hit, duration } = skillTiming(id);
        const clip = spiritRig(id).animations.skill;
        if (duration !== 1.28 || hit !== .60 || clip.events[0].time !== hit ||
            clip.bones.body.translate.at(-1).time !== duration ||
            Math.abs(f.spin.next - casting.impactAt - (duration - hit)) > 1e-6)
          throw Error(id + ' 骨骼和战斗时间不一致');
      }
      const cue = document.querySelector('.castCue');
      const alert = document.querySelector('.forecast');
      if (
        cue.hidden ||
        cue.firstElementChild.textContent !== (big ? finisher(id) : slotSkill(id)) ||
        !cue.lastElementChild.textContent ||
        cue.getBoundingClientRect().right > alert.getBoundingClientRect().left + 1
      )
        throw Error('Unreadable cue ' + cue.textContent);
      const held = f.time, active = f.activeTime, poseCount = poses.size;
      const inScene = () => document.querySelector('.raid').classList.contains('casting');
      if (inScene() !== big) throw Error(id + ' 觉醒镜头状态不符');
      raidAction('pause');
      // 普通技与觉醒中途查看当前通灵兽，切换图标后仍应回到同一只兽，保持两个时钟暂停。
      const elapsed = f.awake?.elapsed;
      const skills = document.querySelectorAll('#teamView .memberRow:last-child .abilityInfo button');
      skills[Number(big)].click();
      const sheet = document.querySelector('[data-modal="ability"]');
      if (sheet.querySelector('.abilityEffect p').textContent !== abilityEffect(id, big) ||
          sheet.querySelector('[aria-pressed="true"] strong').textContent !== (big ? finisher(id) : slotSkill(id)))
        throw Error(id + ' 暂停时招式说明错误');
      run(18);
      sheet.querySelector('[aria-pressed="false"]').click();
      sheet.querySelector('.sealClose').click();
      run(18);
      if (modal !== 'fight' || document.activeElement !== skills[Number(!big)] ||
          f.time !== held || f.activeTime !== active || f.awake?.elapsed !== elapsed || poses.size !== poseCount || f.casts)
        throw Error(id + ' 查看招式后未保持暂停状态');
      raidAction('resume');
      run(1);
      // 普通技有各自的蓄力时长，暂停回来先走到距本次命中约两帧处。
      run(big ? 23 : Math.floor((casting.impactAt - f.activeTime) * 60) - 2);
      if (f.casts) throw Error('Early impact');
      run(7);
      if (f.casts !== 1 || f.awakenings !== Number(big)) throw Error('Missing impact');
      if (big && (f.time !== held || f.activeTime !== active || !inScene()))
        throw Error(id + ' 觉醒命中前战场时间推进');
      const backdrop = { 7: 0, 8: 'gate', 9: 1, 10: 2, 11: 3 };
      if (veil !== big) throw Error(names[id] + (big ? '觉醒缺少暗幕' : '普通技能蒙黑了战场'));
      if (big ? views.size !== 1 || !views.has(backdrop[id]) : views.size !== 0)
        throw Error(id + ' 普通技或觉醒背景不符 ' + Array.from(views));
      if (arrivals.length < 15 || arrivals[0] > -70 || arrivals.at(-1) < 120 ||
          arrivals.some((x, i) => i && x < arrivals[i - 1] - .01))
        throw Error(id + ' 未从场外跃至召唤印');
      const healsOnly = id === 10 && !big;
      if (impacts.length !== casting.targets.length || (healsOnly ? impacts.length !== 0 : !impacts.length))
        throw Error(id + ' 受击次数与本次结算人数不符');
      if (id === 9 && f.enemies.filter((e) => e.frozenUntil > f.time).length !== (big ? 2 : 1))
        throw Error('雪狛冰封范围不符');
      if (id === 10 && !f.units.some((u) => u.hp === u.max)) throw Error('Missing healing');
      run(big ? 42 : 20);
      if (inScene() || f.time <= held || f.activeTime <= active) throw Error(id + ' 收势后未恢复战斗');
      if (f.casts !== 1) throw Error('Duplicate impact');
      raidAction('pause');
      raidAction('retreat');
      const rig = spiritRig(id, big ? 'awaken' : 'skill');
      // 两种姿势可共用同一张身体原件。按本招的可见插槽比对纹理集合。
      const expected = new Set(
        rig.slots
          .filter((slot) => !!slot.attachment)
          .map((slot) => rig.skins[0].attachments[slot.name][slot.name].path),
      );
      if (id === 8) {
        // 两招使用同一套绘制素材，各自都要显示地印、卷焰、弧光和斜向受击。
        if (regions.size !== 4) throw Error((big ? '九尾流火' : '普通狐火') + '图集分层缺失');
      } else if (regions.size) throw Error('狐火混入其他通灵兽招式');
      for (const key of expected) if (!keys.has(key)) throw Error('Missing visible attachment ' + key);
      for (const key of keys) if (!expected.has(key)) throw Error('Wrong visible attachment ' + key);
      return poses.size;
    };
  }, reduced);
  for (const id of [7, 8, 9, 10, 11]) {
    for (const big of [false, true]) {
      const frames = await page.evaluate(([id, big]) => testCast(id, big), [id, big]);
      assert.ok(frames > (big ? 28 : 10), 'Missing animated head poses on ' + id + ' ' + frames);
    }
  }
  assert.deepEqual(errors, []);
  console.log(
    width +
      ' × ' +
      height +
      (reduced ? ' grayscale, reduced motion' : ' full motion') +
      ' passed 5 spirits, both casts, unique scenery, cues, pause, single impact and atlas keys',
  );
  await page.close();
}
(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    await check(browser, 390, 844, false);
    await check(browser, 360, 640, true);
    await check(browser, 360, 640, false);
  } finally {
    await browser.close();
  }
})();
