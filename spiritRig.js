'use strict';
// 按每个契约兽自己的轮廓建立父子关系。铃、槌、刀和葫芦随各自的系结点移动。
const spiritArt = typeof module === 'undefined' ? { boards, boardPiece, addStrike } : require('./boardRig');
const spiritRegions = {};
for (const id of [7, 8, 9, 10, 11])
  for (const parts of Object.values(spiritArt.boards[id]))
    for (const [path, , , , , , , , x, y, w, h] of Object.values(parts)) spiritRegions[path] = { x, y, w, h };
/** @param {number} id 契约兽编号 @returns {object} 以脚底为原点的 Spine 3.8 区域骨架 */
function spiritRig(id) {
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
  const follow = {
    ear: 'head',
    earFar: 'head',
    leaf: 'head',
    horn: 'head',
    hat: 'head',
    whisker: 'head',
    tuft: 'head',
    stick: 'hand',
    stickFar: 'handFar',
    blade: 'hand',
    bladeFar: 'handFar',
    spark: 'tail',
    tailTip: 'tail',
    knot: 'gourd',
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
  // 单槌落鼓会从耳侧经过面前，前臂与槌柄需要盖住脸颊。
  if (id === 7)
    for (const key of ['hand', 'stick']) {
      const i = rig.slots.findIndex((s) => s.name === key);
      rig.slots.push(...rig.slots.splice(i, 1));
    }
  const moves = typeof module === 'undefined' ? spiritMoves : require('./spiritMoves');
  moves(id, rig);
  return spiritArt.addStrike(id, rig);
}
if (typeof module !== 'undefined') module.exports = { spiritRig, spiritRegions };
