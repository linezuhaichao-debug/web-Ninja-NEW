'use strict';
// 觉醒图层独立于命中逻辑。四列四行，末行留给敌方招式。
const signatureSheet = typeof Image === 'undefined' ? null : new Image();
if (signatureSheet) signatureSheet.src = 'assets/signs.png';
/**
 * @param {CanvasRenderingContext2D} c 角色脚下的局部坐标，朝向为正 X
 * @param {number} id 角色编号
 * @param {number} v 出手进度，0 起手、1 命中、2 收招
 * @param {boolean} reduced 减少动态时只保留一次固定构图
 * @returns {void} 绘制在角色身后，不修改战场时钟和预警
 */
function signatureArt(c, id, v, reduced) {
  if (!signatureSheet.naturalWidth || v < 0.25 || v >= 0.92) return;
  // 与出手轨道交叠退场，避免蓄力后景在同一帧整体消失。
  const release = 1 - easePhase(v, 0.65, 0.92);
  signaturePose(id, v, reduced, stamp);
  function stamp(index, x, y, w, h, r = 0, opacity) {
    if (Math.abs(w * h) < 1 || opacity <= 0) return;
    c.save();
    c.globalAlpha *= opacity * release;
    c.translate(x, y);
    c.rotate(r);
    c.scale(w / 362, h / 362);
    c.drawImage(
      signatureSheet,
      (index % 4) * 362,
      Math.floor(index / 4) * 362,
      362,
      362,
      -181,
      -181,
      362,
      362,
    );
    c.restore();
  }
}
/** @param {number} id 战斗编号 @param {number} v 命中归一到 1 的时间
 * @param {boolean} reduced 静态构图 @param {Function} draw 依次接收格号、位置、尺寸、旋转弧度、不透明度
 * @returns {void} 同时用于 Canvas 播放和独立 Spine 特效轨道烘焙。 */
function signaturePose(id, v, reduced, draw) {
  const easePhase = (t, a, b) => {
    const u = Math.min(1, Math.max(0, (t - a) / (b - a)));
    return u * u * (3 - 2 * u);
  };
  const opacity = easePhase(v, 0.25, 0.72) * (1 - easePhase(v, 1.14, 1.56));
  const release = reduced ? 1 : easePhase(v, 0.76, 1.05);
  const swing = reduced ? 1 : easePhase(v, 0.32, 1.19);
  const lift = Math.sin(Math.PI * swing);
  const stamp = (index, x, y, w, h, r = 0) => draw(index, x, y, w, h, r, opacity);
  switch (id) {
    case 0: // 绕身火弧变为穿过刀尖的立刃。
      stamp(0, 40 + 24 * release, -67, 132 + 36 * release, 158, -2.3 + 2.7 * swing);
      break;
    case 1: // 樱风沿反向双环散开。
      stamp(1, 4, -62, 159, 148, swing * 2.5);
      stamp(1, 49 * release, -47, 115, 52, -swing * 0.7);
      break;
    case 6: {
      // 双角怒面在落锤前完全收拢，避免命中帧残留横线。减弱动态时仅切换两张图。
      const slam = reduced ? Number(v >= 1) : easePhase(v, 0.8, 1);
      stamp(14, 24, -96 + 46 * slam, (133 + 28 * swing) * (1 - slam), 137 * (1 - slam));
      stamp(15, 72, -13, 151 * slam, 84 * slam);
      break;
    }
    case 2:
      if (reduced && v < 0.9) {
        stamp(2, 57, -6, 140, 12);
        stamp(11, 55, -8, 0, 0);
        break;
      }
      stamp(2, 57, -46 * release, 158, 99 * release);
      stamp(11, 55, -10, 158 * release, 24 * release);
      break;
    case 3:
      stamp(3, 2 - 20 * release, -63, 68 + 128 * lift, 117, 0.15 - 0.36 * release);
      break;
    case 4:
      stamp(4, 67 * release, -152 + 86 * release, 88 + 24 * release, 205, 0.23 - 0.3 * release);
      break;
    case 5:
      for (let i = -1; i <= 1; i++)
        stamp(5, 18 + 56 * i * lift, -64 + 32 * i * lift, 116, 116, i * swing * 2);
      break;
    case 7:
      // 两道火弧从鼓面向外扩开。
      for (const side of [-1, 1])
        stamp(0, 23, -40, side * (85 + 90 * release), 104 + 34 * release, side * swing);
      break;
    case 8:
      for (let i = 0; i < 9; i++) {
        const a = -1.35 + i * 0.32;
        stamp(
          7,
          -20 - 97 * Math.cos(a) + 120 * release,
          -60 - 74 * Math.sin(a) * (1 - release * 0.64),
          34,
          31,
          a + swing,
        );
      }
      break;
    case 9:
      for (let i = -1; i <= 1; i++) stamp(8, 52 * i, -37 * release, 73, release * (95 - i * 26), 0.15 * i);
      break;
    case 10:
      stamp(9, 4, -54, 156, 119, 2 * swing);
      break;
    case 11:
      // 镰鼬的上下两束风沿双镰的弧度相向切入。
      for (const side of [-1, 1])
        stamp(5, 14 + 36 * release, -49 + side * 15, 162, side * 52, side * (swing - 0.64));
      break;
    case 23:
      stamp(12, 58, -39 - 31 * release, 130, 140, 1.23 - 1.75 * swing);
      break;
    case 12:
      for (let i = -1; i <= 1; i++) stamp(13, 39 + 60 * release, -58 + 27 * i * release, 51, 51, 0.26 * i);
      break;
  }
}
if (typeof module !== 'undefined') module.exports = signaturePose;
