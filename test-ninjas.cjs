'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(
  require.resolve('playwright-core', { paths: [__dirname, path.join(__dirname, '.test')] }),
);
const local = file => pathToFileURL(path.join(__dirname, file)).href;
const read = file => fs.readFileSync(path.join(__dirname, file), 'utf8');

/**
 * @param {object} page 隔离存档的浏览器页面
 * @returns {Promise<void>} 模拟启动时战斗图集持续失败，核对继续进入、布阵、重试和实际进场
 */
async function checkRetry(page) {
  const atlases = /\/assets\/(duel|beasts)\.png$/;
  await page.route(atlases, route => route.abort());
  await page.goto(local('index.html'));
  await page.getByRole('button', { name: '继续进入' }).click({ timeout: 5000 });
  await page.unroute(atlases);
  const click = action => page.locator('[data-do="' + action + '"]').last().click({ timeout: 5000 });
  await click('nav:4');
  await click('stage:0');
  await click('start');
  assert.equal(await page.evaluate(() => modal), 'formation');
  await page.evaluate(() => Promise.all([battleAtlas.decode(), spiritAtlas.decode()]));
  await click('start');
  assert.equal(await page.locator('.duel canvas').count(), 1);
}

/**
 * 在游戏入口检查已绑定的战场播放器。普攻和技能使用战场相位，其余轨道直接传秒数。
 * @param {object} data 当前忍者的立绘、常态与觉醒导出文件
 * @returns {number} 实际比对的动作数
 */
function compare({ id, portrait, normal, awake }) {
  const name = names[id];
  const round = (_, v) => typeof v === 'number' ? +v.toFixed(7) : v;
  if (JSON.stringify(portraitRig(id), round) !== portrait) throw Error(name + '立绘未同步');
  const play = puppets.get(id);
  let count = 0;
  for (const [form, source] of [['skill', normal], ['awaken', awake]]) {
    if (JSON.stringify(combatRig(id, form)) !== source) throw Error(name + '骨架未同步 ' + form);
    const data = JSON.parse(source);
    const sample = bindPuppet(data, battleAtlas, true, id);
    for (const [clip, track] of Object.entries(data.animations)) {
      const end = Object.values(Object.values(track.bones)[0])[0].at(-1).time;
      const hit = track.events?.find(event => event.name === 'hit')?.time;
      for (const time of [end * .2, hit ?? end * .5, end * .85]) {
        let phase = time;
        if (clip === 'attack') phase = time / end;
        if (clip === 'skill') phase = time <= hit ? .93 * time / hit : .93 + 1.07 * (time - hit) / (end - hit);
        const actual = play(null, clip, phase);
        const expected = sample(null, clip, time);
        if (JSON.stringify(actual, round) !== JSON.stringify(expected, round))
          throw Error([name, clip, time, '战场与导出姿势不一致'].join(' '));
      }
      count++;
    }
  }
  return count;
}

/** @returns {Promise<string>} 从实战播放器取四个常态姿势，末列通过战场绘制器截取各自的觉醒镜头。 */
async function preview() {
  await Promise.all([document.fonts.ready, ...[clanRealms, sakuraDance, lotusMoon, lotusEdge.image,
    lotusInk.image, emberRain.image].map(img => img.decode())]);
  const sheet = Object.assign(document.createElement('canvas'), { width: 1352, height: 1392 });
  const c = sheet.getContext('2d');
  c.fillStyle = pigment.ink;
  c.fillRect(0, 0, sheet.width, sheet.height);
  c.font = 'bold 23px "Microsoft YaHei"';
  c.textAlign = 'center';
  c.fillStyle = pigment.gold;
  ['待机', '疾跑', '普攻', '技能', '觉醒实战'].forEach((title, i) => c.fillText(title, 230 + i * 249, 37));
  const field = document.createElement('canvas');
  field.style.cssText = 'position:fixed;width:400px;height:400px;left:-500px;top:0';
  document.body.append(field);
  for (let id = 0; id < 6; id++) {
    const y = 54 + 222 * id;
    c.fillStyle = pigment.paper;
    c.fillText(names[id], 53, y + 113);
    const phases = [['idle', .22], ['run', .13], ['attack', .29 / .66], ['skill', .93]];
    phases.forEach(([clip, t], i) => {
      c.save();
      c.translate(107 + 249 * i, y);
      c.fillStyle = pigment.mist;
      c.fillRect(0, 0, 244, 217);
      c.fillStyle = pigment.slate;
      c.fillRect(0, 193, 244, 1);
      c.translate([124, 147, 102, 115][i], 193);
      c.scale(1.24, 1.24);
      puppets.get(id)(c, clip, t);
      c.restore();
    });
    const state = initial();
    state.roster[id] = newHero();
    state.team = [id, ...state.team.filter(n => n !== id)].slice(0, 3);
    const f = startFight(state, 0, () => .75);
    const painter = battlePainter(field, f);
    // 各人镜头的出招点不同。取完整火弧、扇舞、起锤、化蝶前、引雷和立镜。
    const elapsed = [.71, 1.06, .83, .70, .79, .92][id];
    f.awake = { cast: { id, u: f.units[0], slot: 0, super: true }, elapsed, landed: false };
    painter.draw(0);
    painter.stop();
    c.drawImage(field, 1116, y, 217, 217);
  }
  field.remove();
  return sheet.toDataURL().split(',')[1];
}

/** @returns {Promise<void>} 校验源站与独立离线包内的六人骨架和战斗图集。 */
async function check() {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    for (const [file, width, height] of [['index.html', 390, 844], ['NinjaWars.html', 360, 640]]) {
      const page = await browser.newPage({ viewport: { width, height }, offline: true, deviceScaleFactor: 2 });
      const errors = [];
      page.on('pageerror', err => errors.push(err.message));
      if (file === 'index.html') await checkRetry(page);
      else await page.goto(local(file));
      const atlas = file === 'index.html' ? local('assets/duel.png') :
        'data:image/png;base64,' + fs.readFileSync(path.join(__dirname, 'assets/duel.png'), 'base64');
      assert.ok(await page.evaluate(async src => {
        await battleAtlas.decode();
        return battleAtlas.src === src && typeof actors03 === 'undefined';
      }, atlas), file + ' 战斗图集或角色入口错误');
      for (let id = 0; id < 6; id++) {
        const clips = await page.evaluate(compare, {
          id, portrait: read('spine/' + id + '.json'), normal: read('spine/combat-' + id + '.json'),
          awake: read('spine/awaken-' + id + '.json'),
        });
        assert.equal(clips, 10);
      }
      // 独立版内嵌了同一张图集，允许从 file:// 页面读回画布像素。
      if (file === 'NinjaWars.html' && process.argv.includes('--preview')) {
        const png = await page.evaluate(preview);
        fs.writeFileSync(path.join(__dirname, 'output/Moonrise-Ninjas.png'), Buffer.from(png, 'base64'));
      }
      assert.deepEqual(errors, []);
      console.log(file, '六名忍者的立绘、战斗图集与 60 个动作通过');
      await page.close();
    }
  } finally {
    await browser.close();
  }
}
check().catch(error => { console.error(error); process.exitCode = 1; });
