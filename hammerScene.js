'use strict';
/**
 * @param {object} stage 山河崩的镜头和敌人
 * @returns {void} 先立桩蓄力，再跃出上沿。锤头压到地面时停住，地缝抵达敌阵才扣血。
 */
function hammerScene(stage) {
  const { c, q, h, t, age, x, floor, quiet, fade, hero, foes, set, effect, stamp, hidden, stroke } = stage;
  const { ink, amber, gold, paper } = pigment;
  const load = q(0.06, 0.48),
    launch = q(0.48, 0.83),
    sky = q(0.7, 0.99);
  const fall = clamp01((t - 0.93) / 0.5) ** 2;
  const dent = q(1.4, 1.44),
    crack = q(1.51, 1.61);
  const lift = 1 - (1 - clamp01(age / 0.18)) ** 3;
  const settle = q(1.86, 2.25);
  const shake = quiet ? 0 : Math.cos(age * 66) * 11 * (1 - q(1.61, 1.95)) * crack;
  const hammerStop = quiet ? 0 : Math.sin((t - 1.428) * 72) * 6 * dent * (1 - q(1.44, 1.57));
  set(0.74, 1 - sky);
  c.save();
  c.translate(shake * 0.21, shake + hammerStop);
  const land = Math.max(61, Math.min(137, x - 124));
  const [hitX, hitY] = hero(1.31, land, floor, 1.18, { alpha: 0 })('edge', 50, 0);
  const zoom = quiet ? 1.18 : Math.min(2.39, h / 159);
  if (!quiet && t < 0.99) {
    const ground = h * 0.91;
    const py = ground - h * 1.23 * launch * launch;
    c.save();
    c.globalAlpha = 0.72 * (1 - launch);
    c.fillStyle = ink;
    c.beginPath();
    c.ellipse(164, ground, 55 * zoom, 7 * zoom, 0, 0, Math.PI * 2);
    c.fill();
    c.restore();
    for (let i = 0; i < 14; i++) {
      const d = 10 + 6 * (i % 3);
      stamp(
        'spike',
        163 + Math.sin(i * 2.34) * (84 + i * 6),
        h * 0.84 - load * (8 + 11 * i) - launch * 34,
        d,
        d * 1.69,
        i + 0.73 * launch,
        load * (1 - sky),
      );
    }
    hero(
      poseClock(t, [
        [0, 0],
        [0.46, 0.48],
        [0.72, 0.84],
        [0.96, 1.1],
      ]),
      164,
      py,
      zoom,
      { alpha: 1 - sky },
    );
  }
  // 先画嵌入地面的影子与岩脊，再把敌人向上抛。岩柱靠位移破土，保持原件比例。
  if (t > 0.74) {
    const sx = land + 43;
    c.save();
    c.fillStyle = ink;
    c.globalAlpha = sky * (0.35 + 0.52 * fall) * fade;
    c.beginPath();
    c.ellipse(sx, floor, 42 + fall * 53, 6 + fall * 8, 0, 0, Math.PI * 2);
    c.fill();
    c.restore();
    // 先让影子和碎石掠过敌阵，引导视线沿落点回到战场。
    if (effect && !quiet && t < 1.48) {
      for (let i = -2; i <= 2; i++) {
        const u = clamp01((t - 0.82 - 0.037 * Math.abs(i)) / 0.55);
        const edge = land + 32 + 38 * i;
        const py = floor * u * u;
        stroke(
          [
            [edge, py - 93],
            [edge + i, py - 42],
            [edge, py],
          ],
          0,
          1,
          4,
          amber,
          sky * (1 - dent) * 0.77,
        );
        stamp('spike', edge, py, 11, 19, i * 1.1 + u, sky * (1 - dent));
      }
    }
    if (effect && dent) {
      for (let i = -3; i <= 3; i++) {
        const px = hitX + 48 + Math.cos(i * 1.09) * 125,
          py = hitY + Math.sin(i * 1.09) * 42;
        const path = [
          [hitX, hitY],
          [hitX + 55 + i * 9, hitY - i * 7],
          [px, py],
        ];
        stroke(path, 0, crack, 10, ink, fade);
        stroke(path, 0, crack, 3, gold, fade);
      }
      if (!hidden('ridge')) {
        c.save();
        c.beginPath();
        c.rect(0, 0, 400, floor + 9);
        c.clip();
        for (let j = -2; j <= 2; j++) {
          const delay = (j + 2) * 0.032;
          const u = 1 - (1 - clamp01((age + 0.062 - delay) / 0.14)) ** 3;
          const r = u - q(2.01 + delay, 2.5 + delay);
          const H = (0.36 - 0.062 * Math.abs(j)) * Math.min(h, 570);
          stamp('spike', x + j * 46, floor + H * (0.55 - 1.05 * r), H * 0.48, H, j * 0.23, u * fade);
        }
        c.restore();
      }
    }
  }
  foes(7 * (lift - settle), -Math.min(53, h * 0.114) * (lift - settle), sky, 0.32 * (lift - settle));
  if (quiet || t >= 0.78) {
    const pose = poseClock(t, [
      [0.78, 0.88],
      [1.12, 1.13],
      [1.31, 1.21],
      [1.43, 1.31],
      [1.575, 1.31],
      [1.69, 1.41],
      [2, 1.55],
      [2.49, 1.9],
      [2.64, 2],
    ]);
    const height = quiet ? floor : floor - (1 - fall) * (floor + 13);
    if (!quiet && fall > 0 && fall < 1)
      for (let i = -3; i <= 3; i++) {
        const px = land + 29 * i;
        stroke(
          [
            [px, 0],
            [px + 4, height * 0.41],
            [px, height - 36],
          ],
          0.24,
          1,
          3 + (i % 2) * 2,
          amber,
          fall * 0.68,
        );
      }
    const joint = hero(pose, land, height, 1.18, { alpha: (quiet ? 1 : sky) * (1 - q(2.24, 2.63)) });
    if (effect && fall > 0.11 && t < 1.6) {
      const [hx, hy] = joint('edge', 50, 0);
      stroke(
        [
          [land + 10, height - 180],
          [land + 166, height - 139],
          [hx, hy],
        ],
        q(1.395, 1.52),
        1,
        19,
        amber,
        0.89,
      );
      if (!hidden('burst')) stamp('star', hx, hy, 97, 66, 0, dent * (1 - q(1.445, 1.57)));
    }
  }
  if (effect && age >= 0) {
    const power = 1 - q(1.8, 2.46);
    stamp('rock', x, floor - 24, 224, 104, 0, power);
    for (let j = 0; j < (quiet ? 3 : 24); j++) {
      const u = clamp01((age - 0.014 * (j % 6)) / 0.82),
        r = 6 + (j % 5) * 3;
      const px = x + Math.cos(2.4 * j) * (26 + 146 * u),
        py = floor - 14 - 4 * u * (1 - u) * (56 + j * 6.5);
      stamp('spike', px, py, r, r * 1.46, j + u * 5, Math.min(1, u * 14) * (1 - q(2.09, 2.56)));
    }
    if (!quiet)
      stroke(
        [
          [25, floor],
          [x - 7, floor - 25],
          [420, floor - 13],
        ],
        0,
        1,
        11,
        paper,
        1 - q(1.6, 1.71),
      );
  }
  c.restore();
}
