'use strict';
const assembly = require('./joints.cjs');

/**
 * 按原稿顺序登记踏爪、腾空掌、觉醒外装与独立兽灵。两套骨架可以共用部件。
 * @param {number} id 雪狛 9 或镰鼬 11
 * @param {string[]} keys 基础件和特效件后的索引从 19 开始
 * @param {object} sources 图集与散件共用的原画登记
 * @returns {object} 按遮挡顺序分别组装起手、显形和空中附件
 */
module.exports = function hunt(id, keys, sources) {
  const snow = id === 9;
  const add = (sheet, names) => names.split(' ').forEach((name, cell) => {
    const key = (sheet === 'joints' ? 'beast' : 'strike') + id + '_' + name;
    keys.push(key);
    sources[key] = { sheet: id + '-' + sheet, cell, group: 'beasts' };
  });
  add('joints', 'thigh upper shin sole kick brace stride reach ' + (snow ? 'ice' : 'hook'));
  add('mantle', snow ? 'head plume pawGuard cuirass' : 'head plume stole moon');
  add('avatar-fx', 'avatar');
  Object.assign(sources[keys[32]], { single: true, closeUpScale: .66 });

  /** @param {boolean} big 觉醒展开肩甲或风刃 @returns {object} 具备独立腕部、跗关节的绑定姿势 */
  function build(big) {
    const { parts, put, link } = assembly(keys);
    if (big) {
      if (snow) put('clawFar', 30, [100, 83], [76, 70], [.22, .27], 10);
      put('avatar', 32, [23, 113], snow ? [169, 108] : [185, 102], [.49, .5]);
      if (snow) put('claw', 30, [64, 74], [89, 82], [.22, .27]);
    }
    const level = snow ? 36 : 32;
    if (big) put('tail', 29, [-26, level + 2], snow ? [68, 74] : [77, 79], [.8, .86], -6);
    else if (snow) put('tail', 4, [-26, 36], [50, 55], [.79, .78], 10);
    else put('tail', 4, [-27, 35], [57, 66], [.8, .90], -6);
    if (snow && big) put('crystalFar', 27, [-21, 47], [38, 43], [.50, .85], -38);
    if (!snow) put('scarf', big ? 30 : 7, [24, 43], big ? [88, 41] : [64, 32], [.88, .52], 13);

    // 同一侧的腕镰装在护腕的金轴上，柄藏于爪上，刃口向外露出。
    for (const far of [true, false]) {
      const side = far ? 'Far' : '';
      const hip = far ? [-16, level] : [-24, level];
      const knee = far ? [-8, 23] : [-34, 21];
      const hock = far ? [-23, 16] : [-51, 16.45];
      const shank = snow ? [1.04, 1] : [1.17, 1.08];
      put('heel' + side, 22, hock, [snow ? 21 : 19.5, far ? 19.8 : 20.6], [.29, .195]);
      link('calf' + side, 21, knee, hock, [.78, .22, .18, .84, shank[1]]);
      link('leg' + side, 19, hip, knee, [.72, .29, .27, .72, shank[0]]);
      const shoulder = far ? [19, level - 1] : [24, level - 1];
      const elbow = far ? [7, 21] : [32, 21];
      link('arm' + side, 20, shoulder, elbow, [.72, .26, .26, .73, 1]);
      const hand = far
        ? put('handFar', 24, elbow, [snow ? 19.5 : 17, 26], [.34, .19])
        : put('hand', 25, elbow, [snow ? 26 : 25, 25.5], [.20, .176]);
      if (far) put('body', 2, [0, level + 2], snow ? [78, 44] : [76, 35], [.50, .5], -3);
      if (!snow) {
        const wrist = far ? hand(.41, .65) : hand(.65, .71);
        put('blade' + side, big ? 31 : 27, wrist, big ? [53, 44] : [39, 25],
          big ? [.112, .685] : [.154, .325], far ? -2 : -8);
      }
    }
    if (snow) {
      if (big) put('crystal', 31, [-3, 44], [55, 55], [.54, .76], -9);
      put('head', big ? 28 : 1, [27, 51], big ? [69, 65] : [60, 56], [.39, .7], -4);
      put('charm', 8, [27, 33], [9, 14], [.5, .12]);
      put('orb', 7, [67, 16], [21, 21]);
    } else {
      put('scroll', 9, [-6, 44], [24, 22], [.43, .53], -10);
      put('head', big ? 28 : 1, [31, 45], big ? [56, 48] : [51, 41], [.39, .69]);
    }
    return parts;
  }

  // 蹬地后改为展趾。镰鼬保留带金环的前腕，金轴与镰柄在挥动中始终重合。
  const air = assembly(keys);
  for (const side of ['', 'Far']) {
    air.put('heel' + side, 23, [0, 0], [23, 24], [.75, .23], -10);
    if (snow) air.put('hand' + side, 26, [0, 0], [27, 25], [.19, .20], side ? 20 : 0);
  }
  return { base: build(false), strike: build(true), air: air.parts };
};
