'use strict';
const assembly = require('./joints.cjs');

/**
 * 稻荷狐的两套区域附件。以提爪站姿和腾跃原画分别标定头、肩、髋骨与脚底。
 * @param {string[]} keys 头部九宫格与法术图的格号索引
 * @param {object} sources 导出器的原件登记表
 * @returns {{base:object,strike:object,air:object}} 地面站姿、觉醒站姿和离地时换入的爪形
 */
module.exports = function inari(keys, sources) {
  const extra = ['mantle', 'ruff', 'ribbon', 'shoulder', 'paw', 'pad', 'haunch', 'hock', 'whorl'];
  extra.forEach((name, cell) => {
    const path = 'beast8_' + name;
    sources[path] = { sheet: '8-joints', cell, group: 'beasts' };
    keys[19 + cell] = path;
  });
  // 四格稿的最后一格是弯腕备选稿，保留原件，站姿与出击均不用它。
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
    // 肩、髋在左右两侧略微错开，两侧肢段等长。肘膝以下共用原件和尺寸，远近只靠遮挡与明暗区分。
    // 大腿毛尖盖住后膝，前爪上缘藏在胸毛里。站立时四个脚掌都有独立的落点。
    for (const far of [true, false]) {
      const side = far ? 'Far' : '';
      const hip = far ? [-7.5, 43.5] : [-17.5, 41.7];
      const shoulder = far ? [11.5, 43] : [22, 43];
      const knee = [hip[0], hip[1] - 19], elbow = [shoulder[0], shoulder[1] - 17];
      put('heel' + side, 32, knee, [16.6, 31.1], [.55, .197]);
      link('leg' + side, 31, hip, knee, [.641, .284, .213, .752, .935]);
      link('arm' + side, 22, shoulder, elbow, [.644, .238, .50, .854, .72]);
      put('hand' + side, 23, elbow, [14.8, 32.7], [.409, .181]);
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
  // 离地附件直接相对肘、膝定位。先把画稿里的斜肢转回竖轴，动画按同一根骨骼的方向出爪。
  const air = assembly(keys);
  air.put('hand', 24, [0, 0], [15.4, 32.8], [.65, .205], -12);
  air.put('heel', 33, [0, 0], [37.5, 35], [.625, .34], -44);
  return { base: build(false), strike: build(true), air: air.parts };
};
