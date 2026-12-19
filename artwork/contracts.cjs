'use strict';
const assembly = require('./joints.cjs');

/**
 * 以髋、踝组装承重腿。脚掌父骨以踝为轴，接地时可相对大腿反转。
 * @param {object} kit 关节装配工具
 * @param {boolean} frog 使用蛙蹼和外折的腿根
 * @returns {void} 远足先画，近足独立蹬地
 */
function feet({ put, link }, frog) {
  for (const far of [true, false]) {
    const side = far ? 'Far' : '';
    const hip = frog ? [far ? 17 : -17, 25] : [far ? 7 : -22, 27];
    const ankle = frog ? [far ? 26 : -26, 13.5] : [far ? 10 : -27, 13.5];
    link('leg' + side, 25, hip, ankle, frog ? [.5,.24,.54,.74,1.07] : [.52,.23,.30,.84,.79]);
    put('foot' + side, 26, ankle, frog ? [24, 18] : [21, 18], [.26, .25], 0, frog && !far);
  }
}

/**
 * 以水平向右为手臂的零度，肩斜切入衣内，肘和手心是前臂的两个转点。
 * @param {object} kit 图集装配工具 @param {boolean} far 远侧手
 * @param {boolean} frog 蛙仙的袖子略宽，指尖需在身前会合
 * @returns {number[]} 拳心坐标，武器和手型都装在这里
 */
function sleeve({ link }, far, frog) {
  const side = far ? 'Far' : '';
  const [x, y] = frog ? [far ? 22 : -22, 40] : [far ? 13 : -25, 52];
  const mid = [x + 18, y], end = [x + 36, y];
  link('arm' + side, 19, [x, y], mid, [.295, .26, .684, .728, .94]);
  link('fore' + side, 20, mid, end, [.24, .26, .809, .80, 1.02]);
  return end;
}

/**
 * @param {object} kit 轴心、附件和两点定向工具
 * @param {boolean} big 觉醒装入五面悬鼓、火绳、头带与双金槌
 * @returns {void} 主鼓置于两手之后，槌杆在拳内，两个槌头都露在鼓皮上方
 */
function drummer(kit, big) {
  const { put } = kit;
  if (big) {
    put('halo', 32, [0, 84], [177, 165]);
    for (const [i, name] of ['echoL', 'echoLeft', 'echo', 'echoRight', 'echoR'].entries()) {
      const a = (i - 2) * .774;
      const w = i === 2 ? 42 : 36;
      put(name, 30, [77 * Math.sin(a), 80 + 75 * Math.cos(a)], [w, w * 1.2], [.5, .39], (i - 2) * 6);
    }
  }
  put('tail', big ? 29 : 4, [-24, 33], big ? [69, 78] : [54, 58], [.786, .77]);
  feet(kit, false);
  put('body', big ? 24 : 2, [-7, 43], [54, 52]);
  if (big) put('ribbon', 31, [-12, 75], [79, 38], [.874, .33]);
  put('head', big ? 28 : 1, [0, 61], big ? [63, 58] : [56, 47], [.47, .78]);
  put('drum', big ? 27 : 7, [34, 0], big ? [58, 55] : [49, 47], [.5, 1]);
  for (const far of [true, false]) {
    const side = far ? 'Far' : '';
    const center = sleeve(kit, far, false);
    put('stick' + side, big ? 23 : 22, center, big ? [22, 53] : [13, 48], [.5, .605]);
    put('hand' + side, 21, center, [14, 16], [.5, .56], 0, far);
  }
}

/**
 * @param {object} kit 附件装配工具
 * @param {boolean} big 回春时从背上的朱瓢切换到手中玉瓢
 * @returns {void} 荷叶笠压住额头，莲台在脚下，握壶手压在壶腹的后侧
 */
function toad(kit, big) {
  const { put } = kit;
  if (big) {
    put('lotus', 32, [0, 0], [182, 71], [.5, .406]);
    put('bud', 27, [-70, 10], [34, 39], [.5, .85], -27);
    put('budFar', 27, [68, 10], [32, 37], [.5, .85], 24);
    put('ribbon', 31, [-19, 48], [71, 42], [.85, .32], 8);
  } else put('gourd', 7, [-32, 35], [36, 49], [.5, .52], -24);
  feet(kit, true);
  put('body', big ? 30 : 2, [0, 34], big ? [68, 54] : [63, 50]);
  put('head', big ? 28 : 1, [4, 53], big ? [74, 56] : [66, 53], [.49, .76]);
  put('hat', big ? 29 : 4, [2, 92], big ? [92, 55] : [82, 46], [.5, .69], -5);
  for (const far of [true, false]) {
    const center = sleeve(kit, far, true);
    if (!big) put(far ? 'handFar' : 'hand', 21, center, [14, 24], [.5, .80], 0, far);
    else if (far) {
      put('flask', 24, center, [54, 66], [.226, .65]);
      put('grip', 23, center, [18, 19], [.47, .52]);
    } else put('palm', 22, center, [31, 29], [.61, .832], 0, true);
  }
}

/**
 * @param {number} id 契约兽编号 @param {string[]} keys 前九格为原稿，10 至 18 预留给特效
 * @param {object} sources 共用原画登记。新增的四格表情替代旧版张嘴头部，导出仍称为 head
 * @returns {object} 分段承重、独立手腕的普通和觉醒装配
 */
module.exports = function contract(id, keys, sources) {
  const hunt = id === 9 || id === 11;
  const drum = id === 7;
  const add = (sheet, names) => names.split(' ').forEach((name, cell) => {
    const key = (sheet === 'joints' ? 'beast' : 'strike') + id + '_' + name;
    keys.push(key);
    sources[key] = { sheet: id + '-' + sheet, cell, group: 'beasts' };
  });
  if (hunt) return require('./hunt.cjs')(id, keys, sources, add);
  add('joints', drum ? 'sleeve fore fist baton thunder coat thigh sole festival'
    : 'sleeve fore seal spread fist jade thigh sole bud');
  add('mantle', drum ? 'head flame festival ribbon' : 'head cap coat ribbon');
  add(drum ? 'halo-fx' : 'lotus-fx', drum ? 'halo' : 'throne');
  Object.assign(sources[keys[32]], { single: true, closeUpScale: drum ? .58 : .65 });
  const build = big => {
    const kit = assembly(keys);
    (drum ? drummer : toad)(kit, big);
    return kit.parts;
  };
  return { base: build(false), strike: build(true) };
};
