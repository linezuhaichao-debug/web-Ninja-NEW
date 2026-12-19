'use strict';
const assembly = require('./joints.cjs');
/**
 * @param {string[]} keys 雪樱原件索引 @param {Function} add 登记独立觉醒透明件
 * @param {object} sources 图集采样参数 @returns {object} 保留双腿、颈根和握拳，重绑花衣和长袖。
 * 新稿第八格的鞋与小腿是一体，沿用原本可分别旋转的踝和鞋，落地时鞋底仍然着地。
 */
module.exports = function sakuraCostume(keys, add, sources) {
  const { put, link, parts } = assembly(keys);
  const tile = (n) => add('1-awake', n, 'sakura' + n);
  put('head', tile(0), [1.6, 0], [41, 38], [0.535, 0.84]);
  sources[parts.head[0]].closeUpScale = 1.62;
  put('body', tile(1), [0, 0], [49, 51], [0.5, 0.422]);
  put('lock', tile(2), [-9, 19], [64, 48], [0.908, 0.333]);
  put('sash', tile(3), [-7, 2], [62, 44], [0.895, 0.1]);
  for (const near of [true, false]) {
    const x = near ? -7 : 7;
    // 袖口靠右，垂布留在小臂外侧。旋转中心取袖口内的腕骨，不取布料下缘。
    link(near ? 'arm' : 'offArm', tile(4), [x, 16], [x, 3], [0.59, 0.14, 0.39, 0.86, 0.68]);
    link(near ? 'hand' : 'offHand', tile(5), [0, -13], [0, -26.5], [0.61, 0.1, 0.82, 0.66, 0.97]);
  }
  put('offGrip', tile(6), [0, -13.5], [19, 16], [0.14, 0.49], 90);
  put('edge', tile(8), [0, -4.96], [61, 43], [0.497, 0.833]);
  return parts;
};
