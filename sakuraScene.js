'use strict';
/** @param {object} stage 樱潭与真实队伍共用的取景坐标
 * @returns {void} 第一扇卷水托身，第二扇把樱风送过战场。花落时治疗和伤害一起结算。
 */
function sakuraScene(stage) {
  const { c, t, h, x, y, floor, q, age, quiet, fade, set, hero, foes, stamp, stroke, allies, effect, hidden } =
    stage;
  const { jade, paper, mist } = pigment;
  const open = q(0.16, 0.66),
    rise = q(0.4, 1.04),
    swing = q(1.03, 1.3),
    cast = q(1.33, 1.62);
  const returnToBridge = q(1.05, 1.46),
    down = q(2, 2.69);
  const close = Math.min(2.24, h / 194) + 0.67 * (1 - open);
  const scale = quiet ? 1.28 : close + (1.29 - close) * returnToBridge;
  const cx = quiet ? 97 : 145 + 23 * rise - 78 * returnToBridge;
  const near = Math.min(h * 0.978, h * 0.59 + close * 56) - 28 * rise;
  const cy = quiet ? floor : near + (floor - 47 + down * 47 - near) * returnToBridge;
  const pose = poseClock(t, [
    [0, 0],
    [0.35, 0.38],
    [0.77, 0.9],
    [0.98, 1.13],
    [1.24, 1.28],
    [1.43, 1.045],
    [1.62, 1.36],
    [2.02, 1.45],
    [2.54, 1.75],
    [2.91, 2],
  ]);
  set(0.62, 1 - returnToBridge);
  const lift = quiet ? 0 : Math.sin(Math.PI * clamp01((age + 0.08) / 0.59));
  foes(lift * 9, -lift * 21, returnToBridge);
  // 拍开水面。三圈涟漪依次从脚下扩开，接入散落的花瓣。
  for (let i = 0; i < 3; i++) {
    const u = q(0.28 + 0.14 * i, 1.15 + 0.11 * i);
    c.save();
    c.globalAlpha = 0.77 * (1 - u) * open;
    c.strokeStyle = i === 1 ? jade : paper;
    c.lineWidth = 2;
    c.beginPath();
    c.ellipse(cx, h * 0.87, 16 + u * 182, 3 + u * 19, 0, 0, Math.PI * 2);
    c.stroke();
    c.restore();
  }
  if (!hidden('blossom')) {
    const r = (quiet ? 114 : 36 + rise * 108) * (1 - 0.37 * cast);
    stamp('flower', cx - 24, cy - 91 * scale, r, r, quiet ? 0 : -0.7 + 0.93 * rise, open * (1 - cast) * 0.84);
  }
  if (effect) {
    const gust = q(0.36, 0.83) - q(1.1, 1.38);
    stamp('wind', cx, cy - 54 * scale, 155 * scale, 110 * scale, quiet ? 0 : 2.1 - 3.85 * rise, gust * 0.8);
  }
  const reach = hero(pose, cx, cy, scale, { alpha: 1 - q(2.42, 2.88) });
  if (!effect) return;
  const [fx, fy] = reach('edge', 0, -19);
  stamp('flower', fx, fy, 30, 30, 0.7, open * (1 - cast));
  // 扇缘引出两条不同高度的花流。先经过己方，再在对面合抱成花。
  const end = q(2.07, 2.68);
  const wave = q(1.44, 1.95);
  const gap = h * 0.24;
  for (const d of [-1, 1]) {
    const p = clamp01(wave + (d < 0 ? 0.05 : 0));
    const tail = q(1.84, 2.23);
    const path = [
      [fx, fy],
      [x - 55, y + d * gap * 1.5],
      [x + 42, y],
    ];
    stroke(path, tail, p, 17, jade, 0.85 * (1 - end));
    stroke(
      [
        [fx, fy + 8],
        [x - 71, y + d * (gap * 1.5 + 14)],
        [x + 56, y],
      ],
      tail,
      p,
      4,
      paper,
      0.8,
    );
    const ox = fx + (x - fx) * p + d * (1 - end) * 31 * p,
      oy = fy + (y - fy) * p + d * Math.sin(p * Math.PI) * gap * 0.68;
    stamp(
      'wind',
      ox,
      oy,
      d * (43 + 115 * wave),
      42 + 112 * wave,
      d * (0.2 + wave * 0.74 + end * 1.15),
      swing * (0.15 + 0.85 * wave) * (1 - end) * 0.87,
    );
    for (let i = 0; i < (quiet ? 3 : 14); i++) {
      const u = clamp01((t - 1.29 - i * 0.022) / 0.49);
      const fall = clamp01((t - 1.94) / 1.09);
      const px = fx + (x - fx) * u + u * (Math.sin(i * 11 + d) * 95 + Math.cos(fall * 5 + i) * 26);
      const py =
        fy +
        (y - fy) * u +
        d * Math.sin(u * Math.PI) * gap * 0.7 +
        u * (Math.sin(i * 7) * 49 + fall * fall * 96 - 37 * Math.sin(fall * Math.PI));
      const r = 7 + (i % 4) * 3;
      stamp('flower', px, py, r, r, quiet ? 0 : i + u * 5 + t * 2, u * fade);
    }
  }
  if (age >= 0) {
    const bloom = 1 - (1 - clamp01(age / 0.14)) ** 3;
    const r = 28 + 79 * bloom;
    stamp('flower', x, y, r, r, quiet ? 0 : age * 0.82, (1 - q(2.02, 2.48)) * 0.75);
    for (const p of allies) {
      stamp('flower', p.x, p.y - 13 - 40 * q(1.95, 2.69), 32, 32, 0.34, (1 - q(2.24, 2.72)) * 0.86);
      for (const d of [-1, 1])
        stroke(
          [
            [p.x, p.y + 43],
            [p.x + d * 58, p.y],
            [p.x, p.y - 35],
          ],
          q(2.12, 2.65),
          bloom,
          8,
          d === 1 ? jade : mist,
          0.93,
        );
    }
  }
}
