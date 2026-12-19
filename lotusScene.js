'use strict';
/**
 * 红莲一闪的独立画幅。用绝对时间求镜头与粒子，战场暂停、逐帧拖动和离线录像共用。
 * @param {CanvasRenderingContext2D} c 目标画布，左上为原点
 * @param {Function} player 赤影播放器，只调用独立的红莲轨道
 * @param {number} time 演出秒数 @param {number} width 目标宽度 @param {number} height 目标高度
 * @param {boolean} reduced 减少动态，取消急推、闪帧、震屏和飞散颗粒
 * @param {Set<string>} hidden 动作册关闭的部件 @param {boolean} arena 上方为战斗信息留空
 * @returns {void}
 */
function lotusScene(c, player, time, width, height, reduced, hidden, arena = false) {
  const t = Math.max(0, Math.min(2, time));
  const { ink, night, red, wine, amber, gold, paper } = pigment;
  const ease = (a, b) => easePhase(t, a, b);
  const h = (400 * height) / width;
  const hit = 1.31,
    cut = t - hit;
  const open = ease(0.32, 0.7);
  const exit = ease(1.61, 1.875);
  const blast = ease(1.24, hit) - ease(1.365, 1.62);
  const rush = reduced ? 0 : ease(1.2, hit) + 2.6 * ease(1.365, 1.66);
  const center = h * (arena ? 0.568 : 0.51);
  const fade = arena ? ease(0, 0.082) - ease(1.78, 2) : 1;
  c.save();
  c.scale(width / 400, width / 400);
  c.beginPath();
  c.rect(0, 0, 400, h);
  c.clip();
  c.globalAlpha *= fade;
  c.fillStyle = ink;
  c.fillRect(0, 0, 400, h);
  c.translate(0, center);
  if (!reduced && cut > 0 && cut < 0.18) {
    const amplitude = 4 * (1 - cut / 0.18);
    c.translate(amplitude * Math.cos(115 * cut), amplitude * Math.sin(159 * cut));
  }
  /** @param {string} color 填充色 @param {...number} xy 依次为顶点横纵坐标 */
  function shape(color, ...xy) {
    c.fillStyle = color;
    c.beginPath();
    for (let i = 0; i < xy.length; i += 2) c.lineTo(xy[i], xy[i + 1]);
    c.fill();
  }
  /** @param {number} x 圆心横坐标 @param {number} y 圆心纵坐标 @param {number} r 半径 @param {string} color 填充色 */
  function disc(x, y, r, color) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, 2 * Math.PI);
    c.fill();
  }
  const clock = reduced ? 0.9 : t;
  const flash = reduced ? 0 : ease(1.265, 1.306) - ease(1.317, 1.395);
  c.save();
  c.globalAlpha *= (arena ? 1 : 0.97) * (1 - (reduced ? 0.45 : 1) * exit);
  // 远景的赤月只衬人物剪影，暗面横向断开，亮缘留给火刃。
  const r = 105 + 24 * open + (reduced ? 0 : 25 * blast);
  const moon = 176 - clock * 22 - rush * 12;
  disc(moon, -18, r + 4, wine);
  disc(moon, -18, r + 2, ink);
  disc(moon, -18, r, wine);
  c.save();
  c.clip();
  shape(red, -12, -190, 365, -199, 330, -137, 25, -33, 192, -97, -42, -10);
  for (let i = 0; i < 14; i++) {
    const x = moon + 124 - ((i * 77.7) % 180);
    const y = i * 18 - 147;
    shape(i % 4 ? ink + '55' : ink, x - 280, y + 48, x, y, x - 68, y + 19, x + 10, y + 10, x - 280, y + 66);
  }
  c.restore();
  c.restore();
  // 刀光发力时，速度线从掌前向左散开，留出面部和轮廓间的空白。
  c.save();
  c.translate(268, -12);
  const speed = clock * 1.12 + rush * 0.62;
  for (let i = 0; i < 102; i++) {
    c.rotate(2.39996);
    const d = 106 + ((i * 0.3757 + speed) % 1) * 210;
    const size = (i % 6 ? 0.8 : 2.9) + 2 * blast;
    const color = i % 9 === 0 ? red : i % 5 === 0 ? wine : night;
    shape(color, d, 0, d + 245, -size, d + 282, size * 1.3);
  }
  c.restore();
  if (flash) {
    c.save();
    c.globalAlpha *= 0.77 * flash;
    c.fillStyle = red;
    c.fillRect(-12, -h, 424, 2 * h);
    c.restore();
  }
  if (!hidden?.has('pose_cloud')) {
    c.save();
    c.translate(306, 51);
    lotusBloom(c, cut, reduced);
    c.restore();
  }
  // 斩痕在人物身后贯穿画面，击中的三帧保留五官和手指轮廓。
  if (blast && !hidden?.has('pose_arc')) {
    c.save();
    c.translate(307, 35);
    c.rotate(0.5 + 0.09 * cut);
    for (const [i, color] of [ink, wine, red, amber, gold, paper].entries()) {
      const a = [49, 43, 35, 26, 19, 9][i] * blast;
      shape(
        color,
        -514,
        -37,
        -111,
        -a * 0.79,
        -136,
        -a * 1.1,
        25,
        -a,
        201,
        -3,
        104,
        a * 0.9,
        -88,
        a * 0.6,
        -53,
        a * 0.34,
        -152,
        a * 0.42,
        -376,
        -15,
        -258,
        -15,
      );
    }
    for (let i = 0; i < 24; i++) {
      const distance = (42 + ((i * 37) % 109)) * blast;
      const x = ((i * 89) % 290) - 210,
        y = i % 2 ? distance : -distance;
      shape(i % 4 ? gold : ink, x - 196, y - 12, x + 72, y - 1, x - 16, y + 1.5);
    }
    c.restore();
  }
  const pose = player(null, 'awaken', t);
  const from = reduced ? 0 : 1 - open;
  const zoom =
    Math.min(1, h / 304) *
    (1.84 + 0.06 * ease(0.8, 1.2) - 0.16 * blast) *
    (1 + from * (3.35 + 0.5 * ease(0, 0.32)));
  const pinX = (1 - from) * (6 + 26 * ease(1.16, 1.46)) + from * (pose.head.x + 7.5);
  const pinY = (1 - from) * (-77 + 12 * ease(1.16, 1.4)) + from * (pose.head.y - 3.6);
  const cx = 192 + from * (26 - 41 * ease(0.01, 0.36)) + (reduced ? 0 : 460 * exit);
  const cy = reduced ? 0 : 9 * Math.cos(5.6 * t) + 63 * exit;
  c.save();
  c.translate(cx, cy);
  c.scale(zoom, zoom);
  c.translate(-pinX, -pinY);
  // 火弧由实际刀轴生成，镜头内关闭导出文件自带的替代弧和切换烟团，保留检查器的隐藏设置。
  const skip = new Set(hidden);
  skip.add('pose_arc');
  skip.add('pose_cloud');
  player(c, 'awaken', t, undefined, skip);
  if (!hidden?.has('pose_arc')) lotusFire(c, pose, t, reduced);
  c.restore();
  if (!reduced) {
    // 眼角高光掠过后再拉开镜头，斩出画面后沿同一方向留下一道余焰。
    if (t < 0.37 && !hidden?.has('pose_head')) {
      const glint = ease(0.075, 0.17) - ease(0.19, 0.32);
      const sweep = 3.9 + 5 * ease(0.07, 0.33);
      const x = cx + zoom * (pose.head.x - pinX + pose.head.size * (sweep * pose.head.c + 7.9 * pose.head.s));
      const y = cy + zoom * (pose.head.y - pinY + pose.head.size * (sweep * pose.head.s - 7.9 * pose.head.c));
      shape(
        gold,
        x - 117 * glint,
        y + 16 * glint,
        x,
        y - 2 * glint,
        x + 134 * glint,
        y - 18 * glint,
        x,
        y + 2 * glint,
      );
      shape(
        paper,
        x - 10 * glint,
        y + 3 * glint,
        x,
        y - 6 * glint,
        x + 10 * glint,
        y - 2 * glint,
        x,
        y + 6 * glint,
      );
    }
    if (t > 1.55 && !hidden?.has('pose_arc')) {
      const tail = ease(1.55, 1.77) - ease(1.78, 1.99);
      c.save();
      c.translate(122 * exit, -51 + 60 * exit);
      c.rotate(0.26);
      for (let i = 0; i < 16; i++) {
        const y = (i % 2 ? 1 : -1) * i * i * (0.06 + 0.13 * exit);
        const x = 595 - ((i * 47) % 280);
        const length = 600 * tail;
        shape(i % 4 ? red : gold, x - length, y, x - 110, y - 3 * tail, x, y, x - 130, y + tail);
      }
      c.restore();
    }
    // 斜切特写打开后退出边线，下一拍拉远至完整腾空姿势。
    const gap = 15 + 52 * ease(0, 0.145) + h * ease(0.31, 0.67);
    for (const side of [-1, 1]) {
      c.save();
      c.translate(200, side * gap);
      c.rotate(-0.156);
      c.scale(side, side);
      shape(ink, -260, -8, 252, 4, 265, h, -260, h);
      shape(wine, -248, -11, 164, 6, -78, 4, 58, 11, -235, 9);
      shape(red, -218, -6, 142, 1, -41, 2, -186, 1);
      shape(gold, -228, -8, -85, -4, -215, -5);
      c.restore();
    }
    for (let i = 0; i < 59; i++) {
      if (hidden?.has(i % 2 ? 'pose_spark' : 'pose_sparkLow')) continue;
      const d = (i * 0.733 + clock * (0.38 + (i % 7) * 0.055) + rush * 0.37) % 1;
      const x = 466 - d * 555;
      const y = h * (((i * 0.3277) % 1) - 0.42) - 62 * d + 13 * Math.sin(7 * clock + i);
      const size = 0.35 + (i % 5) * 0.4;
      const length = (i % 3 ? 6 : 14) + blast * 27;
      shape(
        i % 5 ? (i % 2 ? red : amber) : gold,
        x,
        y,
        x + length * 0.43,
        y - size,
        x + length,
        y - 4,
        x + 3,
        y + size,
      );
    }
  }
  c.restore();
}
