'use strict';
/**
 * @param {object} stage 三镜照出真实敌人，收束于空山掌心
 * @returns {void} 引镜、逐面折射、合印和推掌分段调度。折射只作预示，不额外触发伤害。
 */
function mirrorScene(stage) {
  const { c, t, q, h, age, x, y, floor, quiet, effect, stamp, hero, foes, targets, set, stroke, hidden } =
    stage;
  const { gold, amber, paper } = pigment;
  const wide = q(0.23, 0.94),
    show = q(0.54, 0.94);
  const focus = q(1.57, 1.98),
    thrust = q(2.01, 2.1);
  const burst = 1 - (1 - clamp01(age / 0.154)) ** 3,
    retreat = q(2.36, 2.95);
  const z = quiet ? 1.26 : (1 - wide) * Math.min(2.82, h / 130) + wide * 1.26;
  const sx = quiet ? 77 : 171 - 92 * wide;
  const sy = quiet ? floor : h * 0.58 + z * 60 + (floor - h * 0.58 - z * 60) * wide;
  const pose = poseClock(t, [
    [0, 0.04],
    [0.41, 0.485],
    [0.86, 0.84],
    [1.3, 1.05],
    [1.68, 1.17],
    [1.97, 1.202],
    [2.1, 1.31],
    [2.28, 1.41],
    [2.52, 1.56],
    [2.98, 1.96],
  ]);
  set(0.66 + 0.18 * focus, 1 - show);
  const pulse = quiet ? 0 : burst - q(2.22, 2.54);
  c.save();
  c.translate(x, y);
  c.scale(1 + 0.065 * pulse, 1 + 0.065 * pulse);
  c.translate(-x, -y);
  foes(17 * pulse, -7 * pulse, show);
  const joint = hero(pose, sx, sy, z, { alpha: 0 });
  const source = joint('edge', 0, -20),
    hand = joint('offGrip', 0, 6);
  // 聚光球以掌心为根，球心落在前方，保留眼睛和扇面的轮廓。
  const palm = [hand[0] + 23 * focus, hand[1] - 7 * focus];
  const nodes = [source];
  const mirrors = [
    [168, h * 0.31, 'mirrorL'],
    [322, h * 0.4, 'mirrorR'],
    [Math.min(320, x + 30), floor - 5, 'mirror'],
  ];
  for (let i = 0; i < 3; i++) {
    const [mx, my, key] = mirrors[i];
    const u = q(0.19 + i * 0.19, 0.52 + i * 0.19);
    const spin = quiet ? 0 : 1 - u;
    const px = mx + (palm[0] - mx) * focus + (source[0] - mx) * spin;
    const py = my + (palm[1] - my) * focus + (source[1] - my) * spin;
    const d = (74 + 15 * Math.sin(u * Math.PI)) * (1 - 0.6 * focus);
    const alpha = u * (1 - q(1.86, 1.985));
    nodes.push([px, py]);
    if (!alpha || hidden(key)) continue;
    stamp('mirror', px, py, d, d, spin * 1.34, alpha);
    // 用对手当前姿态在镜框内作反向投影。只读取绘制函数，不创建替身单位或新事件。
    const target = targets[i % targets.length];
    if (target && !quiet && alpha > 0.25) {
      c.save();
      c.beginPath();
      c.arc(px, py, d * 0.32, 0, Math.PI * 2);
      c.clip();
      c.translate(px, py + d * 0.075);
      c.scale(-d / (target.size * 102), d / (target.size * 102));
      c.translate(-target.x, -target.y + 12 * target.size);
      c.globalAlpha = 0.72 * alpha;
      target.paint(c, false, -1);
      c.restore();
      stroke(
        [
          [px - 19, py + 7],
          [px - 1, py - 5],
          [px + 9, py - 22],
        ],
        0,
        1,
        4,
        paper,
        0.67 * alpha,
      );
    }
  }
  hero(pose, sx, sy, z, { alpha: 1 - q(2.55, 3) });
  if (effect) {
    nodes.push(palm);
    for (let i = 0; i < 4; i++) {
      const at = 0.78 + i * 0.213;
      const a = nodes[i],
        b = nodes[i + 1];
      const arriving = q(at, at + 0.16),
        vanish = q(at + 0.22, at + 0.68);
      const u = (b[0] - a[0]) * arriving,
        v = (b[1] - a[1]) * arriving;
      const path = [a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], b];
      stroke(path, 0, arriving, 5, amber, 0.95 * (1 - focus));
      stroke(path, vanish, arriving, 13, gold, 1 - focus);
      stamp('star', a[0] + u, a[1] + v, 47, 45, quiet ? 0 : arriving, arriving * (1 - vanish));
    }
    const power = focus * (1 - burst);
    stamp('mirror', palm[0], palm[1], 50 + 23 * focus, 50 + 23 * focus, quiet ? 0 : focus * 2, power);
    stamp('star', palm[0], palm[1], 79, 68, -0.4, power);
    const path = [palm, [(x + palm[0]) / 2, y], [x + 28, y]];
    stroke(path, q(2.19, 2.44), thrust, 35, gold, 0.96);
  }
  if (age >= 0 && effect) {
    const d = 49 + burst * 163;
    stamp('mirror', x, y, d, d, quiet ? 0 : 0.13 + burst * 0.43, (1 - q(2.17, 2.44)) * 0.8);
    // 镜心碎成放射的硬边金箔。长短光束沿掌风方向分层扫出。
    for (let j = 0; j < (quiet ? 6 : 23); j++) {
      const a = j * 2.4,
        dx = Math.cos(a),
        dy = Math.sin(a);
      const distance = 25 + burst * (78 + (j % 6) * 17);
      const tip = [x + distance * dx, y + distance * dy];
      stroke(
        [[x, y], [x + 0.63 * distance * dx, y + 0.61 * distance * dy], tip],
        q(2.121, 2.39),
        1,
        12 - (j % 5),
        gold,
        1 - retreat,
      );
      if (!quiet) {
        c.save();
        c.globalAlpha = (1 - retreat) * burst;
        c.translate(tip[0] + 24 * retreat, tip[1] + 36 * retreat * retreat);
        c.rotate(a + retreat * 4);
        const size = 6 + (j % 5);
        c.beginPath();
        c.moveTo(-size, 1);
        c.lineTo(size, -5);
        c.lineTo(3, 5);
        c.closePath();
        c.fillStyle = j % 3 ? paper : gold;
        c.fill();
        c.strokeStyle = amber;
        c.stroke();
        c.restore();
      }
    }
    for (let i = -1; i <= 1; i++)
      stamp('ray', x - 41 + burst * 57 + i * 17, y + 43 * i, 239, 56, i * 0.28, burst * (1 - retreat));
  }
  c.restore();
}
