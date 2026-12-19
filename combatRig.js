'use strict';
// Spine 3.8 region attachments. Art is painted in local, y-down coordinates.
// Both the offline export and the in-game player use the same skeleton data.
const combatIds = [0, 1, 2, 3, 4, 5, 6, 23, 12];
const combatArtSource = typeof module !== 'undefined' ? require('./art') : { pigment, castColors };
const combatTints = combatIds.map((id) =>
  id === 23
    ? combatArtSource.pigment.violet
    : id === 12
      ? combatArtSource.pigment.amber
      : combatArtSource.castColors[id],
);
const combatParts = [
  // name, parent, x, y, rest angle clockwise, attachment origin x/y, width, height
  ['root', null, 0, 0, 0],
  ['hip', 'root', 0, -42, 0],
  ['backLeg', 'hip', -5, 0, 35, 12, 10, 24, 40],
  ['backFoot', 'backLeg', 0, 21, 3, 12, 6, 34, 39],
  ['leg', 'hip', 5, 0, -44, 12, 10, 24, 40],
  ['foot', 'leg', 0, 21, 55, 12, 6, 34, 39],
  ['body', 'hip', 0, 0, 12, 27, 39, 54, 59],
  ['sash', 'body', -7, -28, -10, 76, 18, 84, 40],
  ['lock', 'body', -6, -32, -12, 46, 28, 55, 65],
  ['offArm', 'body', 5, -26, -53, 12, 9, 28, 41],
  ['offHand', 'offArm', 0, 19, -51, 10, 6, 24, 34],
  ['head', 'body', 1, -32, -12, 31, 46, 62, 59],
  ['arm', 'body', -7, -26, 44, 14, 10, 30, 41],
  ['hand', 'arm', 0, 19, -99, 10, 6, 24, 34],
  ['edge', 'hand', 0, 18, 22, 14, 38, 80, 49],
];
// Side-on guards, in world degrees. Keep a loaded front knee and brace on
// the ball of the rear foot. The cuff-to-sole distance is 27.8 atlas units.
const guardPoses = {
  //           front   rear  shin   torso  gaze   weapon arm   forearm  weapon    free arm and forearm
  1: {
    front: -44,
    rear: 35,
    shin: 32,
    torso: -4,
    gaze: -3,
    arm: -27,
    fore: -80,
    edge: -4,
    free: 58,
    fist: 43,
  },
  2: {
    front: -55,
    rear: 32,
    shin: 27,
    torso: -10,
    gaze: -5,
    arm: -42,
    fore: -66,
    edge: 17,
    free: -11,
    fist: -77,
  },
  3: {
    front: -54,
    rear: 29,
    shin: 32,
    torso: 0,
    gaze: -3,
    arm: -29,
    fore: -72,
    edge: 12,
    free: 62,
    fist: 48,
  },
  4: {
    front: -61,
    rear: 26,
    shin: 26,
    torso: 6,
    gaze: -5,
    arm: -22,
    fore: -85,
    edge: -10,
    free: 72,
    fist: 44,
  },
  5: {
    front: -41,
    rear: 29,
    shin: 28,
    torso: -6,
    gaze: 0,
    arm: -39,
    fore: -73,
    edge: -3,
    free: 63,
    fist: 51,
  },
  6: {
    front: -58,
    rear: 32,
    shin: 30,
    torso: -5,
    gaze: -4,
    arm: 10,
    fore: -63,
    edge: 16,
    free: -55,
    fist: -98,
  },
  23: {
    front: -56,
    rear: 27,
    shin: 34,
    torso: -4,
    gaze: -5,
    arm: 14,
    fore: -61,
    edge: 5,
    free: -48,
    fist: -110,
  },
  12: {
    front: -62,
    rear: 24,
    shin: 35,
    torso: 6,
    gaze: -5,
    arm: 48,
    fore: -8,
    edge: 149,
    free: -40,
    fist: -111,
  },
};
for (const pose of Object.values(guardPoses)) {
  pose.height = 27.8 + 21 * Math.cos((pose.front * Math.PI) / 180);
}
function combatRig(id, action = 'idle') {
  if (id === 0) {
    const make = typeof module !== 'undefined' ? require('./swordsmanRig') : swordsmanRig;
    return make(id, action === 'awaken');
  }
  const rig = {
    skeleton: { spine: '3.8.99', x: -80, y: 0, width: 160, height: 130, images: '../assets/' },
    bones: [],
    slots: [],
    skins: [],
    animations: {},
  };
  const attachments = {};
  rig.skins.push({ name: 'default', attachments });
  for (const [name, parent, x, y, r, ox, oy, w, h] of combatParts) {
    rig.bones.push({
      name,
      ...(parent ? { parent } : {}),
      x,
      y: -y,
      rotation: -r - (name === 'edge' && (id === 1 || id === 5) ? 43 : 0),
    });
    if (w)
      attachments[name] = {
        [name]: { path: 'c' + id + '_' + name, x: w / 2 - ox, y: oy - h / 2, width: w, height: h },
      };
  }
  for (const name of [
    'lock',
    'backLeg',
    'backFoot',
    'leg',
    'foot',
    'offArm',
    'offHand',
    'body',
    'head',
    'sash',
    'arm',
    'hand',
    'edge',
  ])
    rig.slots.push({ name, bone: name, attachment: name });
  function clip(name, times, angles, lift) {
    const bones = {};
    for (const [bone, values] of Object.entries(angles))
      bones[bone] = { rotate: times.map((time, i) => ({ time, angle: -values[i] })) };
    if (lift) bones.hip = { ...bones.hip, translate: times.map((time, i) => ({ time, x: 0, y: lift[i] })) };
    rig.animations[name] = { bones };
  }
  const guard = guardPoses[id];
  const fan = id === 1 || id === 5;
  const heavy = id === 2 || id === 6 || id === 23;
  // Only the chest rises with the breath. Counter-rotate the head and the
  // gripping arm so the eyes stay level and the blade doesn't wag up and down.
  const idleTimes = [0, 0.52, 1.04, 1.56, 2.08];
  const breath = (amount) => [0, -amount, 0, amount, 0];
  const rise = heavy ? 0.65 : 0.9;
  clip('idle', idleTimes, {
    body: breath(rise),
    head: breath(-rise * 0.78),
    arm: breath(-rise * 0.75),
    hand: breath(-rise * 0.6),
    edge: breath(heavy ? 0.35 : 1.2),
    offHand: breath(1.5),
    sash: [0, 6, 1, -4, 0],
    lock: [0, -3, 0, 3, 0],
  });
  rig.animations.idle.bones.body.translate = breath(-rise).map((y, i) => ({ time: idleTimes[i], x: 0, y }));
  const stance = {
    body: guard.torso - 12,
    head: guard.gaze - guard.torso + 12,
    leg: guard.front + 44,
    foot: -guard.front - 55,
    backLeg: guard.rear - 35,
    backFoot: guard.shin - guard.rear - 3,
    arm: guard.arm - guard.torso - 44,
    hand: guard.fore - guard.arm + 99,
    edge: guard.edge - guard.fore - 22 - (fan ? 43 : 0),
    offArm: guard.free - guard.torso + 53,
    offHand: guard.fist - guard.free + 51,
    lock: guard.gaze - guard.torso + 12,
    sash: 12 - guard.torso + (id === 3 ? -20 : 0),
  };
  const carry = {
    arm: [-38, -55, -21, -46, -40, -56, -26, -38, -36][combatIds.indexOf(id)],
    offArm: id === 2 || id === 6 || id === 23 ? 67 : 92,
    offHand: 42,
  };
  carry.hand = -carry.arm - (id === 2 ? 13 : 19);
  carry.edge = (fan ? 8 : id === 2 || id === 23 ? 29 : 41) - carry.hand - carry.arm;
  // A half-cycle separates opposite footfalls. Angles for the lower
  // segment are authored in world space to keep the planted sole level.
  const thigh = [-48, -44, -38, -31, 7, 15, -14, -66, -48];
  const shin = [0, 4, 11, 14, 82, 95, 96, 54, 0];
  const offset = (track, base, shift = 0) => track.map((_, i) => track[(i + shift) % 8] - base);
  const knee = shin.map((angle, i) => angle - thigh[i]);
  const runArm = [8, -2, -17, -28, -33, -21, -4, 7, 8];
  const runBody = [17, 19, 19, 16, 17, 19, 19, 16, 17];
  clip(
    'run',
    thigh.map((_, i) => i * 0.065),
    {
      body: runBody,
      head: runBody.map((a) => -a * 0.78),
      arm: runArm.map((a) => a + carry.arm),
      hand: runArm.map((a) => carry.hand - a * 0.66 - 5),
      edge: runArm.map((a, i) => carry.edge - a * 0.34 - runBody[i] + 5),
      offArm: runArm.map((a) => carry.offArm - a * 1.1),
      offHand: runArm.map((a) => carry.offHand + a * 0.35),
      leg: offset(thigh, -44),
      foot: offset(knee, 55),
      backLeg: offset(thigh, 35, 4),
      backFoot: offset(knee, 3, 4),
      sash: [-6, 2, 10, 6, -6, 2, 10, 6, -6],
      lock: [0, 6, 11, 7, 0, 6, 11, 7, 0],
    },
    [0, -1, -4, -6, 0, -1, -4, -6, 0],
  );
  if (fan) {
    const torso = [0, -26, -13, 25, 29, 13, 0];
    const arm = [0, -4, -33, -130, -109, -52, 0];
    const hand = [0, 11, 32, 50, 73, 36, 0];
    const worldEdge = [22, 54, 47, 17, 5, 29, 22];
    clip(
      'attack',
      [0, 0.12, 0.225, 0.29, 0.38, 0.51, 0.66].map((t) => t / 0.66),
      {
        body: torso,
        head: [0, 18, 12, -19, -23, -10, 0],
        arm,
        hand,
        edge: worldEdge.map((v, i) => v - 22 - torso[i] - arm[i] - hand[i]),
        offArm: [0, 61, 76, 112, 104, 82, 0],
        offHand: [0, 42, 31, 72, 49, 41, 0],
        sash: [0, 6, 26, -9, -2, 19, 0],
        lock: [0, 9, 28, 12, -8, -4, 0],
      },
      [0, -2, -1.6, -1.3, -1.5, -1, 0],
    );
    const advance = [0, -1, 0, 1.6, 1.2, 0.6, 0];
    rig.animations.attack.bones.hip.translate.forEach((p, i) => {
      p.x = advance[i];
    });
  } else {
    // Absolute screen angles. Lead with the elbow, then let the blade overtake
    // the wrist. Keep the point low until the hand is back at the belt.
    const times = [0, 0.065, 0.14, 0.18, 0.22, 0.255, 0.29, 0.35, 0.405, 0.5, 0.585, 0.66];
    const scout = id === 12;
    const torso = heavy
      ? [0, -13, -18, -17, -9, 3, 17, 25, 23, 13, 0, 0]
      : [0, -4, -13, -12, -1, 11, 20, 25, 21, 12, 6, 0];
    const arm = scout
      ? [0, -10, -46, -77, -90, -90, -79, -57, -47, -7, 30, 0]
      : [0, -45, -75, -89, -94, -94, -78, -55, -44, -26, -22, 0];
    const forearm = scout
      ? [0, -80, -116, -139, -130, -111, -82, -74, -72, -72, -41, 0]
      : [0, -101, -127, -132, -125, -110, -88, -68, -65, -65, -71, 0];
    const edge = scout
      ? [0, 112, 8, -35, -29, -17, 15, 39, 52, 94, 134, 0]
      : heavy
        ? [0, -16, -64, -81, -76, -51, 9, 28, 29, 29, 24, 0]
        : [0, -25, -68, -83, -70, -41, 6, 30, 31, 27, 18, 0];
    // The lightning blade has a higher resting point. Start drawing it in
    // earlier so the last few frames never flick it upwards.
    if (id === 4) {
      edge.splice(7, 4, 25, 22, 10, -4);
      arm.splice(8, 3, -31, -11, -14);
      forearm.splice(8, 3, -69, -75, -81);
    }
    const free = [0, 48, 24, 19, 38, 58, 72, 82, 78, 71, 62, 0];
    const fist = [0, 32, 8, 5, 28, 48, 66, 68, 63, 49, 43, 0];
    // Endpoints receive the character's own guard below.
    const angle = (fn) => times.map((_, i) => (i && i < times.length - 1 ? fn(i) : 0));
    clip(
      'attack',
      times.map((t) => t / 0.66),
      {
        body: angle((i) => torso[i] - 12),
        head: angle((i) => 12 - torso[i] + guard.gaze * 0.6),
        arm: angle((i) => arm[i] - torso[i] - 44),
        hand: angle((i) => forearm[i] - arm[i] + 99),
        edge: angle((i) => edge[i] - forearm[i] - 22),
        offArm: angle((i) => free[i] - torso[i] + 53),
        offHand: angle((i) => fist[i] - free[i] + 51),
        sash: angle(
          (i) => stance.sash + [0, 3, 9, 10, 13, 6, -6, -11, -8, 2, 3, 0][i] - (torso[i] - guard.torso) * 0.65,
        ),
        lock: angle((i) => stance.lock + [0, 3, 8, 7, 9, 5, -3, -8, -6, -3, 2, 0][i] - torso[i] + guard.torso),
      },
      [0, -0.6, -1.4, -1.1, -0.4, -0.2, -1.2, -2, -2, -1.4, -0.5, 0],
    );
    const advance = [0, -0.8, -2, -1.8, -0.1, 1.9, 3.3, 3.5, 3, 1.4, 0.4, 0];
    const strike = rig.animations.attack.bones;
    strike.hip.translate.forEach((p, i) => {
      p.x = advance[i];
    });
    // 肩部保持在袖窿中心，探身距离全部由髋部的前移承担。
  }
  clip(
    'hurt',
    [0, 0.07, 0.28],
    { body: [0, -18, 0], head: [0, -7, 0], arm: [0, 22, 0], sash: [0, -22, 0] },
    [0, 0, 0],
  );
  clip(
    'break',
    [0, 0.18, 0.43, 0.78],
    {
      body: [-32, 12, 24, 21],
      head: [0, 10, 12, 8],
      arm: [0, -17, -24, -27],
      hand: [0, 44, 65, 55],
      leg: [0, -22, -36, -38],
      foot: [0, 31, 50, 58],
    },
    [0, 5, -12, -14],
  );
  // Keep the fan clear of the face. Present a light sword horizontally
  // below the next lane, and raise the heavy blade with a bent elbow.
  const salute = fan ? -4 : heavy ? -32 : -3;
  const forearm = fan ? -118 : heavy ? -106 : -61;
  const worldArm = fan ? -92 : heavy ? -82 : -51;
  const raise = (angle, overshoot = 0) => [0, angle + overshoot, angle, angle];
  clip('win', [0, 0.4, 0.8, 1.2], {
    body: raise(-18, -2),
    head: raise(8, -2),
    arm: raise(worldArm + 6 - 44, -5),
    hand: raise(forearm - worldArm + 99, 3),
    edge: raise(salute - forearm - 22 - (fan ? 43 : 0), -2),
    offArm: raise(103, 4),
    offHand: raise(-24),
    sash: [0, 28, 15, 20],
  });
  const moves = typeof module !== 'undefined' ? require('./combatMoves') : combatMoves;
  moves(id, rig, clip);
  for (const [key, clip] of Object.entries(rig.animations)) {
    if (key === 'run' || key === 'walk' || key === 'break') continue;
    const times = Object.values(clip.bones)[0].rotate.map((k) => k.time);
    const resting = (i) =>
      key === 'idle' || key === 'hurt' || !i || (i === times.length - 1 && !['down', 'win'].includes(key));
    const hip = (clip.bones.hip ??= {});
    hip.translate ??= times.map((time) => ({ time, x: 0, y: 0 }));
    hip.translate.forEach((frame, i) => {
      if (resting(i) || key === 'attack' || key === 'win') frame.y += guard.height - 42;
    });
    for (const [joint, delta] of Object.entries(stance)) {
      const jointTrack = (clip.bones[joint] ??= {});
      const frames = (jointTrack.rotate ??= times.map((time) => ({ time, angle: 0 })));
      frames.forEach((frame, i) => {
        const planted =
          (key === 'attack' || key === 'win') && ['leg', 'foot', 'backLeg', 'backFoot'].includes(joint);
        if (resting(i) || planted) frame.angle -= delta;
        if (i) frame.angle -= Math.round((frame.angle - frames[i - 1].angle) / 360) * 360;
      });
    }
  }
  // In a basic strike the whole fighter may step toward the target, but the
  // weight transfer itself must not slide the sandals across the ground.
  // Re-solve both knee pivots once at export, keeping the soles level.
  const strike = rig.animations.attack.bones;
  function brace(leg, foot, angle) {
    const radians = (angle * Math.PI) / 180;
    const kneeX = -21 * Math.sin(radians),
      kneeY = 21 * Math.cos(radians);
    strike[foot].translate = strike.hip.translate.map(({ time, x, y }, i) => {
      const dx = kneeX - x,
        dy = kneeY + y + 42 - guard.height;
      const bend = (Math.atan2(-dx, dy) * 180) / Math.PI - angle;
      strike[leg].rotate[i].angle -= bend;
      strike[foot].rotate[i].angle += bend;
      return { time, x: 0, y: 21 - Math.hypot(dx, dy) };
    });
  }
  brace('leg', 'foot', guard.front);
  brace('backLeg', 'backFoot', guard.rear);
  // 保持网页刀尖轨迹的旧采样相位，外部 Spine 直接按战斗秒数播放。
  rig.events = { hit: {} };
  for (const [name, time] of Object.entries({ attack: 0.29, skill: 0.38, awaken: 1.31 })) {
    const action = rig.animations[name];
    action.events = [{ time, name: 'hit' }];
    for (const tracks of Object.values(action.bones))
      for (const keys of Object.values(tracks))
        for (const frame of keys) frame.time = combatSeconds(name, frame.time);
  }
  const dress = typeof module === 'undefined' ? dressGuard : require('./boardRig').dressGuard;
  return dress(id, rig, action === 'awaken');
}
const combatLayout = (() => {
  let x = 0;
  const parts = {};
  for (const [name, , , , , ox, oy, w, h] of combatParts)
    if (w) {
      parts[name] = { x: x + 2, y: 2, w, h, ox, oy };
      x += w + 4;
    }
  return { parts, width: x, row: 70, ratio: 3 };
})();
/** @returns {number} 将刀光、旧战斗时钟的相位换算为骨架时间（秒）。 */
function combatSeconds(clip, t) {
  if (clip === 'attack') return t * 0.66;
  if (clip === 'skill') return t <= 0.93 ? (t * 0.38) / 0.93 : 0.38 + ((t - 0.93) * 0.44) / 1.07;
  return t;
}
/**
 * @param {number} id 图鉴或敌方编号
 * @param {HTMLImageElement|null} atlas 整页纹理，仅计算关节时可为空
 * @param {boolean} realtime 使用 Spine 秒数。旧刀光播放器使用归一化相位
 * @returns {Function} 按给定动作和时间画图并返回各关节世界坐标
 */
function createPuppet(id, atlas, realtime = false) {
  const beast = id >= 7 && id <= 11;
  const make = beast ? spiritRig : combatRig;
  const normal = bindPuppet(make(id, 'skill'), atlas, beast || realtime);
  const awake = bindPuppet(make(id, 'awaken'), atlas, true);
  const shot = { normal, awake, id };
  return (ctx, clip, t, blend, hidden, reduced) => {
    if (!beast && ctx && clip === 'awaken' && typeof reduced === 'boolean')
      return playAwakening(shot, ctx, t, hidden, reduced);
    return (clip === 'awaken' ? awake : normal)(ctx, clip, t, blend, hidden);
  };
}
/**
 * 将 Spine 在动作起点指定的插槽移至目标位置，其余插槽按绑定顺序填入空位。
 * @param {object[]} slots 绑定姿势的插槽
 * @param {object} clip 当前动作。项目只在零秒设定绘制顺序。
 * @returns {object[]} 供整个动作复用的绘制顺序，原插槽数组保持不变
 */
function orderedSlots(slots, clip) {
  const offsets = clip.drawOrder?.[0]?.offsets;
  if (!offsets?.length) return slots;
  const order = new Array(slots.length),
    rest = [];
  slots.forEach((slot, i) => {
    const move = offsets.find((entry) => entry.slot === slot.name);
    if (move) order[i + move.offset] = slot;
    else rest.push(slot);
  });
  let i = 0;
  return Array.from(order, (slot) => slot ?? rest[i++]);
}
/**
 * @param {object} data 当前形态的 Spine JSON
 * @param {HTMLImageElement|null} atlas 当前角色的纹理
 * @param {boolean} realtime 直接使用战斗秒数
 * @returns {Function} 仅在本骨架内部混合姿势，跨骨架遮挡由演出层负责
 */
function bindPuppet(data, atlas, realtime) {
  const solved = data.bones.some((bone) => bone.name === 'shin');
  const world = {};
  const slots = data.slots;
  const armBones = new Set(['arm', 'hand', 'edge', 'offArm', 'offHand', 'offGrip']);
  const seconds = (clip, t) => (realtime ? t : combatSeconds(clip, t));
  const tracks = {};
  for (const b of data.bones) {
    b.x ??= 0;
    b.y ??= 0;
    b.rotation ??= 0;
  }
  for (const [name, clip] of Object.entries(data.animations))
    tracks[name] = {
      bones: clip.bones,
      order: orderedSlots(slots, clip),
      alpha: Object.fromEntries(
        Object.entries(clip.slots || {})
          .filter(([, slot]) => slot.color)
          .map(([name, slot]) => [
            name,
            slot.color.map(({ time, color }) => ({ time, alpha: parseInt(color.slice(6), 16) / 255 })),
          ]),
      ),
      duration: Object.values(Object.values(clip.bones)[0])[0].at(-1).time,
    };
  function at(keys, t, prop, linear = false) {
    if (!keys) return 0;
    if (linear) {
      // 密集烘焙轨道与 Spine 一致，按相邻关键帧线性采样。
      let lo = 0,
        hi = keys.length - 1;
      while (hi - lo > 1) {
        const m = (lo + hi) >> 1;
        if (keys[m].time < t) lo = m;
        else hi = m;
      }
      const a = keys[lo],
        b = keys[hi];
      return a[prop] + (b[prop] - a[prop]) * Math.max(0, Math.min(1, (t - a.time) / (b.time - a.time)));
    }
    for (let i = 1; i < keys.length; i++) {
      const a = keys[i - 1],
        b = keys[i];
      if (t <= b.time) {
        // Ease into holds without slowing a swing at intermediate keys.
        const v = (t - a.time) / (b.time - a.time),
          delta = b[prop] - a[prop];
        const before = keys[i - 2],
          after = keys[i + 1];
        const enter = !before || (a[prop] - before[prop]) * delta <= 0;
        const exit = !after || (after[prop] - b[prop]) * delta <= 0;
        const smooth = v + v * (1 - v) * ((exit ? v : 0) - (enter ? 1 - v : 0));
        return a[prop] + delta * smooth;
      }
    }
    return keys.at(-1)[prop];
  }
  // hidden 仅供动作册检查遮挡。隐藏附件不影响子骨骼的位置、动作时钟和运行时图集。
  return (ctx, clip, time, blend, hidden, layer) => {
    const { bones, duration } = tracks[clip],
      t = ['idle', 'run', 'walk'].includes(clip) ? time % duration : seconds(clip, time);
    const prev = blend && tracks[blend.clip];
    // 持刀手和空手的腕扣随各自原件切换。位移和手型在同一拍换，肩肘和腕角保持连续。
    const oldHands = solved && prev && blend.weight > 0.5;
    const turning = solved && prev && (clip === 'walk') !== (blend.clip === 'walk');
    // 持刀转身时肘部先向前让出刀柄，前臂反向补偿，刀尖继续沿原来的方向过渡。
    const lead =
      turning && clip !== 'run' && blend.clip !== 'run'
        ? 30 * (4 * blend.weight * (1 - blend.weight)) ** 2
        : 0;
    for (const b of data.bones) {
      const p = world[b.parent],
        k = bones[b.name],
        m = (world[b.name] ??= {});
      const baked = solved || b.name.startsWith('pose_');
      let scale = k?.scale ? at(k.scale, t, 'x', baked) : 1;
      let angle = at(k?.rotate, t, 'angle', baked),
        x = b.x + at(k?.translate, t, 'x', baked),
        y = -b.y - at(k?.translate, t, 'y', baked);
      if (prev) {
        const old = prev.bones[b.name],
          sample = blend.clip === 'idle' ? blend.t % prev.duration : seconds(blend.clip, blend.t),
          weight = blend.weight;
        if (old?.scale || (solved && k?.scale)) {
          const before = old?.scale ? at(old.scale, sample, 'x', baked) : 1;
          scale += (before - scale) * weight;
        }
        const diff = at(old?.rotate, sample, 'angle', baked) - angle;
        angle += (diff - 360 * Math.round(diff / 360)) * weight;
        let shift = solved && (b.name === 'edge' || b.name === 'offGrip') ? Number(oldHands) : weight;
        if (turning && (b.name === 'arm' || b.name === 'offArm')) {
          // 前半段先让远袖到达肩窝，中点换层后原近袖才退开，避免两个袖子同时离开领口。
          const wasNear = (blend.clip === 'walk') === (b.name === 'arm');
          shift = wasNear ? Math.min(1, 2 * weight) : Math.max(0, 2 * weight - 1);
        }
        if (b.name === 'arm') angle += lead;
        if (b.name === 'hand') angle -= lead;
        x += (b.x + at(old?.translate, sample, 'x', baked) - x) * shift;
        y += (-b.y - at(old?.translate, sample, 'y', baked) - y) * shift;
      }
      const r = (-(b.rotation + angle) * Math.PI) / 180 + (p?.r || 0);
      m.x = p ? p.x + (x * p.c - y * p.s) * p.size : 0;
      m.y = p ? p.y + (x * p.s + y * p.c) * p.size : 0;
      m.c = Math.cos(r);
      m.s = Math.sin(r);
      m.r = r;
      // 项目骨架使用等比缩放。绑定姿势的比例同时影响附件和后续子骨的偏移。
      m.size = (p?.size ?? 1) * (b.scaleX ?? 1) * scale;
    }
    const layers = data.animations[clip].slots;
    // 赤影停步时沿摆腿方向收回侧靴，接近落地才转为宽站姿的正面靴。
    const rearBoot = solved && prev && blend.weight > 0.15 && data.animations[blend.clip].slots?.backFoot;
    if (solved && prev) settleSwordsman(world, !!(rearBoot || layers?.backFoot));
    if (!ctx) return world;
    // 肩肘连续混合，遮挡顺序与手型、明暗同时切换，避免交叉时刀柄被衣身截断。
    const order = oldHands ? prev.order : tracks[clip].order;
    for (const { name, bone, attachment } of order) {
      const key = solved && clip === 'awaken' ? 'pose_' + name : name;
      if (hidden?.has(key)) continue;
      if (layer && (name === 'cloud' ? !layer.cloud : !layer.alpha)) continue;
      const selected = oldHands && armBones.has(bone) ? data.animations[blend.clip].slots : layers;
      const frames = name === 'backFoot' && rearBoot ? rearBoot : selected?.[name];
      const value = frames?.attachment
        ? frames.attachment.findLast((key) => key.time <= t)?.name
        : attachment;
      if (!value) continue;
      const region = data.skins[0].attachments[name][value];
      const { x, y, w, h } = boardFrames[region.path];
      const m = world[bone];
      if (m.size <= 0.001) continue;
      ctx.save();
      if (layer && name !== 'cloud') ctx.globalAlpha *= layer.alpha;
      if (frames?.color) ctx.globalAlpha *= at(tracks[clip].alpha[name], t, 'alpha', true);
      // 区域附件只用等量 RGB 乘色区分前后肢，透明度仍由插槽驱动。
      if (region.color) ctx.filter = 'brightness(' + parseInt(region.color.slice(0, 2), 16) / 255 + ')';
      ctx.transform(m.c, m.s, -m.s, m.c, m.x, m.y);
      if (m.size !== 1) ctx.scale(m.size, m.size);
      ctx.translate(region.x, -region.y);
      if (region.rotation) ctx.rotate((-region.rotation * Math.PI) / 180);
      if (region.scaleX === -1) ctx.scale(-1, 1);
      ctx.drawImage(atlas, x, y, w, h, -region.width / 2, -region.height / 2, region.width, region.height);
      ctx.restore();
    }
    return world;
  };
}
if (typeof module !== 'undefined') module.exports = { combatIds, combatLayout, combatRig };
