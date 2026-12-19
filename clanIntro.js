'use strict';
// 由实秒映射到分镜位置。对齐末尾发力姿势，之后留给受击者的时间不作拉伸。
// 瞳孔是相对头骨的局部坐标。拉远和揭幕分开计时，以便在眼神定住时先动前景。
const clanCuts = {
  1: {
    eye: [6.85, -8.2],
    x: 205,
    zoom: 7.7,
    open: 0.26,
    pull: 0.34,
    end: 0.66,
    beat: 1.95,
    keys: [
      [0, 0],
      [0.27, 0.065],
      [0.59, 0.18],
      [0.95, 0.66],
      [1.36, 1.03],
      [1.64, 1.14],
      [1.86, 1.53],
      [2.18, 1.76],
    ],
  },
  2: {
    eye: [7.65, -9.25],
    x: 199,
    zoom: 7.35,
    open: 0.32,
    pull: 0.42,
    end: 0.72,
    beat: 1.6,
    keys: [
      [0, 0],
      [0.12, 0.104],
      [0.4, 0.14],
      [0.72, 0.345],
      [0.88, 0.48],
      [1.14, 0.83],
      [1.3, 1.16],
      [1.45, 1.31],
      [1.55, 1.43],
      [1.72, 1.51],
    ],
  },
  3: {
    eye: [7.4, -6.25],
    x: 160,
    zoom: 7.9,
    open: 0.32,
    pull: 0.39,
    end: 0.63,
    beat: 1.85,
    keys: [
      [0, 0],
      [0.17, 0.073],
      [0.39, 0.105],
      [0.65, 0.35],
      [0.99, 0.73],
      [1.18, 0.97],
      [1.42, 1.15],
      [1.6, 1.39],
      [1.89, 1.76],
      [2.06, 1.8],
    ],
  },
  4: {
    eye: [6.52, -6.08],
    x: 198,
    zoom: 8.2,
    open: 0.17,
    pull: 0.215,
    end: 0.43,
    beat: 1.35,
    keys: [
      [0, 0],
      [0.085, 0.052],
      [0.205, 0.061],
      [0.39, 0.1],
      [0.52, 0.27],
      [0.63, 0.44],
      [0.78, 0.61],
      [1, 0.82],
      [1.13, 1.02],
      [1.33, 1.125],
    ],
  },
  5: {
    eye: [8.75, -8.95],
    x: 210,
    zoom: 6.74,
    open: 0.34,
    pull: 0.39,
    end: 0.69,
    beat: 2.1,
    keys: [
      [0, 0],
      [0.33, 0.075],
      [0.61, 0.174],
      [0.93, 0.58],
      [1.19, 0.82],
      [1.41, 1.03],
      [1.61, 1.25],
      [1.77, 1.46],
      [2.07, 1.74],
      [2.36, 2.01],
    ],
  },
};
/**
 * @param {number} id 角色 @param {number} elapsed 真实秒数
 * @returns {number} 当前分镜时间。所有姿势、粒子和转场均可倒放。
 */
function clanTime(id, elapsed) {
  const { beat, keys } = clanCuts[id],
    { hit } = awakeningTiming(id);
  if (elapsed >= hit) return beat + (elapsed - hit);
  return poseClock(elapsed, [...keys, [hit, beat]]);
}
/**
 * @param {number} id 角色 @param {number} time 实秒 @param {number} h 高度
 * @param {boolean} arena 实战预留顶部信息栏 @param {boolean} quiet 减少动态
 * @returns {object|null} 头骨取景、开幕和远景的同步进度。收镜后不再采样特写。
 */
function clanIntro(id, time, h, arena, quiet) {
  const cut = clanCuts[id];
  if (time >= cut.end) return null;
  const phase = (a, b) => easePhase(time, a, b);
  const wide = phase(cut.pull, cut.end),
    release = phase(cut.open, cut.end);
  // 减少动态时通过淡入淡出交接两个景别，不推镜、不闪光。
  const curtain = quiet ? 1 - phase(cut.open - 0.03, cut.end) : 1;
  const move = quiet ? Number(curtain > 0.5) : 1 - wide;
  const look = quiet ? 0.86 : phase(0, cut.pull);
  const center = h * (arena ? 0.566 : 0.515);
  const eyeX =
    cut.x + move * [0, 19 - 26 * look, -18 + 21 * look, 27 - 19 * look, -44 + 55 * look, 8 - 12 * look][id];
  const eyeY = center + move * [0, -4 + 5 * look, 8 - 12 * look, -7, 3 - 7 * look, -9][id];
  const zoom = cut.zoom + look * [0, -0.6, 0.9, 0.74, 1.15, -0.21][id];
  return {
    id,
    center,
    time,
    phase,
    release,
    move,
    eyeX,
    eyeY,
    zoom,
    eye: cut.eye,
    quiet,
    curtain,
    visible: phase(0.018, 0.066) * (quiet ? Math.abs(2 * curtain - 1) : 1),
  };
}
/**
 * @param {object} shot 特写 @param {object} head 头骨变换
 * @param {number} px,py,z 常规出招的足底坐标、缩放
 * @returns {number[]} 按瞳孔在屏幕上的投影插值，使揭幕时的远近景共用同一副关节。
 */
function focusClanEye(shot, head, px, py, z) {
  const {
    eye: [dx, dy],
    eyeX,
    eyeY,
    zoom,
    move,
  } = shot;
  const u = head.x + (head.c * dx - head.s * dy) * head.size,
    v = head.y + (head.s * dx + head.c * dy) * head.size;
  return [px + (eyeX - zoom * u - px) * move, py + (eyeY - zoom * v - py) * move, z + (zoom - z) * move];
}

/**
 * @param {object} stage 战场画笔和图集 @param {object} shot 近景镜头
 * @returns {void} 在当前骨架外铺墨，保留扇弧、裂隙、蝶翼、电痕或镜面内的原景。
 */
function clanCurtain(stage, shot) {
  const { c, h, effect, hidden } = stage,
    { id, center, phase, release, eyeX, eyeY } = shot;
  const { ink, paper } = pigment;
  c.save();
  c.translate(0, center);
  const alpha = phase(0, 0.045) * (shot.quiet ? shot.curtain : 1 - easePhase(release, 0.51, 1));
  /** @param {Path2D} path 透景轮廓 @param {string} hue 亮缘 @param {number} rim 边厚 */
  function mask(path, hue, rim = 5) {
    const cover = new Path2D(path);
    cover.rect(-50, -h, 500, h * 2);
    c.fillStyle = ink;
    c.fill(cover, 'evenodd');
    c.lineJoin = 'bevel';
    for (const [w, tint] of [
      [rim * 2.35, ink],
      [rim * 1.36, hue],
      [1.35, paper],
    ]) {
      c.lineWidth = w;
      c.strokeStyle = tint;
      c.stroke(path);
    }
  }
  c.globalAlpha *= alpha;
  c.imageSmoothingQuality = 'high';
  const still = [0, 0.23, 0.24, 0.21, 0.14, 0.31][id];
  const frame = shot.quiet ? { time: still, release: 0, phase: (a, b) => easePhase(still, a, b) } : shot;
  [null, petalFan, stoneSplit, duskWings, chargeCut, mirrorGate][id](stage, frame, mask);
  // 眼神在帘幕打开前短暂定住。光从眼角掠出，避免整屏闪白。
  if (!shot.quiet && effect && !hidden('head')) {
    const at = [0, 0.19, 0.24, 0.23, 0.083, 0.284][id];
    const glint = phase(at - 0.057, at) - phase(at + 0.018, at + 0.12);
    if (glint > 0) {
      const hue = [null, pigment.jade, pigment.amber, pigment.violet, pigment.sky, pigment.gold][id];
      c.save();
      c.translate(eyeX, eyeY - center);
      c.rotate(-0.136);
      c.scale(glint, glint);
      stage.stroke(
        [
          [-25, 1],
          [13, -1],
          [89, -2],
        ],
        0,
        1,
        3.5,
        hue,
        0.94,
      );
      stage.stroke(
        [
          [0, -13],
          [2, 0],
          [1, 13],
        ],
        0,
        1,
        4,
        paper,
        0.96,
      );
      c.fillStyle = paper;
      c.beginPath();
      c.arc(1, 0, 3.1, 0, 2 * Math.PI);
      c.fill();
      c.restore();
    }
  }
  c.restore();
}
