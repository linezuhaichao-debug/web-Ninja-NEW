'use strict';
/**
 * 红莲一闪的独立画幅。用绝对时间求镜头与粒子，战场暂停、逐帧拖动和离线录像共用。
 * @param {CanvasRenderingContext2D} c 目标画布，左上为原点
 * @param {Function} player 赤影播放器，只调用独立的红莲轨道
 * @param {number} time 演出秒数 @param {number} width 目标宽度 @param {number} height 目标高度
 * @param {boolean} reduced 减少动态，取消急推、闪帧、震屏和飞散颗粒
 * @param {Set<string>} hidden 动作册关闭的部件 @param {object} field 实战敌阵或动作册试演场地
 * @returns {boolean} 红巾尚未揭开战场时保留全屏特写。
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
      lotusInk.draw(c, 'brush', x - 8, h / 2, h * 1.6, 91, 1.79);
      lotusInk.draw(c, 'flame', x - 12, h / 2, h * 1.35, 83, -1.34);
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
  return reveal === 0;
}

/**
 * @param {CanvasRenderingContext2D} c 逻辑宽度为 400 的画布
 * @param {Function} player 专属骨架 @param {number} t 腾空姿势的采样时间
 * @param {number} h 逻辑高度 @param {boolean} reduced 减少动态
 * @param {Set<string>} skip 骨架隐藏件 @param {boolean} arena 保留战斗信息区
 * @param {Set<string>} hidden 动作册中隐藏的特效 @returns {void}
 */
function lotusCloseUp(c, player, t, h, reduced, skip, arena, hidden) {
  const { ink, red, amber, gold, paper } = pigment;
  const ease = (a, b) => easePhase(t, a, b);
  const open = ease(0.27, 0.56);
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
  // 远山、月轮和角色采用不同的镜头位移。先让出面部，再揭开山城屋脊。
  const clock = reduced ? 0.86 : t;
  const w = Math.max(410, h / 1.5 + 10) + 58 * (1 - open) + 36 * exit;
  const top = Math.min(-center, Math.max(h - center - 1.5 * w, -w * 0.675 - 13 + 15 * (1 - open)));
  if (lotusMoon.naturalWidth) c.drawImage(lotusMoon, (400 - w) * (0.36 + exit * 0.58), top, w, 1.5 * w);
  if (!reduced) {
    for (let i = 0; i < 16; i++) {
      const v = (i * 0.687 + clock * (0.28 + (i % 3) * 0.08) + 0.35 * exit) % 1;
      const x = 459 - v * 551;
      const y = (((i * 0.389) % 1) - 0.54) * h + 42 * Math.sin(i + 4 * v);
      lotusPetal(c, i, x, y, 7 + (i % 6) * 2, i + clock * 6.8, -0.42, 0.9);
    }
  }
  const pose = player(null, 'awaken', t);
  const from = reduced ? 0 : 1 - open;
  const zoom =
    Math.min(1, h / 304) * (1.72 + 0.07 * ease(0.87, 1.09)) * (1 + from * (3.35 + 0.5 * ease(0, 0.32)));
  const pinX = (1 - from) * (6 + 26 * ease(1.16, 1.46)) + from * (pose.head.x + 7.5);
  const pinY = (1 - from) * (-77 + 12 * ease(1.16, 1.4)) + from * (pose.head.y - 3.6);
  // 刀臂伸向前上方时给刀尖和火弧留出右侧边距，开场眼部特写仍对准原位。
  const cx = 192 - 11 * ease(0.56, 0.75) + from * (26 - 41 * ease(0.01, 0.36)) + (reduced ? 0 : 343 * exit);
  const cy = reduced ? 0 : 9 * Math.cos(5.6 * t) + 63 * exit;
  c.save();
  c.translate(cx, cy);
  c.scale(zoom, zoom);
  c.translate(-pinX, -pinY);
  if (!hidden?.has('pose_arc')) lotusFire(c, pose, t, reduced);
  player(c, 'awaken', t, undefined, skip);
  c.restore();
  if (!reduced) {
    // 眼角高光掠过后再拉开镜头。
    if (t < 0.37 && !hidden?.has('pose_head')) {
      const glint = ease(0.075, 0.17) - ease(0.19, 0.32);
      const sweep = 3.9 + 5 * ease(0.07, 0.33);
      const x = cx + zoom * (pose.head.x - pinX + pose.head.size * (sweep * pose.head.c + 7.9 * pose.head.s));
      const y = cy + zoom * (pose.head.y - pinY + pose.head.size * (sweep * pose.head.s - 7.9 * pose.head.c));
      lotusEdge.draw(c, 'flash', x + 43 * glint, y - 5, 208 * glint, 27 * glint, -0.125, glint);
    }
    // 斜切特写打开后退出边线，下一拍拉远至完整腾空姿势。
    const gap = 15 + 52 * ease(0, 0.145) + h * ease(0.31, 0.67);
    for (const side of [-1, 1]) {
      c.save();
      c.translate(200, side * gap);
      c.rotate(-0.156);
      c.scale(side, side);
      shape(ink, -260, -8, 252, 4, 265, h, -260, h);
      lotusInk.draw(c, 'brush', 0, 3, -570, 59, 0.027);
      lotusInk.draw(c, 'flame', -52 - 57 * open, -2, 550, 31, -0.013, 0.83);
      c.restore();
    }
    for (let i = 0; i < 36; i++) {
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
    // 近景掠过的花瓣比远景快，路径避开眼睛和掌心。
    for (let i = 0; i < 5; i++) {
      const u = (i * 0.748 + clock * 0.91 + exit * 0.41) % 1;
      const y = (i % 2 ? 1 : -1) * (116 + i * 9 + 17 * Math.sin(6 * u + i));
      lotusPetal(c, i + 1, 520 - u * 670, y, 18 + i * 7, 9 * u + i, -0.45, 0.97);
    }
  }
}
