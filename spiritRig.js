'use strict';
// 原稿零件在独立战斗页按编号排放。尺寸、关节位置和导出比例都以未放大前的逻辑像素表示。
const spiritRegions = {};
/**
 * @param {number} id 通灵兽编号
 * @returns {object} Spine 3.8 区域骨架，正向朝右、原点在地面，Y 向上
 */
function spiritRig(id) {
  const attachments = {};
  const rig = {
    skeleton: { spine: '3.8.99', x: -80, y: 0, width: 160, height: 130, images: '../assets/' },
    bones: [
      { name: 'root' },
      { name: 'core', parent: 'root', x: 0, y: id === 11 ? 63 : id === 10 ? 74 : 40 },
    ],
    slots: [],
    skins: [{ name: 'default', attachments }],
    events: { hit: {} },
    animations: {},
  };
  let cursor = 2;
  const paths = {};
  /** 同一绘件允许多个骨骼引用。ox、oy 从左上量到旋转中心，atlas 与播放器共用。 */
  function add(name, parent, x, y, rotation, source, w, h, ox, oy, shade = false) {
    const key = source.join('_');
    if (!paths[key]) {
      const path = 'beast' + id + '_' + name;
      paths[key] = path;
      spiritRegions[path] = { source, x: cursor, y: (id - 7) * 105 + 2, w, h };
      cursor += w + 4;
    }
    const path = paths[key];
    rig.bones.push({ name, parent, x, y, rotation });
    rig.slots.push({ name, bone: name, attachment: name, ...(shade ? { color: 'a2afdbff' } : {}) });
    attachments[name] = { [name]: { path, width: w, height: h, x: w / 2 - ox, y: oy - h / 2 } };
  }
  /** 效果跟随各自挂点，默认收起，出招时用缩放轨道展开。 */
  function spark(name, parent, x, y, index, size, angle = 0) {
    add(name, parent, x, y, angle, ['signs', index], size, size, size / 2, size / 2);
  }
  if (id <= 9) {
    const offset = (id - 7) * 5;
    const fox = id === 8;
    // 白焰每束三瓣，三束错拍。其余两兽把同样的预算分配给肩部和前爪效果。
    if (fox)
      for (let k = 0; k < 3; k++)
        add('tail' + k, 'core', -24, 6, -22 + k * 7, ['paws', offset + 4], 74, 42, 70, 21, k === 0);
    else
      add('tail0', 'core', -25, 5, id === 7 ? -8 : 8, ['paws', offset + 4], 54, 39, 50, id === 7 ? 23 : 14);
    // 肘与跗关节上下各保留重叠像素，允许扑击时弯折，远侧腿压入蓝影。
    for (const far of [true, false]) {
      if (!far) add('body', 'core', 0, 0, 0, ['paws', offset + 1], 73, fox ? 37 : 52, 36, fox ? 22 : 34);
      for (const front of [false, true]) {
        const name = (far ? 'far' : 'near') + (front ? 'Fore' : 'Hind');
        const index = offset + (front ? 2 : 3);
        const width = fox ? 24 : 31;
        const pivot = front ? 9 : 16;
        const bend = front ? 12 : 9;
        add(
          name,
          'core',
          (front ? 20 : -23) + (far ? (front ? -10 : 10) : 0),
          0,
          0,
          ['paws', index, 'upper'],
          width,
          28,
          pivot,
          7,
          far,
        );
        add(name + 'Paw', name, bend - pivot, -16, 0, ['paws', index, 'lower'], width, 28, bend, 4, far);
      }
    }
    add('head', 'body', 24, 10, 0, ['paws', offset], fox ? 36 : 43, fox ? 39 : 44, 10, 31);
    if (!fox) {
      spark('crest', 'body', 0, 21, id === 7 ? 0 : 8, 65);
      spark('strike', 'nearForePaw', 19, -18, id === 7 ? 6 : 8, 50);
    }
  } else if (id === 10) {
    // 龙身按头至尾建立父子链。每节插入下一节约 1/3，弯曲时不露底。
    for (let i = 0; i < 9; i++)
      add('link' + i, i ? 'link' + (i - 1) : 'core', i ? -14 : 25, 0, i ? 0 : 12, ['sky', 7], 24, 21, 19, 10);
    add('tail', 'link8', -10, 0, 0, ['sky', 9], 53, 23, 47, 13);
    add('farClaw', 'link2', 0, -4, -30, ['sky', 8], 29, 21, 5, 9, true);
    add('nearClaw', 'link1', 0, -6, -52, ['sky', 8], 29, 21, 5, 9);
    add('head', 'core', 25, 0, 0, ['sky', 6], 72, 44, 29, 27);
    // 头颈优先盖住后方盘曲的尾段，骨骼的父子顺序不变。
    rig.slots.splice(0, 10, ...rig.slots.slice(0, 10).reverse());
  } else {
    add('farWing', 'core', 14, 4, -42, ['sky', 5], 93, 55, 84, 43, true);
    add('tail', 'core', -21, -1, 5, ['sky', 3], 55, 38, 51, 15);
    add('farClaw', 'core', 12, -6, 21, ['sky', 2], 23, 36, 8, 5, true);
    add('body', 'core', 0, 0, 0, ['sky', 1], 67, 36, 33, 17);
    add('nearClaw', 'core', 2, -7, -12, ['sky', 2], 23, 36, 8, 5);
    add('head', 'body', 25, 6, 0, ['sky', 0], 37, 28, 9, 18);
    add('nearWing', 'body', 2, 6, 0, ['sky', 4], 97, 57, 87, 44);
    for (const [side, angle] of [
      ['nearWing', 25],
      ['farWing', -18],
    ]) {
      for (let i = 0; i < 3; i++) spark(side + i, side, -43 + i * 15, 22 - i * 8, 10, 38, angle);
    }
  }
  if (cursor > 609) throw Error('通灵兽图集溢出 ' + id);
  const animate = typeof module === 'undefined' ? spiritMoves : require('./spiritMoves');
  animate(id, rig);
  return rig;
}
if (typeof module !== 'undefined') module.exports = { spiritRig, spiritRegions };
