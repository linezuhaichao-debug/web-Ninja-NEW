'use strict';
const assembly = require('./joints.cjs');
/**
 * @param {string[]} keys 角色纹理索引 @param {Function} add 登记完整透明原件
 * @param {object} sources 采样参数 @param {object} base 颈根和法术插槽
 * @param {boolean} awake 是否穿觉醒花衣
 * @returns {object} 雪樱的花衣、执扇手和草履。插槽按从后向前的次序排列。
 */
module.exports = function sakuraCostume(keys, add, sources, base, awake) {
  const { put, link, parts } = assembly(keys);
  const tile = (n) => add('1-awake', n, 'sakura' + n);
  const arm = (n) => add('1-arms', n, 'sakuraArm' + n);
  const silk = (n) => add('1-silk', n, 'sakuraSilk' + n);
  const zori = (n) => add('1-zori', n, 'sakuraZori' + n);
  const joint = (n) => add('1-wrist', n, 'sakuraWrist' + n);
  if (awake) {
    parts.blossom = base.blossom;
    put('lock', tile(2), [-9, 19], [64, 48], [0.908, 0.333]);
    put('sash', tile(3), [-7, 2], [62, 44], [0.895, 0.1]);
  } else {
    parts.lock = base.lock;
    parts.sash = base.sash;
    // 常态沿用旧袖的肩宽与臂长，肘窝都由完整的袖峰收口。掌根压在金镯后面。
    put('offGrip', add('grips', 1), [0, -13], [14, 10.8], [0.19, 0.54], 90);
    link('offArm', zori(3), [6, 22], [6, 9], [0.5, 0.206, 0.5, 0.825, 0.428]);
    link('offHand', joint(1), [0, -13], [0, -26.4], [0.21, 0.455, 0.907, 0.5, 2.23]);
  }
  // 两片内褶随膝盖开合，保持原腿长。脚踝花饰沿胫骨收尾，落点藏在草履圆弧形的后跟内。
  for (const rear of [false, true]) {
    const x = rear ? -6 : 6;
    put(rear ? 'backFoot' : 'foot', zori(1), [rear ? -36 : 28, 8],
      [15.1, 7.2], [0.26, 0.25]);
    link(rear ? 'backShin' : 'shin', zori(0), [0, -24], [0, -47], [0.53, 0.155, 0.409, 0.906, 0.308]);
    put(rear ? 'backLeg' : 'leg', zori(2), [x, -1], [26, 35.6], [0.496, 0.178], 10);
  }
  // 腰头藏入腰封，前裾从两腿间垂下。上衣和裙身可相对旋转。
  put('skirt', silk(awake ? 3 : 2), [0, 4], [54, 43], [awake ? 0.555 : 0.561, 0.036]);
  if (!awake) {
    put('body', silk(0), [0, 0], [26, 47], [0.516, 0.62]);
    parts.neck = base.neck;
    parts.head = base.head;
    link('arm', zori(3), [-8.5, 19.5], [-8.5, 6.5], [0.5, 0.206, 0.5, 0.825, 0.466]);
    // 常态的腕骨与前臂同轴，方便疾跑换掌。执扇手背的偏角在附件上抵消，扇钉在食指外侧。
    put('edge', 9, [2.39, -7.66], [39, 26], [0.492, 0.857]);
    put('grip', joint(0), [0, -12.15], [10.1, 8], [0.14, 0.732], 103);
    link('hand', joint(1), [0, -13], [0, -26.6], [0.21, 0.455, 0.907, 0.5, 2.25]);
    return parts;
  }
  // 副手连到袖口，指尖跟随前臂。
  link('offArm', arm(1), [7, 15], [7, 2], [0.5, 0.215, 0.5, 0.85, 0.507]);
  link('offHand', arm(3), [0, -13], [0, -31.5], [0.123, 0.418, 0.668, 0.477, 1.916]);
  put('body', silk(1), [0, 0], [27, 39], [0.52, 0.566]);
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
