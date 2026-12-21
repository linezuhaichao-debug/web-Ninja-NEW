'use strict';
// 压低重心后急起，锤头到顶短暂停留。砸地时定住骨架，地缝继续前进，直到战斗结算。
const hammerBeats = [
  [0, 0], [0.36, 0.16], [0.69, 0.42], [0.75, 0.51], [0.85, 0.685],
  [1.02, 0.87], [1.15, 0.99], [1.27, 1.105], [1.37, 1.18], [1.45, 1.245],
  [1.505, 1.285], [1.53, 1.31], [1.69, 1.31], [1.8, 1.36], [2.24, 1.52], [2.66, 1.83], [3, 2],
];
/**
 * @param {object} stage 山河崩的镜头、敌阵重心和实际地面
 * @param {number} t 实秒
 * @returns {number[]} 当前骨架秒、原点与缩放。按举锤总高度拉开景别，给顶部技能条留出空间。
 */
function hammerShot({ h, floor, x, quiet, arena }, t) {
  const land = Math.max(75, Math.min(126, x - 191));
  const rise = easePhase(t, 0.715, 1.075);
  const drop = easePhase(t, 1.27, 1.53);
  const room = h * (arena ? 0.58 : 0.79);
  const scale = Math.min(2.72, room / 100);
  const peak = Math.min(2.31, room / 177);
  const zoom = quiet ? peak : scale + (peak - scale) * rise;
  // 低姿提跟后鞋底最左端离髋轴约 50 单位。起跳和回场都要给后跟留出画幅。
  const px = quiet ? Math.max(land, 50 * peak + 8) : 146 + rise * 10;
  return [poseClock(t, hammerBeats), px + (land - px) * drop,
    h * 0.86 + (floor - h * 0.86) * drop, zoom + (1.36 - zoom) * drop];
}
/**
 * @param {object} stage 战场取景及特效画笔 @param {Function} joint 骨骼投影
 * @returns {void} 悬锤时金色碎屑向锤芯汇合，随锤头释放。避开脸和手所在的下半圈。
 */
function hammerCharge({ c, elapsed: t, quiet, stroke }, joint) {
  const [x, y] = joint('edge', 49, 0);
  const power = easePhase(t, 0.85, 1.22) * (1 - easePhase(t, 1.36, 1.515));
  c.save();
  c.globalAlpha *= power * 0.78;
  c.fillStyle = pigment.gold;
  c.shadowColor = pigment.amber;
  c.shadowBlur = 18;
  // 轴心固定在方钉中排，背光轮廓跟随长柄翻转。
  c.beginPath();
  for (const [u, v] of [[31, -8], [37, -14], [61, -14], [67, -8], [67, 8], [61, 12], [36, 12]]) {
    c.lineTo(...joint('edge', u, v));
  }
  c.closePath();
  c.fill();
  if (!quiet) for (let i = 0; i < 13; i++) {
    const a = -3.67 + i * 0.355;
    const u = Math.cos(a), v = Math.sin(a);
    const q = clamp01((t - 0.88 - 0.047 * (i % 5)) / 0.31);
    stroke([[x + u * 119, y + v * 78], [x + u * 71 - v * 17, y + v * 48 + u * 17], [x, y]],
      q - 0.29, q, i % 3 ? 3 : 7, pigment.gold, 1 - easePhase(q, 0.8, 1));
  }
  c.restore();
}
/**
 * @param {CanvasRenderingContext2D} c 战场画布 @param {number} x,y 石片中心
 * @param {number} size,turn,opacity 边长、弧度和显影比例
 * @returns {void} 小石片只保留背光面和断口，近景与远景共用三块棱面。
 */
function basaltChip(c, x, y, size, turn, opacity) {
  c.save();
  c.globalAlpha *= opacity;
  c.translate(x, y);
  c.rotate(turn);
  c.scale(size / 10, size / 10);
  for (const [color, points] of [
    [pigment.ink, [[-6, -1], [-3, -7], [4, -5], [5, 3], [-2, 6]]],
    [pigment.slate, [[-5, -1], [1, -2], [0, 2], [-2, 5]]],
    [pigment.gold, [[-6, -1], [-3, -7], [4, -5], [-1, -4]]],
  ]) {
    c.fillStyle = color;
    c.beginPath();
    for (const point of points) c.lineTo(...point);
    c.fill();
  }
  c.restore();
}
/**
 * @param {object} stage 共用镜头接口 @param {number} time 实秒
 * @returns {void} 锤头两侧钉齿的历史投影连成扫过的金色弧面，不依赖渲染帧率或上一帧。
 */
function hammerSweep(stage, time) {
  if (time < 1.28 || time >= 1.61 || stage.quiet) return;
  const { c, hero } = stage;
  const { amber, gold, paper } = pigment;
  const points = [];
  const from = Math.max(1.28, time - 0.183);
  const until = Math.min(1.53, time);
  for (let i = 0; i <= 12; i++) {
    const at = from + ((until - from) * i) / 12;
    // 播放器复用世界矩阵，必须在下一次取样前保存锤轴的屏幕坐标。
    const joint = hero(...hammerShot(stage, at), { alpha: 0 });
    const [x, y] = joint('edge', 0, -1);
    const [a, b] = joint('edge', 1, -1);
    points.push([x, y, a - x, b - y]);
  }
  c.save();
  for (const [d, width, tint, opacity] of [[48, 29, amber, 0.54], [58, 8, gold, 1],
    [60, 3.8, paper, 1], [35, 4, gold, 1], [69, 1.5, paper, 0.8]]) {
    c.globalAlpha = opacity * (1 - easePhase(time, 1.52, 1.61));
    c.fillStyle = tint;
    c.beginPath();
    for (const side of [-1, 1]) {
      for (let i = 0; i <= 12; i++) {
        const j = side < 0 ? i : 12 - i;
        const [x, y, dx, dy] = points[j];
        const u = d + side * width * j / 24;
        c.lineTo(x + u * dx, y + u * dy);
      }
    }
    c.closePath();
    c.fill();
  }
  c.restore();
}
/**
 * @param {object} stage 战场画笔和横向重心 @param {number} x,y 末端方钉落点
 * @param {number} t 实秒 @returns {void} 裂隙先横向贯通，压锤时金色细线依次分叉，隆起后熄灭。
 */
function hammerFault({ c, x: center, age }, x, y, t) {
  const { ink, amber, gold, paper } = pigment;
  const span = Math.max(128, center + 123 - x);
  const split = easePhase(t, 1.585, 1.81);
  c.save();
  c.globalAlpha *= 1 - easePhase(age, 0.15, 0.55);
  for (const [offset, depth, delay] of [[0, 0, 0], [0.21, -41, 0.22], [0.42, 33, 0.44], [0.69, -26, 0.7]]) {
    const q = clamp01((split - delay) / (1 - delay));
    if (!q) continue;
    const length = depth ? 0.38 : 1;
    const path = new Path2D();
    path.moveTo(x + offset * span, y);
    for (const [u, v] of [[0.16, -4], [0.22, 3], [0.36, -2], [0.49, 3], [0.61, -5], [0.74, 1], [1, -8]]) {
      path.lineTo(x + (offset + Math.min(u, q) * length) * span, y + v + Math.min(u, q) * depth);
      if (u >= q) break;
    }
    c.lineJoin = 'bevel';
    for (const [tint, w] of [[ink, 12], [amber, 6], [gold, 4], [paper, 1.7]]) {
      c.lineWidth = w * (depth ? 0.5 : 1);
      c.strokeStyle = tint;
      c.stroke(path);
    }
  }
  c.restore();
}
/**
 * @param {object} stage 敌阵、命中后秒数和原画笔刷
 * @returns {void} 同一道山脊从近到远顶破地表。由地平线裁出，不压扁原画。余震后以浮尘交接战场。
 */
function hammerRidge({ c, x, floor, age, h, stamp, hidden, quiet }) {
  if (age < 0 || age > 0.96) return;
  const height = Math.min(223, h * 0.408);
  c.save();
  c.beginPath();
  c.rect(0, 0, 400, floor + 3);
  c.clip();
  for (const [slot, art, shift, delay, scale, facing] of [
    ['ridgeL', 'crag', -63, 0, 0.73, -1], ['ridgeR', 'crag', 68, 0.073, 0.84, 1],
    ['ridge', 'peaks', -2, 0.033, 1, 1],
  ]) {
    if (hidden(slot) || age < delay) continue;
    const u = age - delay;
    const launch = 1 - (1 - clamp01(u / 0.166)) ** 3;
    const settle = easePhase(u, 0.18, 0.36);
    const visible = (quiet ? launch : 1) * (1 - easePhase(u, 0.32, 0.86));
    const size = height * scale;
    const top = quiet ? 1 : launch - 0.08 * settle - 0.15 * easePhase(u, 0.4, 0.9);
    stamp(art, x + shift, floor + size * (0.5 - top), facing * size * (scale === 1 ? 1.32 : 0.82), size, 0, visible);
  }
  c.restore();
}
/**
 * @param {object} stage 开场、镜头、敌人绘制和觉醒实秒
 * @returns {void} 从裂岩特写连续退到全身，落锤先于伤害，裂缝和山脊共享同一个触地点。
 */
function hammerScene(stage) {
  const { c, h, elapsed: t, age, x, floor, quiet, fade, hero, foes, set, effect, stamp, hidden } = stage;
  const q = (a, b) => easePhase(t, a, b);
  const back = q(1.29, 1.515);
  const slam = t - 1.53;
  const shock = (seconds, length) => seconds < 0 || quiet ? 0 :
    Math.cos(72 * seconds) * (1 - easePhase(seconds, 0, length));
  const kick = 5 * shock(slam, 0.128) - 10 * shock(age, 0.26);
  const [pose, px, py, z] = hammerShot(stage, t);
  set(0.77, 1 - back);
  c.save();
  c.translate(-kick * 0.26, kick);
  // 蹬地后尘尾滞留在原位。浮石落在主角之后，给出离地的参照物。
  if (!quiet && effect && t > 0.48 && t < 1.49) {
    const loft = q(0.52, 1.16);
    const dust = q(0.75, 0.88) * (1 - q(0.92, 1.25));
    for (const side of [-1, 1]) {
      stamp('dust', 146 + side * (60 + 76 * loft), h * 0.86 - 30, side * 155, 74, 0, dust);
      for (let i = 0; i < 5; i++) {
        const d = [10, 21, 8, 15, 9][i];
        const rise = loft * (60 + 53 * i) - q(1.24, 1.5) * 147;
        basaltChip(c, 152 + side * (102 + 39 * Math.sin(i * 7.41 + side) + 19 * loft),
          h * 0.83 - rise, d * 0.72, side * (i + loft * 2.3), loft * (1 - back));
      }
    }
  }
  c.save();
  c.fillStyle = pigment.ink;
  c.globalAlpha *= q(0.56, 0.72) * (0.56 - 0.45 * q(0.8, 1.1) + 0.48 * back) * fade;
  c.beginPath();
  c.ellipse(px + 13, py, z * 53, 7 * z, 0, 0, Math.PI * 2);
  c.fill();
  c.restore();
  const [hitX, hitY] = slam < 0 ? [] : hero(1.31, px, py, z, { alpha: 0 })('edge', 58, 11);
  if (effect && slam >= 0 && age < 0.56) hammerFault(stage, hitX, hitY, t);
  hammerRidge(stage);
  if (effect && !hidden('edge')) hammerSweep(stage, t);
  if (effect && !hidden('edge') && t > 0.85 && t < 1.515)
    hammerCharge(stage, hero(pose, px, py, z, { alpha: 0 }));
  if (age >= 0 && age < 0.8 && !hidden('burst')) {
    const blast = 144 + 151 * (1 - (1 - clamp01(age / 0.145)) ** 3);
    stamp('impact', x, floor - blast * 0.272, blast, blast * 0.61, 0, 1 - q(1.866, 2.08));
    if (!quiet) for (let i = 0; i < 18; i++) {
      const u = clamp01((age - 0.023 * (i % 4)) / (0.47 + 0.061 * (i % 5)));
      const height = Math.min(h * 0.46, 84 + 37 * (i % 6));
      const dx = (i % 2 ? -1 : 1) * (48 + (i * 31) % 167);
      basaltChip(c, x + u * dx, floor - height * 4 * u * (1 - u),
        4 + (i * 7) % 13, i + 9 * u, 1 - easePhase(u, 0.63, 0.96));
    }
  }
  hero(pose, px, py, z);
  if (slam >= 0 && slam < 0.28 && !hidden('burst')) {
    const size = 50 + 118 * (1 - (1 - clamp01(slam / 0.09)) ** 3);
    stamp('impact', hitX, hitY - size * 0.276, size, size * 0.61, 0, 1 - q(1.616, 1.805));
  }
  const loft = (1 - (1 - clamp01(age / 0.17)) ** 3) * (1 - q(1.99, 2.36));
  foes(8 * loft, -42 * loft, back, 0.15 * loft);
  if (effect && age >= 0) {
    const out = 1 - (1 - clamp01(age / 0.75)) ** 3;
    for (const side of [-1, 1]) {
      const w = 112 + 42 * out;
      stamp('dust', x + side * (46 + 55 * out), floor - 18 - 14 * out, side * w, w * 0.49,
        0, q(1.81, 1.93) * (1 - q(2.13, 2.81)));
    }
  }
  c.restore();
}
