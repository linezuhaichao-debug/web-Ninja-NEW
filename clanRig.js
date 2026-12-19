'use strict';
// 赤影和其他人形共用姿势插值、落脚及两节腿反解。战场和 JSON 导出只维护一套关节数据。
const clanSource =
  typeof module === 'undefined'
    ? { boards, boardPiece, jointTracks, bakeStance, poseSpline, combatMoves, clanFlight, clanRelics, sakuraReach, fitSakuraCoat, bindSakuraSilk, drapeSakuraSilk }
    : {
        ...require('./boardRig'),
        ...require('./swordsmanRig'),
        combatMoves: require('./combatMoves'),
        ...require('./clanAwake'),
        ...require('./sakuraRig'),
      };
const clanParents = {
  body: 'hip',
  skirt: 'hip',
  obi: 'hip',
  fringe: 'obi',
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
    if (name.startsWith('off')) region.color = id === 1 ? 'ecececff' : 'd7d7d7ff';
    if (['leg', 'foot', 'shin'].includes(name)) region.color = 'd7d7d7ff';
    attachments[name] = { [name]: region };
  }
  if (id === 1) clanSource.bindSakuraSilk(rig, awake);
  const rest = combatMoves(id);
  const home = awake && id === 1 ? [...rest.idle[0], 24, 5.3, 0, -36, 12.6, 49] : rest.idle[0];
  const actions = awake ? { awaken: id === 2 ? clanFlight[id] : [home, ...clanFlight[id], [2, ...home.slice(1)]] } : rest;
  const effects = awake || id === 6 || id === 23 ? clanRelics(id) : {};
  // 编辑器载入绑定姿势时先隐藏法术，避免未播放时的碎岩和雷鼓堆在脚下。
  for (const slot of rig.slots) if (effects[slot.name]) slot.color = 'ffffff00';
  if (!awake) {
    attachments.grip.trail = boardPiece(hands.trail);
    attachments.offGrip.trail = { ...boardPiece(hands.trail), color: attachments.offGrip.offGrip.color };
    attachments.offGrip.palm = boardPiece(hands.palm);
    if (hands.fist) attachments.offGrip.fist = { ...boardPiece(hands.fist), color: attachments.offGrip.offGrip.color };
  }
  for (const [name, rows] of Object.entries(actions)) {
    const running = name === 'run';
    const skill = name === 'skill';
    const poses = id === 2 ? rows.map(armoredStance) : id === 1 && !awake ? rows.map(sandalStance) : rows;
    const clip = bakeStance(name, poses, parts, true);
    const { bones } = clip;
    for (const key of bones.offGrip.rotate) key.angle = 0;
    if (id === 1) {
      // 贴身和服已经按肩窝中心定位，保留肘弯和抬肩角，不需要短袖战衣的偏心补偿。
      for (const shift of bones.arm.translate) shift.x = shift.y = 0;
      clanSource.fitSakuraCoat(bones, name, parts);
      clanSource.drapeSakuraSilk(bones, parts, name);
    }
    const slots = (clip.slots = {});
    const swap = (slot, key) => (slots[slot] = { attachment: [{ time: 0, name: key }] });
    // 拳心沿前臂轴延伸到握点，腕角只带动武器。双手后掠时切换为与腕口同轴的展掌。
    bones.edge = bones.grip;
    bones.grip = { rotate: bones.edge.rotate.map(({ time }) => ({ time, angle: 0 })) };
    if (id === 1 && !awake && !running) {
      // 手先带动扇钉，余角由折扇绕钉转动。压扇时也只允许扇柄在指腹之间活动。
      for (const [i, edge] of bones.edge.rotate.entries()) {
        const delta = -edge.angle - 103;
        const wrist = Math.max(-26, Math.min(30, delta * 0.52));
        bones.grip.rotate[i].angle = +(-wrist).toFixed(5);
        edge.angle = +(-103 - Math.max(-36, Math.min(37, delta - wrist))).toFixed(5);
      }
    }
    if (id === 1 && awake) {
      sakuraReach(bones);
      // 近景微笑，行礼时合眼。扬扇到顶后先睁眼，视线领着花风回到战场。
      attachments.head.gaze = boardPiece(boards[id].faces.gaze);
      slots.head = { attachment: [
        { time: 0, name: 'gaze' }, { time: 0.102, name: 'head' }, { time: 1.165, name: 'gaze' },
      ] };
      attachments.offGrip.cup = { ...boardPiece(hands.cup), color: attachments.offGrip.offGrip.color };
      swap('offGrip', 'cup');
      // 俯身时折扇侧向水面，投影缩短。扇钉仍跟随食指，展扇后恢复整张原画的尺寸。
      const fan = [[0, 1], [0.16, 1.08], [0.32, 1], [0.42, 0.9], [0.51, 0.9],
        [0.62, 1.16], [0.84, 1.48], [1.31, 1.48], [1.43, 1.25], [1.63, 0.84], [1.81, 0.95], [2, 1]];
      bones.edge.scale = fan.map(([time, x]) => ({ time, x, y: x }));
    }
    if (!awake) {
      swap('grip', running ? 'trail' : 'grip');
      const free = name === 'walk' && hands.fist ? 'fist' : skill && id === 3 ? 'palm' : 'offGrip';
      swap('offGrip', running ? 'trail' : free);
      swap('edge', running ? null : 'edge');
    }
    if (id === 2) {
      if (awake) {
        braceHammer(bones, parts, rows);
        attachments.head.steady = boardPiece(base.head);
        slots.head = { attachment: [
          { time: 0, name: 'steady' }, { time: 1.13, name: 'head' }, { time: 1.57, name: 'steady' },
        ] };
      } else if (skill) steadyHammer(bones, parts);
      else if (name === 'attack') {
        const hold = bones.edge.rotate[0].angle;
        swingHammer(bones, hold);
        // 拇指扣在靠锤头一侧。提腕时攥紧，回腕后换回待机手型，首尾完全一致。
        attachments.grip.hammer = { ...boardPiece(strike.grip), rotation: hold, y: parts.edge[2] };
        slots.grip.attachment.push({ time: 0.056, name: 'hammer' }, { time: 0.52, name: 'grip' });
      }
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
 * @param {number[]} row 岩藏常态或觉醒姿势，最后六列可指定两只脚的踝点和脚掌角。
 * @returns {number[]} 低马步时前脚全掌承重，后脚以鞋尖为支点提跟。保留走跑、离地和倒地轨迹。
 */
function armoredStance(row) {
  if (row.length > 11 && (row[15] !== 8 || row[16] !== 0)) return row;
  // 低帮鞋金扣到前掌外缘的实测偏移。屈膝压锤时转动脚踝，支点仍在桥面同一处。
  const roll = 36 + Math.min(19, Math.max(0, 39 - row[2]) * 2.5);
  const angle = roll * Math.PI / 180;
  const c = Math.cos(angle), s = Math.sin(angle);
  const pose = row.length === 11 ? [...row, 26, 8, 0] : row.slice(0, 14);
  return [...pose, -36 - 12.2 * c + 7.3 * s, 12.2 * s + 7.3 * c, roll];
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
 * @param {object} bones 普攻的父骨局部轨道，尚未扣除绑定姿势
 * @param {number} hold 待机握柄在拳心坐标系下的固定角度
 * @returns {void} 提肩绕过盔角，再向前下方送肩。腕骨带动手指和短柄同时转动。
 */
function swingHammer(bones, hold) {
  // 按世界坐标标出肩窝的前送和提起量，再投影回躯干，避免沉腰时把手臂抬离护肩。
  const shoulder = clanSource.poseSpline([
    [0, 0, 0], [0.13, -2, 1], [0.185, -1, 4], [0.234, 3, 7],
    [0.29, 6, 0], [0.36, 3, -1], [0.5, 0, 0],
  ], false);
  for (const [i, edge] of bones.edge.rotate.entries()) {
    const [, dx, dy] = shoulder(edge.time);
    const a = -bones.body.rotate[i].angle * Math.PI / 180;
    const shift = bones.arm.translate[i];
    shift.x = +(shift.x + dx * Math.cos(a) - dy * Math.sin(a)).toFixed(5);
    shift.y = +(shift.y + dx * Math.sin(a) + dy * Math.cos(a)).toFixed(5);
    bones.grip.rotate[i].angle = +(edge.angle - hold).toFixed(5);
    edge.angle = hold;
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
/**
 * @param {object} bones 共用步态解算后、尚未扣除绑定姿势的骨骼轨道
 * @param {object} parts 岩藏觉醒部件，提供左右肩、肘和指根偏移
 * @param {number[][]} rows 含近拳、锤柄角和躯干倾角的动作表
 * @returns {void} 从同一根长柄向两肩反解，手腕吸收翻锤角，指节和锤柄不相对滑动。
 */
function braceHammer(bones, parts, rows) {
  const sample = clanSource.poseSpline(rows, false);
  const rad = Math.PI / 180;
  const arms = [['arm', 'hand', 'grip', 0], ['offArm', 'offHand', 'offGrip', 16]];
  for (const [i, edge] of bones.edge.rotate.entries()) {
    const [, , , lean, , x, y, roll] = sample(edge.time);
    const c = Math.cos(lean * rad), s = Math.sin(lean * rad);
    edge.angle = 0;
    for (const [arm, hand, grip, offset] of arms) {
      const [, sx, sy] = parts[arm];
      // 翻锤时肩胛顺势前送，柄从面甲外侧经过，下降到胸口以下才收肩。
      const lift = Math.max(0, Math.min(1, (y - 20) / 15));
      const reach = Math.max(0, Math.min(1, (y - 3) / 24)) * 6 + 4 * lift;
      const dx = x + offset * Math.cos(roll * rad) - sx * c - sy * s;
      const drop = sy * c - sx * s - y + offset * Math.sin(roll * rad);
      const d = Math.hypot(dx, drop);
      const upper = -parts[hand][2], lower = -parts[grip][2];
      if (d > upper + lower || d < Math.abs(upper - lower)) throw Error('锤柄超出臂展 ' + edge.time);
      const bend = (a, b) => Math.acos((a * a + d * d - b * b) / (2 * a * d)) / rad;
      const direction = Math.atan2(-dx, drop) / rad;
      const shoulder = direction + bend(upper, lower);
      const fore = direction - bend(lower, upper);
      bones[arm].translate[i].x = +(reach * c - 6 * lift * s).toFixed(5);
      bones[arm].translate[i].y = +(reach * s + 6 * lift * c).toFixed(5);
      bones[arm].rotate[i].angle = +(lean - shoulder).toFixed(5);
      bones[hand].rotate[i].angle = +(shoulder - fore).toFixed(5);
      bones[grip].rotate[i].angle = +(fore - roll).toFixed(5);
    }
  }
}
if (typeof module !== 'undefined') module.exports = clanRig;
