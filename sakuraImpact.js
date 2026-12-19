'use strict';
/**
 * @param {object} stage 战场、伤害时钟和真实受击者 @param {number} bridge 实景显影比例
 * @returns {void} 水面破开时先出墨色剪影，花冠从敌人脚后展开。受击位移不改变战斗坐标。
 */
function sakuraField(stage, bridge) {
  const { c, x, y, h, age, quiet, targets, effect, hidden } = stage;
  const { paper, sky } = pigment;
  const print = !quiet && effect && !hidden('blossom') && age >= 0 && age < 0.058;
  const burst = 1 - (1 - clamp01((age - 0.038) / 0.215)) ** 4;
  const bloom = quiet ? 1 : burst;
  const decay = easePhase(age, 0.25, 0.84);
  const lifted = quiet ? 0 : (1 - (1 - clamp01(age / 0.153)) ** 3) * (1 - easePhase(age, 0.17, 0.51));
  const shake = quiet || age < 0 ? 0 : (1 - easePhase(age, 0, 0.24)) * Math.cos(age * 101);
  c.save();
  const zoom = quiet || age < 0 ? 1 : 1 + 0.145 * (1 - easePhase(age, 0, 0.224));
  c.translate(x + 7 * shake, y - 13 * shake);
  c.scale(zoom, zoom);
  c.translate(-x, -y);
  if (print) {
    // 反白沿花冠原画的轮廓爆开，暗部仍留少许花脉。与下一拍使用相同的爆心。
    const point = [Math.min(x - 7, 238), Math.min(h - 27, y + 70)];
    const w = Math.min(440, h * 1.27) * (0.89 + age * 2);
    c.save();
    c.filter = 'grayscale(1) brightness(2.65) sepia(0.26)';
    sakuraPrint(c, sakuraBreak, [0.456, 0.88], point, w, -0.095, 1);
    c.restore();
    sakuraCrest(c, [x - 202, y + 78], [x + 177, y - 146], 1, 1);
  }
  if (!print && effect && !hidden('blossom') && age >= 0) {
    const r = Math.min(392, h * 1.07);
    const w = r * (0.23 + 0.77 * bloom + (quiet ? 0 : 0.09 * decay));
    const base = Math.min(h - 27, y + 70);
    sakuraPrint(
      c,
      sakuraBreak,
      [0.456, 0.88],
      [Math.min(x - 7, 238), base],
      w,
      quiet ? 0 : 0.16 - bloom * 0.23 - decay * 0.086,
      1 - decay,
    );
    if (!quiet && age < 0.46) {
      for (let i = 0; i < 13; i++) {
        const a = -2.87 + (2.61 * i) / 12;
        const d = (120 + ((i * 41) % 163)) * bloom;
        const dx = Math.cos(a) * d,
          dy = Math.sin(a) * d;
        stage.stroke(
          [
            [x, base],
            [x + dx * 0.53, base + dy * 0.32],
            [x + dx, base + dy],
          ],
          easePhase(age, 0.09, 0.41),
          1,
          i % 3 === 0 ? 9 : 3,
          i % 2 ? paper : sky,
          0.91,
        );
      }
    }
  }
  for (const p of targets) {
    c.save();
    c.globalAlpha *= bridge;
    const force = lifted / Math.max(1, p.size);
    c.translate((9 + (p.x - x) * 0.12) * force, -29 * force);
    if (force) {
      c.translate(p.x, p.y);
      c.rotate(0.21 * force);
      c.translate(-p.x, -p.y);
    }
    if (print) c.filter = 'brightness(0)';
    p.paint(c, print, age);
    c.restore();
  }
  c.restore();
}

/**
 * @param {object} stage 战场画笔 @param {number[]|null} rim 第二扇切出时的扇沿，浪头离开后不再取样
 * @returns {void} 两股水线夹着浪头冲出，浪过后在脚下留一道水镜。最后一瓣落水才出现伤害。
 */
function sakuraTide(stage, rim) {
  const { c, age, quiet, x, y, stroke, targets } = stage;
  const { jade, paper } = pigment;
  const q = (a, b) => easePhase(age, a, b);
  const pass = q(-0.62, -0.188);
  const line = q(-0.4, -0.2) - q(0.01, 0.163);
  if (rim) {
    const fade = 1 - q(-0.352, -0.147);
    const w = 118 + 233 * pass;
    sakuraPrint(
      c,
      sakuraSurge,
      [0.67, 0.51],
      [rim[0] + (463 - rim[0]) * pass, rim[1] + (y - rim[1]) * pass],
      w,
      0.88 - 0.45 * pass,
      q(-0.62, -0.485) * fade,
    );
    for (const d of [-1, 1]) {
      const offset = d * 44;
      const front = [rim[0] + (465 - rim[0]) * pass, rim[1] + (y + offset - rim[1]) * pass];
      const trail = q(-0.406, -0.147);
      const from = [rim[0] + (390 - rim[0]) * trail, rim[1] + (y - rim[1]) * trail];
      sakuraCrest(c, from, front, d, fade);
    }
  }
  if (line > 0) {
    const span = 152 + (quiet ? 0 : 47 * q(-0.4, -0.076));
    const path = [
      [x - span, y + 34],
      [x, y + 13],
      [x + span, y - 32],
    ];
    stroke(path, 0, 1, 3.2, jade, line);
    // 花瓣落在水镜正中，薄薄的内外圈分开推进，给命中前最后一拍留白。
    for (let j = 0; j < 3; j++) {
      const v = quiet ? 1 : q(-0.32 + j * 0.04, 0.087);
      c.save();
      c.translate(x, y + 7);
      c.rotate(-0.15);
      c.globalAlpha *= line * (j ? 0.65 : 0.85);
      c.lineWidth = j ? 1.1 : 1.6;
      c.strokeStyle = j ? jade : paper;
      c.beginPath();
      c.ellipse(0, 0, (39 + j * 47) * v, (6 + j * 6) * v, 0, 0.23 + j, 5.84 + j);
      c.stroke();
      c.restore();
    }
    if (!quiet) {
      for (let i = 0; i < 10; i++) {
        const offset = Math.sin(18 * i + 1) * 119;
        sakuraPetal(
          c,
          x + offset,
          y + 7 - offset * 0.164 + 9 * Math.cos(i * 4),
          2 + (i % 3),
          age * 1.3 + i,
          age * 5 + 1.4 * i,
          line,
        );
      }
    }
    stroke(path, 0.08, 0.89, 1.55, paper, line);
    if (!quiet) {
      const drop = q(-0.293, 0.015);
      sakuraPetal(c, x + 35 * (1 - drop), y + 7 - 93 * (1 - drop), 12, drop * 2.86, drop * 4.15, line);
      sakuraGleam(stage, x, y + 7, 15 + drop * 26, -0.15, drop * line);
    }
  }
  if (age < 0 || quiet || age > 0.31) return;
  const pierce = 1 - (1 - clamp01(age / 0.12)) ** 3;
  // 掠起的亮刃贴着各自胸口通过，跟随后仰。公共花冠只画一次。
  for (const [i, p] of targets.entries()) {
    const a = p.x + 8,
      b = p.y - 18 * pierce;
    const k = 40 + 14 * p.size;
    sakuraCrest(
      c,
      [a - k * (0.5 + pierce), b + k],
      [a + k, b - 104 * pierce],
      i % 2 ? -1 : 1,
      1 - q(0.106, 0.251),
    );
    sakuraGleam(stage, a, b, 36 + 8 * (i % 2), -0.8 + i * 0.27, 1 - q(0.045, 0.205));
  }
}

/**
 * @param {object} stage 战场和仍然在场的队友
 * @returns {void} 命中时全队同时亮起水纹。花瓣随后逆流回到各自掌心，仅作余韵，不重复结算。
 */
function sakuraReturn(stage) {
  const { c, age, x, y, allies, quiet, stroke, fade } = stage;
  const q = (a, b) => easePhase(age, a, b);
  const { jade, gold } = pigment;
  for (const [j, p] of allies.entries()) {
    const base = p.floor ?? p.y + 39;
    const rise = quiet ? 1 : q(0, 0.25);
    for (const d of [-1, 1]) {
      const rim = [
        [p.x - 34, base + 2],
        [p.x - d * 14, base + 12 * d],
        [p.x + 37, base - 3],
      ];
      stroke(rim, q(0.34, 0.82), rise, 3, jade, fade * 0.87);
      const from = [p.x - 32 * d, base - 2],
        to = [p.x + d * 15, base - 82];
      stroke([from, [p.x + d * 63, base - 33], to], q(0.28, 0.79), rise, 3.1, jade, fade * 0.78);
    }
    if (quiet) continue;
    const u = q(0.058 + j * 0.054, 0.487 + j * 0.057);
    const path = [
      [x, y + 26],
      [(x + p.x) * 0.5, y + 128 - j * 96],
      [p.x, p.y + 4],
    ];
    stroke(path, q(0.246 + j * 0.05, 0.707 + j * 0.05), u, j === 1 ? 6 : 4, j === 1 ? gold : jade, fade * 0.89);
    for (let i = 0; i < 6; i++) {
      const v = clamp01(u - i * 0.075 + 0.41 * q(0.48, 0.86)),
        s = 1 - v;
      const [px, py] = path[1].map((n, k) => s * s * path[0][k] + 2 * v * s * n + v * v * path[2][k]);
      const flurry = age * 8 + i * 2 + j;
      sakuraPetal(
        c,
        px + 17 * Math.sin(flurry),
        py + Math.cos(flurry) * 10 - q(0.6, 1.1) * 54,
        i ? 5 : 10,
        flurry,
        i + age * 6,
        v * fade,
      );
    }
    sakuraGleam(stage, p.x, p.y + 6, 21, age * 2, u * (1 - q(0.62, 0.98)));
  }
  if (quiet) return;
  for (let i = 0; i < 48; i++) {
    const a = 3.23 + ((i * 0.821) % 1) * 3.26;
    const u = clamp01((age - 0.026 * (i % 6)) / 0.99);
    const reach = (1 - (1 - u) ** 5) * (63 + (i % 9) * 27);
    const px = x + Math.cos(a) * reach + Math.sin(u * 8 + i) * 16 - u * 68;
    const py = y + 38 + Math.sin(a) * reach + 123 * u * u;
    sakuraPetal(c, px, py, i % 11 ? 3 + (i % 5) : 14, a + 3.4 * u, u * 8 + i, fade * Math.min(1, u * 12));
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
