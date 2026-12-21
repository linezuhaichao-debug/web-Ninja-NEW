'use strict';
// 前摇和落点由战场决定，四肢、鼓槌、狐尾、葫芦和双镰直接采样导出的同一套骨架。
const spiritAtlas = new Image();
spiritAtlas.src = 'assets/beasts.png';
const beasts = new Map([7, 8, 9, 10, 11].map((id) => [id, createPuppet(id, spiritAtlas)]));

/**
 * 横幅落下后，通灵兽在自己的场景中蓄势，出手时拉回三路。只采样觉醒时钟，
 * 战斗层传入的敌我站位、控制时间和伤害名单保持不变。
 * @param {CanvasRenderingContext2D} ctx 宽 400 的战场画布。
 * @param {object} awake 本次觉醒及横幅结束后经过的实秒。
 * @param {object[]} actors 按脚底深度排列的战场姿势。
 * @param {object} view 画布高度、减动设置、角色与数字画笔，以及本次命中和治疗记录。
 * @returns {boolean} 蓄势镜头是否仍独占画面。敌人或受疗队友显现时恢复界面。
 */
function drawSpiritAwakening(ctx, awake, actors, view) {
  const { cast, elapsed: t } = awake;
  const { height: h, reduced, fighter, label, sceneHits, healing } = view;
  const { hit, duration } = awakeningTiming(cast.id);
  const age = t - hit;
  const veil = easePhase(t, 0, .26) * (1 - easePhase(t, duration - .36, duration));
  const charge = 1 - easePhase(age, -.52, -.12);
  const focus = reduced ? 0 : easePhase(t, 0, .36) * charge;
  const scene = spiritStage(ctx, beasts.get(cast.id), {
    id: cast.id, big: true, t, h, reduced, focus,
    foes: castFoes(cast, actors), allies: actors.filter(p => !p.u.enemy && p.u.hp),
  });
  scene.back();
  for (const p of actors) {
    // 蓄势让出中央，敌人在命中前重新显现。蛙仙施放药雨时同步显出受疗队友。
    const recipient = p.u.enemy || cast.id === 10;
    const opacity = 1 - veil * (recipient ? charge : 1);
    const hurt = !p.armored && sceneHits.has(p.u) && !reduced && age >= 0 && age < .28;
    const pose = hurt ? { clip: 'hurt', t: age,
      blend: { clip: p.clip, t: p.t, weight: easePhase(age, .16, .28) } } : null;
    fighter({ ...p, ...pose, opacity: p.opacity * opacity }, true);
  }
  scene.front();
  for (const p of actors) {
    const impact = sceneHits.get(p.u);
    const amount = impact?.amount ?? healing.get(p.u);
    if (!amount) continue;
    // 用首次看见命中的帧作笔锋起点，避免低帧率跳过起笔。数字在伤害结算当帧出现。
    if (impact) spiritShows[cast.id].contact(ctx, p.x, p.y - 55 * p.size, p.size, t - impact.elapsed, true, reduced);
    ctx.save();
    ctx.globalAlpha = 1 - easePhase(age, .4, .65);
    const x = Math.max(32, Math.min(368, p.x));
    const y = p.y - 98 * p.size - (reduced ? 0 : 36 * age);
    label((impact ? '' : '+') + amount, x, y, impact ? 23 : 19, impact ? pigment.gold : pigment.jade);
    ctx.restore();
  }
  return charge === 1;
}
