'use strict';
const assembly = require('./joints.cjs');
/**
 * @param {string[]} keys 角色纹理索引 @param {Function} add 登记完整透明原件
 * @param {object} sources 采样参数 @param {object} base 颈根和法术插槽
 * @returns {object} 雪樱的花衣、执扇手和软底舞鞋。插槽按从后向前的次序排列。
 */
module.exports = function sakuraCostume(keys, add, sources, base) {
  const { put, link, parts } = assembly(keys);
  const tile = (n) => add('1-awake', n, 'sakura' + n);
  const arm = (n) => add('1-arms', n, 'sakuraArm' + n);
  const leg = (n) => add('1-legs', n, 'sakuraLeg' + n);
  const joint = (n) => add('1-wrist', n, 'sakuraWrist' + n);
  parts.blossom = base.blossom;
  put('lock', tile(2), [-9, 19], [64, 48], [0.908, 0.333]);
  put('sash', tile(3), [-7, 2], [62, 44], [0.895, 0.1]);
  // 金踝带固定在小腿上。鞋在踝带下方绕圆弧形鞋跟转动，踝带不会跟脚背一起倾斜。
  for (const rear of [false, true]) {
    const x = rear ? -6 : 6;
    link(rear ? 'backLeg' : 'leg', leg(0), [x, -1], [x, -25], [0.54, 0.18, 0.62, 0.89, 0.46]);
    link(rear ? 'backShin' : 'shin', joint(2), [0, -24], [0, -47], [0.54, 0.14, 0.46, 0.914, 0.352]);
    put(rear ? 'backFoot' : 'foot', joint(3), [rear ? -36 : 28, 8], [16.4, 8.2], [0.2, 0.365]);
  }
  // 副手连到袖口，指尖跟随前臂。
  link('offArm', arm(1), [7, 15], [7, 2], [0.5, 0.215, 0.5, 0.85, 0.507]);
  link('offHand', arm(3), [0, -13], [0, -31.5], [0.123, 0.418, 0.668, 0.477, 1.916]);
  put('body', tile(1), [0, 0], [49, 51], [0.5, 0.422]);
  parts.neck = [...base.neck];
  parts.neck[2] = 17.5;
  put('head', tile(0), [1.6, 0], [41, 38], [0.535, 0.84]);
  sources[parts.head[0]].closeUpScale = 1.62;
  // 扇骨由食指一侧伸出，四指叠在扇柄上。手腕藏在前景的金镯里，转腕时扇钉随手走。
  put('edge', tile(8), [7.9, 4.55], [61, 43], [0.497, 0.825]);
  put('grip', joint(0), [0, -12.9], [11.75, 9.25], [0.14, 0.732]);
  link('arm', arm(0), [-9.8, 14.6], [-9.8, 1.6], [0.5, 0.219, 0.5, 0.841, 0.554]);
  link('hand', joint(1), [0, -13], [0, -26.6], [0.21, 0.455, 0.907, 0.5, 2.05]);
  sources[parts.grip[0]].closeUpScale = 1.75;
  parts.arc = base.arc;
  return parts;
};
