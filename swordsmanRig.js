'use strict';
// 只在构造骨架时求解。战场、逐帧预览和导出文件共用同一组局部轨道。
const swordsmanSource =
  typeof module === 'undefined' ? { boards, boardPiece, jointTracks } : require('./boardRig');
const swordsmanPoses = typeof module === 'undefined' ? swordsmanMoves : require('./swordsmanMoves');
/**
 * @param {number} id 已制作新式人形原件的角色
 * @param {boolean} awake 使用觉醒原件、手型与表演
 * @returns {object} 独立可播的 Spine 3.8 骨架
 */
function swordsmanRig(id, awake) {
  const pieces = swordsmanSource.boards[id][awake ? 'strike' : 'base'];
  const attachments = {};
  const rig = {
    skeleton: { spine: '3.8.99', x: -122, y: -26, width: 306, height: 236, images: '../assets/' },
    bones: [{ name: 'root' }, { name: 'hip', parent: 'root', x: 0, y: 43 }],
    slots: [],
    skins: [{ name: 'default', attachments }],
    events: { hit: {} },
    animations: {},
  };
  // 鞋作为脚底控制点，在世界坐标给定落点。大腿和胫部指向该控制点，避免变姿时滑步。
  const parents = {
    leg: 'hip',
    backLeg: 'hip',
    shin: 'leg',
    backShin: 'backLeg',
    body: 'hip',
    belt: 'hip',
    head: 'body',
    lock: 'head',
    sash: 'body',
    streamer: 'body',
    arm: 'body',
    hand: 'arm',
    grip: 'hand',
    edge: 'grip',
    offArm: 'body',
    offHand: 'offArm',
    offGrip: 'offHand',
    palm: 'offHand',
  };
  const bound = new Set(['root', 'hip']);
  /** @param {string} name 骨骼名。递归保证父骨在前，插槽仍按画稿遮挡顺序排列 */
  function bind(name) {
    if (bound.has(name)) return;
    const parent = parents[name] || 'root';
    bind(parent);
    const [, x, y] = pieces[name];
    rig.bones.push({ name, parent, x, y });
    bound.add(name);
  }
  for (const [name, part] of Object.entries(pieces)) {
    bind(name);
    rig.slots.push({ name, bone: name, attachment: name });
    attachments[name] = { [name]: swordsmanSource.boardPiece(part) };
  }
  if (!awake) {
    for (const [face, part] of Object.entries(swordsmanSource.boards[id].faces))
      attachments.head[face] = swordsmanSource.boardPiece(part);
  }
  const expressions = {
    idle: 'focus',
    walk: 'focus',
    run: 'focus',
    attack: 'focus',
    skill: 'shout',
    hurt: 'flinch',
    break: 'flinch',
    down: 'rest',
  };
  for (const [name, poses] of Object.entries(swordsmanPoses(awake))) {
    const clip = (rig.animations[name] = bakeStance(name, poses, pieces));
    if (expressions[name]) clip.slots = { head: { attachment: [{ time: 0, name: expressions[name] }] } };
    const hit = { attack: 0.29, skill: 0.38, awaken: 1.31 }[name];
    if (hit) clip.events = [{ name: 'hit', time: hit }];
    if (awake) scarletEffects(clip);
  }
  // Spine 编辑器在打开 JSON 时先显示绑定姿势。把起势烘进骨骼本身，再从所有轨道扣除，
  // 保证暂停、清空轨道或重新混合时也能看见完整持刀姿态。
  const start = rig.animations[awake ? 'awaken' : 'idle'].bones;
  for (const bone of rig.bones) {
    const tracks = start[bone.name];
    if (!tracks || ['arc', 'cloud', 'spark', 'sparkLow'].includes(bone.name)) continue;
    const angle = tracks.rotate[0].angle;
    const { x = 0, y = 0 } = tracks.translate?.[0] || {};
    bone.rotation = angle;
    bone.x += x;
    bone.y += y;
    for (const anim of Object.values(rig.animations)) {
      const cur = anim.bones[bone.name];
      for (const frame of cur.rotate) frame.angle = +(frame.angle - angle).toFixed(5);
      for (const frame of cur.translate || []) {
        frame.x = +(frame.x - x).toFixed(5);
        frame.y = +(frame.y - y).toFixed(5);
      }
    }
  }
  if (awake)
    for (const slot of rig.slots) {
      if (rig.animations.awaken.slots[slot.name]?.color) slot.color = 'ffffff00';
    }
  return rig;
}
/**
 * @param {number[][]} keys 时间及整身控制量
 * @param {boolean} loop 首尾姿态相等时用相邻周期的速度消除接缝
 * @returns {Function} 限制切线的三次 Hermite 插值，极值点不越界
 */
function poseSpline(keys, loop) {
  const end = keys.length - 1,
    length = keys[end][0];
  const slopes = keys.map((row, i) =>
    row.map((v, j) => {
      if (!loop && (!i || i === end)) return 0;
      const before = keys[i ? i - 1 : end - 1],
        after = keys[i === end ? 1 : i + 1];
      const a = (v - before[j]) / (row[0] - before[0] + (i ? 0 : length));
      const b = (after[j] - v) / (after[0] - row[0] + (i === end ? length : 0));
      return a * b > 0 ? (2 * a * b) / (a + b) : 0;
    }),
  );
  return (t) => {
    t = loop ? ((t % length) + length) % length : Math.min(length, Math.max(0, t));
    let i = 0;
    while (i < end - 1 && keys[i + 1][0] < t) i++;
    const a = keys[i],
      b = keys[i + 1],
      dt = b[0] - a[0],
      u = (t - a[0]) / dt;
    return a.map(
      (v, j) =>
        v +
        (b[j] - v) * u * u * (3 - 2 * u) +
        dt * u * (1 - u) * ((1 - u) * slopes[i][j] - u * slopes[i + 1][j]),
    );
  };
}
/**
 * @param {string} name 动作
 * @param {number[][]} rows 表演关键姿势
 * @param {object} parts 原件和父骨偏移
 * @returns {object} 已解算的局部曲线。飘带和发束分别跟随之前的肩、头与风向。
 */
function bakeStance(name, rows, parts) {
  const fixed = [28, 8, 0, -36, 8, 0];
  const keys = rows.map((row) => (row.length === 11 ? [...row, ...fixed] : row));
  const loop = ['idle', 'run', 'walk'].includes(name);
  const pose = poseSpline(keys, loop);
  const bones = {};
  const n = (v) => +v.toFixed(5);
  const duration = keys.at(-1)[0];
  // 保留每个原始节拍，避免 0.29、0.38 和 1.31 秒的动作被取整到邻帧。
  const times = new Set(keys.map((row) => n(row[0])));
  for (let f = 0; f < duration * 36; f++) times.add(n(f / 36));
  for (const time of [...times].sort((a, b) => a - b)) {
    const [, x, y, lean, gaze, arm, fore, blade, free, wrist, wind, fx, fy, fr, bx, by, br] = pose(time);
    // 输入是世界顺时针角，写入 Spine 时换算成相对父骨的逆时针角。
    const tilt = (bone, degrees, dx, dy) => {
      const track = (bones[bone] ??= { rotate: [] });
      const previous = track.rotate.at(-1)?.angle ?? -degrees;
      const angle = -degrees - 360 * Math.round((-degrees - previous) / 360);
      track.rotate.push({ time, angle: n(angle) });
      if (dx !== undefined) (track.translate ??= []).push({ time, x: n(dx), y: n(dy) });
    };
    tilt('hip', 0, x, y - 43);
    tilt('belt', 0.34 * (lean - 14));
    tilt('body', lean);
    tilt('head', gaze - lean);
    const lag = pose(time - 0.065),
      tail = pose(time - 0.118);
    tilt('lock', lag[4] - gaze + 0.49 * (lag[10] - 7) + 0.27 * (lean - lag[3]));
    tilt('sash', lag[10] - lean);
    tilt('streamer', tail[10] * 0.86 - lean - 12 + 0.24 * (tail[3] - lean));
    // 大幅挥臂时让两肩沿胸廓反向滑动，保持袖子覆盖袖窿。
    const twist = Math.sin(((free - arm - 80) * Math.PI) / 180);
    tilt('arm', arm - lean, 1.6 * twist, -0.65 * twist);
    tilt('hand', fore - arm);
    const grip = fore + 0.24 * Math.max(-60, Math.min(60, blade - fore));
    tilt('grip', grip - fore);
    tilt('edge', blade - grip);
    tilt('offArm', free - lean, -1.6 * twist, 0.65 * twist);
    tilt('offHand', wrist - free);
    if (parts.palm) tilt('palm', 0.27 * (lag[9] - wrist) - 3);
    else tilt('offGrip', 0.32 * (lag[9] - wrist));
    /**
     * @param {string} leg 大腿 @param {string} shin 小腿 @param {string} foot 脚
     * @param {number} sx 踝位置 X @param {number} sy 踝高度 @param {number} roll 脚尖角
     * @returns {void} 余弦定理求朝前的膝盖。快伸直时保留轻微弯曲。
     */
    function solve(leg, shin, foot, sx, sy, roll) {
      const dx = sx - x - parts[leg][1],
        drop = y + parts[leg][2] - sy;
      const upper = -parts[shin][2],
        lower = 23;
      const [thigh, calf] = swordsmanKnee(dx, drop, upper, lower);
      const deg = 180 / Math.PI;
      tilt(leg, thigh * deg);
      tilt(shin, (calf - thigh) * deg);
      tilt(foot, roll, sx - parts[foot][1], sy - parts[foot][2]);
    }
    solve('leg', 'shin', 'foot', fx, fy, fr);
    solve('backLeg', 'backShin', 'backFoot', bx, by, br);
  }
  return { bones };
}
/**
 * @param {number} dx 髋到踝向右的距离 @param {number} drop 髋到踝向下的距离
 * @param {number} upper 大腿长度 @param {number} lower 胫长
 * @returns {number[]} 大腿和小腿的世界角（弧度），零为竖直向下
 */
function swordsmanKnee(dx, drop, upper, lower) {
  const d = Math.max(Math.abs(upper - lower) + 1.5, Math.min(upper + lower - 0.12, Math.hypot(dx, drop)));
  const dir = Math.atan2(-dx, drop);
  const bend = (a, b) => Math.acos((a * a + d * d - b * b) / (2 * a * d));
  return [dir - bend(upper, lower), dir + bend(lower, upper)];
}
/**
 * 跨动作混合时，角度插值和脚踝的直线插值会产生不同的轨迹。按混合后的足迹重新求膝盖。
 * @param {object} world 实时播放器当前帧的关节
 * @param {number|undefined} blade 反手跑时从肩上换刀的世界角（弧度）
 * @returns {void} 保留握点、踝位置与原有动作时钟
 */
function settleSwordsman(world, blade) {
  const turn = (joint, r) => {
    joint.r = r;
    joint.s = Math.sin(r);
    joint.c = Math.cos(r);
  };
  const leg = (thigh, shin, ankle) => {
    const [upper, lower] = swordsmanKnee(ankle.x - thigh.x, ankle.y - thigh.y, 24, 23);
    turn(thigh, upper);
    turn(shin, lower);
    shin.x = thigh.x - 24 * thigh.s;
    shin.y = thigh.y + 24 * thigh.c;
  };
  leg(world.leg, world.shin, world.foot);
  leg(world.backLeg, world.backShin, world.backFoot);
  if (blade !== undefined) turn(world.edge, blade);
}
/** @param {object} clip 觉醒独有的火刃、火星与换装遮挡。烟团在交接时覆盖人物中心。 */
function scarletEffects(clip) {
  clip.slots = {};
  const effect = (name, keys) => {
    const track = swordsmanSource.jointTracks(keys);
    clip.bones[name] = track.bones;
    clip.slots[name] = { attachment: [{ time: 0, name }], color: track.color };
  };
  effect('arc', [
    [0, -130, 0, 0, 0.12, 0],
    [1.05, -130, 0, 0, 0.12, 0],
    [1.17, -92, 0, 48, 0.48, 0.36],
    [1.25, -48, 22, 29, 0.8, 0.88],
    [1.31, -9, 32, 6, 1, 1],
    [1.44, 29, 26, -8, 1.07, 0.9],
    [1.59, 71, 8, -18, 0.92, 0],
    [2, 110, 2, 4, 0.1, 0],
  ]);
  effect('spark', [
    [0, 0, 0, 0, 0.05, 0],
    [0.26, 0, 0, 0, 0.16, 0],
    [0.57, -45, 0, 26, 0.88, 1],
    [0.9, -94, -38, 54, 0.3, 0],
    [1.12, -47, 22, 31, 0.5, 0],
    [1.36, 15, -20, 17, 0.98, 1],
    [1.72, 63, -49, 46, 0.46, 0],
    [2, 76, 0, 0, 0.05, 0],
  ]);
  effect('sparkLow', [
    [0, -12, 0, 0, 0.06, 0],
    [0.36, -6, -7, 4, 0.4, 0],
    [0.62, 36, -39, 0, 1, 1],
    [0.96, 7, -63, 29, 0.35, 0],
    [1.18, 0, 12, 16, 0.56, 0],
    [1.48, 30, -27, -15, 0.96, 0.94],
    [1.76, 53, -52, -22, 0.4, 0],
    [2, 74, 2, 5, 0.05, 0],
  ]);
  effect('cloud', [
    [0, -72, 0, -10, 0.08, 0],
    [0.047, -49, 0, 2, 0.69, 0.92],
    [0.098, -12, 0, 14, 1, 1],
    [0.15, 23, 0, 19, 1.02, 1],
    [0.259, 71, -6, 21, 0.12, 0],
    [1.741, 98, -6, 21, 0.12, 0],
    [1.85, 145, 0, 19, 1.02, 1],
    [1.902, 184, 0, 14, 1, 1],
    [1.953, 219, 0, 2, 0.69, 0.92],
    [2, 250, 0, -10, 0.08, 0],
  ]);
}
if (typeof module !== 'undefined') module.exports = swordsmanRig;
