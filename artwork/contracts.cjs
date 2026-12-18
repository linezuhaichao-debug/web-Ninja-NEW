'use strict';
const assembly = require('./joints.cjs');
/** @param {object} kit 关节装配工具 @param {boolean} big 进场时选定的觉醒姿势 */
function drummer({ put, link }, big) {
  const b = big ? [-11, 58] : [0, 42];
  if (big) put('arc', 10, [21, 72], [147, 143]);
  put('tail', 4, [b[0] - 19, b[1] - 6], [56, 63], [0.81, 0.68], big ? 13 : 0);
  put('legFar', 5, [b[0] + 14, b[1] - 14], [25, 37], [0.5, 0.25], big ? 34 : -21);
  put('leg', 5, [b[0] - 15, b[1] - 14], [26, 37], [0.5, 0.25], big ? 65 : 22, true);
  put('body', 2, b, [65, 52]);
  put('head', big ? 3 : 1, [b[0] + 7, b[1] + 20], [65, 56], [0.46, 0.79], big ? 6 : 0);
  const drum = big ? [26, 0] : [23, 9];
  put('drum', 7, drum, big ? [56, 48] : [45, 44], [0.5, 1], big ? 0 : -6);
  for (const far of [true, false]) {
    const a = [b[0] + (far ? 19 : -20), b[1] + 8];
    const fist = big ? (far ? [33, 58] : [-2, 56]) : far ? [43, 64] : [-39, 67];
    const name = big ? 'arm' : 'hand',
      suffix = far ? 'Far' : '';
    put('stick' + suffix, 8, fist, [15, 49], [0.5, 0.58], big ? (far ? 159 : 130) : far ? 12 : -12);
    link(name + suffix, 6, a, fist, [0.32, 0.27, 0.75, 0.8, 0.9]);
  }
}
/** @param {object} kit 关节装配工具 @param {boolean} big 九尾展开时，三组从同一条尾根向外错开 */
function fox({ put }, big) {
  if (big) {
    put('arc', 11, [19, 32], [127, 59]);
    put('flare', 12, [64, 91], [32, 41]);
    put('spark', 12, [-70, 107], [24, 31]);
  }
  const b = big ? [1, 61] : [7, 32];
  const [x, y] = b;
  // 每条尾巴均有从根部至尾尖的轮廓。最上层尾巴最后绘制，尾根埋在披风里。
  const tails = big
    ? [
        [6, 24, 52, 77],
        [4, 50, 68, 74],
        [5, 47, 76, 72],
        [4, 11, 75, 73],
        [5, 9, 80, 68],
        [4, -22, 71, 70],
        [5, -26, 69, 65],
        [4, -57, 63, 65],
        [5, -61, 57, 60],
      ]
    : [
        [4, 20, 55, 59],
        [5, 0, 59, 48],
        [4, -50, 50, 49],
      ];
  tails.forEach(([cell, r, w, h], i) => {
    const origin = cell === 6 ? [0.27, 0.78] : cell === 4 ? [0.77, 0.79] : [0.8, 0.71];
    put(i ? 'tail' + i : 'tail', cell, [x - 14 + (i % 3) * 2, y - 4], [w, h], origin, r);
  });
  put('legFar', 8, [x - 8, y - 9], [19, 32], [0.5, 0.3], big ? 72 : -7);
  put('handFar', 7, [x + 15, y - 5], [17, 35], [0.5, 0.25], big ? -96 : 6);
  put('leg', 8, [x - 15, y - 10], [23, 32], [0.5, 0.3], big ? 53 : 16);
  put('body', 2, b, [58, 42], [], big ? -24 : 0);
  put('hand', 7, [x + 10, y - 3], [17, 36], [0.51, 0.24], big ? -113 : -62);
  put('head', big ? 3 : 1, [x + 11, y + 15], [58, 62], [0.45, 0.84], big ? -8 : 0);
  put('bell', 9, [x + 19, y + 7], [23, 19], [0.5, 0.15], big ? 18 : 0);
}
/** @param {object} kit 关节装配工具 @param {boolean} big 狛犬的前爪在觉醒落地时越过冰棱 */
function guardian({ put }, big) {
  const b = big ? [-8, 57] : [0, 46],
    [x, y] = b;
  if (big) {
    put('spray', 14, [0, 76], [141, 106]);
    put('arc', 13, [24, 1], [135, 65], [0.5, 0.98]);
  }
  put('tail', 4, [x - 22, y + 1], [47, 58], [0.81, 0.8], big ? -19 : 0);
  put('legFar', 6, [x - 8, y - 14], [28, 42], [0.61, 0.27], big ? 41 : -14);
  put('handFar', 5, [x + 20, y - 4], [26, 43], [0.42, 0.22], big ? -31 : -62);
  put('body', 2, b, [66, 55], [], big ? 12 : 0);
  put('leg', 6, [x - 21, y - 12], [37, 47], [0.59, 0.27], big ? 51 : 15);
  put('hand', 5, [x + 8, y - 9], [30, 47], [0.4, 0.23], big ? -21 : 6);
  if (!big) put('orb', 7, [41, 16], [32, 32]);
  put('head', big ? 3 : 1, [x + 11, y + 17], [70, 62], [0.42, 0.83], big ? 4 : 0);
}
/** @param {object} kit 关节装配工具 @param {boolean} big 瓶嘴和水流使用同一个局部坐标系 */
function toad({ put, link }, big) {
  const b = big ? [-4, 49] : [1, 33],
    [x, y] = b;
  if (big) {
    put('sprig', 17, [68, 47], [18, 19]);
    const fist = [43, 66],
      angle = 104;
    const gourd = put('flask', 7, fist, [35, 49], [0.51, 0.5], angle);
    put('arc', 15, gourd(0.56, 0.09), [88, 74], [0.33, 0.27], 0);
    link('grip', 9, [x + 21, y + 7], fist, [0.25, 0.5, 0.81, 0.37, 1.38]);
  } else put('gourd', 7, [-33, 41], [37, 53], [0.5, 0.45], -24);
  put('legFar', 5, [x + 18, y - 13], [29, 38], [0.46, 0.27], big ? -44 : -43, true);
  put('body', 2, b, [66, 54]);
  put('leg', 5, [x - 16, y - 12], [32, 39], [0.5, 0.28], big ? 33 : 43);
  put('head', big ? 3 : 1, [x + 3, y + 20], [75, 53], [0.5, 0.77], 0);
  put('hat', 4, [x, y + 58], [85, 45], [0.5, 0.7], -3);
  if (big) put('palm', 8, [x - 20, y + 7], [48, 31], [0.22, 0.55], -4, true);
  else {
    put('handFar', 6, [x + 22, y + 5], [36, 34], [0.22, 0.53], -4, true);
    put('hand', 6, [x - 17, y + 5], [36, 34], [0.22, 0.53], 5);
  }
}
/** @param {object} kit 关节装配工具 @param {boolean} big 双镰各自绕金色腕扣挥动 */
function weasel({ put }, big) {
  const b = big ? [-5, 62] : [0, 36],
    [x, y] = b;
  if (big) put('arc', 18, [21, 62], [128, 113]);
  put('tail', 4, [x - 24, y], [55, 72], [0.74, 0.92], big ? -15 : 4);
  put('scarf', 7, [x + 17, y + 10], [67, 31], [0.9, 0.48], big ? 12 : 22);
  put('legFar', 6, [x - 12, y - 6], [25, 42], [0.5, 0.24], big ? 56 : -7);
  const limb = (far) => {
    const key = far ? 'Far' : '';
    const arm = put(
      'hand' + key,
      5,
      [x + (far ? 23 : 11), y - (far ? 1 : 5)],
      [40, 32],
      [0.26, 0.32],
      big ? (far ? -43 : -29) : far ? 9 : 31,
    );
    put('blade' + key, 8, arm(0.59, 0.48), [41, 19], [0.13, 0.35], big ? (far ? 5 : 12) : far ? 6 : 57);
  };
  limb(true);
  put('body', 2, b, [69, 33], [], big ? 1 : -5);
  put('leg', 6, [x - 21, y - 5], [26, 43], [0.48, 0.25], big ? 68 : 22);
  put('scroll', 9, [x - 5, y + 11], [26, 24], [0.5, 0.54], -22);
  limb(false);
  put('head', big ? 3 : 1, [x + 24, y + 12], [50, 38], [0.38, 0.7], big ? 10 : 0);
}
/**
 * @param {number} id 7 至 11
 * @param {string[]} keys 原件路径索引。两种形态共用原件和纹理，表情、手势独立
 * @returns {object} 常态及觉醒的装配表
 */
module.exports = function spirit(id, keys) {
  const build = (big) => {
    const kit = assembly(keys);
    [drummer, fox, guardian, toad, weasel][id - 7](kit, big);
    return kit.parts;
  };
  return { base: build(false), strike: build(true) };
};
