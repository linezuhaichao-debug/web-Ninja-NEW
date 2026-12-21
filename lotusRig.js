'use strict';
// 红莲一闪用单独的空中骨架。靴尖接在胫骨上，膝、踝和髋各自转动，没有地面落点约束。
// 每行是秒、髋部右移和高度、躯干、视线、刀臂和腕角、探掌臂和掌角、两侧腿的髋膝踝、两条巾尾及发束。
// 角度按世界顺时针标注，肢段向下为零，手掌和刀向右为零，踝角为相对胫骨的局部偏转，零度时靴口与绑腿同轴。
// prettier-ignore
const lotusKeys = [
  // 秒     髋高与躯干     举刀臂和刀向      探掌臂和掌向      前髋膝踝       后髋膝踝      风向
  [0.00,  -13, 75, 38,  4,  -64, -47, 92,   33,-22, 76,  -48, 61,  2,   32, 62,  4,    6,-22,-13],
  [0.23,  -19, 76, 51, 12,  -60, -47,102,   42, -8, 93,  -60, 70,  3,   28, 67,  5,   39,  5, 22],
  [0.39,  -20, 76, 56, 11,  -61, -47,106,   32,-25, 78,  -65, 65,  5,   33, 69,  6,   46, 18, 28],
  // 先沉肩压腕，肩肘前送时刀尖留在低处。特写按 1.28 倍采样，过腰时手腕加速翻起。
  [0.53,  -17, 75, 60,  9,  -59, -43,117,   23,-30, 72,  -68, 63,  6,   39, 67,  6,   31, 14, 21],
  [0.58,  -14, 76, 59,  7,  -68, -47,116,   18,-34, 66,  -69, 61,  7,   41, 66,  6,   29, 11, 18],
  [0.62,  -11, 77, 58,  5,  -77, -58,106,   14,-39, 60,  -69, 59,  7,   42, 65,  7,   27,  9, 15],
  [0.65,   -8, 77, 57,  3,  -87, -70, 88,    9,-46, 54,  -70, 56,  7,   44, 64,  8,   23,  5,  9],
  [0.672,  -6, 77, 55,  0, -103, -84, 63,    1,-57, 45,  -70, 54,  6,   47, 64,  9,   19,  1,  4],
  [0.694,  -4, 77, 53, -3, -124,-101, 33,  -11,-72, 34,  -71, 55,  6,   49, 63, 10,   14, -5, -3],
  [0.719,  -3, 79, 46, -8, -152,-125, 10,  -29,-87, 22,  -73, 56,  6,   51, 62, 11,    3,-16,-15],
  // 刀尖过顶后略微回落，探掌、发束和巾尾晚一拍跟上。
  [0.75,   -3, 81, 40,-12, -171,-145, -3,  -41,-97, 11,  -76, 57,  5,   53, 61, 12,   -3,-25,-21],
  [0.79,   -3, 81, 39,-12, -178,-152, -7,  -46,-99,  9,  -77, 58,  5,   54, 61, 12,   -5,-27,-23],
  [0.90,   -2, 80, 42, -9, -172,-146,  0,  -47,-97, 11,  -76, 59,  4,   54, 61, 12,    9,-15, -8],
  [1.09,    0, 78, 46, -5, -168,-143,  4,  -48,-93, 16,  -73, 61,  3,   54, 63, 10,   18,  2, 12],
  [1.19,    3, 74, 45, -8, -180,-157, -3,  -45,-98, 13,  -74, 59,  5,   54, 66,  9,   13, -6,  7],
  [1.26,    7, 71, 50, -3, -158,-137, 10,  -29,-79, 32,  -74, 54,  8,   56, 65,  7,   18,  0,  2],
  [1.31,   14, 67, 57,  4, -127,-112, 31,    1,-51, 57,  -69, 52,  6,   59, 67,  6,   26,  5, 15],
  [1.36,   16, 66, 58,  5, -118,-104, 40,    6,-42, 62,  -66, 53,  4,   60, 68,  4,   27,  6, 16],
  [1.46,   31, 64, 67, 14,  -95, -89, 55,   45,  7, 96,  -48, 56,  4,   63, 72,  0,   39,  3, 25],
  [1.61,   39, 63, 61,  7,  -89, -83, 58,   67, 38,133,  -42, 56,  6,   62, 71,  1,   17,-12,  7],
  [1.77,   34, 65, 47, -5,  -93, -75, 62,   51, 12,104,  -55, 54,  6,   55, 62,  6,   -5,-25,-15],
  [1.89,   15, 73, 38, -4,  -77, -62, 78,   31,-15, 81,  -59, 56,  4,   41, 58,  7,   -8,-32,-21],
  [2.00,  -13, 75, 38,  4,  -64, -47, 92,   33,-22, 76,  -48, 61,  2,   32, 62,  4,    6,-22,-13],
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
    ['body', 'hip', 3], ['neck', 'body'], ['head', 'neck', 4, 3], ['belt', 'hip', 3],
    ['arm', 'body', 5, 3], ['hand', 'arm', 6, 5], ['grip', 'hand', 7, 6],
    ['offArm', 'body', 8, 3], ['offHand', 'offArm', 9, 8], ['palm', 'offHand', 10, 9],
    ['leg', 'hip', 11], ['shin', 'leg', 12, 11], ['foot', 'shin', 13],
    ['backLeg', 'hip', 14], ['backShin', 'backLeg', 15, 14], ['backFoot', 'backShin', 16],
    ['sash', 'body', 17, 3], ['streamer', 'body', 18, 3], ['lock', 'head', 19, 4],
  ];
  for (const [name, parent, angle, base] of joints) {
    if (angle === undefined) {
      track(name, parent);
      continue;
    }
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
  // Spine 使用同一火弧的定稿帧，从低位沿撩斩方向展开。实战按实际刀锋逐段显露。
  track('arc', 'root', [
    [0, 77, 8, 18, 0.08, 0],
    [0.56, 77, 8, 18, 0.08, 0],
    [0.62, 75, 10, 23, 0.18, 0.33],
    [0.65, 69, 14, 36, 0.35, 0.54],
    [0.683, 49, 29, 48, 0.59, 0.85],
    [0.719, 19, 34, 65, 0.86, 1],
    [0.78, 0, 33.12, 74.64, 1, 1],
    [1.09, -1, 33, 72, 1.015, 1],
    [1.19, -6, 36, 76, 0.98, 1],
    [1.31, 12, 56, 65, 1, 0.92],
    [1.48, 46, 82, 52, 1.1, 0.6],
    [1.65, 69, 102, 41, 1.18, 0],
    [2, 69, 102, 41, 1.18, 0],
  ]);
  for (const [i, name] of ['spark', 'sparkLow'].entries()) {
    const y = 100 - 39 * i;
    track(name, 'hip', [
      [0, -40, -31, 0, 0.15, 0],
      [0.32, -22, -37, 0, 0.15, 0],
      [0.66, -11, -55, y - 85, 1, 1],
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
