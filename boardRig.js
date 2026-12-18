'use strict';
const boards = typeof module === 'undefined' ? poseData : require('./poseData');
const boardFrames = {};
for (const poses of Object.values(boards))
  for (const parts of Object.values(poses))
    for (const [key, , , , , , , , x, y, w, h] of Object.values(parts)) boardFrames[key] = { x, y, w, h };

/** @param {number[]} part 原图附件坐标 @returns {object} 以关节为原点的 Spine 区域 */
function boardPiece([path, , , width, height, x, y, rotation, , , , , scaleX]) {
  return { path, width, height, x, y, rotation, scaleX };
}
/**
 * 将局部关键姿势写为 Spine 轨道。相邻段同向时保留速度，转折点缓入缓出。
 * @param {number[][]} poses 秒数、顺时针角、右移、上移、局部比例及透明度
 * @returns {{bones:object,color?:object[]}} 由游戏和 Spine 共用的旋转、位移、比例与特效透明度
 */
function jointTracks(poses) {
  const bones = {};
  const n = (x) => +x.toFixed(5);
  const rows = poses.map(([t, r, x = 0, y = 0, s = 1, a = 1]) => [t, -r, x, y, s, a]);
  const needs = (i) => rows.some((k) => k[i] !== rows[0][i]);
  // 只在方向改变处加减速，按约 30 Hz 烘焙缓动，避免不同运行库解释贝塞尔曲线的差异。
  const samples = [];
  for (let i = 1; i < rows.length; i++) {
    const a = rows[i - 1],
      b = rows[i],
      span = b[0] - a[0];
    const count = a.slice(1).every((v, k) => v === b[k + 1]) ? 1 : Math.ceil(span * 30);
    for (let j = 0; j < count; j++) {
      const t = j / count;
      samples.push(
        a.map((v, k) => {
          if (!k) return n(v + t * span);
          const delta = b[k] - v;
          const easeIn = i < 2 || (v - rows[i - 2][k]) * delta <= 0;
          const easeOut = !rows[i + 1] || (rows[i + 1][k] - b[k]) * delta <= 0;
          return n(v + delta * (t + t * (1 - t) * ((easeOut ? t : 0) - (easeIn ? 1 - t : 0))));
        }),
      );
    }
  }
  samples.push(rows.at(-1));
  if (needs(1)) bones.rotate = samples.map(([time, angle]) => ({ time, angle }));
  if (needs(2) || needs(3)) bones.translate = samples.map(([time, , x, y]) => ({ time, x, y }));
  if (needs(4)) bones.scale = samples.map(([time, , , , s]) => ({ time, x: s, y: s }));
  const color = needs(5)
    ? samples.map(([time, , , , , a]) => ({
        time,
        color:
          'ffffff' +
          Math.round(255 * a)
            .toString(16)
            .padStart(2, '0'),
      }))
    : undefined;
  return { bones, color };
}
/**
 * @param {number} id 战斗编号
 * @param {object} rig 装好基本动作的战斗骨架
 * @returns {object} 通灵兽在入场时选择觉醒形态。人形从始至终沿用原身体，额外层只绘制法术。
 */
function addStrike(id, rig) {
  const parts = boards[id].strike;
  const anim = rig.animations.awaken;
  const beast = id >= 7 && id <= 11;
  const moves = beast
    ? (typeof module === 'undefined' ? summonMotion : require('./summonMotion'))(id)
    : guardEffects(id);
  const layers = (anim.slots = {});
  if (beast) {
    // 召唤从场外开始，选定部件之后，整段不再增删任何肢体。
    for (const slot of rig.slots) layers[slot.name] = { attachment: [{ time: 0, name: null }] };
    anim.bones = {};
  }
  const mounted = new Set();
  /** @param {string} key 附件名 @returns {void} 确保 Spine 父骨排在子骨前面 */
  function mount(key) {
    if (mounted.has(key)) return;
    const parent = moves.parents?.[key] ?? (key === 'body' || !beast ? 'root' : 'body');
    const [, x, y] = parts[key];
    if (parent !== 'root') mount(parent);
    const name = 'pose_' + key;
    const [, px, py] = parts[parent] || ['', 0, 0];
    // 夜蝶的翅根在躯干局部空间，跟着肩背一起起落。
    const wing = key === 'wing';
    rig.bones.push({
      name,
      parent: wing ? 'body' : parent === 'root' ? 'root' : 'pose_' + parent,
      x: wing ? -7 : x - px,
      y: wing ? 19 : y - py,
    });
    const rows = moves[key];
    // 预览连续循环时也沿原关节回到起势，不在最后一帧更换绘制内容。
    if (beast) rows[rows.length - 1] = [2, ...rows[0].slice(1)];
    const { bones, color } = jointTracks(rows);
    anim.bones[name] = bones;
    layers[name] = { attachment: [{ time: 0, name }] };
    if (color) layers[name].color = color;
    mounted.add(key);
  }
  const slots = [];
  for (const [key, part] of Object.entries(parts)) {
    if (!moves[key]) throw Error('缺少觉醒轨道 ' + id + ' ' + key);
    mount(key);
    const name = 'pose_' + key;
    slots.push({ name, bone: name });
    rig.skins[0].attachments[name] = { [name]: boardPiece(part) };
  }
  // 插槽顺序来自装配表，独立于父子顺序。例如鼓槌跟随手腕，但槌柄必须绘制在掌心后面。
  if (beast) rig.slots.push(...slots);
  else rig.slots.unshift(...slots);
  return rig;
}
/** @param {number} id 人形编号 @returns {object} 只给武器挥击添加的弧光、投射物、碎岩或蝶翼 */
function guardEffects(id) {
  const grounded = id === 2 || id === 6;
  const swing = { 0: -63, 1: -34, 2: -2, 3: -44, 4: 17, 5: -36, 6: -3, 12: 8, 23: 59 }[id];
  return {
    arc: [
      [0, swing, 0, 0, 0.1, 0],
      [grounded ? 1.19 : 0.91, swing, -9, 0, 0.18, 0],
      [grounded ? 1.26 : 1.17, swing * 0.64, id === 12 ? -37 : -6, grounded ? 0 : 6, 0.57, 0.71],
      [1.31, 0],
      [1.46, -swing * 0.23, id === 12 ? 49 : 6, 0, 1.06, 0.89],
      [1.73, -swing * 0.47, id === 12 ? 95 : 16, 0, 1.14, 0],
      [2, 0, 0, 0, 0.1, 0],
    ],
    wing: [
      [0, 42, 0, 0, 0.1, 0],
      [0.55, 42, 0, 0, 0.21, 0],
      [0.94, 14, 0, 6, 0.79, 0.9],
      [1.31, 0],
      [1.54, -10, 2, 8, 1.09, 0.86],
      [1.84, -28, 6, 12, 0.64, 0],
      [2, 0, 0, 0, 0.1, 0],
    ],
  };
}

/**
 * 将设计稿的肩肘腕和髋膝放到战斗骨上，保留原有的动作时钟。
 * @param {number} id 人形编号 @param {object} rig 人形数据 @returns {object} 手脚与衣摆独立运动的骨架
 */
function dressGuard(id, rig) {
  const parts = boards[id].base,
    rest = rig.animations.idle.bones,
    world = {};
  const [, hx, hy] = parts.body;
  const n = (v) => +v.toFixed(5);
  // 后发和斗笠跟随头颈的位移。父骨排在子骨之前，绘制次序仍由插槽决定。
  const [lock] = rig.bones.splice(
    rig.bones.findIndex((b) => b.name === 'lock'),
    1,
  );
  lock.parent = id === 2 ? 'body' : 'head';
  rig.bones.push(lock);
  if (id === 5) {
    // 空山的第二条飘带实为后发，随头而动，不能在俯身时离开耳后。
    const [hair] = rig.bones.splice(
      rig.bones.findIndex((b) => b.name === 'sash'),
      1,
    );
    hair.parent = 'head';
    rig.bones.push(hair);
  }
  for (const b of rig.bones) {
    const parent = world[b.parent] || { x: 0, y: 0, r: 0 };
    const c = Math.cos(parent.r),
      s = Math.sin(parent.r);
    const part = parts[b.name] || ['', hx, hy];
    const px = b.name === 'root' ? 0 : part[1],
      py = b.name === 'root' ? 0 : part[2];
    const dx = px - parent.x,
      dy = py - parent.y;
    const tr = rest[b.name];
    const angle = (b.rotation || 0) + (tr?.rotate?.[0].angle || 0);
    const r = parent.r + (angle * Math.PI) / 180;
    world[b.name] = { x: px, y: py, r };
    b.x = n(dx * c + dy * s - (tr?.translate?.[0].x || 0));
    b.y = n(dy * c - dx * s - (tr?.translate?.[0].y || 0));
    if (!parts[b.name]) continue;
    const piece = boardPiece(part),
      { x, y } = piece;
    piece.x = n(x * Math.cos(r) + y * Math.sin(r));
    piece.y = n(y * Math.cos(r) - x * Math.sin(r));
    piece.rotation = n(piece.rotation - (r * 180) / Math.PI);
    rig.skins[0].attachments[b.name][b.name] = piece;
  }
  // 发束以头颈为参照。给副手和衣摆限制局部转动，避免遮住五官。
  for (const [name, anim] of Object.entries(rig.animations)) {
    const tracks = anim.bones;
    const planted = ['skill', 'awaken'].includes(name);
    const limit = (joint, amount) => {
      const def = rest[joint].rotate[0].angle;
      for (const key of tracks[joint]?.rotate || []) {
        const delta = key.angle - def;
        key.angle = def + (delta - 360 * Math.round(delta / 360)) * amount;
      }
    };
    for (const key of ['sash', 'offArm', 'offHand']) limit(key, 0.13);
    limit('lock', 0.13);
    if (planted) {
      for (const key of ['leg', 'backLeg', 'foot', 'backFoot']) limit(key, name === 'skill' ? 0.14 : 0.39);
      for (const frame of tracks.hip.translate) {
        frame.y = rest.hip.translate[0].y + (frame.y - rest.hip.translate[0].y) * (name === 'skill' ? 0.17 : 0.54);
        if (name === 'skill') frame.x *= 0.54;
        // 岩藏长柄锤贴地时抬髋，保证命中时锤头在地表。
        if (id === 2 && name === 'awaken' && frame.time >= 1.31 && frame.time <= 1.52) frame.y += 9;
      }
    }
    if (name === 'down' || name === 'run' || name === 'walk' || name === 'break') {
      for (const key of ['leg', 'backLeg', 'foot', 'backFoot']) limit(key, 0.57);
    }
    if (name === 'down') {
      limit('head', 0.72);
      limit('body', 0.69);
      for (const frame of tracks.hip.translate) frame.y *= 0.67;
    }
  }
  // 膝部依新稿校正。支撑脚在出刀时固定，髋部位移由膝盖消化。
  const attack = rig.animations.attack.bones;
  for (const [thigh, foot] of [
    ['leg', 'foot'],
    ['backLeg', 'backFoot'],
  ]) {
    const child = rig.bones.find((b) => b.name === foot);
    const keys = attack[thigh].rotate;
    attack[foot].translate = attack.hip.translate.map(({ time, x, y }, i) => {
      const angle = world[thigh].r + ((keys[i].angle - keys[0].angle) * Math.PI) / 180;
      const dx = world[foot].x - world[thigh].x - x,
        dy = world[foot].y - world[thigh].y - y + attack.hip.translate[0].y;
      return {
        time,
        x: n(dx * Math.cos(angle) + dy * Math.sin(angle) - child.x),
        y: n(dy * Math.cos(angle) - dx * Math.sin(angle) - child.y),
      };
    });
  }
  followSwing(id, rig.animations.awaken.bones);
  checkWeaponHeight(id, rig.animations);
  // 整个刀柄在握拳后方，挥击时始终以掌心为轴心。
  const order = Object.keys(parts);
  rig.slots.sort((a, b) => order.indexOf(a.name) - order.indexOf(b.name));
  return addStrike(id, rig);
}
/**
 * 新刀柄和握点改变了刃尖半径。压身和落地时由腕部把刃口提到地面以上，
 * 肩肘连接与握把始终不动。每条修正曲线的采样时刻与对应动作一致。
 * @param {number} id 战斗编号
 * @param {object} animations 已校准站姿的动作
 * @returns {void} 修改局部手腕转角，保持原始时长、循环首尾与事件
 */
function checkWeaponHeight(id, animations) {
  const lift = {
    0: { awaken: [0, 14, 58, 58, 8, 0, 0, 0, 0, 0, 0] },
    2: { attack: [0, 0, 0, 0, 0, 0, 0, 6, 10, 7, 2, 0] },
    3: { awaken: [0, 10, 0, 0, 63, 6, 0, 0, 0, 0, 0] },
    4: {
      run: [15, 15, 15, 15, 15, 15, 15, 15, 15],
      down: [0, 8, 25, 15, 7, 4],
      skill: [0, 0, 0, 0, 5, 11, 4, 0],
      attack: [0, 0, 0, 0, 0, 0, 0, 4, 9, 8, 3, 0],
    },
    6: {
      hurt: [0, 7, 0],
      down: [0, 3, 9, 4, 0, 0],
      attack: [0, 0, 0, 0, 0, 0, 0, 5, 9, 13, 10, 0],
      skill: [0, 0, 0, 0, 0, 12, 25, 0],
    },
    23: {
      hurt: [0, 5, 0],
      attack: [0, 0, 0, 0, 0, 0, 0, 8, 16, 23, 15, 0],
      skill: [0, 0, 0, 0, 11, 39, 23, 0],
      down: [0, 8, 29, 12, 0, 0],
      awaken: [0, 8, 21, 24, 22, 28, 27, 0, 7, 15, 0],
    },
  }[id];
  for (const [clip, offsets] of Object.entries(lift || {})) {
    animations[clip].bones.edge.rotate.forEach((key, i) => (key.angle += offsets[i]));
  }
  const stagger = animations.break.bones;
  const tilt = { 0: 29, 1: 26, 2: 33, 3: 24, 4: 47, 5: 30, 6: 13, 23: 19, 12: 0 }[id];
  stagger.edge = {
    rotate: stagger.hand.rotate.map(({ time }, i) => ({ time, angle: tilt * [0, 0.25, 1, 1][i] })),
  };
}
/**
 * 把起跳、制动和惯性写进人形骨骼，使导出播放时也能看到离地、挥击、落地回弹。
 * @param {number} id 战斗编号
 * @param {object} tracks 已校正武器握点的觉醒轨道
 * @returns {void} 各关节按原时间点分别叠加位移和角度
 */
function followSwing(id, tracks) {
  // 对应起势、屈膝、离地、腾空、挥击、命中、卸力、回位。脚下的战场位移由游戏控制。
  const vertical = {
    0: [0, 2, 0, 3, 12, 16, 11, 3, 0, 2, 0],
    1: [0, 0, 3, 10, 16, 21, 19, 12, 6, 0, 0],
    2: [0, 1, 6, 20, 31, 22, 8, 0, 0, 3, 0],
    3: [0, 0, 2, 6, 1, 1, 4, 0, 0, 1, 0],
    4: [0, 1, 4, 14, 25, 20, 9, 0, 0, 3, 0],
    5: [0, 1, 1, 4, 10, 8, 3, 0, 2, 1, 0],
    6: [0, 0, 1, 6, 16, 19, 9, 2, 3, 2, 0],
    23: [0, 0, 3, 7, 10, 8, 4, 1, 3, 2, 0],
    12: [0, 1, 1, 4, 9, 19, 20, 14, 0, 1, 0],
  }[id];
  const dash = [0, 3, -3, -6, -4, -1, 0, 5, 10, 2, 0];
  const reach = [0, 4, 12, 16, -5, -11, -8, 0, 7, 3, 0];
  const low = id === 3 || id === 23;
  tracks.hip.translate.forEach((k, i) => {
    k.y += vertical[i];
    k.x += dash[i] * (low ? 1.1 : 0.72);
    // 防止面具兵翻腕过头。投掷姿势保持短刃反握。
    if (id === 12 && i >= 7) tracks.arm.rotate[i].angle = [166, 117, 53, 2][i - 7];
    tracks.sash.rotate[i].angle += reach[i] * (id === 0 || id === 23 ? 0.86 : 0.28);
    tracks.lock.rotate[i].angle += [0, 0, 4, 6, -3, -5, 1, 6, 4, -2, 0][i];
    tracks.head.rotate[i].angle += [0, -3, -6, 2, 7, 3, 1, -4, -6, 3, 0][i];
    tracks.offArm.rotate[i].angle += reach[i] * 0.4;
    if (id === 4) tracks.edge.rotate[i].angle += [0, 1, 4, 8, 11, 7, 6, 20, 10, 1, 0][i];
    // 按整根狼牙棒的长度抬腕，棒尖在震地时落在桥面附近。
    if (id === 6) tracks.edge.rotate[i].angle += [0, 0, 0, 0, 0, 0, 5, 8, 20, 8, 0][i];
    if (id === 2) tracks.edge.rotate[i].angle += [0, 0, 0, 0, 0, 0, 4, 13, 13, 4, 0][i];
    if (id === 23) tracks.edge.rotate[i].angle += [0, 4, 15, 17, 19, 16, 17, 2, 0, 2, 0][i];
  });
}
if (typeof module !== 'undefined') module.exports = { boards, boardPiece, addStrike, dressGuard };
