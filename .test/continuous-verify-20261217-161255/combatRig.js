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
  0: {
    front: -58,
    rear: 25,
    shin: 34,
    torso: 3,
    gaze: -4,
    arm: -31,
    fore: -76,
    edge: 16,
    free: 68,
    fist: 48,
  },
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
function combatRig(id) {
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
    lock: guard.gaze - guard.torso + 12 + (id === 0 ? 26 : 0),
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
          (i) =>
            stance.sash + [0, 3, 9, 10, 13, 6, -6, -11, -8, 2, 3, 0][i] - (torso[i] - guard.torso) * 0.65,
        ),
        lock: angle(
          (i) => stance.lock + [0, 3, 8, 7, 9, 5, -3, -8, -6, -3, 2, 0][i] - torso[i] + guard.torso,
        ),
      },
      [0, -0.6, -1.4, -1.1, -0.4, -0.2, -1.2, -2, -2, -1.4, -0.5, 0],
    );
    const advance = [0, -0.8, -2, -1.8, -0.1, 1.9, 3.3, 3.5, 3, 1.4, 0.4, 0];
    const strike = rig.animations.attack.bones;
    strike.hip.translate.forEach((p, i) => {
      p.x = advance[i];
    });
    // The shoulder rolls forward clear of the eyes during the high guard.
    const reach = [0, 2, 6, 7, 6, 3, 0, 0, 0, 0, 0, 0];
    strike.arm.translate = strike.arm.rotate.map(({ time }, i) => ({ time, x: reach[i], y: 0 }));
  }
  clip(
    'hurt',
    [0, 0.07, 0.28],
    { body: [0, -18, 0], head: [0, -7, 0], arm: [0, 22, 0], sash: [0, -22, 0] },
    [0, 0, 0],
  );
  clip(
    'down',
    [0, 0.21, 0.47, 0.75],
    { hip: [0, -36, -87, -94], arm: [0, 20, 10, 24], leg: [0, 9, 15, 15], hand: [0, 40, 61, 61] },
    [0, 4, -24, -30],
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
  // Poses use absolute angles for the torso, arms and attached prop. Convert to
  // joint-local rotations here so both the exported skeleton and runtime agree.
  if (id < 6) {
    const rest = [12, 56, -43, fan ? 22 : -21, -41, -92, -44, 11, 35, 38, 0, 0];
    const forms = {
      stand: rest,
      draw: [27, 91, -10, 151, -86, -122, -69, 6, 50, 61, -10, 3],
      coil: [11, -29, -85, -11, 54, 32, -69, 1, 33, 44, -7, -3],
      raise: [-7, -76, -120, -59, 32, 16, -53, 4, 27, 34, -2, -3],
      high: [-12, -97, -125, -84, 30, 9, -49, 0, 31, 38, -2, -1],
      drive: [7, -100, -106, -55, 57, 38, -61, 4, 41, 46, -4, 4],
      cleave: [24, -79, -87, 9, 70, 61, -64, 2, 37, 45, -5, 6],
      finish: [29, -52, -70, 30, 78, 67, -69, 6, 44, 51, -8, 7],
      retract: [12, -23, id === 4 ? -79 : -67, id === 4 ? 2 : 25, 67, 53, -60, 2, 30, 37, -4, 2],
      extend: [19, -83, -89, 20, -12, -96, -51, 19, 44, 48, -4, 11],
      low: [45, -25, -65, 38, 53, 80, -78, 45, 66, 79, -18, 12],
      smash: [34, -46, -70, 32, 54, 78, -78, 15, 50, 58, -11, 9],
      sky: [-12, -106, -158, -120, -63, -123, -52, 3, 34, 56, -5, -6],
      leap: [-18, -119, -165, -133, -62, -122, -114, -16, 19, 74, 8, -4],
      fall: [26, -119, -115, -50, -97, -103, -81, 3, 12, 61, 4, 4],
      lift: [-7, -97, -142, -64, 51, 75, -54, 8, 31, 42, 3, -3],
      bloom: [-13, -54, -125, -39, -115, -159, -26, -8, 12, 36, 4, 0],
      float: [-10, -102, -121, -32, 66, 81, -49, 7, 21, 53, 5, 0],
      fan: [9, -58, -90, 8, -130, -160, -54, 11, 34, 43, -2, 4],
      toss: [0, 14, -96, -67, -52, -95, -66, 4, 24, 65, 0, 0],
      cross: [10, -19, -134, -96, -68, -157, -68, 33, 55, 62, -12, 0],
      thrust: [34, -75, -90, 14, 58, 95, -64, 10, 52, 65, -10, 10],
      rest: [4, 59, -32, 47, -40, -103, -39, 13, 29, 23, 0, 0],
    };
    const sequences = [
      ['raise', 'high', 'drive', 'cleave', 'finish', 'retract'],
      ['fan', 'float', 'bloom', 'extend', 'fan', 'rest'],
      ['draw', 'sky', 'fall', 'smash', 'smash', 'retract'],
      ['coil', 'high', 'drive', 'cleave', 'finish', 'retract'],
      ['coil', 'high', 'drive', 'thrust', 'finish', 'retract'],
      ['fan', 'lift', 'bloom', 'extend', 'fan', 'rest'],
    ];
    const finish = [
      ['coil', 'coil', 'raise', 'high', 'high', 'drive', 'cleave', 'finish', 'retract'],
      ['toss', 'fan', 'float', 'float', 'lift', 'bloom', 'extend', 'fan', 'rest'],
      ['cross', 'sky', 'leap', 'leap', 'sky', 'fall', 'smash', 'smash', 'retract'],
      ['coil', 'low', 'coil', 'raise', 'high', 'drive', 'cleave', 'finish', 'retract'],
      ['coil', 'raise', 'high', 'leap', 'high', 'drive', 'thrust', 'finish', 'retract'],
      ['fan', 'bloom', 'float', 'float', 'lift', 'bloom', 'extend', 'fan', 'rest'],
    ];
    function animate(name, steps, times) {
      const angles = {},
        lift = [],
        shifts = [];
      ['stand', ...steps, 'stand'].forEach((s, i) => {
        const [b, a, h, w, o, g, l, k, r, q, y, x] = forms[s];
        const pose = {
          body: b - 12,
          head: (12 - b) * 0.8,
          arm: a - b - 44,
          hand: h - a + 99,
          edge: w - h - 22 - (fan ? 43 : 0),
          offArm: o - b + 53,
          offHand: g - o + 51,
          leg: l + 44,
          foot: k - l - 55,
          backLeg: r - 35,
          backFoot: q - r - 3,
          sash: s === 'stand' ? 0 : Math.sin(i * 2.4) * 14 + 12 - b,
          lock: s === 'stand' ? 0 : Math.sin(i * 1.9) * 16 + 12 - b,
        };
        for (const [bone, angle] of Object.entries(pose)) {
          const keys = (angles[bone] ??= []);
          // Follow the short arc around the joint through a wrap at 180 degrees.
          const prev = keys.at(-1) || 0;
          keys.push(prev + ((((angle - prev + 180) % 360) + 360) % 360) - 180);
        }
        lift.push(y);
        shifts.push(x);
      });
      clip(name, times, angles, lift);
      if (!fan && !heavy) {
        rig.animations[name].bones.arm.translate = times.map((time, i) => ({
          time,
          x: ['raise', 'high', 'drive'].includes(steps[i - 1]) ? 6 : 0,
          y: 0,
        }));
      }
      const track = rig.animations[name].bones.hip.translate;
      track.forEach((key, i) => (key.x = shifts[i]));
    }
    animate('skill', sequences[id], [0, 0.28, 0.6, 0.81, 0.93, 1.18, 1.65, 2]);
    animate('awaken', finish[id], [0, 0.18, 0.43, 0.65, 0.82, 1.02, 1.18, 1.31, 1.52, 1.84, 2]);
  }

  for (const [key, clip] of Object.entries(rig.animations)) {
    if (key === 'run' || key === 'break') continue;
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
  return rig;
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
function createPuppet(id, atlas) {
  const data = combatRig(id),
    { parts, row, ratio } = combatLayout;
  const index = combatIds.indexOf(id),
    world = {};
  const slots = data.slots.map(({ name }) => ({ name, ...parts[name] }));
  const tracks = {};
  for (const [name, clip] of Object.entries(data.animations))
    tracks[name] = { bones: clip.bones, duration: Object.values(clip.bones)[0].rotate.at(-1).time };
  function at(keys, t, prop) {
    if (!keys) return 0;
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
  return (ctx, clip, time, blend) => {
    const { bones, duration } = tracks[clip],
      t = clip === 'idle' || clip === 'run' ? time % duration : time;
    const prev = blend && tracks[blend.clip];
    for (const b of data.bones) {
      const p = world[b.parent],
        k = bones[b.name],
        m = (world[b.name] ??= {});
      let angle = at(k?.rotate, t, 'angle'),
        x = b.x + at(k?.translate, t, 'x'),
        y = -b.y - at(k?.translate, t, 'y');
      if (prev) {
        const old = prev.bones[b.name],
          sample = blend.clip === 'idle' ? blend.t % prev.duration : blend.t,
          weight = blend.weight;
        const diff = at(old?.rotate, sample, 'angle') - angle;
        angle += (diff - 360 * Math.round(diff / 360)) * weight;
        x += (b.x + at(old?.translate, sample, 'x') - x) * weight;
        y += (-b.y - at(old?.translate, sample, 'y') - y) * weight;
      }
      const r = (-(b.rotation + angle) * Math.PI) / 180 + (p?.r || 0);
      m.x = p ? p.x + x * p.c - y * p.s : 0;
      m.y = p ? p.y + x * p.s + y * p.c : 0;
      m.c = Math.cos(r);
      m.s = Math.sin(r);
      m.r = r;
    }
    if (!ctx) return world;
    for (const { name, x, y, w, h, ox, oy } of slots) {
      const m = world[name];
      ctx.save();
      ctx.transform(m.c, m.s, -m.s, m.c, m.x, m.y);
      ctx.drawImage(atlas, x * ratio, (y + index * row) * ratio, w * ratio, h * ratio, -ox, -oy, w, h);
      ctx.restore();
    }
    return world;
  };
}
if (typeof module !== 'undefined') module.exports = { combatIds, combatLayout, combatRig };
