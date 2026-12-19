'use strict';
const assembly = require('./joints.cjs');

/**
 * 稻荷狐的两套区域附件。原九宫格沿用脸、铃和卷尾，新九宫格补齐胸颈、四肢与披帛。
 * @param {string[]} keys 旧九宫格与法术图的格号索引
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
  keys[28] = 'strike8_guardian';
  sources[keys[28]] = { sheet: '8-guardian', single: true, cell: 0, group: 'beasts' };
  keys[30] = 'strike8_plume';
  sources[keys[30]] = { sheet: '8-plume', single: true, cell: 0, group: 'beasts' };
  keys[29] = 'beast8_wisp';
  sources[keys[29]] = { sheet: 'beast-fx', cell: 2, group: 'beasts' };

  /**
   * @param {boolean} big 九尾形态前爪亮出掌心，狐灵从尾扇上方向前扑出
   * @returns {object} 关节坐标以脚下为零，右、上为正。肘和膝绑定时都垂直向下。
   */
  function build(big) {
    const { parts, put } = assembly(keys);
    if (big) put('guardian', 28, [33, 114], [184, 110]);
    // 常态三根蓬松卷尾。觉醒尾根埋进胯部，逐根改变长短、夹角和粗细，尖端沿弧线展开。
    if (big) {
      const fan = [[99, 94], [77, 100], [55, 103], [34, 110], [12, 105], [-10, 97],
        [-33, 88], [-56, 74], [-80, 65]];
      fan.forEach(([angle, length], i) => {
        put(i ? 'tail' + i : 'tail', 30, [-18, 34], [length, 29 - Math.abs(3 - i) * 1.55],
          [0.91, 0.39], angle);
      });
    } else {
      put('tail', 4, [-18, 34], [68, 64], [0.77, 0.79], 42);
      put('tail1', 5, [-18, 34], [73, 58], [0.8, 0.71], 4);
      put('tail2', 27, [-18, 34], [62, 64], [0.8, 0.8], -52);
    }
    // 远肢压到衣身后面，近肢根部由披帛、颈毛遮挡。后膝前弯，前肘后折。
    for (const far of [true, false]) {
      const suffix = far ? 'Far' : '';
      const hip = far ? -7 : -18, shoulder = far ? 23 : 13;
      put('heel' + suffix, 26, [hip, 18], [16, 23], [0.6, 0.23]);
      put('leg' + suffix, 25, [hip, 33], [26, 27], [0.51, 0.3]);
      put('arm' + suffix, 22, [shoulder, 32], [16, 23], [0.56, 0.23]);
      if (!big || far) put('hand' + suffix, 23, [shoulder, 18], [14, 23], [0.39, 0.23]);
      if (far) put('body', 19, [0, 36], [58, 41]);
    }
    put('ribbon', 21, [5, 46], [45, 24], [0.9, 0.19], -9);
    put('neck', 20, [16, 46], [38, 31], [0.5, 0.25]);
    put('head', big ? 3 : 1, [19, 53], [56, 59], [0.46, 0.85]);
    put('bell', 9, [24, 43], [26, 22], [0.5, 0.14]);
    // 亮掌手伸到铃前，手腕以上仍压在胸毛下方。
    if (big) put('hand', 24, [13, 18], [16, 22], [0.4, 0.81], 180);
    put('spark', 29, [24, 35], [17, 23], [0.5, 0.8]);
    return parts;
  }
  return { base: build(false), strike: build(true) };
};
