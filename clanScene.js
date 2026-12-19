'use strict';
// 一张横排的五幅竖画。左右各留两像素内缩，防止插值时露出相邻场景。
const clanRealms = Object.assign(new Image(), { src: 'assets/clan-realms.webp' });
/**
 * @param {CanvasRenderingContext2D} c 宽度为 400 的战场 @param {number} id 忍者编号
 * @param {number} t 觉醒时间 @param {number} h 取景高度 @param {boolean} reduced 减少移动
 * @returns {void} 从樱潭、群山、藤月、雷云、云阙中取景，保留顶部和底部的操作区域。
 */
function clanLandscape(c, id, t, h, reduced) {
  c.fillStyle = pigment.night;
  c.fillRect(0, 0, 400, h);
  if (!clanRealms.naturalWidth) return;
  const w = clanRealms.width / 5;
  const travel = reduced ? 0 : easePhase(t, 0.06, 1.29);
  const span = Math.min(clanRealms.height - 4, ((w - 4) * h) / 400);
  const top = [0, 0.61, 0.4, 0.36, 0.46, 0.35][id] + (id === 2 || id === 4 ? -0.12 : 0.085) * travel;
  c.drawImage(clanRealms, (id - 1) * w + 2, (clanRealms.height - span) * top, w - 4, span, 0, 0, 400, h);
  c.fillStyle = pigment.ink + '33';
  c.fillRect(0, 0, 400, h);
}
/**
 * @param {CanvasRenderingContext2D} c 画布 @param {Function} stamp 图集笔触
 * @param {number} id 忍者 @param {number} t 觉醒秒数 @param {number} h 高度
 * @param {boolean} reduced 减少动态设定
 * @returns {void} 施法准备与出手分别采用环绕、上升、穿刺三类轨迹。人物由真实骨架独立播放。
 */
function clanGather(c, stamp, id, t, h, reduced) {
  const q = easePhase(t, 0.18, 0.84),
    release = easePhase(t, 1.04, 1.29);
  const type = ['', 'flower', 'spike', 'butterfly', 'bolt', 'mirror'][id];
  for (let i = 0; i < (reduced ? 3 : 11); i++) {
    const a = i * 2.4 + (reduced ? 0 : t * (id === 3 ? 2.2 : 1));
    const r = 135 + 38 * Math.sin(i * 4.2) + release * 61;
    const side = i % 2 ? -1 : 1;
    const x = 185 + Math.cos(a) * r;
    const y = h * 0.59 + 0.27 * h * Math.sin(a);
    const d = 12 + 6 * Math.sin(i * 5);
    if (id === 4) {
      if (i < 3)
        stamp(
          type,
          160 + side * (83 + 41 * i),
          h * (0.22 + 0.08 * i),
          59,
          168,
          -side * 0.29,
          q * (reduced ? 0.44 : 0.22 + 0.7 * Math.pow(Math.sin(15 * t + i), 6)),
        );
    } else if (id === 2) {
      stamp(
        type,
        190 + side * (95 + 10 * i),
        h * (0.85 - q * (0.27 + (i % 4) * 0.12) + 0.21 * release),
        d,
        2 * d,
        a,
        0.92 * q,
      );
    } else if (id === 5) {
      if (i < 3) stamp('ray', 80 + side * 135 + release * 165, h * (0.33 + 0.25 * i), 188, 42, -0.12, 0.66 * q);
    } else {
      stamp(type, x, y, d * (id === 3 ? 1.7 : 1), d * 1.1, a, q);
    }
  }
}
/**
 * @param {CanvasRenderingContext2D} c 战场 @param {Function} stamp 画笔 @param {number} id 忍者
 * @param {number} age 命中后的秒数，负值为预示 @param {number} x,y 敌阵中心
 * @param {number} span 覆盖敌阵的宽度 @param {boolean} reduced 减少动态
 * @returns {void} 整个敌阵共用一次爆发，不按敌人数复制整套法术。
 */
function clanRelease(c, stamp, id, age, x, y, span, reduced) {
  const wind = easePhase(age, -0.16, 0);
  const b = reduced ? 1 : 1 - (1 - clamp01(age / 0.156)) ** 4;
  const fade = 1 - easePhase(age, 0.16, 0.58);
  const w = span * (0.38 + 0.7 * b);
  c.save();
  c.globalAlpha *= fade * wind;
  if (id === 1) {
    stamp('flower', x, y, w * 0.59, w * 0.59, reduced ? 0 : age * 1.9, 0.42);
    for (const dir of [-1, 1])
      stamp('wind', x + dir * w * 0.24, y - dir * 19, dir * w * 0.78, w * 0.69, dir * (0.22 + b * 0.62));
  } else if (id === 2) {
    for (let j = -2; j <= 2; j++) {
      const rise = reduced ? 1 : 1 - (1 - clamp01((age + 0.012 - 0.023 * Math.abs(j)) / 0.115)) ** 3;
      const height = (0.86 - Math.abs(j) * 0.17) * span;
      stamp(
        'spike',
        x + j * 0.178 * span,
        y + 70 - rise * height * 0.45,
        height * 0.41,
        height,
        j * 0.29,
        rise,
      );
    }
  } else if (id === 3) {
    for (const dir of [-1, 1])
      stamp('sickle', x + dir * w * 0.24, y, dir * w * 0.81, w * 0.66, dir * (b - 0.39));
    stamp('butterfly', x, y, w * 0.49, w * 0.4, -0.22, 0.76);
  } else if (id === 4) {
    for (let i = -1; i <= 1; i++) {
      const h = span * (i === 0 ? 1.56 : 1.12);
      stamp('bolt', x + i * w * 0.35, y - h * 0.28, w * (i === 0 ? 0.76 : 0.53), h, i * 0.19, i === 0 ? 1 : b);
    }
  } else {
    for (let i = -1; i <= 1; i++) {
      const d = 84 + 27 * b;
      stamp('mirror', x - span * 0.51 + i * 12, y + i * 67, d, d, i * 0.27);
      stamp('ray', x + span * 0.12, y + i * 61, w * 1.16, 65, -0.19 * i, b);
    }
  }
  if (!reduced && age >= 0 && id !== 1)
    stamp('star', x, y, w * 0.42, 80, -0.12, 1 - easePhase(age, 0.012, 0.082));
  c.restore();
  if (age >= 0) clanScatter(stamp, id, x, y, span, age, reduced);
}
/**
 * @param {CanvasRenderingContext2D} c 目标画布 @param {HTMLImageElement} atlas 对应图集
 * @param {Function} player 双形态播放器 @param {number} id 忍者编号
 * @param {number} time,width,height 演出秒数与取景尺寸 @param {boolean} reduced 减少动态
 * @param {Set<string>} hidden 动作册隐藏的部件 @param {object} field 试演背景、真实目标及跳字
 * @returns {void} 以武器动作切至暗场。人物、场景和命中均按绝对时钟取样，不触发游戏判定。
 */
function clanScene(c, atlas, player, id, time, width, height, reduced, hidden, field) {
  const h = (400 * height) / width;
  const age = time - AWAKEN_HIT;
  const stamp = clanBrush(c, atlas);
  const { targets, background } = field;
  const cut = easePhase(time, 1.2, 1.31);
  c.save();
  c.scale(width / 400, width / 400);
  c.beginPath();
  c.rect(0, 0, 400, h);
  c.clip();
  if (cut > 0) {
    if (background) drawPreviewBridge(c, background, h);
    c.fillStyle = pigment.ink;
    c.globalAlpha = 0.78 * (1 - easePhase(age, 0.36, 0.68));
    c.fillRect(0, 0, 400, h);
    c.globalAlpha = 1;
    const kick = reduced || age < 0 ? 0 : Math.cos(age * 65) * 7.8 * (1 - easePhase(age, 0, 0.21));
    c.save();
    c.translate(kick * (id === 2 ? 0.27 : 1), kick * (id === 2 ? 1 : -0.39));
    const x = targets.length ? targets.reduce((n, p) => n + p.x, 0) / targets.length : 255;
    const y = targets.length ? targets.reduce((n, p) => n + p.y, 0) / targets.length : h * 0.7;
    // 岩柱和雷柱从身后升起。前景只落碎岩和电弧，确保首领的受击姿势可读。
    const span = Math.min(id === 2 ? 258 : 282, h * 0.82);
    const visible = !hidden?.has('pose_arc');
    if (visible && (id === 2 || id === 4)) clanRelease(c, stamp, id, age, x, y, span, reduced);
    for (const p of targets) {
      c.save();
      const bump = reduced ? 0 : easePhase(age, 0, 0.08) * (1 - easePhase(age, 0.09, 0.43));
      c.translate(11 * bump, -14 * bump);
      p.paint(c, false, age);
      c.restore();
    }
    if (visible && id !== 2 && id !== 4) clanRelease(c, stamp, id, age, x, y, span, reduced);
    if (visible && age >= 0 && (id === 2 || id === 4)) {
      const q = easePhase(age, 0, 0.078) * (1 - easePhase(age, 0.19, 0.52));
      if (id === 2) stamp('rock', x, y + 49, span, 80, 0, q);
      else stamp('bolt', x, y + 28, 63, span, 1.41, q * 0.84);
    }
    c.restore();
    if (age >= 0) awakeningDamage(c, targets, age, reduced);
  }
  if (cut < 1) {
    c.save();
    if (!background) c.globalAlpha *= easePhase(time, 0, 0.07);
    if (reduced) c.globalAlpha *= 1 - cut;
    else if (cut > 0) {
      // 斜切推进的方向跟随挥击方向。雷牙和夜蝶水平冲出，岩藏的画面自上而下切开。
      const edge = (id === 2 ? h : 400) * cut;
      c.beginPath();
      if (id === 2) {
        c.moveTo(0, edge + 45);
        c.lineTo(400, edge - 45);
        c.lineTo(400, h);
        c.lineTo(0, h);
      } else {
        c.moveTo(edge + 60, 0);
        c.lineTo(400, 0);
        c.lineTo(400, h);
        c.lineTo(edge - 60, h);
      }
      c.closePath();
      c.clip();
    }
    clanLandscape(c, id, time, h, reduced);
    clanGather(c, stamp, id, time, h, reduced);
    const open = reduced ? 1 : easePhase(time, 0.096, 0.57);
    const thrust = reduced ? 0 : easePhase(time, 1.07, 1.285);
    const zoom = Math.min(2.03, h / 206) * (1 + 0.74 * (1 - open) + 0.08 * thrust);
    const focus = [0, 152, 163, 156, 141, 161][id];
    const drift = [0, 9, 5, 43, 56, 0][id] * thrust;
    const x = focus + drift - (1 - open) * 14;
    const y = h * 0.57 + zoom * (59 + [0, 14, 20, -2, 8, 4][id] * open + 6 * (1 - open));
    c.translate(x, y);
    c.scale(zoom, zoom);
    // 切镜先行两三帧时让发力姿势在揭幕前到位，数值和敌人受击仍锁定在 1.31 秒。
    const sample = time + 0.065 * easePhase(time, 1.09, 1.232);
    player(c, 'awaken', sample, undefined, hidden);
    c.restore();
  }
  c.restore();
}
