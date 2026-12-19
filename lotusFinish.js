'use strict';
// 逻辑宽度为 400，穿阵和爆发分开计时。所有位置从当前敌阵读取，不使用写死的落点。
const lotusRush = { start: 0.93, end: 1.13 };

/**
 * @param {CanvasRenderingContext2D} c 战场画布
 * @param {Function} player 红莲骨架播放器 @param {number} t 觉醒秒数
 * @param {number} h 逻辑高度 @param {boolean} reduced 减少动态
 * @param {Set<string>} skip 隐藏的骨架附件
 * @param {object} field 目标胸口、绘制方法和本次命中事件。只有审片时才提供木桥底图
 * @param {Set<string>} hidden 动作册关闭的特效 @returns {void}
 */
function lotusFinish(c, player, t, h, reduced, skip, field, hidden) {
  const { ink, red, gold, paper } = pigment;
  const { background, targets } = field;
  const age = t - AWAKEN_HIT;
  const restore = easePhase(t, 1.74, AWAKEN_DURATION);
  if (background) {
    // 动作册使用实战第一关的木桥，取右侧画面并避开底部转盘。
    const { width, height } = background;
    const sh = Math.min(0.548, (0.34 * h) / 400);
    const lip = Math.round(h * 0.635);
    const sx = width * 0.505,
      sw = width - sx;
    c.drawImage(background, sx, height * (0.548 - sh), sw, height * sh, 0, 0, 400, lip);
    c.drawImage(background, sx, height * 0.548, sw, height * 0.072, 0, lip, 400, h - lip);
  }
  c.save();
  c.globalAlpha *= 0.77 * (1 - restore);
  c.fillStyle = ink;
  c.fillRect(0, 0, 400, h);
  c.restore();
  if (!targets.length) return;

  const mid = (key) => targets.reduce((sum, p) => sum + p[key], 0) / targets.length;
  const x = mid('x'),
    y = mid('y');
  const burst = age >= 0 && age < 0.56;
  c.save();
  if (burst && !reduced) {
    const kick = 1 - easePhase(age, 0, 0.19);
    c.translate(5 * kick * Math.cos(age * 106), -6 * kick * Math.sin(age * 152));
    c.translate(x, y);
    c.scale(1 + 0.105 * kick, 1 + 0.105 * kick);
    c.translate(-x, -y);
  }
  // 敌人和远景分层，冲刺时仍能辨认每个人。命中后才出现莲焰与反冲。
  if (burst && !hidden?.has('pose_cloud')) {
    c.save();
    c.translate(x, y + 42);
    if (!reduced && age < 0.17) {
      // 第一圈冲击波贴着桥面展开，先于火莲消散。
      const wave = easePhase(age, 0, 0.17);
      c.save();
      c.globalAlpha *= 1 - wave;
      c.rotate(-0.09);
      for (const [i, color] of [red, gold, paper].entries()) {
        c.lineWidth = (9 - i * 3) * (1 - wave);
        c.strokeStyle = color;
        c.beginPath();
        c.ellipse(0, 0, 54 + 206 * wave, 7 + 36 * wave, 0, 0, Math.PI * 2);
        c.stroke();
      }
      c.restore();
    }
    c.scale(1.34, 1.27);
    lotusBloom(c, age, reduced);
    c.restore();
  }
  for (const p of targets) {
    c.save();
    if (burst && !reduced) {
      const force = easePhase(age, 0, 0.085) - easePhase(age, 0.1, 0.39);
      c.translate(p.x + 12 * force, p.y - 9 * force);
      c.rotate(0.19 * force);
      c.translate(-p.x, -p.y);
    }
    p.paint(c);
    c.restore();
  }
  if (age < 0) {
    lotusPass(c, player, t, x, y, reduced, skip, hidden);
  } else if (burst && !hidden?.has('pose_arc')) {
    for (const [i, p] of targets.entries()) lotusScar(c, p, age, i, reduced);
  }
  c.restore();
  if (age >= 0) lotusDamage(c, targets, age, reduced);
}

/**
 * @param {CanvasRenderingContext2D} c 战场画布 @param {Function} player 专属骨架
 * @param {number} t 演出时间 @param {number} x 敌阵中心横坐标 @param {number} y 敌阵中心纵坐标
 * @param {boolean} reduced 减少动态 @param {Set<string>} skip 骨架隐藏件
 * @param {Set<string>} hidden 动作册关闭的特效 @returns {void}
 */
function lotusPass(c, player, t, x, y, reduced, skip, hidden) {
  const { wine, red, gold, paper } = pigment;
  // 刀过身后一刹只留下极细的余光。定格期间不采样新的粒子，也不生成伤害。
  const u = Math.min(1, Math.max(0, (t - lotusRush.start) / (lotusRush.end - lotusRush.start)));
  c.save();
  c.translate(x, y);
  c.rotate(-0.12);
  const head = -86 - x + 616 * u;
  const thread = 1 - easePhase(t, lotusRush.end - 0.03, lotusRush.end);
  if (u && !hidden?.has('pose_arc')) {
    for (const [i, color] of [wine, red, gold, paper].entries()) {
      const width = [24, 15, 6, 1.9][i] * thread + [1.6, 0.85, 0.47, 0.22][i];
      const tip = reduced ? 450 : head + 54;
      c.fillStyle = color;
      c.beginPath();
      c.moveTo(-520, 0);
      c.lineTo(tip - 128, -width);
      c.lineTo(tip, 0);
      c.lineTo(tip - 110, width);
      c.fill();
    }
  }
  if (u > 0 && u < 1) {
    const frame = 1.205 + 0.335 * u;
    // 两个延迟采样使用真实肩、肘和刀轴，不拉伸整张人物图。
    for (const lag of reduced ? [0] : [2, 1, 0]) {
      c.save();
      c.globalAlpha *= (lag ? 0.32 / lag : 1) * (reduced ? Math.sin(u * Math.PI) : thread);
      const pose = player(null, 'awaken', frame - lag * 0.033);
      c.translate(reduced ? -94 : head - lag * 65, 0);
      c.scale(1.06, 1.06);
      c.translate(-pose.body.x - 18, -pose.body.y + 12);
      player(c, 'awaken', frame - lag * 0.033, undefined, skip);
      c.restore();
    }
  }
  c.restore();
}

/**
 * 从每个胸口向两侧劈开带有飞白的切口，白芯先断，红边和火星随后消失。
 * @param {CanvasRenderingContext2D} c 战场画布 @param {object} p 目标胸口和比例
 * @param {number} age 命中后秒数 @param {number} index 敌人顺序 @param {boolean} reduced 减少动态
 * @returns {void}
 */
function lotusScar(c, p, age, index, reduced) {
  const { ink, wine, red, amber, gold, paper } = pigment;
  const force = 1 - easePhase(age, 0.035, 0.36);
  const scatter = 1 - (1 - Math.min(1, age / 0.54)) ** 3;
  c.save();
  c.translate(p.x, p.y);
  c.rotate(index % 2 ? 0.64 : -0.77);
  const scale = Math.min(1.38, Math.max(0.86, p.size));
  c.scale(scale, scale);
  if (!reduced) {
    c.save();
    c.globalAlpha *= 1 - scatter;
    for (let i = 0; i < 21; i++) {
      c.rotate(2.4);
      const d = 12 + (49 + i * 6) * scatter;
      const reach = (15 + (i % 5) * 7) * (1 - scatter);
      c.fillStyle = [red, paper, ink, gold, amber][i % 5];
      c.beginPath();
      c.moveTo(d, 0);
      c.lineTo(d + reach, -3);
      c.lineTo(d + reach * 0.8, 0);
      c.lineTo(d + reach + 5, 1);
      c.fill();
    }
    c.restore();
  }
  if (force) {
    const r = reduced ? 93 : 121 + 75 * easePhase(age, 0, 0.115);
    // 刀口中央最亮，边缘保留笔锋和短促的反向碎线。
    c.globalAlpha *= Math.min(1, force * 3);
    for (const side of [-1, 1]) {
      c.save();
      c.scale(side, side);
      c.globalAlpha *= force;
      for (let i = 0; i < 3; i++) {
        c.fillStyle = [red, gold, paper][i];
        const offset = -17 - i * 5;
        c.beginPath();
        c.moveTo(-r * (1.19 - i * 0.26), offset - 10);
        c.lineTo(-r * 0.37, offset - 4 + i);
        c.lineTo(r * (0.37 - i * 0.24), offset + 8);
        c.fill();
      }
      c.restore();
    }
    for (const [i, color] of [ink, wine, red, amber, gold, paper].entries()) {
      const w = [15, 12, 9, 7, 5, 3][i] * force;
      c.fillStyle = color;
      c.beginPath();
      c.moveTo(-r * 1.16, -15);
      c.quadraticCurveTo(-r * 0.28, 4 - w * 1.36, r * 0.18, -w);
      c.lineTo(r * 0.08, -w * 0.7);
      c.lineTo(r, -9);
      c.lineTo(r * 0.26, w * 0.73);
      c.lineTo(r * 0.58, w * 0.62);
      c.quadraticCurveTo(-r * 0.12, w * 1.8, -r * 1.16, -15);
      c.fill();
    }
    c.rotate(0.21);
    for (let i = 0; i < 8; i++) {
      c.rotate(Math.PI / 4);
      c.fillStyle = i % 2 ? paper : gold;
      c.beginPath();
      c.moveTo(0, -6 * force);
      c.lineTo((i % 2 ? 48 : 30) * force, 0);
      c.lineTo(0, 6 * force);
      c.fill();
    }
    c.fillStyle = paper;
    c.beginPath();
    c.arc(0, 0, 13 * force, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}

/**
 * 数字取自本次结算。靠近屏边时收进画面，纵向错开挤在同一位置的数字。
 * @param {CanvasRenderingContext2D} c 战场画布 @param {object[]} targets 实际被命中的敌人
 * @param {number} age 命中后秒数 @param {boolean} reduced 减少动态 @returns {void}
 */
function lotusDamage(c, targets, age, reduced) {
  const { ink, gold, paper, wine } = pigment;
  const placed = [];
  c.save();
  c.globalAlpha *= 1 - easePhase(age, 0.46, 0.685);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  for (const p of targets) {
    if (!p.amount) continue;
    const size = (p.crit ? 31 : 27) * (reduced ? 1 : 1 + 0.36 * (1 - easePhase(age, 0.025, 0.15)));
    c.font = '900 ' + size + 'px Georgia,serif';
    const text = String(p.amount);
    const radius = c.measureText(text).width / 2 + 6;
    const x = Math.min(400 - radius, Math.max(radius, p.x));
    let y = p.y - 40 * p.size - (reduced ? 12 : 44 * Math.sqrt(age));
    for (const other of placed) {
      if (Math.abs(x - other.x) < radius + other.radius && Math.abs(y - other.y) < 36) y = other.y + 38;
    }
    placed.push({ x, y, radius });
    c.lineJoin = 'round';
    c.lineWidth = 7;
    c.strokeStyle = ink;
    c.strokeText(text, x, y);
    c.lineWidth = 3.5;
    c.strokeStyle = wine;
    c.strokeText(text, x, y);
    c.fillStyle = age < 0.085 ? paper : gold;
    c.fillText(text, x, y);
  }
  c.restore();
}
