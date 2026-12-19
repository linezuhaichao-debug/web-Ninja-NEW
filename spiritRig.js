'use strict';
// 按每个契约兽自己的轮廓建立父子关系。铃、槌、刀和葫芦随各自的系结点移动。
const spiritArt = typeof module === 'undefined' ? { boards, boardPiece, addStrike, jointTracks } : require('./boardRig');
// 每只采用新模板的通灵兽只登记一次，浏览器和离线导出读取同一个动作工厂。
const spiritTemplates = {
  8: typeof module === 'undefined' ? inariMotion : require('./spirits/inariMotion'),
};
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
  if (clip !== 'skill' && clip !== 'awaken') throw Error('通灵兽没有此动作 ' + clip);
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
  if (spiritTemplates[id]) return assembleSpirit(id, clip, rig);
  if (clip === 'awaken') {
    rig.animations.awaken = { events: [{ time: 1.31, name: 'hit' }] };
    return spiritArt.addStrike(id, rig);
  }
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
/**
 * 从同一套动作描述构建一份可独立导入的 Spine 3.8 文件。先排父骨，再按原画顺序叠插槽。
 * @param {number} id 契约兽编号
 * @param {'skill'|'awaken'} clip 本次出招
 * @param {object} rig 空骨架，含 root、default 皮肤和 hit 事件定义
 * @returns {object} 烘焙后的关节、特效透明度、挂点和唯一命中事件
 */
function assembleSpirit(id, clip, rig) {
  const big = clip === 'awaken';
  const sheets = spiritArt.boards[id];
  const parts = sheets[big ? 'strike' : 'base'];
  const { parents, tracks, pins, bounds, hit, swaps = {} } = spiritTemplates[id](big, parts);
  Object.assign(rig.skeleton, bounds);
  const anim = rig.animations[clip] = { bones: {}, slots: {}, events: [{ time: hit, name: 'hit' }] };
  const key = (name) => big && name !== 'root' ? 'pose_' + name : name;
  const mounted = new Set(['root']);
  const pending = new Set();
  /** @param {string} name 原画部件名 @returns {void} 绑定轴心换算成相对父骨的局部坐标 */
  function mount(name) {
    if (mounted.has(name)) return;
    if (pending.has(name)) throw Error(id + ' ' + clip + ' 父骨循环 ' + name);
    if (!parts[name] || !tracks[name]?.length) throw Error(id + ' ' + clip + ' 缺少部件或轨道 ' + name);
    pending.add(name);
    const parent = parents[name] || 'body';
    mount(parent);
    pending.delete(name);
    const [, x, y] = parts[name];
    const [, px, py] = parts[parent] || ['', 0, 0];
    const bone = key(name);
    const { bones, color } = spiritArt.jointTracks(tracks[name]);
    // Spine 旋转轨道相对绑定角。让静态骨架沿用起手角度，避免未播放时四腿垂直挤在一起。
    const setup = { name: bone, parent: key(parent), x: +(x - px).toFixed(5), y: +(y - py).toFixed(5) };
    const rest = bones.rotate?.[0].angle;
    if (rest) {
      setup.rotation = rest;
      for (const frame of bones.rotate) frame.angle = +(frame.angle - rest).toFixed(5);
    }
    rig.bones.push(setup);
    anim.bones[bone] = bones;
    if (color) anim.slots[bone] = { color };
    mounted.add(name);
  }
  for (const [name, part] of Object.entries(parts)) {
    mount(name);
    const bone = key(name);
    const region = spiritArt.boardPiece(part);
    if (name.endsWith('Far')) region.color = 'ccccccff';
    const slot = { name: bone, bone, attachment: bone };
    const initial = anim.slots[bone]?.color?.[0].color;
    if (initial && initial !== 'ffffffff') slot.color = initial;
    rig.slots.push(slot);
    rig.skins[0].attachments[bone] = { [bone]: region };
    // 同一关节带两张固定原件，在离地和落地处用不到一帧的时间交接，沿用远侧的乘色。
    if (swaps[name]) {
      const [sheet, part, start, end] = swaps[name];
      const alt = sheets[sheet]?.[part];
      const fade = .008;
      if (!alt || anim.slots[bone]?.color || !(fade < start && start + 2 * fade < end && end + fade <= tracks[name].at(-1)[0]))
        throw Error(id + ' ' + clip + ' 附件、透明度或换形时段无效 ' + name);
      const air = bone + 'Air';
      const piece = spiritArt.boardPiece(alt);
      if (region.color) piece.color = region.color;
      rig.slots.push({ name: air, bone, attachment: air, color: 'ffffff00' });
      rig.skins[0].attachments[air] = { [air]: piece };
      const times = [0, start - fade, start + fade, end - fade, end + fade];
      for (const layer of [bone, air]) {
        const color = times.map((t, i) => {
          const airborne = i === 2 || i === 3;
          return { time: +t.toFixed(5), color: airborne === (layer === air) ? 'ffffffff' : 'ffffff00' };
        });
        anim.slots[layer] = { color };
      }
    }
  }
  // 特效挂点按原件左上角为 (0,0)、右下角为 (1,1) 标定，换轴或镜像后仍跟随附件。
  for (const [name, [parent, u, v]] of Object.entries(pins)) {
    if (mounted.has(name) || !parts[parent] || ![u, v].every(k => k >= 0 && k <= 1))
      throw Error(id + ' ' + clip + ' 挂点无效 ' + name);
    // 出击挂点以命中时实际生效的原件定位，避免用站姿脚掌测量腾空爪尖。
    const change = swaps[parent];
    const part = change && hit >= change[2] && hit < change[3] ? sheets[change[0]][change[1]] : parts[parent];
    const { width, height, x, y, rotation, scaleX } = spiritArt.boardPiece(part);
    const a = rotation * Math.PI / 180;
    const dx = (u - 0.5) * width * scaleX, dy = (0.5 - v) * height;
    rig.bones.push({
      name: key(name), parent: key(parent),
      x: +(x + dx * Math.cos(a) - dy * Math.sin(a)).toFixed(4),
      y: +(y + dy * Math.cos(a) + dx * Math.sin(a)).toFixed(4),
    });
  }
  return rig;
}
if (typeof module !== 'undefined') module.exports = { spiritRig, spiritRegions };
