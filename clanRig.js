'use strict';
// 赤影和其他人形共用姿势插值、落脚及两节腿反解。战场和 JSON 导出只维护一套关节数据。
const clanSource =
  typeof module === 'undefined'
    ? { boards, boardPiece, jointTracks, combatGrid, bakeStance, poseSpline, combatMoves, clanFlight, clanRelics, sakuraReach, fitSakuraCoat, bindSakuraSilk, drapeSakuraSilk }
    : {
        ...require('./boardRig'),
        ...require('./combatMesh'),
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
  const boots = clanBootFit[id];
  if (boots) bindClothBoots(rig, boots);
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
  const stance = id === 2 ? armoredStance : id === 1 && !awake ? sandalStance : null;
  for (const [name, rows] of Object.entries(actions)) {
    const running = name === 'run';
    const skill = name === 'skill';
    const poses = boots ? rows.map(row => clothStance(row, boots, name)) : stance ? rows.map(stance) : rows;
    // 不动阵的五列握锤目标单独交给 steadyHammer。通用烘焙只需基准臂角和实际腿姿。
    if (id === 2 && skill)
      for (const pose of poses) pose.splice(5, 5, ...home.slice(5, 10));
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
      } else if (skill) steadyHammer(rig, clip, parts, strike, rows);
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
// 短靴按各自的原图量取。pivot 为踝轴的横向比例，rim 为靴口结束的纹理高度。
// 后脚三项依次为前掌触地时的踝点横坐标、高度和提跟角。走跑仍使用各自的足迹。
const clanBootFit = {
  3: { pivot: 0.25, rim: 0.31, width: [13.2, 14.4, 15.1], top: [1.4, 0.56], rear: [-37, 13.05, 53] },
  4: { pivot: 0.286, rim: 0.17, width: [13, 14.4, 15.9], top: [1.34, 0.95], rear: [-37, 13, 51] },
  5: { pivot: 0.294, rim: 0.22, width: [12.7, 14.1, 16.1], top: [1.3, 0.95], rear: [-36.5, 13, 48] },
};
/**
 * @param {object} rig 常态或觉醒骨架
 * @param {object} fit 鞋口、鞋底与踝轴的配准数据
 * @returns {void} 收紧护腿下沿并藏进靴内，保持整张原图，弯脚时鞋面仍盖住绑腿的椭圆封口。
 */
function bindClothBoots(rig, fit) {
  const parts = rig.skins[0].attachments;
  const index = name => rig.bones.findIndex(bone => bone.name === name);
  for (const [boot, shin] of [['foot', 'shin'], ['backFoot', 'backShin']]) {
    const leg = index(shin), ankle = index(boot);
    const wrap = parts[shin][shin], shoe = parts[boot][boot];
    const linen = wrap.path === 'clan_steps7';
    // 金扣或白色布带随胫骨转动。踝点距膝 23，白绑腿封底较高，向鞋内多收一折。
    const widths = linen ? [10.7, 10.1, 9.0, 7.7, 6.55] : [9.9, 9, 8.4, 7.35];
    const levels = linen ? [0, 0.45, 0.66, 0.82, 1] : [0, 0.45, 0.69, 1];
    const calf = clanSource.combatGrid(wrap, 1, levels, (x, y, u, row) => {
      const across = (u - 0.5) * widths[row];
      if (row < 3) return [leg, across, y, 1];
      if (row === 4) return [ankle, across, -3.9, 1];
      const depth = linen ? 0.3 : 3.3;
      return [ankle, across, -depth, 0.6, leg, across, -23 - depth, 0.4];
    });
    // 把原画俯视的空鞋筒收成侧视窄缘，脚面纹样和鞋底只随脚掌转动。
    const sandal = clanSource.combatGrid(shoe, 1, [0, fit.rim, 1], (x, y, u, row) =>
      [ankle, (u - fit.pivot) * fit.width[row], fit.top[row] ?? -8.16, 1]);
    if (wrap.color) calf.color = wrap.color;
    if (shoe.color) sandal.color = shoe.color;
    parts[shin][shin] = calf;
    parts[boot][boot] = sandal;
    const i = rig.slots.findIndex(slot => slot.name === boot);
    const j = rig.slots.findIndex(slot => slot.name === shin);
    [rig.slots[i], rig.slots[j]] = [rig.slots[j], rig.slots[i]];
  }
}
/**
 * @param {number[]} row 角色单个姿势
 * @param {object} fit 短靴支点数据 @param {string} name 动作名称
 * @returns {number[]} 前脚踩平，后膝弯曲时抬跟，后掌外缘固定在桥面。
 */
function clothStance(row, fit, name) {
  if (row.length === 11) return [...row, 26, 8, 0, ...fit.rear];
  if (name !== 'down' && name !== 'break') return row;
  // 失衡及倒地时膝盖更靠近地面，后跟再提至 53°，保留向上腾空的轨迹。
  const pose = row.slice();
  pose[15] = Math.max(pose[15], 13.05);
  pose[16] = Math.max(pose[16], 53);
  return pose;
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
 * @param {object} rig 岩藏常态骨架 @param {object} clip 不动阵的躯干和下肢轨道
 * @param {object} parts 常态原件 @param {object} strike 提供扣柄手型的独立骨架原件
 * @param {number[][]} rows 第 6～8 列指定近拳位置和锤柄角度
 * @returns {void} 从短柄上的两处握点反求腕、肘、肩。落锤后的屈膝只改变肘弯。
 */
function steadyHammer(rig, clip, parts, strike, rows) {
  const { bones, slots } = clip;
  const { grip, offGrip } = rig.skins[0].attachments;
  const rad = Math.PI / 180, n = x => +x.toFixed(5);
  const start = 0.125, finish = 0.61;
  const swap = (key) => slots[key].attachment.push({ time: start, name: 'brace' }, { time: finish, name: key });
  // 两手相扣，近手压住护圈，远手包住柄尾。只有合握阶段把远拳放到柄前面。
  swap('grip');
  swap('offGrip');
  grip.brace = { ...clanSource.boardPiece(strike.grip), width: 13.6, height: 13.4, y: parts.edge[2] + 0.45 };
  offGrip.brace = { ...offGrip.offGrip, height: 12.2, rotation: -127, y: parts.edge[2] };
  const index = key => rig.slots.findIndex(slot => slot.name === key);
  clip.drawOrder = [
    { time: start, offsets: [{ slot: 'offGrip', offset: index('edge') - index('offGrip') }] },
    { time: finish, offsets: [] },
  ];
  const sample = clanSource.poseSpline(rows.slice(1, -1), false);
  const end = rows.at(-1)[0];
  bones.edge.translate = [];
  for (const [i, key] of bones.edge.rotate.entries()) {
    const t = key.time, [, , , , , x, y, roll, reach, lift] = sample(t);
    const lean = -bones.body.rotate[i].angle, c = Math.cos(lean * rad), s = Math.sin(lean * rad);
    const { x: hipX, y: hipY } = bones.hip.translate[i];
    const r = roll * rad;
    const mix = Math.max(0, Math.min(1, t / start, (end - t) / (end - finish)));
    const weight = mix * mix * (3 - 2 * mix);
    const turn = (bone, angle) => {
      const frame = bones[bone].rotate[i];
      frame.angle = n(frame.angle + (angle - frame.angle) * weight);
    };
    turn('edge', -180);
    // 翻柄时主手沿柄向前收 3.2，给副手留出柄尾。整段沿用同一件短锤。
    bones.edge.translate.push({ time: t, x: n(3.2 * weight), y: 0 });
    for (const [arm, hand, fist, offset] of [['arm', 'hand', 'grip', 0], ['offArm', 'offHand', 'offGrip', -12.5]]) {
      const [, sx, sy] = parts[arm];
      const advance = offset ? -4 : reach;
      const shift = bones[arm].translate[i];
      shift.x = n(shift.x * (1 - weight) + (advance * c - lift * s) * weight);
      shift.y = n(shift.y * (1 - weight) + (advance * s + lift * c) * weight);
      // 腕口到拳心的长度沿握姿法向投影，锤柄始终穿过指根。
      const depth = offset ? 0 : parts.edge[2];
      // 合握之前和松手之后，远臂先在胸前等柄靠近，防止手腕钻进肩窝。
      const targetX = x + offset * Math.cos(r) + depth * Math.sin(r) - hipX - sx * c - sy * s - advance;
      const dx = offset && mix < 1 ? Math.max(14, targetX) : targetX;
      const dy = 43 + hipY + sy * c - sx * s + lift - y + offset * Math.sin(r) - depth * Math.cos(r);
      const upper = -parts[hand][2], lower = -parts[fist][2] + depth - parts.edge[2];
      const d = Math.min(upper + lower - 0.05, Math.max(Math.abs(upper - lower) + 0.05, Math.hypot(dx, dy)));
      const bend = (a, b) => Math.acos((a * a + d * d - b * b) / (2 * a * d)) / rad;
      const direction = Math.atan2(-dx, dy) / rad;
      const shoulder = direction + bend(upper, lower);
      const fore = direction - bend(lower, upper);
      turn(arm, lean - shoulder);
      turn(hand, shoulder - fore);
      if (!offset) turn(fist, fore - roll + 180);
    }
  }
}
/**
 * @param {object} world 常态动作混合后的世界骨点，屏幕向下为正
 * @returns {void} 急停翻柄或中断架锤时，绕肘抬起整段前臂，给锤端和方钉留出地面间隙。
 */
function clearWardHammer({ hand, grip, edge }) {
  let lift = 0;
  for (const [u, v] of [[47.2, 6], [40, 10.5]]) {
    const x = edge.x + u * edge.c - v * edge.s - hand.x;
    const y = edge.y + u * edge.s + v * edge.c - hand.y;
    if (x > 0 && hand.y + y > 0)
      lift = Math.max(lift, Math.atan2(y, x) - Math.asin(-hand.y / Math.hypot(x, y)));
  }
  if (!lift) return;
  const c = Math.cos(lift), s = Math.sin(lift);
  for (const bone of [hand, grip, edge]) {
    const x = bone.x - hand.x, y = bone.y - hand.y;
    bone.x = hand.x + x * c + y * s;
    bone.y = hand.y - x * s + y * c;
    bone.r -= lift;
    bone.c = Math.cos(bone.r);
    bone.s = Math.sin(bone.r);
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
