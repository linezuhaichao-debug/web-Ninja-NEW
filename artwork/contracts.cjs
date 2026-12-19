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
    const hip = frog ? [far ? 21 : -21, 25] : [far ? 7 : -22, 27];
    const ankle = frog ? [far ? 34 : -34, 13.7] : [far ? 10 : -27, 13.5];
    link('leg' + side, 25, hip, ankle, frog ? [.49,.23,.53,.76,1.10] : [.52,.23,.30,.84,.79]);
    put('foot' + side, 26, ankle, frog ? [24, 18] : [21, 18], [.26, .25], 0, frog && !far);
  }
}

/**
 * @param {object} kit 装配工具 @param {boolean} far 是否为远臂
 * @returns {number[]} 蛙仙前臂的掌根位置，两指合印和托壶共用同一段衣袖
 */
function sleeve({ link }, far) {
  const side = far ? 'Far' : '', x = far ? 25 : -22;
  const mid = [x + 14, 43], end = [x + 30, 43];
  link('arm' + side, 35, [x, 43], mid, [.47, .214, .50, .86, .753]);
  link('fore' + side, 36, mid, end, [.50, .115, .50, .888, .522]);
  return end;
}

/**
 * 上臂和前臂分别绕肩、肘旋转。手骨起点在护腕末端，末端才是握柄的点。
 * @param {object} kit 装配工具 @param {boolean} big 觉醒使用金鼓槌
 * @param {boolean} far 远臂在头部之后，从拇指侧看握姿
 * @returns {void} 顺着原画中手腕到指根的方向对齐握柄，两只拳都伸向鼓面
 */
function drumArm({ link, put }, big, far) {
  const side = far ? 'Far' : '';
  const shoulder = far ? [13, big ? 55 : 58] : [-27, 54];
  const elbow = [shoulder[0] + (far ? 16 : 16.5), shoulder[1]];
  const wrist = [elbow[0] + (far ? 16 : 17.5), shoulder[1]];
  const grip = [wrist[0] + (far ? 8.4 : 9.1), shoulder[1]];
  link('arm' + side, 33, shoulder, elbow, [.235,.34,.867,.546,1.235]);
  link('fore' + side, 34, elbow, wrist, [.185,.52,.905,.55,1.94]);
  // 远侧的槌杆沿视线略有缩短。短柄先画，最后用指节包住穿过掌心的一段。
  const length = big ? (far ? 38 : 44) : (far ? 35 : 38);
  const handle = big ? (far ? .75 : .79) : .745;
  put('stick' + side, big ? 40 : 39, grip, [big ? 19 : 12, length], [.496, handle]);
  link('hand' + side, far ? 36 : 35, wrist, grip, far
    ? [.139,.62,.595,.515,1.57] : [.147,.614,.632,.503,1.54]);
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
  put('drum', big ? 27 : 7, [big ? 54 : 44, 0], big ? [58, 55] : [49, 47], [.5, 1]);
  drumArm(kit, big, true);
  put('head', big ? 28 : 1, [0, 61], big ? [63, 58] : [56, 47], [.47, .78]);
  drumArm(kit, big, false);
}

/**
 * @param {object} kit 附件装配工具
 * @param {boolean} big 回春时从背上的朱瓢切换到手中玉瓢
 * @returns {void} 荷叶笠压住额头，莲台在脚下，托壶掌始终在玉瓢后，胸前手印朝向壶侧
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
  // 以额头上缘为笠沿的接触面，头顶藏在冠内。莲花与叶柄是同一件，倾身时不会漂起。
  put('hat', big ? 34 : 33, [3, big ? 86 : 84], big ? [88, 31] : [78, 29], [.5, .951], -2);
  for (const far of [true, false]) {
    const center = sleeve(kit, far);
    if (!big) put(far ? 'handFar' : 'hand', 37, center, [12.2, 21.5], [.50, .844], 0, far);
    else if (far) {
      // 壶骨沿掌根滚动，红穗挂在右侧绳结上。依次绘制红穗、手掌和壶身，壶底遮住指尖。
      const pivot = [center[0] + 12, center[1] + 16.5];
      put('tassel', 42, [pivot[0] + 9, pivot[1] + 19.5], [11, 19], [.5, .095]);
      put('grip', 39, center, [26, 16], [.103, .69]);
      put('flask', 41, pivot, [34, 55], [.59, .759]);
    } else {
      // 右手在胸前施印，原画的指圈朝向玉瓢。腕轴沿用袖口接点。
      put('palm', 38, center, [15, 24.5], [.43, .854]);
    }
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
  if (drum) {
    add('wrist', 'waveSleeve wrappedArm backGrip thumbGrip');
    add('hands', 'knuckles knucklesFar bachi sunBachi');
  } else {
    add('silk', 'leafHat lotusHat coatSleeve bracer');
    add('hands', 'mudra blessing support curl');
    add('flask', 'lotusFlask silkTassel');
  }
  const build = big => {
    const kit = assembly(keys);
    (drum ? drummer : toad)(kit, big);
    return kit.parts;
  };
  return { base: build(false), strike: build(true) };
};
