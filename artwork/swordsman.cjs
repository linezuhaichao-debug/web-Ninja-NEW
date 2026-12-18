'use strict';
const assembly = require('./joints.cjs');
/**
 * 赤影样板。原件名与各张画稿的格序一一对应。觉醒复用衣甲，替换头、发、
 * 双飘带、副手和刀。武器本身没有粘上手掌，刀柄从拳头后面穿过。
 * @param {number} id 人形编号
 * @param {object} sources 按 Spine 路径索引的原件表
 * @returns {object} 两套形态按远近排列的独立装配表。位置是相对父骨的右、上偏移。
 */
module.exports = function swordsman(id, sources) {
  const keys = [''];
  for (const [suffix, names] of [
    ['', 'head body belt offArm arm forearm grip edge offGrip'],
    ['-step', 'lock sash streamer backLeg leg shin backShin foot backFoot'],
    ['-fire', 'head lock palm sash streamer edge arc cloud spark'],
    ['-face', 'focus shout flinch rest'],
  ]) {
    names.split(' ').forEach((name, cell) => {
      const path = (suffix === '-fire' ? 'strike' : 'c') + id + '_' + name;
      sources[path] = { sheet: id + suffix, cell, group: 'combat' };
      keys.push(path);
    });
  }
  /** @param {boolean} big 是否使用红莲形态 @returns {object} 局部轴心和原件尺寸 */
  function mount(big) {
    const { put, parts } = assembly(keys);
    if (big) {
      put('arc', 25, [58, 64], [134, 144], [0.5, 0.5]);
      put('spark', 27, [-45, 71], [27, 21]);
      put('sparkLow', 27, [-39, 45], [16, 13]);
    }
    // 丝带在领口交叠，两根分别受风，发束的铜环藏在鬓发后方。
    put('streamer', big ? 23 : 12, [-6, 27], big ? [74, 54] : [53, 35], big ? [0.91, 0.3] : [0.944, 0.437]);
    put('sash', big ? 22 : 11, [-6, 27], big ? [83, 58] : [63, 31], big ? [0.91, 0.49] : [0.92, 0.13]);
    put('lock', big ? 20 : 10, [-7.8, 13.4], [39, 29], big ? [0.86, 0.72] : [0.85, 0.69]);
    // 脚踝是独立的控制点，固定脚底时膝盖可弯曲，移步时脚掌也可以蹬地。
    put('foot', 17, [28, 8], [15.2, 11.6], [0.235, 0.325]);
    put('shin', 15, [0, -24], [11.6, 30.7], [0.54, 0.185], -4);
    put('leg', 14, [6, -1], [20, 34], [0.46, 0.165], 6);
    put('backFoot', 18, [-36, 8], [12.2, 12.4], [0.53, 0.362]);
    put('backShin', 16, [0, -24], [11.2, 30.7], [0.52, 0.185], -1);
    put('backLeg', 13, [-6, -1], [20.5, 34], [0.58, 0.165], -10);
    // 远臂持刀，近臂作平衡。屈肘、翻腕、握拳与转刀由四个独立的关节控制。
    put('arm', 5, [8.2, 20], [14, 21.4], [0.5, 0.21]);
    put('hand', 6, [0, -13], [8.2, 19.7], [0.49, 0.16], 4);
    put('edge', big ? 24 : 8, [0, 0], big ? [72, 21.8] : [59, 11.9], big ? [0.131, 0.704] : [0.143, 0.47]);
    put('grip', 7, [0, -17.4], [10.6, 13.4], [0.5, 0.68]);
    put('body', 2, [0, 0], [26.5, 33.4], [0.5, 0.91]);
    put('belt', 3, [0, 1], [34, 22.6], [0.5, 0.265]);
    put('head', big ? 19 : 1, [1.6, 27.5], [34.6, 31.4], big ? [0.51, 0.875] : [0.515, 0.865]);
    put('offArm', 4, [-8, 20.4], [14.7, 21.4], [0.5, 0.21]);
    put('offHand', 6, [0, -13], [8.2, 19.7], [0.49, 0.16], 4);
    if (big) put('palm', 21, [0, -15.5], [21, 18.5], [0.18, 0.71], 103);
    else put('offGrip', 9, [0, -16.7], [10.2, 13.6], [0.47, 0.59]);
    if (big) put('cloud', 26, [0, 52], [157, 148]);
    return parts;
  }
  const faces = assembly(keys);
  ['focus', 'shout', 'flinch', 'rest'].forEach((name, i) =>
    faces.put(name, 28 + i, [1.6, 27.5], [34.6, 31.4], [0.515, 0.865]),
  );
  return { base: mount(false), strike: mount(true), faces: faces.parts };
};
