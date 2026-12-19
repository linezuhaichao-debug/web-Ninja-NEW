'use strict';
// 红莲一闪用单独的空中骨架。靴尖接在胫骨上，膝、踝和髋各自转动，没有地面落点约束。
// 每行是秒、髋部右移和高度、躯干、视线、刀臂和腕角、探掌臂和掌角、两侧腿的髋膝踝、两条巾尾及发束。
// 角度按世界顺时针标注，肢段向下为零，手掌和刀向右为零，踝角为相对胫骨的局部偏转，零度时靴口与绑腿同轴。
// prettier-ignore
const lotusKeys = [
  // 秒     髋高与躯干     举刀臂和刀向      探掌臂和掌向      前髋膝踝       后髋膝踝      风向
  [0,    -14, 65, 34,  5, -148,-128, 17,   33, -22, 76, -48, 61,  2, 32, 62,  4,   6,-22,-13],
  [0.23, -19, 61, 56, 14, -166,-148, -1,   42,  -8, 93, -60, 70,  3, 28, 67,  5,  39,  5, 22],
  [0.39, -20, 63, 60, 10, -181,-162,-13,   32, -25, 78, -65, 65,  5, 33, 69,  6,  46, 18, 28],
  [0.54, -17, 74, 41, -9, -183,-168,-10,   -5, -63, 45, -76, 49,  7, 43, 66,  9,  -8,-29,-19],
  [0.71, -10, 81, 37,-14, -176,-154,  1,  -33, -96, 14, -78, 54,  6, 51, 60, 11,   5,-12,-22],
  [0.93,  -4, 79, 46, -5, -167,-142, 11,  -43, -93, 18, -75, 61,  4, 53, 63, 12,  20,  9,  8],
  [1.09,   0, 76, 48, -3, -163,-136, 15,  -48, -90, 20, -72, 63,  3, 54, 64, 10,  18,  2, 12],
  [1.19,   3, 74, 45, -8, -180,-157, -3,  -45, -98, 13, -74, 59,  5, 54, 66,  9,  13, -6,  7],
  [1.26,   7, 71, 50, -3, -158,-137, 10,  -29, -79, 32, -74, 54,  8, 56, 65,  7,  18,  0,  2],
  [1.31,  14, 67, 57,  4, -127,-112, 31,    1, -51, 57, -69, 52,  6, 59, 67,  6,  26,  5, 15],
  [1.36,  16, 66, 58,  5, -118,-104, 40,    6, -42, 62, -66, 53,  4, 60, 68,  4,  27,  6, 16],
  [1.46,  31, 64, 67, 14,  -95, -89, 55,   45,   7, 96, -48, 56,  4, 63, 72,  0,  39,  3, 25],
  [1.61,  39, 63, 61,  7,  -89, -83, 58,   67,  38,133, -42, 56,  6, 62, 71,  1,  17,-12,  7],
  [1.77,  34, 59, 47, -5, -118, -98, 45,   51,  12,104, -55, 54,  6, 55, 62,  6,  -5,-25,-15],
  [1.89,  15, 66, 38, -4, -139,-117, 21,   31, -15, 81, -59, 56,  4, 41, 58,  7,  -8,-32,-21],
  [2,    -14, 65, 34,  5, -148,-128, 17,   33, -22, 76, -48, 61,  2, 32, 62,  4,   6,-22,-13],
];
/**
 * 把腾空关键姿势转换为独立 Spine 3.8 文件。只取红莲装配表，不读取常态动作、脚底解算和待机姿势。
 * @returns {object} 含单一觉醒动作、火焰轨道和一次命中事件的可导出骨架
 */
function lotusRig() {
  const api = typeof module === 'undefined' ? { boards, boardPiece, jointTracks } : require('./boardRig');
  const parts = api.boards[0].strike;
  const bones = [{ name: 'root' }];
  const attachments = {},
    slots = [],
    clip = { bones: {}, slots: {}, events: [{ time: 1.31, name: 'hit' }] };
  /** @param {string} name 子骨名 @param {string} parent 父骨名 @param {number[][]} rows 局部角和偏移轨道 */
  function track(name, parent, rows) {
    const [, x, y] = parts[name] || [null, 0, 0];
    const bone = { name, parent, x, y };
    if (name === 'head') bone.scaleX = bone.scaleY = 0.92;
    bones.push(bone);
    if (!rows) return;
    const { bones: keys, color } = api.jointTracks(rows);
    // 导入编辑器时直接看到探掌举刀的完整姿势。动画轨道改存相对这个姿势的偏移。
    if (!color) {
      const pose = rows.find(([t]) => t === 1.09);
      if (keys.rotate) {
        bone.rotation = -pose[1];
        for (const k of keys.rotate) k.angle = +(k.angle - bone.rotation).toFixed(5);
      }
      if (keys.translate) {
        bone.x += pose[2];
        bone.y += pose[3];
        for (const k of keys.translate) {
          k.x = +(k.x - pose[2]).toFixed(5);
          k.y = +(k.y - pose[3]).toFixed(5);
        }
      }
    }
    clip.bones[name] = keys;
    if (color) clip.slots[name] = { color };
  }
  track(
    'hip',
    'root',
    lotusKeys.map(([t, x, y]) => [t, 0, x, y]),
  );
  // 子骨抵消父级转角。刀柄由握拳带动，掌心在推到镜头前方时独立放大。
  // prettier-ignore
  const joints = [
    ['body', 'hip', 3], ['head', 'body', 4, 3], ['belt', 'hip', 3],
    ['arm', 'body', 5, 3], ['hand', 'arm', 6, 5], ['grip', 'hand', 7, 6],
    ['offArm', 'body', 8, 3], ['offHand', 'offArm', 9, 8], ['palm', 'offHand', 10, 9],
    ['leg', 'hip', 11], ['shin', 'leg', 12, 11], ['foot', 'shin', 13],
    ['backLeg', 'hip', 14], ['backShin', 'backLeg', 15, 14], ['backFoot', 'backShin', 16],
    ['sash', 'body', 17, 3], ['streamer', 'body', 18, 3], ['lock', 'head', 19, 4],
  ];
  for (const [name, parent, angle, base] of joints) {
    track(
      name,
      parent,
      lotusKeys.map((row) => {
        const t = row[0];
        const rotation = name === 'belt' ? (row[3] - 40) * 0.45 : row[angle] - (base ? row[base] : 0);
        if (name === 'palm') return [t, rotation, 0, 0, 0.87 + 0.32 * Math.max(0, -row[8] / 52)];
        return [t, rotation];
      }),
    );
  }
  track('edge', 'grip');
  // 透明火弧给 Spine 播放器保留完整的起势、蓄力和重击。游戏镜头另沿刀尖绘制火舌。
  track('arc', 'root', [
    [0, -85, 36, 86, 0.15, 0],
    [0.43, -85, 36, 86, 0.15, 0],
    [0.7, -44, 36, 83, 0.58, 0.64],
    [1.08, -4, 38, 79, 0.96, 1],
    [1.19, -12, 39, 77, 0.92, 1],
    [1.31, 14, 57, 65, 1, 1],
    [1.48, 49, 82, 52, 1.15, 0.7],
    [1.65, 69, 102, 41, 1.22, 0],
    [2, 69, 102, 41, 1.22, 0],
  ]);
  for (const [i, name] of ['spark', 'sparkLow'].entries()) {
    const y = 100 - 39 * i;
    track(name, 'hip', [
      [0, -40, -31, 0, 0.15, 0],
      [0.32, -22, -37, 0, 0.15, 0],
      [0.77, -11, -55, y - 85, 1, 1],
      [1.14, -36, -76, y - 96, 0.64, 0.82],
      [1.31, -4, -90, y - 82, 1, 1],
      [1.58, -35, -143, y - 109, 0.5, 0],
      [2, -40, -31, 0, 0.15, 0],
    ]);
  }
  track('cloud', 'root', [
    [0, -46, -12, 71, 0.12, 0],
    [0.12, -7, -12, 71, 0.96, 1],
    [0.27, 42, -12, 71, 0.28, 0],
    [1.72, -64, 25, 64, 0.24, 0],
    [1.88, -2, 15, 64, 0.94, 1],
    [2, 44, -12, 71, 0.15, 0],
  ]);
  for (const name of Object.keys(parts)) {
    const slot = { name, bone: name === 'grip' ? 'edge' : name, attachment: name };
    if (clip.slots[name]?.color) slot.color = 'ffffff00';
    slots.push(slot);
    attachments[name] = { [name]: api.boardPiece(parts[name]) };
  }
  return {
    skeleton: { spine: '3.8.99', x: -144, y: -26, width: 340, height: 239, images: '../assets/' },
    bones,
    slots,
    skins: [{ name: 'default', attachments }],
    events: { hit: {} },
    animations: { awaken: clip },
  };
}
if (typeof module !== 'undefined') module.exports = lotusRig;
