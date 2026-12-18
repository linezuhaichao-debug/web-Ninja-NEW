'use strict';
// 按每个契约兽自己的轮廓建立父子关系。铃、槌、刀和葫芦随各自的系结点移动。
const spiritArt = typeof module === 'undefined' ? { boards, boardPiece, addStrike } : require('./boardRig');
const spiritRegions = {};
for (const id of [7, 8, 9, 10, 11])
  for (const parts of Object.values(spiritArt.boards[id]))
    for (const [path, , , , , , , , x, y, w, h] of Object.values(parts)) spiritRegions[path] = { x, y, w, h };
/**
 * @param {number} id 契约兽编号
 * @param {'skill'|'awaken'} clip 入场时选定的唯一招式
 * @returns {object} 独立的 Spine 3.8 骨架，普通招式和觉醒仅共享纹理
 */
function spiritRig(id, clip = 'skill') {
  const parts = spiritArt.boards[id].base;
  const attachments = {};
  const rig = {
    skeleton: { spine: '3.8.99', x: -98, y: 0, width: 196, height: 150, images: '../assets/' },
    bones: [{ name: 'root' }],
    slots: [],
    skins: [{ name: 'default', attachments }],
    events: { hit: {} },
    animations: {},
  };
  if (clip === 'awaken') {
    rig.animations.awaken = { events: [{ time: 1.31, name: 'hit' }] };
    return spiritArt.addStrike(id, rig);
  }
  if (clip !== 'skill') throw Error('通灵兽没有此动作 ' + clip);
  const follow = {
    hat: 'head',
    stick: 'hand',
    stickFar: 'handFar',
    blade: 'hand',
    bladeFar: 'handFar',
  };
  const made = new Set();
  /** @param {string} name 图层名，递归先装父骨，绘制顺序由原画遮挡决定 */
  function mount(name) {
    if (made.has(name)) return;
    const parent = name === 'body' ? 'root' : follow[name] || 'body';
    if (parent !== 'root') mount(parent);
    const [, x, y] = parts[name],
      [, px, py] = parts[parent] || ['', 0, 0];
    rig.bones.push({ name, parent, x: x - px, y: y - py });
    made.add(name);
  }
  for (const [name, part] of Object.entries(parts)) {
    mount(name);
    rig.slots.push({ name, bone: name, attachment: name });
    attachments[name] = { [name]: spiritArt.boardPiece(part) };
  }
  const moves = typeof module === 'undefined' ? spiritMoves : require('./spiritMoves');
  moves(id, rig);
  return rig;
}
if (typeof module !== 'undefined') module.exports = { spiritRig, spiritRegions };
