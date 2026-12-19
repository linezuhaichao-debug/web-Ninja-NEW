'use strict';
// 节点是实秒和骨架秒。两次发力都穿过中间帧，停顿落在展扇和落樱前，伤害之后不冻结。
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
  const bridge = easePhase(time, 1.704, 1.889);
  const land = easePhase(time, 2.26, 2.74);
  // 动作册没有顶部技能条。矮屏实战要为腾空最高点的发髻和扇沿多留一行。
  const near = Math.min(2.79, h / (arena ? 206 : 174));
  const pool = Math.min(h * 0.892, h * 0.61 + 143);
  const foot = pool + rise * 9;
  const home = allies.find((p) => p.caster);
  const pose = poseClock(time, sakuraKeys);
  if (quiet) {
    // 减动模式下保留完整动作，两个固定景别在暗处交接，消除回场时的大幅推拉。
    const landed = bridge > 0.5;
    return {
      x: landed ? (home?.x ?? 88) : 151,
      y: landed ? (home?.floor ?? floor) : pool,
      scale: landed ? (home?.size ?? 1.18) : near,
      bridge,
      pool,
      pose,
    };
  }
  const scale = near + 0.25 * (1 - rise);
  const z = scale + (1.19 - scale) * bridge;
  const x = 148 + 16 * rise - 89 * bridge;
  const y = foot + (floor - 34 * (1 - land) - foot) * bridge;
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
 * @param {object} stage 画笔与时钟 @param {number} pool 潭面高度
 * @returns {void} 落脚水纹被起跳打碎，飞溅沿不同抛物线落下。
 */
function sakuraPool({ c, elapsed: t, stroke, quiet }, pool) {
  if (t < 0.52 || t > 1.78 || quiet) return;
  for (let i = 0; i < 4; i++) {
    const u = clamp01((t - 0.53 - i * 0.115) / 0.85);
    const w = 22 + 185 * (1 - (1 - u) ** 2);
    for (const d of [-1, 1]) {
      const mid = pool + i * 3 - 6;
      stroke(
        [
          [146 - w, mid],
          [146, mid + d * w * 0.22],
          [146 + w, mid],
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
    const x = 130 + dx * u,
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
 * @param {object} stage 实战镜头 @param {Function} tip 当前或历史扇沿位置
 * @returns {void} 扇缘留墨。曲线随同一骨架的三次取样重建，暂停、跳帧、回拖都不会断线。
 */
function sakuraSweep(stage, tip) {
  const { elapsed: t, quiet, c } = stage;
  if (quiet || t < 0.72 || t > 1.99) return;
  const up = t < 1.58;
  const base = up ? 0.76 : 1.58;
  const power = up
    ? easePhase(t, 0.76, 0.98) - easePhase(t, 1.22, 1.52)
    : easePhase(t, 1.59, 1.74) - easePhase(t, 1.8, 1.988);
  if (power <= 0) return;
  const past = Math.max(base, t - (up ? 0.465 : 0.235));
  const start = tip(past),
    middle = tip((t + past) / 2),
    end = tip(t);
  const control = middle.map((p, i) => 2 * p - (start[i] + end[i]) / 2);
  sakuraCrest(c, start, end, up ? -1 : 1, power);
  for (let i = 0; i < 11; i++) {
    const u = i / 11,
      v = 1 - u;
    const [x, y] = start.map((p, k) => v * v * p + 2 * u * v * control[k] + u * u * end[k]);
    sakuraPetal(
      c,
      x + Math.cos(i * 7) * 25,
      y + Math.sin(11 * i) * 22,
      3 + (i % 4),
      i + t * 7,
      i * 3 + t * 5,
      power,
    );
  }
  sakuraGleam(stage, ...end, 28 * power, t, power);
}

/**
 * @param {object} stage 当前画面 @param {number} rim 扇缘高度 @param {number} pool 水面高度
 * @returns {void} 以扇尖挑起前景的水，浪头滞后一拍越过肩膀。两层花瓣的速度随距离变化。
 */
function sakuraSpring(stage, rim, pool) {
  const { c, h, elapsed: t, quiet } = stage;
  const rise = quiet ? 1 : easePhase(t, 0.87, 1.23),
    cast = easePhase(t, 1.64, 1.91);
  const width = quiet ? 310 : Math.min(496, h * 1.1) * (0.38 + 0.62 * rise);
  const height = quiet ? h * 0.64 : pool - rise * (pool - Math.max(rim + 24, h * 0.43));
  sakuraPrint(
    c,
    sakuraSurge,
    [0.82, 0.17],
    [166 + 165 * rise + (quiet ? 0 : cast * 163), height + (quiet ? 0 : 56 * cast)],
    width,
    quiet ? -0.1 : 0.49 - rise * 0.65 + 0.24 * cast,
    easePhase(t, 0.86, 1.07) * (1 - cast),
  );
  if (quiet) return;
  const show = easePhase(t, 0.38, 0.71) * (1 - cast);
  for (let i = 0; i < 29; i++) {
    const u = (i * 0.671 + t * (0.12 + (i % 3) * 0.03)) % 1;
    const x = 435 - u * 475 + Math.sin(t * 5 + i) * 19;
    const y = pool - ((0.618 * i) % 1) * h * 0.6 + 19 * Math.cos(i + u * 11) - rise * (56 + 31 * Math.sin(i));
    sakuraPetal(c, x, y, 2 + (i % 5), i + u * 7, t * 5 + i * 2, show);
  }
}

/**
 * @param {object} stage 取景、战场目标与骨架播放器
 * @returns {void} 压扇入潭，卷水起跳，挥下后让敌阵在一片花瓣落水时绽开。
 */
function sakuraScene(stage) {
  const { elapsed: t, hero, set, age, quiet, effect, hidden } = stage;
  const { pose, x, y, scale, pool, bridge } = sakuraPose(stage, t);
  const focus = easePhase(t, 1.82, 2.04) - easePhase(age, 0.21, 0.83);
  set(0.78 + 0.16 * focus, 1 - bridge);
  const tip = (time) => {
    const frame = sakuraPose(stage, time);
    return hero(frame.pose, frame.x, frame.y, frame.scale, { alpha: 0, localScale: true })('edge', 0, -34);
  };
  if (effect && t > 0.38 && t < 1.92) {
    sakuraPool(stage, pool);
    sakuraSpring(stage, quiet || t < 0.86 ? pool : tip(t)[1], pool);
  }
  if (bridge > 0) sakuraField(stage, bridge);
  // 招式结束时在原站位收扇、落脚，与常态骨架交叠四帧。
  const open = 0.09 + 0.91 * easePhase(t, 0.89, 1.064) - 0.72 * easePhase(t, 2.7, 3.28);
  if (age >= 0) sakuraTeam(stage);
  const joint = hero(pose, x, y, scale, {
    paintEdge: sakuraFold(open),
    alpha: (1 - easePhase(age, 0.526, 0.599)) * (quiet ? Math.abs(1 - 2 * bridge) : 1),
    localScale: true,
  });
  if (!effect) return;
  if (t < 2 && !hidden('edge')) {
    const rim = joint('edge', 0, -34);
    sakuraSweep(stage, tip);
    if (!quiet && t > 0.56 && t < 1.7) {
      const glow =
        easePhase(t, 0.59, 0.7) -
        easePhase(t, 0.8, 0.93) +
        easePhase(t, 1.067, 1.18) -
        easePhase(t, 1.25, 1.54);
      sakuraGleam(stage, ...rim, glow * 42, 0.18, glow);
    }
  }
  if (t > 1.68 && age < 0.31) sakuraTide(stage, age < -0.13 && !quiet ? tip(1.78) : null);
  if (age >= 0) sakuraReturn(stage);
}
