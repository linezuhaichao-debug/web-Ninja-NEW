'use strict';
/**
 * @param {object} stage 幻蝶夜宴的取景与目标
 * @returns {void} 蝶群先散开，两次相反方向的低空掠斩留下交叉细痕。翅膀合拢才引爆。
 */
function mothScene(stage) {
  const { c, t, h, x, y, age, q, quiet, set, hero, foes, stamp, stroke, effect, hidden } = stage;
  const { violet, paper } = pigment;
  const reveal = q(0.5, 0.83),
    scatter = q(0.36, 0.71),
    fold = q(1.48, 1.79);
  const burst = 1 - (1 - clamp01(age / 0.126)) ** 4;
  const release = q(2.05, 2.59);
  set(0.68 + 0.26 * (fold - burst), 1 - reveal);
  const shift = quiet ? 0 : (1 - q(1.86, 2.13)) * Math.sin(age * 57) * burst * 6;
  c.save();
  c.translate(shift, -shift * 0.31);
  if (t < 0.84) {
    const zoom = quiet ? 1.45 : Math.min(2.5, h / 143) * (1.31 - 0.48 * scatter);
    const sx = quiet ? 130 : 140 + 64 * scatter,
      sy = h * 0.54 + zoom * 56;
    hero(
      poseClock(t, [
        [0, 0.08],
        [0.22, 0.42],
        [0.42, 0.73],
        [0.65, 0.93],
        [0.84, 1.03],
      ]),
      sx,
      sy,
      zoom,
      { alpha: 1 - q(0.465, 0.64) },
    );
  }
  // 展翅与合翅的蝶群遮住换位处。刀痕在暗场保留到合翼完成。
  if (!hidden('butterfly'))
    for (let i = 0; i < (quiet ? 5 : 23); i++) {
      const angle = i * 2.4;
      const p = clamp01((t - 0.36 - 0.007 * i) / 0.54);
      const r = 12 + scatter * (66 + 5 * (i % 10)) * (1 - fold) + burst * (90 + 6 * i);
      const a = quiet ? angle : angle + t * 1.39;
      const cx = 162 + (x - 162) * p,
        cy = h * 0.54 + (y - h * 0.54) * p;
      const d = 14 + (i % 6) * 3;
      const flap = quiet ? 1 : 0.23 + 0.77 * Math.abs(Math.cos(i + t * (8 + (i % 5))));
      stamp(
        'butterfly',
        cx + Math.cos(a) * r,
        cy + Math.sin(a) * r * 0.7 + 34 * release,
        d * flap,
        d * 0.85,
        a + 0.8,
        q(0.35, 0.55) * (1 - release),
      );
    }
  const recoil = burst - q(2, 2.32);
  foes(-6 * recoil, -11 * recoil, reveal, 0.29 * recoil);
  // 第一刀从左下掠向右上，第二刀反向。残像重新采样对应肩、肘、腕、膝的姿势。
  for (const [at, dir] of [
    [0.73, 1],
    [1.15, -1],
  ]) {
    const end = at + 0.24,
      fast = q(at, end);
    const offset = dir === 1 ? 0 : 0.01;
    if (t >= at && t <= end + 0.125) {
      for (let j = quiet ? 0 : 3; j >= 0; j--) {
        const frame = t - j * 0.031;
        const u = easePhase(frame, at, end);
        if (frame < at || frame > end + 0.05) continue;
        const px = quiet ? x - dir * 87 : x + dir * (u - 0.5) * 514;
        const py = y + 67 + (quiet ? 0 : 57 - 114 * u);
        const pose = poseClock(
          frame - at,
          dir === 1
            ? [
                [0, 1.13],
                [0.076, 1.245],
                [0.142, 1.31],
                [0.271, 1.49],
              ]
            : [
                [0, 0.78],
                [0.091, 0.89],
                [0.145, 0.994],
                [0.27, 1.084],
              ],
        );
        hero(pose, px, py, 1.23, {
          flip: dir < 0,
          alpha: j === 0 ? 1 : 0.36 - j * 0.074,
          turn: quiet ? 0 : -dir * 0.13,
        });
      }
    }
    if (!effect || !fast) continue;
    const path = [
      [x - dir * 232, y + 72],
      [x - dir * 12, y + 4],
      [x + dir * 231, y - 90],
    ];
    stroke(path, 0, fast, 3 + burst * 10, violet, 1 - q(1.95, 2.18));
    stroke(path, q(at + 0.036, end + 0.082), fast, 24, violet, 0.94);
    const px = x + dir * (514 * (fast - 0.5) + 53);
    stamp('sickle', px, y + 56 - 118 * fast, dir * 111, 91, -dir * 0.38, fast * (1 - q(end, end + 0.094)));
    if (age >= 0) {
      stroke(path, 0, burst, 9, paper, 1 - q(1.89 + offset, 2.04));
      stamp(
        'sickle',
        x + dir * (22 + burst * 61),
        y - dir * 16,
        dir * 168,
        136,
        dir * (burst - 0.56),
        1 - release,
      );
    }
  }
  if (!hidden('butterfly')) {
    const close = q(1.34, 1.58);
    const wing = quiet ? 1 : 1 - 0.91 * q(1.55, 1.8) + 0.91 * burst;
    const z = 76 + 82 * close + burst * 55;
    stamp('butterfly', x, y, z * wing, 0.77 * z, -0.12, close * (1 - q(1.96, 2.23)));
    if (!quiet && effect)
      stamp('butterfly', x, y, z * 1.52 * wing, z * 1.18, 0.15, burst * (1 - q(1.89, 2.1)) * 0.36);
  }
  const kneel = q(1.34, 1.49) * (1 - q(2.26, 2.54));
  if (kneel > 0)
    hero(
      poseClock(t, [
        [1.34, 1.33],
        [1.77, 1.43],
        [2, 1.54],
        [2.55, 1.93],
      ]),
      Math.max(56, x - 143),
      stage.floor,
      1.06,
      { alpha: kneel },
    );
  c.restore();
}
