'use strict';
const assembly = require('./joints.cjs');

/**
 * 稻荷狐采用低重心侧姿。双脚从画稿上的支点起算，关节坐标以脚下为零，右、上为正。
 * @param {string[]} keys 体态九宫格和法术原件的格号索引
 * @param {object} sources 导出器的原件登记表
 * @returns {{base:object,strike:object,air:object}} 狐火、九尾流火的装配表及伸爪原件
 */
module.exports = function inari(keys, sources) {
  // 前腿和离地爪取自关节九宫格。后腿承重部分独立绘制，膝后毛尖须覆盖跗骨接缝。
  const joints = ['thigh', 'shoulder', 'shin', 'ankle', 'brace', 'kick', 'reach', 'paw', 'pad'];
  const stance = ['thigh', 'shin', 'ankle', 'brace'];
  joints.forEach((name, cell) => {
    const path = (name === 'kick' ? 'strike8_' : 'beast8_') + name;
    const pose = stance.indexOf(name);
    sources[path] = { sheet: pose < 0 ? '8-joints' : '8-paws', cell: pose < 0 ? cell : pose, group: 'beasts' };
    keys[19 + cell] = path;
  });
  keys[28] = 'strike8_guardian';
  sources[keys[28]] = { sheet: '8-guardian', single: true, cell: 0, group: 'beasts' };
  keys[29] = 'beast8_wisp';
  sources[keys[29]] = { sheet: 'beast-fx', cell: 2, group: 'beasts' };
  keys[30] = 'strike8_plume';
  sources[keys[30]] = { sheet: '8-plume', single: true, cell: 0, group: 'beasts' };

  /**
   * @param {boolean} big 觉醒表情、尾扇与狐灵
   * @returns {object} 插槽由后到前排列。膝在跗关节前方，远侧腿压在腹线之后。
   */
  function build(big) {
    const { parts, put, link } = assembly(keys);
    const root = [-26, 39];
    if (big) {
      put('guardian', 28, [33, 114], [184, 110]);
      const fan = [[99, 94], [77, 100], [55, 103], [34, 110], [12, 105], [-10, 97],
        [-33, 88], [-56, 74], [-80, 65]];
      fan.forEach(([angle, length], i) => {
        put(i ? 'tail' + i : 'tail', 30, root, [length, 29 - Math.abs(3 - i) * 1.55],
          [.91, .39], angle);
      });
    } else {
      // 三条尾巴沿背线向上、向后和向下错开。尾根没入臀侧，红色尾尖彼此留空。
      put('tail', 7, root, [35, 45], [.87, .91], 3);
      put('tail1', 8, root, [56, 32], [.911, .72], 6);
      put('tail2', 9, root, [66, 34], [.9, .135], 13);
    }
    for (const far of [true, false]) {
      const side = far ? 'Far' : '';
      // 后腿按髋、膝、跗、趾四个受力点分三段。用不同角度的踏爪保持脚掌与地面平行。
      const hip = far ? [-17.5, 36.2] : [-22.5, 36.4];
      const knee = far ? [-8, 24.8] : [-34.5, 21.8];
      const hock = far ? [-23, 17.68] : [-50.8, 18.6];
      if (far) put('heelFar', 23, hock, [19.8, 20.8], [.244, .151]);
      else put('heel', 22, hock, [23.2, 22.4], [.826, .169]);
      link('calf' + side, 21, knee, hock, [.805, .324, .245, .642, 1.82]);
      link('leg' + side, 19, hip, knee, [.742, .321, .298, .74, 1.45]);
      // 远侧前腿托住胸廓，近侧斜探。前臂的肉垫与爪尖按画稿的透视分别落地。
      const shoulder = far ? [21.5, 34] : [25, 33];
      const elbow = far ? [12, 24.3] : [32, 21.1];
      link('arm' + side, 20, shoulder, elbow, [.737, .265, .307, .672, 1.09]);
      if (far) put('handFar', 26, elbow, [14.6, 28.6], [.368, .143]);
      else put('hand', 25, elbow, [31.4, 25.1], [.12, .15]);
      if (far) put('body', 3, [0, 32], [70, 29], [.504, .5]);
    }
    put('ribbon', 5, [31, 38], [53, 18], [.92, .619], 9);
    put('neck', 4, [25, 32], [41, 36], [.53, .49]);
    if (big) put('head', 2, [39, 41.5], [51.8, 35], [.37, .711]);
    else put('head', 1, [39, 42], [47.5, 41.2], [.365, .692]);
    put('bell', 6, [37, 30], [9.6, 11], [.5, .108]);
    put('spark', 29, [37, 24], [14, 19], [.5, .8]);
    return parts;
  }

  // 同一伸爪画稿按四肢各自的入射角定位，伸展时腕踝不会因为换图改变方向。
  const air = assembly(keys);
  air.put('hand', 27, [0, 0], [36, 27.8], [.211, .234], 3);
  air.put('handFar', 27, [0, 0], [35, 27], [.26, .274], 50);
  air.put('heel', 24, [0, 0], [28, 24], [.636, .357], -17);
  air.put('heelFar', 24, [0, 0], [28, 24], [.565, .421], -68);
  return { base: build(false), strike: build(true), air: air.parts };
};
