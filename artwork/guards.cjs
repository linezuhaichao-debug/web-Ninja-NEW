'use strict';
const assembly = require('./joints.cjs');
// 归一化转轴从原件实测。保留原稿上臂和大腿的圆心。前四个数为近端与远端，最后为宽高比。

const joints = {
  1: [
    [0.65, 0.17, 0.34, 0.84, 0.54],
    [0.6, 0.17, 0.57, 0.84, 0.71],
  ],
  2: [
    [0.56, 0.25, 0.43, 0.84, 0.94],
    [0.6, 0.18, 0.39, 0.82, 0.85],
  ],
  3: [
    [0.7, 0.2, 0.36, 0.84, 0.56],
    [0.56, 0.2, 0.32, 0.85, 0.46],
  ],
  4: [
    [0.58, 0.23, 0.31, 0.84, 0.6],
    [0.6, 0.18, 0.42, 0.84, 0.76],
  ],
  5: [
    [0.76, 0.17, 0.44, 0.8, 0.79],
    [0.62, 0.18, 0.42, 0.83, 0.68],
  ],
  6: [
    [0.54, 0.27, 0.4, 0.82, 0.95],
    [0.58, 0.18, 0.4, 0.8, 0.85],
  ],
  23: [
    [0.56, 0.23, 0.46, 0.81, 0.83],
    [0.35, 0.21, 0.61, 0.8, 0.78],
  ],
  12: [
    [0.55, 0.2, 0.36, 0.86, 0.64],
    [0.53, 0.17, 0.43, 0.83, 0.73],
  ],
};

// 身体宽高与腰点、头部宽高与颌点、后发相对下颌、飘带相对腰椎、武器及握点。
// 武器和手分别围绕拳心与腕口旋转。附着点始终是相邻部件的内部点。
const costume = {
  1: [
    [46, 54, 0.5, 0.54],
    [36, 31, 0.56, 0.8],
    [-6, 16, 48, 43, 0.9, 0.33],
    [-7, 2, 48, 35, 0.91, 0.19],
    [39, 26, 0.5, 0.9],
  ],
  2: [
    [55, 52, 0.5, 0.62],
    [41, 49, 0.5, 0.81],
    [-1, 2, 10, 23, 0.5, 0.14],
    [-8, 20, 25, 22, 0.55, 0.35],
    [59, 21, 0.2, 0.5],
  ],
  3: [
    [38, 46, 0.51, 0.64],
    [36, 40, 0.53, 0.81],
    [-6, 19, 51, 41, 0.91, 0.22],
    [-8, 4, 45, 29, 0.91, 0.18],
    [42, 26, 0.23, 0.44],
  ],
  4: [
    [35, 46, 0.5, 0.67],
    [42, 34, 0.56, 0.8],
    [-6, 14, 32, 21, 0.9, 0.58],
    [-5, 1, 48, 33, 0.87, 0.18],
    [55, 14, 0.14, 0.48],
  ],
  5: [
    [49, 57, 0.5, 0.53],
    [41, 37, 0.57, 0.57],
    [0, 18, 64, 39, 0.5, 0.47],
    [-5, 8, 41, 30, 0.9, 0.36],
    [42, 29, 0.5, 0.89],
  ],
  6: [
    [58, 52, 0.5, 0.63],
    [46, 56, 0.44, 0.8],
    [-7, 18, 77, 66, 0.8, 0.57],
    [-10, 3, 44, 31, 0.88, 0.34],
    [71, 20, 0.2, 0.49],
  ],
  23: [
    [54, 52, 0.5, 0.63],
    [47, 54, 0.5, 0.81],
    [-8, 17, 69, 54, 0.87, 0.55],
    [-10, 20, 61, 52, 0.89, 0.1],
    [70, 24, 0.19, 0.49],
  ],
  12: [
    [35, 44, 0.5, 0.66],
    [37, 37, 0.54, 0.79],
    [-8, -2, 43, 22, 0.87, 0.35],
    [-6, 24, 39, 23, 0.89, 0.35],
    [35, 12, 0.29, 0.49],
  ],
};
const arsenal = {
  1: [3, 52, 37, 0.5, 0.88],
  3: [4, 49, 31, 0.23, 0.42],
  4: [7, 69, 19, 0.18, 0.55],
  5: [5, 54, 38, 0.51, 0.88],
};
/**
 * @param {number} id 人形编号 @param {string[]} keys 旧九格内仍使用的完整原画
 * @param {object} sources 共享原件字典，同一件在运行时只打包一次
 * @returns {object} 常态、疾跑手型与独立觉醒的附件，位置均相对于局部父骨。
 */
module.exports = function human(id, keys, sources) {
  const [torso, face, lock, sash, weapon] = costume[id];
  const heavy = [2, 6, 23].includes(id);
  const glove = id === 1 ? 0 : [3, 12, 23].includes(id) ? 6 : 3;
  const boot = id < 6 ? id - 1 : id === 12 ? 3 : 5;
  const cuff = heavy ? 6 : glove === 6 ? 8 : 7;
  const sleeve = { 1: 0, 3: 1, 5: 2 }[id];
  const add = (sheet, cell, name = sheet + cell) => {
    const path = 'clan_' + name;
    sources[path] ??= { sheet, cell, group: 'combat' };
    return keys.push(path) - 1;
  };
  const wrap = add('steps', cuff);
  const fist = add('grips', glove);
  const grasp = heavy ? 16 : 12.4;
  const trail = assembly(keys);
  // 腕口向右的展掌，和前臂一起旋转。右手的武器在疾跑时卸下。
  const reach = id === 1 ? [14.6, 7.7] : [18, 9.5];
  trail.put('trail', add('grips', glove + 2), [0, 0], reach, [0.84, 0.4], -90);
  trail.put('palm', add('grips', glove + 1), [0, 0], [18, 14], [0.17, 0.55], 90);
  // 雪樱慢跑时左手收拳。转轴取在翠色护腕内，白袖口盖住手套上缘。
  if (id === 1) {
    trail.put('fist', fist, [0, 0], [10.2, 10.65], [0.31, 0.295], 32);
    const palm = add('1-palm', 0, 'sakuraPalm');
    Object.assign(sources[keys[palm]], { single: true, closeUpScale: 1.75 });
    trail.put('cup', palm, [0, 0], [15.6, 6], [0.16, 0.62], 90);
  }
  function form(awake) {
    const { put, link, parts } = assembly(keys);
    const hammer = awake && id === 2;
    /** @param {string} sheet 原稿名 @param {string} name 附件名 @param {number} closeUpScale 特写倍率
     * @returns {number} 单件原图的部件索引，不进入九宫格拆分。
     */
    function single(sheet, name, closeUpScale) {
      const i = add(sheet, 0, name);
      Object.assign(sources[keys[i]], { single: true, closeUpScale });
      return i;
    }
    const mantle = (key, cell, [x, y, w, h, u, v]) => put(key, cell, [x, y], [w, h], [u, v]);
    const spell = (name, sheet, cell, w, h) => put(name, add(sheet, cell), [0, 0], [w, h]);
    // 觉醒法器使用独立骨骼，位于发尾与披风之后。首领的破地和挑斩只挂在技能上。
    if (awake) {
      if (id === 1) spell('blossom', 'crowns', 5, 91, 91);
      if (id === 2) {
        spell('ridge', '2-quake-fx', 1, 94, 72);
        for (const k of ['ridgeL', 'ridgeR']) spell(k, '2-quake-fx', 0, 52, 64);
      }
      if (id === 3) for (const n of ['wing', 'wingLow']) spell(n, 'sleeves', 8, 104, 66);
      if (id === 4) for (const n of ['drum', 'drumL', 'drumR']) spell(n, 'crowns', 6, 39, 39);
      if (id === 5) for (const n of ['mirror', 'mirrorL', 'mirrorR']) spell(n, 'crowns', 7, 60, 61);
    }
    if (id !== 5 && id !== 2) mantle('lock', 3, lock);
    if (id !== 2) mantle('sash', 4, sash);
    // 岩藏两套骨架共用封底护胫。膝甲压在裤口上，末端软靴伸入鞋帮，踝轴位于金扣内。
    const greave = id === 2 && single('2-greave', 'iwazoGreave', 1.65);
    const sandal = id === 2 && single('2-sandal', 'iwazoSandal', 2);
    for (const rear of [false, true]) {
      const leg = rear ? 'backLeg' : 'leg';
      const hip = [rear ? -6 : 6, -1];
      if (greave) {
        link(leg, 7, hip, [hip[0], -25], joints[id][1]);
        put(rear ? 'backShin' : 'shin', greave, [0, -24], [13.4, 30.9], [0.5, 0.15]);
        put(rear ? 'backFoot' : 'foot', sandal, rear ? [-36, 8] : [28, 8],
          [16.4, 12.5], [0.23, 0.36]);
        continue;
      }
      const fw = heavy ? 17 : 14.8;
      put(
        rear ? 'backFoot' : 'foot',
        add('steps', boot),
        rear ? [-36, 8] : [28, 8],
        [fw, boot === 5 ? 15 : 11.7],
        [0.29, boot === 5 ? 0.47 : 0.32],
      );
      put(rear ? 'backShin' : 'shin', wrap, [0, -24], [heavy ? 13 : 10.7, 30.4], [0.5, 0.13]);
      link(leg, 7, hip, [hip[0], -25], joints[id][1]);
    }
    const armLen = heavy ? 15 : 13;
    const foreLen = heavy ? 15 : 13.5;
    const limb = (near) => {
      const shoulder = near ? [heavy ? -11 : -8, 20] : [heavy ? 10 : 6, 22];
      link(near ? 'arm' : 'offArm', 5, shoulder, [shoulder[0], shoulder[1] - armLen], joints[id][0]);
      if (hammer) {
        // 远侧护腕在躯干后。握点由同一根长柄确定，两拳都必须压在柄前。
        put(near ? 'hand' : 'offHand', wrap, [0, -armLen], [12.5, 24], [0.5, 0.13]);
        if (near) {
          const knuckles = single('2-grip', 'ironFist', 1.5);
          put('edge', single('2-kanabo', 'ironHead', 1.35), [0, 0], [84, 24], [0.22, 0.53]);
          put('grip', knuckles, [0, -20], [15.6, 12.5], [0.5, 0.51]);
          put('offGrip', knuckles, [0, -20], [15.6, 12.5], [0.5, 0.51], 0, true);
        }
        return;
      }
      put(
        near ? 'hand' : 'offHand',
        sleeve === undefined ? wrap : add('sleeves', sleeve),
        [0, -armLen],
        [sleeve === undefined ? (heavy ? 12.5 : 9.5) : 15, foreLen + 6.5],
        [0.5, 0.16],
      );
      if (id === 2 && !near) {
        // 远侧左拳展示内侧，指腹朝画面，袖口内的腕点跟随前臂。
        put('offGrip', single('2-inward', 'iwazoInward', 1.9), [0, -foreLen], [15.4, 12.8], [0.12, 0.49], 90);
        return;
      }
      if (near) {
        const [cell, w, h, u, v] = awake ? arsenal[id] : [null, ...weapon];
        put('edge', awake ? add('sleeves', cell) : 9, [0, -grasp * 0.4], [w, h], [u, v]);
      }
      const open = !near && id !== 2 && (awake || id === 1 || id === 5);
      if (open)
        put(
          'offGrip',
          add('grips', glove + 1),
          [0, -foreLen],
          [awake ? 20 : 16, awake ? 15 : 12],
          [0.16, 0.55],
          90,
        );
      else put(near ? 'grip' : 'offGrip', fist, [0, -foreLen], [grasp, grasp * 1.05], [0.35, 0.32], 32);
    };
    limb(false);
    put('body', 2, [0, 0], torso.slice(0, 2), torso.slice(2));
    const neck = torso[1] * torso[3] - 3.6;
    put('neck', add('0-neck.svg', 0, 'neck'), [0, neck], [heavy ? 14 : 11, 10], [0.42, 0.9]);
    const [w, h, u, v] = face;
    put(
      'head',
      hammer ? single('2-roar', 'roar', 1.85) : awake ? add('crowns', id - 1) : 1,
      [1.6, 0],
      [w, awake ? [0, 33, 49, 40, 36, 41][id] : h],
      [u, v],
    );
    if (id === 2 || id === 5) mantle('lock', 3, lock);
    if (id === 2) mantle('sash', 4, sash);
    limb(true);
    if (hammer) {
      sources[keys[1]].closeUpScale = 1.85;
      spell('arc', '2-quake-fx', 3, 76, 39);
      spell('burst', '2-quake-fx', 2, 86, 52);
    } else if (awake || id === 6 || id === 23) {
      const cell = id === 6 ? 6 : id === 23 ? 7 : id - 1;
      spell(
        'arc',
        'rites-fx',
        cell,
        ...[[102, 86], [110, 105], [105, 92], [75, 107], [125, 64], null, [117, 71], [114, 90]][cell],
      );
    }
    if (awake && id === 3) spell('butterfly', 'rites-fx', 5, 30, 25);
    if (id === 1) {
      return require('./sakura.cjs')(keys, add, sources, parts, awake);
    }
    return parts;
  }
  const actor = { base: form(false), strike: id < 6 ? form(true) : {}, hands: trail.parts };
  if (id === 2) {
    // 常态技能仍可从图集取用原来的岩刺、地裂和火星。
    const stones = assembly(keys);
    stones.put('spike', add('crowns', 8), [0, 0], [31, 72]);
    stones.put('rock', add('rites-fx', 1), [0, 0], [110, 105]);
    stones.put('star', add('rites-fx', 8), [0, 0], [65, 62]);
    actor.stones = stones.parts;
  }
  if (id === 1) {
    // 睁眼是头骨的另一张附件。沿用闭眼稿的轴心和取样倍率，不在身体上另挂一个头。
    const gaze = keys[add('1-gaze', 0, 'sakuraGaze')];
    const [closed, ...mount] = actor.strike.head;
    Object.assign(sources[gaze], { single: true, closeUpScale: sources[closed].closeUpScale });
    actor.faces = { gaze: [gaze, ...mount] };
  }
  return actor;
};
