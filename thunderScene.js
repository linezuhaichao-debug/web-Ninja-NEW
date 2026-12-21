'use strict';
/**
 * @param {object} stage 镜头、雷鼓、剑尖和实际落点
 * @returns {void} 三鼓逐个通电，抬刃接雷，横切特写后俯冲。冲击顺刃尖方向甩出，最后落下回雷。
 */
function thunderScene(stage) {
  const { c, t, q, x, y, h, age, stamp, stroke, hero, foes, set, effect, quiet, hidden } = stage;
  const { sky, paper, ink } = pigment;
  const charge = q(0.14, 0.66),
    catchBolt = q(0.56, 0.71),
    rush = q(0.83, 1.03);
  const cut = q(1.055, 1.155),
    dive = clamp01((t - 1.125) / 0.225) ** 2;
  const hit = 1 - (1 - clamp01(age / 0.085)) ** 3;
  const follow = q(1.41, 1.58),
    tail = q(1.7, 2.12);
  set(0.81, 1 - cut);
  /** @param {number[]} a,b 放电端点 @param {number} w 电弧宽度 @param {number} alpha 亮度 */
  function arc(a, b, w, alpha) {
    if (!effect || alpha <= 0) return;
    const n = 7;
    c.save();
    c.lineJoin = 'bevel';
    c.beginPath();
    c.moveTo(...a);
    for (let i = 1; i <= n; i++) {
      const d = i / n;
      const s = i === n ? 0 : Math.sin(33 * i + (quiet ? 0 : Math.floor(t * 25))) * w * 1.74;
      c.lineTo(a[0] + (b[0] - a[0]) * d + s, b[1] * d + a[1] * (1 - d) - s * 0.87);
    }
    for (const [scale, color, opacity] of [
      [1.9, sky, 0.22],
      [0.77, sky, 0.94],
      [0.32, paper, 1],
    ]) {
      c.lineWidth = Math.max(0.7, scale * w);
      c.strokeStyle = color;
      c.globalAlpha = opacity * alpha;
      c.stroke();
    }
    c.restore();
  }
  if (t < 1.16) {
    const z = quiet ? 1.47 : Math.min(2.08, h / 215) * (1 + 0.94 * rush);
    const sx = quiet ? 141 : 129 - 27 * rush;
    const sy = h * 0.55 + z * (64 + 27 * rush) + Math.max(0, h - 340) * 0.15 * (charge - rush);
    const drums = [];
    for (let j = 0; j < 3; j++) {
      const beat = 0.09 + j * 0.17;
      const appear = q(beat, beat + 0.125) * (1 - rush);
      const px = [57, 243, 322][j],
        py = h * [0.57, 0.34, 0.54][j];
      const d = 73 + 22 * appear;
      if (hidden(['drumL', 'drum', 'drumR'][j])) continue;
      stamp('drum', px, py, d, d, quiet ? 0 : appear * 1.67, appear);
      if (effect) stamp('bolt', px, py, 56, 138, 0.58 * j, appear * (1 - q(beat + 0.126, beat + 0.24)));
      drums.push([px, py, appear]);
    }
    const pose = poseClock(t, [
      [0, 0.04],
      [0.27, 0.35],
      [0.44, 0.43],
      [0.62, 0.78],
      [0.72, 0.844],
      [0.94, 1.1],
      [1.12, 1.21],
    ]);
    if (!quiet && effect && rush > 0) {
      c.save();
      c.globalAlpha = 0.86 * rush * (1 - cut);
      c.fillStyle = ink;
      c.fillRect(0, 0, 400, h);
      c.restore();
      for (let j = 0; j < 21; j++) {
        const py = ((j * 0.618) % 1) * h;
        const d = ((t * 4 + j * 0.38) % 1) * 470;
        stroke(
          [
            [d - 230, py - 43],
            [d - 110, py - 23],
            [d, py],
          ],
          0,
          1,
          j % 4 === 0 ? 6 : 2,
          j % 3 === 0 ? paper : sky,
          0.65 * rush * (1 - cut),
        );
      }
    }
    const joint = hero(pose, sx, sy, z, { alpha: 0 });
    const tip = joint('edge', 53, 0);
    for (const [px, py, a] of drums) arc([px, py], tip, 4, a * charge);
    hero(pose, sx, sy, z, { alpha: 1 - cut });
    if (effect) {
      stamp('bolt', tip[0], tip[1] - h * 0.29, 114, h * 0.65, -0.1, catchBolt * (1 - q(0.72, 0.86)));
      stamp('star', ...tip, 57, 51, 0.5, charge * (1 - cut));
    }
  }
  // 画面的最后一段对准敌阵。剑尖为运动原点，落点用实时骨骼反算，保证刃口和电弧同帧抵达。
  if (!cut) return;
  const kick = quiet || age < 0 ? 0 : Math.cos(age * 90) * 12 * (1 - q(1.35, 1.54)) * dive;
  c.save();
  c.translate(kick, kick * 0.51);
  const impact = hit - q(1.51, 1.78);
  const bolt = q(1.441, 1.502) * (1 - tail);
  if (effect) {
    stamp('bolt', x, y - h * 0.32, 132, h * 0.84, 0.05, bolt);
    for (const side of [-1, 1])
      stamp('bolt', x + side * 85, y - h * 0.24, 76, h * 0.65, side * 0.24, bolt * 0.77);
  }
  foes(23 * impact, 9 * impact, cut, 0.14 * impact);
  const tx = quiet ? x : x - (1 - dive) * (x + 47) + follow * 233;
  const ty = quiet ? y : y - (1 - dive) * h * 0.395 + follow * h * 0.15;
  const sample = 1.228 + 0.082 * dive + follow * 0.11;
  const edge = hero(sample, 0, 0, 1, { alpha: 0 })('edge', 55, 0);
  const turn = quiet ? 0 : Math.atan2(h * 0.395, x + 47);
  const a = Math.cos(turn),
    b = Math.sin(turn),
    z = 1.28;
  const px = tx - z * (edge[0] * a - edge[1] * b),
    py = ty - z * (edge[0] * b + edge[1] * a);
  if (!quiet && age < 0.31)
    for (let j = 2; j > 0; j--) hero(sample, px - j * 34 * a, py - j * 34 * b, z, { turn, alpha: cut * 0.22 });
  if (effect) {
    const midX = (470 - 47) * 0.5,
      contact = (x + 47) / 517;
    const path = [
      [-47, y - (x + 47) * Math.tan(turn)],
      [midX, y + (midX - x) * Math.tan(turn)],
      [470, y + (470 - x) * Math.tan(turn)],
    ];
    stroke(path, q(1.46, 1.75), dive * contact + (1 - contact) * hit, 31, sky, cut * 0.88);
    arc([0, ty - tx * Math.tan(turn)], [tx, ty], 7, cut * (1 - q(1.48, 1.69)));
  }
  hero(sample, px, py, z, { turn, alpha: cut * (1 - q(1.5, 1.64)) });
  if (effect && age >= 0) {
    stamp('star', x, y, 145, 147, turn, 1 - q(1.37, 1.465));
    stamp('bolt', x, y + 38, 72, 300, 1.42, bolt);
    if (!quiet)
      for (let j = 0; j < 16; j++) {
        const angle = 2.4 * j,
          d = 79 + (j % 5) * 26;
        const x1 = x + Math.cos(angle) * d,
          y1 = y + Math.sin(angle) * d;
        stroke(
          [
            [x, y],
            [(x + x1) / 2, (y + y1) / 2],
            [x1, y1],
          ],
          q(1.35, 1.72),
          hit,
          5,
          j % 2 ? paper : sky,
          1 - tail,
        );
      }
  }
  c.restore();
}
