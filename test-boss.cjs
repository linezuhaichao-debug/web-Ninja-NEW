'use strict';
// 运行 node bundle.cjs 后执行。直接记录战场画笔收到的动作和脚底坐标，不向存档写入测试数据。
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(require.resolve('playwright-core', { paths: [__dirname, path.join(__dirname, '.test')] }));

/** @returns {Promise<void>} 在游戏页面中逐帧核对首领命中、打断、恢复和各类觉醒。 */
async function checkBoss() {
  await Promise.all([document.fonts.ready, battleAtlas.decode(), spiritAtlas.decode(), clanRealms.decode()]);
  s.sound = false;
  Math.random = () => 0.85; // 固定震屏方向，便于发现霸体期间每次命中引起的抖动。
  document.querySelector('#app').classList.remove('moon');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let frame, pose;
  window.requestAnimationFrame = (callback) => { frame = callback; return 1; };
  for (const id of [6, nightBoss, 12]) {
    const paint = puppets.get(id);
    puppets.set(id, (ctx, clip, t, ...args) => {
      if (ctx) {
        const { e, f, b } = ctx.getTransform();
        pose = { clip, x: e, y: f, tilt: b, flinch: args[0]?.clip === 'hurt' && args[0].weight > 0 };
      }
      return paint(ctx, clip, t, ...args);
    });
  }
  /** @param {number} index 关卡下标 @returns {object} 已进场、无暴击的首领战。 */
  function encounter(index) {
    const f = startFight(initial(), index, () => 0.95);
    f.wave = FINAL_WAVE - 1;
    f.enemies = [];
    f.incoming = [];
    sendReinforcements(f);
    f.time = 1;
    f.extraTime = 2;
    return { f, boss: f.enemies[0], hero: f.units[0] };
  }
  for (const index of [0, 1]) {
    const { f, boss, hero } = encounter(index);
    if (index) f.scrolls.push('crush');
    const bonus = index ? 90 : 50;
    const name = names[boss.id];
    modal = 'fight';
    raidAction = battleUI(f, () => {});
    /** @returns {object} 在当前战斗时刻重绘，检查血量详情和状态文字能同时显示。 */
    function sample() {
      pose = null;
      frame(0);
      const title = document.querySelector('.waveTarget');
      const limit = document.querySelector('.waveInfo small').getBoundingClientRect().left;
      if (!pose || title.getBoundingClientRect().right >= limit)
        throw Error(name + ' 未绘制或血条标题重叠');
      return { ...pose, title: title.textContent, alert: document.querySelector('.forecast').textContent };
    }
    const idle = sample();
    hero.action = { target: boss, basic: 'close', start: 0, hit: 1, end: 1.37 };
    impact(f, hero, hero.action);
    hero.action = null;
    f.time += 0.09;
    const hit = sample();
    if (!boss.poise || !f.total || !f.combo || hit.clip !== 'idle' || hit.x !== idle.x || hit.y !== idle.y ||
        !hit.title.includes('霸体')) throw Error(name + ' 霸体普攻反馈错误');
    const windup = { target: hero, all: true, start: 1, hit: 2.18, end: 2.55 };
    boss.action = windup;
    hurt(f, hero, boss, 100, 'ult', 28);
    f.time += 0.09;
    const skill = sample();
    if (boss.action !== windup || skill.clip !== 'skill' || skill.x !== idle.x || skill.alert !== '全体重击')
      throw Error(name + ' 蓄力被普通命中干扰');
    boss.poise = boss.breakMax - 1;
    const hp = boss.hp;
    hurt(f, hero, boss, 100, 'shadow', 5);
    const broken = sample();
    if (boss.action || hp - boss.hp !== 100 || broken.clip !== 'break' || !broken.title.includes('破防') ||
        !broken.title.includes('增伤 ' + bonus + '%') || broken.alert) throw Error(name + ' 破防当帧错误');
    const meter = document.querySelector('.foeHp');
    meter.focus();
    if (getComputedStyle(document.querySelector('.waveBadge')).visibility !== 'visible')
      throw Error(name + ' 查看血量时波次消失');
    const detail = document.querySelector('.waveInfo small').getBoundingClientRect();
    if (detail.right > innerWidth || detail.left <= document.querySelector('.waveTarget').getBoundingClientRect().right)
      throw Error(name + ' 查看血量时状态与数值重叠');
    meter.blur();
    const end = boss.broken;
    f.time += 0.9;
    hurt(f, hero, boss, 100, 'link', 5);
    f.time += 0.08;
    const follow = sample();
    if (follow.clip !== 'break' || !!follow.flinch === reduced || end !== boss.broken)
      throw Error(name + ' 破防追击未按减动设置反馈或重置了起身时间');
    f.time = end - 0.05;
    hurt(f, hero, boss, 100, 'ult', 28);
    if (hp - boss.hp !== 300 + 2 * bonus || !sample().title.includes('0.1秒')) throw Error(name + ' 破防增伤或倒计时错误');
    f.time = end;
    const recovered = sample();
    if (recovered.clip !== 'idle' || !recovered.title.includes('霸体') || recovered.title.includes('增伤'))
      throw Error(name + ' 恢复后受击或增伤未复位');
    hurt(f, hero, boss, 100, 'burn', 1);
    f.time += 0.09;
    if (sample().clip !== 'idle' || !boss.poise) throw Error(name + ' 恢复后灼烧未重新削韧');
    // 复现多种效果与攻击同时存在的局面，确认右侧始终只展示一个有效威胁。
    f.enraged = true;
    f.guard = f.buff = boss.weakUntil = f.time + 3;
    boss.action = { target: hero, basic: 'close', start: f.time, hit: f.time + .78, end: f.time + 1.15 };
    if (sample().alert || document.querySelector('.rage').hidden) throw Error(name + ' 普攻或增益误报');
    boss.action = { ...boss.action, all: true };
    f.time += .39;
    const bar = document.querySelector('.forecast b');
    if (sample().alert !== '全体重击' || Math.abs(Number(bar.style.getPropertyValue('--charge')) - .5) > 1e-6)
      throw Error(name + ' 重击蓄力提示错误');
    freezeEnemies(f, 3);
    if (sample().alert || getComputedStyle(bar).visibility !== 'hidden') throw Error(name + ' 冰封未撤下预警');
    if (!/全队减伤[\s\S]*全队攻击[\s\S]*狂暴[\s\S]*冰封[\s\S]*蝶毒/.test(battleRules(f)))
      throw Error(name + ' 暂停说明漏掉生效中的临时状态');
    hurt(f, hero, boss, boss.max, 'ult');
    if (sample().clip !== 'down' || !document.querySelector('.rage').hidden) throw Error(name + ' 倒地后状态未清除');
  }

  // 面具兵仍在第一次命中时后仰。
  {
    const f = startFight(initial(), 0, () => 0.95);
    const painter = battlePainter(document.createElement('canvas'), f);
    f.enemies.length = 1;
    hurt(f, f.units[0], f.enemies[0], 10, 'ult');
    f.time += 0.08;
    pose = null;
    painter.draw(0.08);
    if (pose?.clip !== 'hurt') throw Error('普通敌人错误地获得了霸体');
    painter.stop();
  }
  for (const id of [0, 1, 2, 3, 4, 5, 7, 8, 9, 10, 11]) {
    const { f, boss, hero } = encounter(id % 2);
    const painter = battlePainter(document.createElement('canvas'), f);
    const cast = { id, u: hero, slot: id < 6 ? hero.slot : 3, super: true, target: boss };
    f.awake = { cast, elapsed: 0, landed: false };
    const { hit, duration } = awakeningTiming(id);
    /** @param {number} dt 觉醒经过的实秒 @returns {object} 该时刻实际绘出的首领姿势。 */
    function tick(dt) {
      pose = null;
      stepFight(f, dt);
      painter.draw(dt);
      if (!pose) throw Error('觉醒未绘制首领 ' + id);
      return pose;
    }
    const before = tick(hit - 0.01);
    if (tick(0.09).clip !== 'idle') throw Error('觉醒命中时播放了霸体受击 ' + id);
    const after = tick(0.19);
    if (after.clip !== 'idle' || !f.total || boss.poise !== 92 || boss.pushedUntil || boss.slam)
      throw Error('觉醒越过霸体 ' + id);
    // 选在镜头震动结束、角色自身仍应处于受击时的帧，检查红莲、樱风和落锤的独立位移。
    if (id <= 2 && (after.tilt || Math.abs(before.y - after.y) > 0.01 || Math.abs(before.x - after.x) > 0.01))
      throw Error('觉醒移动了霸体首领 ' + id);
    if (tick(duration - hit - 0.27).clip !== 'idle') throw Error('收招后补播受击 ' + id);
    if (id === 9 && boss.frozenUntil <= f.time) throw Error('霸体阻挡了雪狛冰封');
    boss.poise = boss.breakMax - 92;
    castImpact(f, cast);
    if (boss.broken <= f.time || !(boss.pushedUntil > f.time)) throw Error('觉醒破防没有击退 ' + id);
    painter.stop();
  }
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
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(pathToFileURL(path.join(__dirname, file)).href);
      await page.evaluate(checkBoss);
      assert.deepEqual(errors, []);
      await page.close();
      console.log(file, reducedMotion, '赤鬼、夜叉的霸体、打断、增伤、恢复、倒地和 11 种觉醒通过');
    }
  } finally {
    await browser.close();
  }
})();
