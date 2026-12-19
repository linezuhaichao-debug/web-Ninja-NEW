'use strict';
/**
 * 红莲一闪的独立画幅。用绝对时间求镜头与粒子，战场暂停、逐帧拖动和离线录像共用。
 * @param {CanvasRenderingContext2D} c 目标画布，左上为原点
 * @param {Function} player 赤影播放器，只调用独立的红莲轨道
 * @param {number} time 演出秒数 @param {number} width 目标宽度 @param {number} height 目标高度
 * @param {boolean} reduced 减少动态，取消急推、闪帧、震屏和飞散颗粒
 * @param {Set<string>} hidden 动作册关闭的部件 @param {object} field 实战敌阵或动作册试演场地
 * @returns {void}
 */
function lotusScene(c, player, time, width, height, reduced, hidden, field) {
  const h = (400 * height) / width;
  const arena = !field.background;
  const skip = new Set(hidden);
  skip.add('pose_arc');
  skip.add('pose_cloud');
  c.save();
  c.scale(width / 400, width / 400);
  c.beginPath();
  c.rect(0, 0, 400, h);
  c.clip();
  // 红巾掠过镜头时揭开真实战场。保留命中前的短暂停刀，镜头本身不触发伤害。
  const reveal = easePhase(time, 0.88, 0.96);
  if (reveal) lotusFinish(c, player, time, h, reduced, skip, field, hidden);
  if (reveal < 1) {
    if (reveal && !reduced) {
      const x = -65 + 540 * reveal;
      // 红巾边的金线掠过切口，遮住近景切到桥面的接缝。
      for (const [i, color] of [pigment.wine, pigment.red, pigment.gold].entries()) {
        const w = [19, 10, 3][i];
        c.fillStyle = color;
        c.beginPath();
        c.moveTo(x + 53, 0);
        c.lineTo(x - 53, h);
        c.lineTo(x - 53 - w, h);
        c.lineTo(x + 53 - w * 0.1, 0);
        c.fill();
      }
      c.beginPath();
      c.moveTo(x + 53, 0);
      c.lineTo(400, 0);
      c.lineTo(400, h);
      c.lineTo(x - 53, h);
      c.closePath();
      c.clip();
    } else if (reduced) c.globalAlpha *= 1 - reveal;
    if (arena) c.globalAlpha *= easePhase(time, 0, 0.082);
    lotusCloseUp(c, player, time * 1.28, h, reduced, skip, arena, hidden);
  }
  c.restore();
}

/**
 * @param {CanvasRenderingContext2D} c 逻辑宽度为 400 的画布
 * @param {Function} player 专属骨架 @param {number} t 腾空姿势的采样时间
 * @param {number} h 逻辑高度 @param {boolean} reduced 减少动态
 * @param {Set<string>} skip 骨架隐藏件 @param {boolean} arena 保留战斗信息区
 * @param {Set<string>} hidden 动作册中隐藏的特效 @returns {void}
 */
function lotusCloseUp(c, player, t, h, reduced, skip, arena, hidden) {
  const { ink, night, red, wine, amber, gold, paper } = pigment;
  const ease = (a, b) => easePhase(t, a, b);
  const open = ease(0.32, 0.7);
  const exit = reduced ? 0 : ease(1.085, 1.245);
  const center = h * (arena ? 0.568 : 0.51);
  c.fillStyle = ink;
  c.fillRect(0, 0, 400, h);
  c.translate(0, center);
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
  c.save();
  c.globalAlpha *= arena ? 1 : 0.97;
  // 远景的赤月只衬人物剪影，暗面横向断开，亮缘留给火刃。
  const r = 105 + 24 * open;
  const moon = 176 - clock * 22 - exit * 50;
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
  const speed = clock * 1.12 + exit * 0.62;
  for (let i = 0; i < 102; i++) {
    c.rotate(2.39996);
    const d = 106 + ((i * 0.3757 + speed) % 1) * 210;
    const size = (i % 6 ? 0.8 : 2.9) + 2 * exit;
    const color = i % 9 === 0 ? red : i % 5 === 0 ? wine : night;
    shape(color, d, 0, d + 245, -size, d + 282, size * 1.3);
  }
  c.restore();
  const pose = player(null, 'awaken', t);
  const from = reduced ? 0 : 1 - open;
  const zoom =
    Math.min(1, h / 304) * (1.84 + 0.06 * ease(0.8, 1.2)) * (1 + from * (3.35 + 0.5 * ease(0, 0.32)));
  const pinX = (1 - from) * (6 + 26 * ease(1.16, 1.46)) + from * (pose.head.x + 7.5);
  const pinY = (1 - from) * (-77 + 12 * ease(1.16, 1.4)) + from * (pose.head.y - 3.6);
  const cx = 192 + from * (26 - 41 * ease(0.01, 0.36)) + (reduced ? 0 : 343 * exit);
  const cy = reduced ? 0 : 9 * Math.cos(5.6 * t) + 63 * exit;
  c.save();
  c.translate(cx, cy);
  c.scale(zoom, zoom);
  c.translate(-pinX, -pinY);
  player(c, 'awaken', t, undefined, skip);
  if (!hidden?.has('pose_arc')) lotusFire(c, pose, t, reduced);
  c.restore();
  if (!reduced) {
    // 眼角高光掠过后再拉开镜头。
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
      const d = (i * 0.733 + clock * (0.38 + (i % 7) * 0.055) + exit * 0.37) % 1;
      const x = 466 - d * 555;
      const y = h * (((i * 0.3277) % 1) - 0.42) - 62 * d + 13 * Math.sin(7 * clock + i);
      const size = 0.35 + (i % 5) * 0.4;
      const length = (i % 3 ? 6 : 14) + exit * 27;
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
}
