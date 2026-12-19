'use strict';
// 赤影和其他人形共用姿势插值、落脚及两节腿反解。战场和 JSON 导出只维护一套关节数据。
const clanSource =
  typeof module === 'undefined'
    ? { boards, boardPiece, jointTracks, bakeStance, combatMoves, clanFlight, clanRelics, sakuraReach }
    : {
        ...require('./boardRig'),
        ...require('./swordsmanRig'),
        combatMoves: require('./combatMoves'),
        ...require('./clanAwake'),
      };
const clanParents = {
  body: 'hip',
  skirt: 'hip',
  neck: 'body',
  head: 'neck',
  lock: 'head',
  sash: 'body',
  leg: 'hip',
  backLeg: 'hip',
  shin: 'leg',
  backShin: 'backLeg',
  arm: 'body',
  hand: 'arm',
  grip: 'hand',
  edge: 'grip',
  offArm: 'body',
  offHand: 'offArm',
  offGrip: 'offHand',
};
/**
 * @param {number} id 角色编号 @param {boolean} awake 只输出独立觉醒
 * @returns {object} Spine 3.8 数据。按原画定义插槽顺序，递归创建父骨，单独计算武器与手型。
 */
function clanRig(id, awake) {
  const { boards, boardPiece, jointTracks, bakeStance, combatMoves, clanFlight, clanRelics, sakuraReach } = clanSource;
  const { base, strike, hands } = boards[id];
  const parts = awake ? strike : base;
  const attachments = {};
  const rig = {
    skeleton: { spine: '3.8.99', x: -142, y: -24, width: 353, height: 244, images: '../assets/' },
    bones: [{ name: 'root' }, { name: 'hip', parent: 'root', x: 0, y: 43 }],
    skins: [{ name: 'default', attachments }],
    slots: [],
    animations: {},
    events: { hit: {} },
  };
  const parents = { ...clanParents };
  if (id === 2) {
    parents.lock = 'hip';
    parents.sash = 'body';
  }
  if (id === 5) parents.sash = 'head';
  const bound = new Set(['root', 'hip']);
  /** @param {string} name 插槽名 @returns {void} 按骨骼父子顺序绑定，保持插槽的遮挡顺序。 */
  function bind(name) {
    if (bound.has(name)) return;
    const parent = parents[name] || 'root';
    bind(parent);
    const [, x, y] = parts[name];
    rig.bones.push({ name, parent, x, y });
    bound.add(name);
  }
  for (const [name, piece] of Object.entries(parts)) {
    bind(name);
    rig.slots.push({ name, bone: name, attachment: name });
    const region = boardPiece(piece);
    if (name.startsWith('off') || ['leg', 'foot', 'shin'].includes(name)) region.color = 'd7d7d7ff';
    attachments[name] = { [name]: region };
  }
  const rest = combatMoves(id);
  const home = awake && id === 1 ? [...rest.idle[0], 24, 5.3, 0, -36, 12.6, 49] : rest.idle[0];
  const actions = awake ? { awaken: [home, ...clanFlight[id], [2, ...home.slice(1)]] } : rest;
  const effects = awake || id === 6 || id === 23 ? clanRelics(id) : {};
  // 编辑器载入绑定姿势时先隐藏法术，避免未播放时的碎岩和雷鼓堆在脚下。
  for (const slot of rig.slots) if (effects[slot.name]) slot.color = 'ffffff00';
  if (!awake) {
    attachments.grip.trail = boardPiece(hands.trail);
    attachments.offGrip.trail = { ...boardPiece(hands.trail), color: 'd7d7d7ff' };
    attachments.offGrip.palm = boardPiece(hands.palm);
  }
  for (const [name, rows] of Object.entries(actions)) {
    const running = name === 'run';
    const skill = name === 'skill';
    const poses = id === 1 && !awake ? rows.map(sandalStance) : rows;
    const clip = bakeStance(name, poses, parts, true);
    const { bones } = clip;
    if (id === 1) drapeSkirt(bones, parts.skirt);
    const slots = (clip.slots = {});
    const swap = (slot, key) => (slots[slot] = { attachment: [{ time: 0, name: key }] });
    // 拳心沿前臂轴延伸到握点，腕角只带动武器。双手后掠时切换为与腕口同轴的展掌。
    bones.edge = bones.grip;
    bones.grip = { rotate: bones.edge.rotate.map(({ time }) => ({ time, angle: 0 })) };
    for (const key of bones.offGrip.rotate) key.angle = 0;
    if (id === 1 && awake) {
      delete bones.offGrip;
      sakuraReach(bones);
      // 俯身时折扇侧向水面，投影缩短。扇钉仍跟随食指，展扇后恢复整张原画的尺寸。
      const fan = [[0, 1], [0.16, 0.98], [0.32, 0.84], [0.42, 0.77], [0.51, 0.77],
        [0.62, 0.9], [0.71, 1], [1.43, 1], [1.63, 0.74], [1.81, 0.93], [2, 1]];
      bones.edge.scale = fan.map(([time, x]) => ({ time, x, y: x }));
    }
    if (!awake) {
      swap('grip', running ? 'trail' : 'grip');
      swap('offGrip', running ? 'trail' : skill && id === 3 ? 'palm' : 'offGrip');
      swap('edge', running ? null : 'edge');
    }
    if (id === 2) {
      if (awake || skill) steadyHammer(bones, parts);
      bones.lock = { rotate: bones.sash.rotate.map(({ time, angle }) => ({ time, angle: angle * 0.38 })) };
      bones.sash = { rotate: bones.arm.rotate.map(({ time, angle }) => ({ time, angle: angle * 0.28 })) };
    }
    if (id === 5) {
      bones.sash = bones.lock;
      bones.lock = { rotate: bones.head.rotate.map(({ time, angle }) => ({ time, angle: -angle * 0.06 })) };
    }
    delete bones.streamer;
    delete bones.belt;
    for (const [key, poses] of Object.entries(effects)) {
      if (!awake && !skill) {
        swap(key, null);
        continue;
      }
      const tracks = jointTracks(poses);
      bones[key] = tracks.bones;
      swap(key, key);
      slots[key].color = tracks.color;
    }
    const hit = { attack: 0.29, skill: id >= 6 ? 1.18 : 0.38, awaken: 1.31 }[name];
    if (hit) clip.events = [{ name: 'hit', time: hit }];
    rig.animations[name] = clip;
  }
  bindStance(rig, awake ? 'awaken' : 'idle');
  return rig;
}
/**
 * @param {number[]} row 通用人形的一帧，含脚底控制点与脚尖角
 * @returns {number[]} 雪樱的薄底草履比战靴低 2.7，按抬跟角投影修正踝高。保留步幅、时钟和重心。
 */
function sandalStance(row) {
  if (row.length === 11) return [...row, 26, 5.3, 0, -29, 9.4, 27];
  const pose = [...row];
  for (const i of [12, 15]) {
    pose[i] -= 2.7 * Math.max(0, 1 - Math.abs(row[i + 1]) / 54);
  }
  return pose;
}
/**
 * @param {object} bones 同一时刻采样的髋、腰和衣带轨道
 * @param {number[]} skirt 裙身附件，第三项为腰头相对髋部的高度
 * @returns {void} 裙身悬在腰带下，轻随腰部转动，随延迟的衣带迎风展开。
 * 屈膝时将下摆适当收向膝侧。只调裙身的投影，保留双足落点与起跳节拍。
 */
function drapeSkirt(bones, skirt) {
  const rotate = [], scale = [];
  for (const [i, { time, angle }] of bones.body.rotate.entries()) {
    const wind = angle + bones.sash.rotate[i].angle;
    const swing = 6 + 0.43 * angle + 0.22 * wind;
    const clearance = 43 + bones.hip.translate[i].y + skirt[2];
    const size = Math.min(1, (clearance - 1.2) / (skirt[4] * 0.98));
    rotate.push({ time, angle: +swing.toFixed(5) });
    scale.push({ time, x: +size.toFixed(5), y: +size.toFixed(5) });
  }
  bones.skirt = { rotate, scale };
}
/**
 * @param {object} rig 已烘焙绝对角度的骨架 @param {string} clip 绑定姿势对应的动画
 * @returns {void} 从每条轨道扣除起始角和偏移，使载入 JSON 未播放时即可看到完整角色。
 */
function bindStance(rig, clip) {
  const reference = rig.animations[clip].bones;
  for (const bone of rig.bones) {
    const src = reference[bone.name];
    if (!src || (!clanParents[bone.name] && !['foot', 'backFoot', 'hip'].includes(bone.name))) continue;
    const r = src.rotate?.[0].angle || 0;
    const { x = 0, y = 0 } = src.translate?.[0] || {};
    bone.rotation = r;
    bone.x += x;
    bone.y += y;
    for (const anim of Object.values(rig.animations)) {
      const k = anim.bones[bone.name];
      for (const f of k.rotate || []) f.angle = +(f.angle - r).toFixed(5);
      for (const f of k.translate || []) {
        f.x = +(f.x - x).toFixed(5);
        f.y = +(f.y - y).toFixed(5);
      }
    }
  }
}
/**
 * @param {object} bones 岩藏架锤时相对于父骨的旋转和位移
 * @param {object} parts 握点、两段手臂长度与肩宽
 * @returns {void} 根据主手实际轨迹反解副手。握锤时两拳前后错开，远肘向外，收势松回原姿。
 */
function steadyHammer(bones, parts) {
  const degree = Math.PI / 180;
  const upper = -parts.offHand[2];
  const lower = -parts.offGrip[2] - parts.edge[2];
  let lastShoulder = 0;
  const end = bones.arm.rotate.at(-1).time;
  for (const [i, key] of bones.arm.rotate.entries()) {
    // 以远肩为原点，在胸腔坐标中求近侧拳心位置，消除跳跃和躯干倾斜的影响。
    const shift = bones.arm.translate[i];
    const a = -key.angle * degree,
      b = a - bones.hand.rotate[i].angle * degree;
    const r = b - bones.edge.rotate[i].angle * degree;
    const dx =
      parts.arm[1] + shift.x - parts.offArm[1] - upper * Math.sin(a) - lower * Math.sin(b) + 9 * Math.cos(r);
    const dy =
      parts.offArm[2] - parts.arm[2] - shift.y + upper * Math.cos(a) + lower * Math.cos(b) + 9 * Math.sin(r);
    const d = Math.max(lower - upper + 0.01, Math.min(upper + lower - 0.01, Math.hypot(dx, dy)));
    const bend = (p, q) => Math.acos((p * p + d * d - q * q) / (2 * d * p * q));
    const shoulder = bones.offArm.rotate[i],
      elbow = bones.offHand.rotate[i];
    let turn = -(Math.atan2(-dx, dy) + bend(upper, lower)) / degree;
    turn -= 360 * Math.round((turn - lastShoulder) / 360);
    lastShoulder = turn;
    const t = Math.min(1, key.time / 0.17, (end - key.time) / 0.17);
    const w = t * t * (3 - 2 * t);
    shoulder.angle = +(shoulder.angle + (turn - shoulder.angle) * w).toFixed(5);
    elbow.angle = +(
      elbow.angle +
      ((bend(lower, upper) + bend(upper, lower)) / degree - elbow.angle) * w
    ).toFixed(5);
  }
}
if (typeof module !== 'undefined') module.exports = clanRig;
