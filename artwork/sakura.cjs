'use strict';
const assembly = require('./joints.cjs');
/**
 * @param {string[]} keys 角色纹理索引 @param {Function} add 登记完整透明原件
 * @param {object} sources 采样参数 @param {object} base 颈根和法术插槽
 * @returns {object} 雪樱的花衣、整只前臂和花靴。插槽按从后向前的次序排列。
 */
module.exports = function sakuraCostume(keys, add, sources, base) {
  const { put, link, parts } = assembly(keys);
  const tile = (n) => add('1-awake', n, 'sakura' + n);
  const arm = (n) => add('1-arms', n, 'sakuraArm' + n);
  const leg = (n) => add('1-legs', n, 'sakuraLeg' + n);
  parts.blossom = base.blossom;
  put('lock', tile(2), [-9, 19], [64, 48], [0.908, 0.333]);
  put('sash', tile(3), [-7, 2], [62, 44], [0.895, 0.1]);
  // 小腿从膝下逐渐收窄。让踝点深入靴筒，由前层金边与樱结盖住绑腿末端。
  for (const rear of [false, true]) {
    const x = rear ? -6 : 6;
    link(rear ? 'backLeg' : 'leg', leg(0), [x, -1], [x, -25], [0.54, 0.18, 0.62, 0.89, 0.46]);
    link(rear ? 'backShin' : 'shin', leg(1), [0, -24], [0, -47], [0.59, 0.135, 0.375, 0.92, 0.36]);
    put(rear ? 'backFoot' : 'foot', leg(2), [rear ? -36 : 28, 8], [17.2, 12.9], [0.302, 0.305]);
  }
  // 以整件的肘心、掌心确定轴线，袖口和手指之间没有需要旋转的接缝。
  link('offArm', arm(1), [7, 15], [7, 2], [0.5, 0.215, 0.5, 0.85, 0.533]);
  link('offHand', arm(3), [0, -13], [0, -31.5], [0.123, 0.418, 0.668, 0.477, 1.916]);
  put('body', tile(1), [0, 0], [49, 51], [0.5, 0.422]);
  parts.neck = [...base.neck];
  parts.neck[2] = 17.5;
  put('head', tile(0), [1.6, 0], [41, 38], [0.535, 0.84]);
  sources[parts.head[0]].closeUpScale = 1.62;
  link('arm', arm(0), [-9.8, 14.6], [-9.8, 1.6], [0.5, 0.219, 0.5, 0.841, 0.568]);
  put('edge', tile(8), [0, 0], [61, 43], [0.497, 0.833]);
  link('hand', arm(2), [0, -13], [0, -31.5], [0.142, 0.3, 0.856, 0.337, 1.96]);
  parts.arc = base.arc;
  return parts;
};
