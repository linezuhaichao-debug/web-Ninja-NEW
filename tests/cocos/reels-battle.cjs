'use strict';
const assert = require('node:assert/strict');
const { open } = require('../../tools/cocos/skin/source.cjs');
const { player } = require('./player.cjs');

/**
 * @param spec 同步种子、速度。@returns 原版真实刷新出来的 DOM、音效和战斗时间。
 * 保留原版的战斗时钟和出招，不自行推算某张卡应该在哪一帧翻面。
 */
async function original({ rolls, speed }) {
  await battleAtlas.decode();
  s = initial();
  navigate(4);
  modal = 'fight';
  $('#app').classList.remove('moon');
  const f = startFight(s, 0, () => 0.75);
  f.chances = 2;
  let step, ms = 1;
  const native = window.requestAnimationFrame;
  window.requestAnimationFrame = callback => { step = callback; return 0; };
  try {
    const action = battleUI(f, () => {});
    const tick = () => step(ms += 1000 / 60);
    step(ms);
    for (let i = 0; i < 33; i++) tick();
    const sounds = [], frames = [];
    sound = id => { if (id !== 1) sounds.push(id); };
    f.rng = () => rolls.shift() ?? 0.75;
    if (speed === 2) action('speed');
    action('battleSpin');
    const windows = [...document.querySelectorAll('.slotWindow')];
    const capture = () => {
      const cells = windows.map(el => {
        const tape = el.querySelector('.reelTape'), skill = el.querySelector('.skillFace');
        const offset = -(parseFloat(tape.style.transform.split('(')[1]) || 0) / 100;
        const top = Math.floor(offset);
        const img = (skill.hidden ? tape.children[top] : skill).querySelector('img');
        const angle = parseFloat(el.style.transform.split('rotateX(')[1]) || 0;
        const lit = el.classList.contains('litReel'), spent = el.classList.contains('spent');
        return { key: img.src.split('/').at(-1).replace('.webp',''), dy: offset - top, lit, spent,
          cursor: lit && !spent && !skill.hidden, scale: Math.abs(Math.cos(angle * Math.PI / 180)) };
      });
      const button = [$('.spinKey strong').textContent, $('.spinKey span b').textContent];
      frames.push({ cells, button, time: f.activeTime, sounds: sounds.splice(0) });
    };
    capture();
    for (let n = 0; n < 420 && f.spin; n++) {
      if (n === 8) action('pause');
      if (n === 14) action('resume');
      tick(); capture();
    }
    if (f.spin) throw Error('HTML 转盘未在预期时段完成施放');
    return frames;
  } finally { window.requestAnimationFrame = native; }
}

/** @param spec 同一串随机数。@returns 逐帧获得正式 Cocos 对局的精灵名、几何、顺序提示和声效。 */
function mobile({ rolls, speed }) {
  const view = window.app.encounter, raid = view.raid, f = raid.fight;
  const keys = new Map([...window.app.art.frames].map(([key, frame]) => [frame, key]));
  const slots = view.hud.slots;
  const sounds = [], frames = [];
  f.chances = 2;
  for (let i = 0; i < 33; i++) view.tick(1/60);
  f.rng = () => rolls.shift() ?? 0.75;
  raid.speed = speed;
  for (const slot of slots) slot.sound = n => sounds.push(n);
  if (!raid.spin()) throw Error('战斗转盘未起转');
  const capture = () => {
    const cells = slots.map(slot => {
      const {tile, sprite} = slot.tape[0];
      return { key: keys.get(sprite.spriteFrame),
        dy: tile.position.y / tile.parent.getComponent(window.ccGame.UITransform).height,
        scale: slot.plane.scale.y, lit: slot.lit.active, spent: slot.spent.active, cursor: slot.cursor.active };
    });
    const button = [view.hud.ready.node.active ? '转动' : view.hud.command.string, view.hud.charges.string];
    frames.push({ cells, button, time: f.activeTime, sounds: sounds.splice(0) });
  };
  view.hud.render();
  capture();
  for (let n = 0; n < 420 && f.spin; n++) {
    if (n === 8) raid.pause(true);
    if (n === 14) raid.pause(false);
    view.tick(1/60); capture();
  }
  return frames;
}

/** @param browser Chrome。@param width 视口。@param fast 是否减少动态效果。@returns 无，校验首帧到所有招式施放结束。 */
module.exports = async function battle(browser, width, fast) {
  const {page: web, load} = await open(browser, width);
  const ui = await player(browser, width, width === 390 ? 844 : 640);
  const motion = {reducedMotion: fast ? 'reduce' : 'no-preference'};
  await Promise.all([web.emulateMedia(motion), ui.page.emulateMedia(motion)]);
  await Promise.all([load('01'), ui.start()]);
  await ui.page.evaluate(() => {
    const app = window.app = window.ccGame.find('Canvas').components.find(c => c.play?.session).play;
    app.hidden = true;
    app.session.random = () => 0.75;
    app.page.fight(0);
  });
  await ui.wait('Battle/Deck/Spin');
  const triple = (width === 390) === fast;
  const spec = {rolls: triple ? [0.5, 0.01, 0.5] : [0.01, 0.7, 0.5], speed: width === 390 ? 1 : 2};
  const [a, e] = await Promise.all([ui.page.evaluate(mobile, spec), web.evaluate(original, spec)]);
  assert.equal(a.length, e.length, '转盘施放总帧数');
  e.forEach(({cells, button, time, sounds}, frame) => {
    assert.deepEqual(a[frame].button, button, '战斗转盘状态与次数 ' + frame);
    assert(Math.abs(time - a[frame].time) < 1e-6, '战斗时钟 ' + frame);
    assert.deepEqual(a[frame].sounds, sounds, '战斗转盘反馈 ' + frame);
    cells.forEach((cell, i) => {
      const item = a[frame].cells[i], text = '战斗转盘 ' + frame + ' 帧第 ' + i + ' 列 ';
      for (const key of ['key','lit','spent','cursor']) assert.equal(item[key], cell[key], text + key);
      assert(Math.abs(cell.dy - item.dy) < 0.0001, text + '位移');
      assert(Math.abs(cell.scale - item.scale) < 0.0011, text + '翻面');
    });
  });
  console.log('战斗', width, motion.reducedMotion, spec.speed + '×', triple ? '三连' : '逐格施法', a.length, '帧');
  await Promise.all([ui.close(), web.close()]);
};
