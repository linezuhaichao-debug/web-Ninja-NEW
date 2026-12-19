'use strict';
const assembly = require('./joints.cjs');

/**
 * 双手以掌心定位槌柄。近槌的球心向右下落在鼓皮左半，远槌反向落在右半。
 * @param {object} kit 轴心、附件和两点定向工具
 * @param {boolean} big 觉醒时在身后多装三面空中祭鼓
 * @returns {void} 按远鼓、尾巴、身体、主鼓、近臂的遮挡关系登记部件
 */
function drummer({ put, link }, big) {
  if (big) {
    put('echoL', 7, [-57, 81], [32, 33], [], -18);
    put('echoR', 7, [54, 92], [32, 33], [], 18);
    put('echo', 7, [-10, 121], [39, 40]);
  }
  put('tail', 4, [-25, 34], [57, 62], [.78, .68], -5);
  put('legFar', 5, [8, 26.15], [24, 33], [.5, .21]);
  put('leg', 5, [-24, 26], [26, 34], [.5, .235], 0, true);
  put('stickFar', 8, [35, 61], [14, 46], [.51, .58], 17);
  link('handFar', 6, [15, 51], [35, 61], [.32, .25, .75, .78, .925]);
  put('body', 2, [-5, 41], [54, 51]);
  put('head', big ? 3 : 1, [1, 59], [57, 51], [.47, .78]);
  put('drum', 7, [25, 0], [43, 43], [.5, 1]);
  put('stick', 8, [-27, 70], [14, 47], [.51, .58], -23);
  link('hand', 9, [-23, 51], [-27, 70], [.65, .24, .29, .79, .787]);
}

/**
 * 荷叶笠挂在头骨上。结印手型与倾葫芦的手型分别装配，瓶颈挂点跟随握拳的手。
 * @param {object} kit 附件装配工具
 * @param {boolean} big 仙瓢回春改用正握、开掌和莲台
 * @returns {void} 折起的蛙腿支住宽身，两只脚的肉垫与脚底原点对齐
 */
function toad({ put, link }, big) {
  if (big) {
    put('lotus', 10, [0, 1], [118, 53], [.5, .76]);
    put('flask', 7, [50, 41], [34, 46], [.48, .48], 10);
    link('grip', 9, [24, 37], [50, 41], [.25, .48, .78, .4, 1.34]);
  } else put('gourd', 7, [-33, 36], [36, 49], [.48, .48], -26);
  put('legFar', 5, [19, 23.22], [28, 33], [.48, .30], 0, true);
  put('leg', 5, [-18, 23], [29, 34], [.48, .32]);
  put('body', 2, [0, 33], [63, 50]);
  put('head', big ? 3 : 1, [4, 53], [68, 54], [.5, .76]);
  put('hat', 4, [1, 96], [84, 46], [.5, .66], -4);
  if (big) put('palm', 8, [-21, 36], [45, 32], [.23, .5], 6, true);
  else {
    put('handFar', 6, [23, 34], [32, 32], [.255, .59], -5, true);
    put('hand', 6, [-14, 34], [32, 32], [.26, .59], 6);
  }
}

/**
 * @param {number} id 契约兽编号
 * @param {string[]} keys 原画九格的名称索引，10 是独立特效件
 * @param {object} sources 合图和散件的共用登记表
 * @returns {object} 按实际遮挡排好的常态和觉醒装配表
 */
module.exports = function contract(id, keys, sources) {
  if (id === 9 || id === 11) return require('./hunt.cjs')(id, keys, sources);
  const prop = id === 10 && ['lotus', 7];
  if (prop) {
    keys[10] = 'strike' + id + '_' + prop[0];
    sources[keys[10]] = { sheet: 'contract-fx', group: 'beasts', cell: prop[1] };
  }
  const build = big => {
    const kit = assembly(keys);
    ({ 7: drummer, 10: toad })[id](kit, big);
    return kit.parts;
  };
  return { base: build(false), strike: build(true) };
};
