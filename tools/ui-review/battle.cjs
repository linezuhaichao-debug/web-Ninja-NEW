'use strict';

/**
 * 只在截图页暂接帧回调。战斗依然由游戏推进，停在入场、第二格施法或觉醒横幅。
 * @param {string} id 10-match 的 08、09 或 10 组画面编号。
 * @returns {Promise<void>} 截图前恢复浏览器原始帧回调，不向游戏或存档注入测试入口。
 */
module.exports = async function visitBattle(id) {
  await battleAtlas.decode();
  s = initial();
  s.sound = false;
  modal = '';
  navigate(4);
  $('#app').classList.remove('moon');
  modal = 'fight';
  const f = startFight(s, 0, () => .75);
  const wave = id === '08C' ? 2 : id === '10C' ? FORBIDDEN_WAVE : /^09|08R/.test(id) ? FINAL_WAVE : 1;
  if (wave > 1) {
    f.enemies = [];
    f.incoming = [];
    f.wave = wave - 1;
    sendReinforcements(f);
  }
  f.chances = id === '08C' || id === '08R' ? 2 : 1;
  f.chakra = 64;
  f.scrolls = ['fire', 'guard', 'fortune', 'sun'].slice(0, wave - 1);
  f.misses = 2;
  let step, ms = 1;
  const raf = window.requestAnimationFrame;
  window.requestAnimationFrame = callback => { step = callback; return 0; };
  try {
    raidAction = battleUI(f, () => {});
    step(ms);
    const tick = () => step(ms += 1000 / 60);
    for (let n = 0; n < 33; n++) tick();
    if (id === '08C' || id === '08R') {
      // 初始队伍的 0、1、2 号位分别为岩藏、赤影和雪樱。
      const rolls = id === '08R' ? [.5, .5, .5] : [.7, .3, .5];
      f.rng = () => rolls.shift() ?? .75;
      raidAction('battleSpin');
      const ready = () => id === '08R' ? f.banner?.elapsed > BANNER_DURATION * .68 : f.spin?.slot === 1;
      for (let n = 0; n < 350 && !ready(); n++) tick();
      if (!ready()) throw Error(id + ' 未进入指定技能帧');
      if (id === '08C') {
        f.combo = 8;
        f.lastHit = f.time;
        f.enemies[0].action = {
          target: f.units[1], basic: 'close', start: f.time - .26, hit: f.time + .08, end: f.time + .39,
        };
        tick();
      }
    } else if (id === '09L' || id === '09C') {
      raidAction('pause');
      if (id === '09C') raidAction('inspect', 0, 'rules');
    } else if (id === '09R' || id === '10R') {
      raidAction('scrolls');
    } else if (id === '10L' || id === '10C') {
      f.cleared = wave;
      f.enemies = [];
      f.incoming = [];
      f.phase = 'fall';
      f.fadeUntil = f.extraTime;
      // 直接指定本次抽取，选卷、暂停和详情仍走实际的游戏代码。
      f.options = [];
      const keys = id === '10C' ? ['sun', 'moon', 'star'] : ['fire', 'bolt', 'guard'];
      const pool = Object.keys(scrollBook).filter(k => !f.scrolls.includes(k) &&
        (scrollBook[k][0] === '禁') === (wave === FORBIDDEN_WAVE));
      f.rng = () => {
        const i = pool.indexOf(keys.shift());
        const sample = (i + .5) / pool.length;
        pool.splice(i, 1);
        return sample;
      };
      tick();
    }
  } finally {
    window.requestAnimationFrame = raf;
  }
};
