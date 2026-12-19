'use strict';
const assembly = require('./joints.cjs');

/**
 * 稻荷狐的两套区域附件。以提爪站姿和腾跃原画分别标定头、肩、髋骨与脚底。
 * @param {string[]} keys 头部九宫格与法术图的格号索引
 * @param {object} sources 导出器的原件登记表
 * @returns {{base:object,strike:object}} 各形态按从后至前排列的插槽与中立轴心
 */
module.exports = function inari(keys, sources) {
  const extra = ['mantle', 'ruff', 'ribbon', 'shoulder', 'paw', 'pad', 'haunch', 'hock', 'whorl'];
  extra.forEach((name, cell) => {
    const path = 'beast8_' + name;
    sources[path] = { sheet: '8-joints', cell, group: 'beasts' };
    keys[19 + cell] = path;
  });
  // 小腿与抬爪按受力状态单列，站姿横掌着地，腾跃时伸直脚尖。
  ['beast8_thigh', 'beast8_ankle', 'strike8_kick', 'beast8_curl'].forEach((path, cell) => {
    sources[path] = { sheet: '8-paws', cell, group: 'beasts' };
    keys[31 + cell] = path;
  });
  keys[28] = 'strike8_guardian';
  sources[keys[28]] = { sheet: '8-guardian', single: true, cell: 0, group: 'beasts' };
  keys[30] = 'strike8_plume';
  sources[keys[30]] = { sheet: '8-plume', single: true, cell: 0, group: 'beasts' };
  keys[29] = 'beast8_wisp';
  sources[keys[29]] = { sheet: 'beast-fx', cell: 2, group: 'beasts' };

  /**
   * @param {boolean} big 九尾形态前爪向前伸展，狐灵从尾扇上方向前扑出
   * @returns {object} 关节坐标以脚下为零，右、上为正。肘和膝绑定时都垂直向下。
   */
  function build(big) {
    const { parts, put, link } = assembly(keys);
    const root = [-19, 45];
    if (big) put('guardian', 28, [33, 114], [184, 110]);
    // 常态三根蓬松卷尾。觉醒尾根埋进胯部，逐根改变长短、夹角和粗细，尖端沿弧线展开。
    if (big) {
      const fan = [[99, 94], [77, 100], [55, 103], [34, 110], [12, 105], [-10, 97],
        [-33, 88], [-56, 74], [-80, 65]];
      fan.forEach(([angle, length], i) => {
        put(i ? 'tail' + i : 'tail', 30, root, [length, 29 - Math.abs(3 - i) * 1.55],
          [0.91, 0.39], angle);
      });
    } else {
      put('tail', 4, root, [61, 56], [.82, .81], 46);
      put('tail1', 5, root, [64, 46], [.83, .71], 11);
      put('tail2', 27, root, [52, 53], [.81, .855], -38);
    }
    // 骨骼沿局部竖轴绑定。link 通过原稿上的两个实际关节换算预转角，保留大腿斜收和肘后的毛尖。
    // 后肢先放小腿再画上段，以毛尖盖住转轴。远肢藏进腹下，近侧肩根交给披帛和胸毛遮挡。
    for (const far of [true, false]) {
      const side = far ? 'Far' : '';
      const hip = far ? -5 : -12, shoulder = far ? 14 : 18;
      const thigh = far ? 18.5 : 19.5;
      // 近侧后足沿胫骨伸直，远侧踝保留折角。两足交叠时仍能区分发力腿与支撑腿。
      if (big && !far) put('heel', 33, [hip, 42 - thigh], [25.5, 25], [.765, .199], -39);
      else put('heel' + side, 32, [hip, 42 - thigh], [15.6, 30.1], [.55, .197]);
      link('leg' + side, 31, [hip, 42], [hip, 42 - thigh], [.641, .284, .213, .752, .935]);
      link('arm' + side, 22, [shoulder, 43], [shoulder, 26], [.644, .238, .50, .854, .72]);
      if (far) put('handFar', 23, [shoulder, 26], [16.6, 32.4], [.409, .181]);
      else if (big) put('hand', 24, [shoulder, 26], [19, 32], [.65, .205], -18);
      else put('hand', 34, [shoulder, 26], [31.6, 24.5], [.296, .342], 55);
      if (far) put('body', 19, [0, 42], [56, 28]);
    }
    put('neck', 20, [20, 56], [41, 44], [.45, .308]);
    put('ribbon', 21, [24, 54], [42, 24], [.836, .214], 2);
    if (big) put('head', 3, [24, 62], [61, 46], [.55, .836]);
    else put('head', 1, [23, 62], [52, 51], [.535, .857]);
    put('bell', 9, [32, 53], [15.2, 19.6], [.5, .162]);
    put('spark', 29, [32, 44], [17, 23], [.5, .8]);
    return parts;
  }
  return { base: build(false), strike: build(true) };
};
