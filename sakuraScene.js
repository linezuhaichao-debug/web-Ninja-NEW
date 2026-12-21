'use strict';
// 节点是实秒和骨架秒。两次发力都穿过中间帧，展扇时让手腕稍缓，花风回旋时不断拍。
const sakuraKeys = [
  [0, 0],
  [0.32, 0.16],
  [0.53, 0.28],
  [0.69, 0.42],
  [0.83, 0.5],
  [0.93, 0.62],
  [1.005, 0.715],
  [1.11, 0.85],
  [1.29, 0.995],
  [1.56, 1.12],
  [1.67, 1.21],
  [1.743, 1.265],
  [1.807, 1.31],
  [1.96, 1.38],
  [2.28, 1.435],
  [2.5, 1.49],
  [2.73, 1.63],
  [3.09, 1.827],
  [3.4, 2],
];

/**
 * @param {object} stage 画布、实秒与战场 @param {number} time 当前采样秒
 * @returns {object} 踏水、离地、回到原战场与落地的取景原点。实际飞行高度来自髋骨和双膝。
 */
function sakuraPose({ h, floor, quiet, allies, arena }, time) {
  const rise = easePhase(time, 0.87, 1.38);
  const bridge = easePhase(time, 1.806, 1.999);
  const land = easePhase(time, 2.26, 2.74);
  // 动作册没有顶部技能条。矮屏实战要为腾空最高点的发髻和扇沿多留一行。
  const near = Math.min(2.79, h / (arena ? 206 : 174));
  const pool = Math.min(h * 0.892, h * 0.61 + 143);
  const foot = pool + rise * (arena ? 18 : 9);
  const home = allies.find((p) => p.caster);
  const pose = poseClock(time, sakuraKeys);
  if (quiet) {
    // 减动模式下保留完整动作，两个固定景别在暗处交接，消除回场时的大幅推拉。
    const landed = bridge > 0.5;
    return {
      x: landed ? (home?.x ?? 88) : 213,
      y: landed ? (home?.floor ?? floor) : pool,
      scale: landed ? (home?.size ?? 1.18) : Math.min(2.28, near - (arena ? 0.18 : 0.07)),
      bridge,
      pool,
      pose,
    };
  }
  const arc = easePhase(time, 0.94, 1.26) - easePhase(time, 1.57, 1.9);
  const scale = near + 0.25 * (1 - rise) - (arena ? 0.23 : 0.1) * arc;
  const z = scale + (1.19 - scale) * bridge;
  // 背扇比原地持扇宽约一臂。展扇前先给左侧留位，送花前回到正中。
  const spread = easePhase(time, 0.86, 1.18) - easePhase(time, 1.53, 1.825);
  const x = 174 - 4 * rise + 71 * spread - 95 * bridge;
  const y = foot + 8 * arc + (floor - 34 * (1 - land) - foot) * bridge;
  const settle = home ? easePhase(time, 2.31, 2.815) : 0;
  return {
    x: x + ((home?.x ?? x) - x) * settle,
    y: y + ((home?.floor ?? y) - y) * settle,
    scale: z + ((home?.size ?? z) - z) * settle,
    pool,
    bridge,
    pose,
  };
}

/**
 * @param {object} stage 画笔与时钟 @param {number} pool 潭面高度 @param {number} contact 触水的扇梢横坐标
 * @returns {void} 扇梢点出水纹，飞溅沿不同抛物线落下。
 */
function sakuraPool({ c, elapsed: t, stroke }, pool, contact) {
  for (let i = 0; i < 4; i++) {
    const u = clamp01((t - 0.68 - i * 0.075) / 0.85);
    const w = 22 + 185 * (1 - (1 - u) ** 2);
    for (const d of [-1, 1]) {
      const mid = pool + i * 3 - 6;
      stroke(
        [
          [contact - w, mid],
          [contact, mid + d * w * 0.22],
          [contact + w, mid],
        ],
        0,
        1,
        i === 3 ? 6 : 2,
        i % 2 ? pigment.jade : pigment.paper,
        Math.sin(Math.PI * u),
      );
    }
  }
  for (let i = 0; i < 27; i++) {
    const u = clamp01((t - 0.84 - (i % 7) * 0.022) / 0.7);
    const dx = Math.cos(i * 8) * (55 + i * 5);
    const x = contact + dx * u,
      y = pool - 4 * u * (1 - u) * (17 + (i % 6) * 13);
    c.save();
    c.globalAlpha = Math.sin(Math.PI * u);
    c.fillStyle = i % 3 ? pigment.paper : pigment.sky;
    c.beginPath();
    c.ellipse(x, y, 1.6, 3.6, Math.atan2(dx, 195 * (1 - 2 * u)), 0, Math.PI * 2);
    c.fill();
    c.restore();
  }
}

/**
 * @param {object} stage 画笔与战场 @param {object} frame 取景数据 @param {number[]} tip 扇尖
 * @param {boolean} front 是否叠在裙摆前 @returns {void} 两道绢风穿插，后侧托起雪樱，前侧从足尖绕到展开的扇沿。
 */
function sakuraLift(stage, frame, tip, front) {
  const { c, quiet, elapsed: t } = stage;
  const { x, y, scale: z } = frame;
  const q = (a, b) => easePhase(t, a, b);
  const show = q(0.72, 1.05) - q(1.61, 1.88);
  if (show <= 0) return;
  const rise = quiet ? 1 : q(0.79, 1.25);
  const spin = quiet ? 0 : q(0.86, 1.76);
  const u = x - (6 + 9 * rise) * z,
    v = y - (27 + rise * 46) * z;
  const r = (27 + rise * 34) * z;
  const sweep = quiet ? 0 : 1.5 * (1 - rise) - 0.67 * spin;
  if (!front) {
    sakuraInk(c, 'silk', u + 0.04 * r, v, 2.11 * r, sweep + 0.35, show, -1);
    sakuraInk(c, 'veil', u + 0.37 * r, v, 2.11 * r, sweep - 0.31, show);
  } else if (!quiet) {
    // 扇尖离水后牵起的风带向下绕过裙摆，内侧始终留出手腕和两只鞋的轮廓。
    const [px, py] = tip;
    const curve = [
      [px, py],
      [px - 0.3 * r, v + 1.1 * r],
      [u + 0.73 * r, v + 1.04 * r],
    ];
    const turn = q(0.77, 1.16);
    const leave = q(1.4, 1.81);
    stage.stroke(curve, leave, turn, 6, pigment.jade, show * 0.9);
    stage.stroke(
      curve.map(([a, b], i) => [a + i * 3, b + i * 6]),
      leave,
      turn,
      2,
      pigment.gold,
      show * 0.88,
    );
    sakuraInk(c, 'silk', u + r * 0.34, v + r * 0.414, 1.48 * r, 1.69 - spin * 0.95, show * 0.88);
    sakuraGleam(stage, px, py, 28, -0.36 + t, show * (1 - q(1.26, 1.58)));
  }
  const count = quiet ? 9 : 32;
  for (let i = 0; i < count; i++) {
    const a = (2 * Math.PI * i) / count + (quiet ? 0 : (t - 0.7) * 2.3 + 1.62 * spin);
    const depth = Math.sin(a);
    if (front !== depth > 0) continue;
    const spread = 0.94 + Math.sin(13 * i) * 0.16;
    const x0 = u + Math.cos(a) * r * spread;
    const y0 = v + depth * r * (front ? 0.94 : 0.74) + Math.cos(17 * i) * r * 0.28;
    const size = (0.74 + depth * 0.19) * z;
    if (i % 7 === 0) sakuraInk(c, 'flower', x0, y0, 10 * size, a, show);
    else sakuraPetal(c, x0, y0, (2 + (i % 3)) * size, a + 0.94, i + 3 * a, show);
  }
}

/** @param {number} t 实秒 @returns {number} 扇面展开比例，初始保留小扇形，触水后完全展开。 */
function sakuraOpening(t) {
  return 0.23 + 0.77 * easePhase(t, 0.86, 1.064) - 0.72 * easePhase(t, 2.67, 2.98);
}

/**
 * @param {object} stage 取景、战场目标和骨架播放器
 * @returns {void} 踏水展扇，花风从身侧送往敌阵，双股合拢后转而回护全队。
 */
function sakuraScene(stage) {
  const { elapsed: t, hero, set, age, quiet, effect, hidden } = stage;
  const frame = sakuraPose(stage, t);
  const { pose, x, y, scale, pool, bridge } = frame;
  // 花潭留在战场后方，完整花开时逐渐透回桥上的日光。
  const after = easePhase(age, 0.18, 0.82);
  set(0.56 - 0.24 * after, 1 - bridge);

  // 取真实骨架上扇沿的中点。采样过去的姿势时不绘制，也不依赖上一帧的缓存。
  const [, , , , height, , center] = boards[1].strike.edge;
  const rim = joint => joint('edge', 0, -(center + height / 2));
  const tipAt = time => {
    const f = sakuraPose(stage, time);
    return rim(hero(f.pose, f.x, f.y, f.scale, { alpha: 0, localScale: true }));
  };
  const fanFx = effect && !quiet && !hidden('edge');
  if (effect && t < 1.9) {
    if (fanFx && t > 0.68 && t < 1.78) sakuraPool(stage, pool, tipAt(0.73)[0]);
    sakuraLift(stage, frame, null, false);
  }
  if (fanFx && t > 1.54 && t < 1.98) sakuraSweep(stage, tipAt);
  if (bridge > 0) sakuraField(stage, bridge);
  if (age >= 0) sakuraTeam(stage);
  const open = sakuraOpening(t);
  const joint = hero(pose, x, y, scale, {
    paintEdge: sakuraFold(open),
    alpha: (1 - easePhase(age, 0.526, 0.599)) * (quiet ? Math.abs(1 - 2 * bridge) : 1),
    localScale: true,
  });
  if (!effect) return;
  const tip = rim(joint);
  if (!hidden('blossom') && t > 0.68 && t < 1.94) sakuraOffering(stage, joint);
  if (fanFx && t > 0.67 && t < 0.94)
    sakuraGleam(stage, ...tip, 25, 0.14, easePhase(t, 0.67, 0.73) - easePhase(t, 0.76, 0.94));
  if (t < 1.88 && !hidden('edge')) sakuraLift(stage, frame, tip, true);
  if (t > 1.78 && age < 0.48) sakuraBraid(stage, tip);
  if (age >= 0) sakuraReturn(stage);
}
