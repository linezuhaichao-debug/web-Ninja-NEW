'use strict';
/**
 * @param {number[][]} points 出发、拐弯、到达三个控制点 @param {number} u 路程比例
 * @returns {number[]} 扇风和花流的共用二次曲线采样。
 */
function sakuraPath([a, b, d], u) {
  const v = 1 - u;
  return a.map((n, k) => v * v * n + 2 * v * u * b[k] + u * u * d[k]);
}

/**
 * @param {object} stage 实战绘制参数 @param {number} bridge 战场显影进度
 * @returns {void} 两道花风把敌人向内拢起，五瓣依次在身后张开。花开产生的上升气流由近及远托起敌人。
 */
function sakuraField(stage, bridge) {
  const { c, targets, age, quiet, x, y, h, effect, hidden } = stage;
  const wind = quiet ? 0 : easePhase(age, -0.41, 0.04) - easePhase(age, 0.04, 0.39);
  const visible = effect && !hidden('blossom');
  const r = Math.min(109, h * 0.256);
  const u = x - 27,
    v = y - 19;
  if (visible) {
    const draw = easePhase(age, -0.36, -0.036) - easePhase(age, 0.18, 0.5);
    for (const d of [-1, 1]) {
      const a = (quiet ? 0 : age * 2.21) + d * 0.26;
      sakuraInk(c, d < 0 ? 'silk' : 'veil', x + d * 5, v, r * 1.76, a, draw, d);
    }
    // 旋转中由同一花心逐瓣展开，瓣尖沿风向依次翻出，随后顺风离开。
    if (age >= 0) {
      for (let i = 0; i < 5; i++) {
        const phase = age - i * 0.023;
        const open = quiet ? 1 : 1 - (1 - clamp01(phase / 0.24)) ** 3;
        const loose = quiet ? 0 : easePhase(phase, 0.26, 0.76);
        const opacity = 1 - easePhase(phase, 0.26, 0.65);
        const turn = (2 * Math.PI * i) / 5 - 0.28 + (quiet ? 0 : age * 0.87 - 0.5 * (1 - open));
        const radius = r * loose * 0.78;
        sakuraInk(
          c,
          'petal',
          u + radius * Math.sin(turn),
          v - radius * Math.cos(turn) - loose * 49,
          r * open,
          turn + loose * 0.8,
          opacity * 0.92,
        );
      }
      const glow = easePhase(age, 0, 0.13) - easePhase(age, 0.24, 0.59);
      sakuraInk(c, 'flower', u, v, r * 0.82, quiet ? 0 : age, glow);
      if (!quiet) sakuraGleam(stage, u, v, 32, age, glow);
    }
  }
  for (const p of targets) {
    // 保留血条和原立绘，用卷起、翻转与回落表达受力。不同排只错开受力峰值，同时扣血。
    const depth = clamp01(0.5 + (p.y - y) / 172);
    const lift = quiet
      ? 0
      : (1 - (1 - clamp01((age + 0.055) / (0.2 + depth * 0.084))) ** 3) *
        (1 - easePhase(age, 0.21, 0.52 + depth * 0.09));
    const a = lift / Math.max(1, p.size);
    c.save();
    c.globalAlpha *= bridge;
    if (!p.armored) {
      c.translate(p.x - (p.x - x) * wind * 0.33 + a * 16, p.y - 8 * wind - a * (17 + depth * 19));
      c.rotate(a * 0.23 - 0.1 * wind);
      c.translate(-p.x, -p.y);
    }
    p.paint(c, false, age);
    c.restore();
  }
}

/**
 * @param {object} stage 实战坐标和时钟 @param {number[]} start 送扇时扇沿位置
 * @returns {void} 从一柄折扇分出的两道花流，先在空中分岔，再绕过敌阵上下两侧合拢。
 */
function sakuraBraid(stage, start) {
  const { c, age, x, y, h, quiet, stroke } = stage;
  const spread = Math.min(106, h * 0.227);
  for (const d of [-1, 1]) {
    const path = [start, [x - 41, y + spread * d * 1.97 - 23], [Math.min(379, x + 101), y - 28 * d - 19]];
    const lead = quiet ? 1 : easePhase(age, -0.5, -0.065 + d * 0.019);
    const tail = quiet ? 0 : easePhase(age, -0.19, 0.245);
    const show = easePhase(age, -0.517, -0.39) - easePhase(age, 0.037, 0.266);
    stroke(path, tail, lead, d === 1 ? 14 : 11, pigment.jade, show);
    stroke(
      path.map(([a, b], i) => [a, b + (i === 1 ? 22 : 0) * d]),
      tail,
      lead,
      2.6,
      pigment.gold,
      show,
    );
    const [cx, cy] = sakuraPath(path, lead);
    if (!quiet) {
      sakuraInk(c, 'veil', cx, cy, 97, 1.23 * d * (2 * lead - 1), show * 0.91);
      for (let i = 0; i < 21; i++) {
        const u = clamp01(lead - 0.041 * i + 0.51 * tail);
        const [px, py] = sakuraPath(path, u);
        const a = i * 13 + d * 3 + age * 8;
        const alpha = show * clamp01(u * 6) * clamp01((1 - u) * 6);
        if (i % 5 === 0)
          sakuraInk(c, 'flower', px + 13 * Math.cos(a), py + Math.sin(a) * 17, 22 - i / 2, a * 0.27, alpha);
        else sakuraPetal(c, px + Math.cos(a) * 22, py + Math.sin(a) * 21, 3 + (i % 5), a, a * 0.5, alpha);
      }
    }
    if (!quiet && age > -0.23) {
      const spin = easePhase(age, -0.23, 0.47);
      const rot = d * 1.57 + 2.74 * spin;
      const width = 29 + 48 * spin;
      const alpha = Math.sin(Math.PI * spin);
      sakuraInk(
        c,
        'veil',
        x + Math.sin(rot) * width,
        y - Math.cos(rot) * width,
        103 + 78 * spin,
        rot - 1.16,
        alpha * 0.93,
      );
    }
  }
}

/**
 * @param {object} stage 战场和仍然在场的队友
 * @returns {void} 从大樱花回到队友的三股风逐一散成小花，脚下随受疗同时泛起水纹。
 */
function sakuraReturn(stage) {
  const { c, age, x, y, allies, quiet, stroke, fade } = stage;
  const q = (a, b) => easePhase(age, a, b);
  for (const [i, p] of allies.entries()) {
    const rise = quiet ? 1 : q(0, 0.25);
    const base = p.floor ?? p.y + 39;
    for (const d of [-1, 1]) {
      stroke(
        [
          [p.x - 34, base + 1],
          [p.x - 11, base + d * 14],
          [p.x + 38, base - 5],
        ],
        q(0.37, 0.7),
        rise,
        3,
        pigment.jade,
        fade,
      );
    }
    const delay = 0.054 * i;
    const t = q(delay, 0.434 + delay);
    if (!quiet) {
      const path = [
        [x, y],
        [x - 93, y - 150 + 123 * i],
        [p.x, base - 5],
      ];
      stroke(path, q(0.285 + delay, 0.67 + delay), t, 6, pigment.jade, fade);
      for (let j = 0; j < 6; j++) {
        const u = clamp01(t - j * 0.067 + 0.4 * q(0.45, 0.8));
        const [tx, ty] = sakuraPath(path, u);
        const a = j + age * 10;
        sakuraPetal(
          c,
          tx + 13 * Math.cos(a),
          ty + 6 * Math.sin(a) - q(0.46, 1) * 73,
          j ? 4 : 9,
          a,
          a * 0.62,
          u * fade,
        );
      }
      const orbit = age * 3 + i;
      for (const d of [-1, 1])
        sakuraInk(c, 'veil', p.x + 17 * d, p.y, 96, orbit, d === 1 ? rise * fade * 0.7 : rise * fade, d);
    }
    const light = q(0.19 + delay, 0.44 + delay) - q(0.63 + delay, 0.96);
    sakuraInk(c, 'flower', p.x + 24, p.y - (quiet ? 22 : 33 * q(0.22, 0.91)), 22, quiet ? 0 : age, light);
  }
  if (quiet) return;
  for (let i = 0; i < 38; i++) {
    const phase = clamp01((age - (i % 7) * 0.027) / 0.94);
    const a = 2 * Math.PI * ((i * 0.618) % 1) + phase * 2.1;
    const r = (1 - (1 - phase) ** 4) * (59 + (i % 7) * 25);
    const px = x + Math.cos(a) * r - 87 * phase,
      py = y + Math.sin(a) * r * 0.59 - 124 * Math.sin(phase * 2.84);
    sakuraPetal(c, px, py, 3 + (i % 7), a + phase * 4, i + phase * 8, fade * clamp01(phase * 9));
  }
}
/**
 * @param {object} stage 受疗队友与画布 @returns {void} 水光照回队友。只在雪樱收起觉醒扇后补回常态本人。
 */
function sakuraTeam({ c, allies, age }) {
  for (const p of allies) {
    if (!p.paint) continue;
    const alpha = p.caster ? easePhase(age, 0.525, 0.61) : easePhase(age, 0.13, 0.37);
    if (alpha <= 0) continue;
    c.save();
    c.globalAlpha *= alpha;
    p.paint();
    c.restore();
  }
}
