'use strict';
// 红莲一闪用单独的空中骨架。靴尖接在胫骨上，膝、踝和髋各自转动，没有地面落点约束。
// 每行是秒、髋部右移和高度、躯干、视线、刀臂和腕角、探掌臂和掌角、两侧腿的髋膝踝、两条巾尾及发束。
// 角度按世界顺时针标注，肢段向下为零，手掌和刀向右为零，靴尖向左为零。
// prettier-ignore
const lotusKeys = [
  //                    举刀臂          探掌臂           收膝             蹬腿            风向
  [0,    -14, 65, 34,  5, -106,-132,-31,  44, -16, 68, -47, 76,-18, 36, 72, -8,   6,-22,-13],
  [0.23, -19, 61, 56, 14, -121,-155,-42,  62,   5, 84, -63, 90,-28, 21, 65, -9,  39,  5, 22],
  [0.39, -20, 63, 60, 10, -140,-174,-27,  48, -11, 78, -77, 81,-40, 26, 73,-13,  46, 18, 28],
  [0.54, -17, 74, 41, -9, -169,-196,-15,   3, -48, 43, -87, 54,-32, 43, 61,-25,  -8,-29,-19],
  [0.71, -10, 81, 37,-14, -181,-192, -6, -31, -91, 11, -83, 66,-38, 55, 48,-45,   5,-12,-22],
  [0.93,  -4, 79, 46, -5, -167,-187,  9, -46, -85, 23, -75, 83,-24, 67, 41,-46,  20,  9,  8],
  [1.09,   0, 76, 48, -3, -161,-180, 15, -52, -82, 29, -71, 90,-23, 69, 38,-48,  18,  2, 12],
  [1.19,   3, 74, 45, -8, -172,-199, -5, -49, -93, 16, -79, 83,-29, 64, 42,-47,  13, -6,  7],
  [1.26,   7, 71, 50, -3, -139,-153,  6, -31, -77, 35, -81, 69,-33, 65, 47,-45,  18,  0,  2],
  [1.31,  14, 67, 57,  4, -103,-109, 21,   2, -43, 59, -72, 62,-36, 68, 53,-40,  26,  5, 15],
  [1.36,  16, 66, 58,  5, -100,-105, 23,   6, -39, 65, -71, 61,-37, 69, 54,-40,  27,  6, 16],
  [1.46,  31, 59, 67, 14,  -64, -71, 37,  51,  14,104, -45, 66,-25, 78, 61,-20,  39,  3, 25],
  [1.61,  39, 56, 61,  7,  -44, -64, 22,  73,  52,139, -42, 58,-23, 81, 54,-29,  17,-12,  7],
  [1.77,  34, 59, 47, -5,  -66, -91, -6,  61,  19,112, -62, 56,-35, 65, 43,-34,  -5,-25,-15],
  [1.89,  15, 66, 38, -4,  -82,-120,-23,  39, -10, 73, -66, 60,-31, 47, 56,-18,  -8,-32,-21],
  [2,    -14, 65, 34,  5, -106,-132,-31,  44, -16, 68, -47, 76,-18, 36, 72, -8,   6,-22,-13],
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
    ['leg', 'hip', 11], ['shin', 'leg', 12, 11], ['foot', 'shin', 13, 12],
    ['backLeg', 'hip', 14], ['backShin', 'backLeg', 15, 14], ['backFoot', 'backShin', 16, 15],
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
