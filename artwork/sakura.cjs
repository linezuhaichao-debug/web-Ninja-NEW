'use strict';
const assembly = require('./joints.cjs');
/**
 * @param {string[]} keys 角色纹理索引 @param {Function} add 登记完整透明原件
 * @param {object} sources 采样参数 @param {object} base 基础九格、颈根和法术插槽
 * @param {boolean} awake 是否使用祈舞表情和觉醒法术
 * @returns {object} 雪樱两套动作共用的服饰、身形与武器。插槽按从后向前的次序排列。
 */
module.exports = function sakuraCostume(keys, add, sources, base, awake) {
  const { put, link, parts } = assembly(keys);
  const silk = n => add('1-silk', n, 'sakuraSilk' + n);
  const zori = n => add('1-zori', n, 'sakuraZori' + n);
  /** @param {string} sheet 独立透明原件 @param {string} name 图集名 @returns {number} 单件索引 */
  function single(sheet, name) {
    const index = add(sheet, 0, name);
    sources[keys[index]].single = true;
    return index;
  }
  // 两臂共用白樱肩袖与前臂，按远近略收副臂的投影宽度。浅色袖口压住掌根。
  const shoulder = zori(3);
  const sleeve = single('1-hanami', 'sakuraSleeve');
  /** @param {boolean} near 近臂执扇，远臂展掌 @returns {void} 肘与腕的轴心都取在实色内。 */
  function forearm(near) {
    link(near ? 'hand' : 'offHand', sleeve, [0, -13], [0, -27.1],
      [0.166, 0.411, 0.936, 0.278, near ? 1.73 : 1.79]);
  }
  if (awake) parts.blossom = base.blossom;
  parts.lock = base.lock;
  parts.sash = base.sash;
  put('offGrip', add('grips', 1), [0, -13], [14, 10.8], [0.19, 0.54], 90);
  link('offArm', shoulder, [6, 22], [6, 9], [0.5, 0.206, 0.5, 0.825, 0.428]);
  forearm(false);
  // 两片内褶随膝盖开合，脚踝花饰沿胫骨收尾，落点藏在草履圆弧形的后跟内。
  for (const rear of [false, true]) {
    const x = rear ? -6 : 6;
    put(rear ? 'backFoot' : 'foot', zori(1), [rear ? -36 : 28, 8], [15.1, 7.2], [0.26, 0.25]);
    link(rear ? 'backShin' : 'shin', zori(0), [0, -24], [0, -47], [0.53, 0.155, 0.409, 0.906, 0.308]);
    put(rear ? 'backLeg' : 'leg', zori(2), [x, -1], [26, 35.6], [0.496, 0.178], 10);
  }
  put('skirt', silk(2), [0, 4], [54, 43], [0.561, 0.036]);
  put('body', silk(0), [0, 0], [26, 47], [0.516, 0.62]);
  parts.neck = base.neck;
  put('head', awake ? single('1-grace', 'sakuraGrace') : 1, [1.6, 0], [36, 31], [0.56, 0.8]);
  link('arm', shoulder, [-9.8, 16.9], [-9.8, 3.9], [0.5, 0.206, 0.5, 0.825, 0.466]);
  // 腕骨与前臂同轴，便于疾跑换掌。扇骨在手背后绕食指转动，发力时仅改变开度与透视。
  put('edge', add('1-awake', 8, 'sakura8'), [2.39, -7.66], [39, 27.5], [0.497, 0.834]);
  put('grip', add('1-wrist', 0, 'sakuraWrist0'), [0, -12.15], [10.1, 8], [0.14, 0.732], 103);
  forearm(true);
  if (awake) {
    parts.arc = base.arc;
    for (const key of ['head', 'hand', 'arm', 'grip', 'edge', 'body']) sources[parts[key][0]].closeUpScale = 1.75;
  }
  return parts;
};
