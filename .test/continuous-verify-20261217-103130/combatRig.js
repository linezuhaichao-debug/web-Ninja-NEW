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
  clip(
    'idle',
    [0, 0.52, 1.04, 1.56, 2.08],
    {
      body: [0, -3, 0, 2, 0],
      head: [0, 2, 0, -1, 0],
      hand: [0, -6, 0, 4, 0],
      edge: [0, -4, 3, 6, 0],
      sash: [0, 9, 1, -7, 0],
      lock: [0, -5, 0, 7, 0],
      leg: [0, 3, 0, -3, 0],
      backLeg: [0, -3, 0, 3, 0],
    },
    [0, 1, 0, -1, 0],
  );
  // Plant both feet and let the shoulders carry the equipment weight.
  // Rest angles are shared by idle and the entry/exit poses of every move.
  const stance = {
    backLeg: 9,
    backFoot: -47,
    foot: -11,
    arm: [-38, -55, -21, -46, -40, -56, -26, -38, -36][combatIds.indexOf(id)],
    offArm: id === 2 || id === 6 || id === 23 ? 67 : 92,
    offHand: 42,
  };
  stance.hand = -stance.arm - (id === 2 ? 13 : 19);
  stance.edge = (id === 1 || id === 5 ? 8 : id === 2 || id === 23 ? 29 : 41) - stance.hand - stance.arm;
  if (id === 0) stance.lock = 26;
  if (id === 3) stance.sash = -20;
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
      arm: runArm.map((a) => a + stance.arm),
      hand: runArm.map((a) => stance.hand - a * 0.66 - 5),
      edge: runArm.map((a, i) => stance.edge - a * 0.34 - runBody[i] + 5),
      offArm: runArm.map((a) => stance.offArm - a * 1.1),
      offHand: runArm.map((a) => stance.offHand + a * 0.35),
      leg: offset(thigh, -44),
      foot: offset(knee, 55),
      backLeg: offset(thigh, 35, 4),
      backFoot: offset(knee, 3, 4),
      sash: [-6, 2, 10, 6, -6, 2, 10, 6, -6],
      lock: [0, 6, 11, 7, 0, 6, 11, 7, 0],
    },
    [0, -1, -4, -6, 0, -1, -4, -6, 0],
  );
  {
    const fan = id === 1 || id === 5;
    // Sweep from below the waist, keeping the wind-up clear of the eyes.
    // Solve the prop in world space so the contact frame faces the target.
    const torso = [0, -26, -13, 25, 29, 13, 0];
    const arm = fan ? [0, -4, -33, -130, -109, -52, 0] : [0, 22, -41, -140, -114, -52, 0];
    const hand = [0, 11, 32, 50, 73, 36, 0];
    const worldEdge = fan ? [22, 54, 47, 17, 5, 29, 22] : [-21, 152, 145, -2, 12, 31, -21];
    clip(
      'attack',
      [0, 0.12, 0.225, 0.29, 0.38, 0.51, 0.66].map((t) => t / 0.66),
      {
        body: torso,
        head: [0, 18, 12, -19, -23, -10, 0],
        arm,
        hand,
        edge: worldEdge.map((v, i) => v - (fan ? 22 : -21) - torso[i] - arm[i] - hand[i]),
        offArm: [0, 61, 76, 112, 104, 82, 0],
        offHand: [0, 42, 31, 72, 49, 41, 0],
        leg: [0, -10, -15, -8, -6, -4, 0],
        foot: [0, 0, 7, -4, -5, -7, 0],
        backLeg: [0, 7, 22, 26, 25, 14, 0],
        sash: [0, 6, 26, -9, -2, 19, 0],
        lock: [0, 9, 28, 12, -8, -4, 0],
      },
      [0, -4, -3, -2, -2, -1, 0],
    );
  }
  clip(
    'hurt',
    [0, 0.07, 0.28],
    { body: [0, -29, 0], head: [0, -15, 0], arm: [0, 33, 0], sash: [0, -22, 0] },
    [0, 4, 0],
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
  clip('win', [0, 0.4, 0.8, 1.2], {
    body: [0, -10, -10, -10],
    arm: [0, -125, -143, -136],
    hand: [0, 21, 57, 58],
    edge: [0, -22, -45, -40],
    sash: [0, 16, 0, 16],
  });
  // Poses use absolute angles for the torso, arms and attached prop. Convert to
  // joint-local rotations here so both the exported skeleton and runtime agree.
  if (id < 6) {
    const fan = id === 1 || id === 5;
    const rest = [12, 56, -43, fan ? 22 : -21, -41, -92, -44, 11, 35, 38, 0, 0];
    const forms = {
      stand: rest,
      draw: [27, 91, -10, 151, -86, -122, -69, 6, 50, 61, -10, 3],
      split: [34, 53, 5, 127, -123, -132, -58, -7, 49, 65, -8, 7],
      sweep: [24, -66, -102, -3, 33, 71, -62, 21, 48, 57, -8, 13],
      extend: [19, -83, -89, 20, -12, -96, -51, 19, 44, 48, -4, 11],
      low: [45, -25, -65, 38, 53, 80, -78, 45, 66, 79, -18, 12],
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
      glide: [36, 84, 70, 150, -74, -110, -86, 12, 18, 79, 2, 0],
      rest: [4, 59, -32, 47, -40, -103, -39, 13, 29, 23, 0, 0],
    };
    const sequences = [
      ['draw', 'split', 'sweep', 'extend', 'low', 'rest'],
      ['fan', 'float', 'bloom', 'extend', 'fan', 'rest'],
      ['draw', 'sky', 'fall', 'low', 'low', 'extend'],
      ['split', 'glide', 'cross', 'sweep', 'glide', 'rest'],
      ['low', 'sky', 'lift', 'thrust', 'extend', 'rest'],
      ['fan', 'lift', 'bloom', 'extend', 'fan', 'rest'],
    ];
    const finish = [
      ['draw', 'split', 'glide', 'glide', 'draw', 'split', 'sweep', 'extend', 'rest'],
      ['toss', 'fan', 'float', 'float', 'lift', 'bloom', 'extend', 'fan', 'rest'],
      ['cross', 'sky', 'leap', 'leap', 'sky', 'fall', 'low', 'low', 'rest'],
      ['draw', 'cross', 'glide', 'glide', 'split', 'cross', 'sweep', 'low', 'rest'],
      ['split', 'lift', 'sky', 'leap', 'leap', 'fall', 'thrust', 'extend', 'rest'],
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
      const track = rig.animations[name].bones.hip.translate;
      track.forEach((key, i) => (key.x = shifts[i]));
    }
    animate('skill', sequences[id], [0, 0.28, 0.6, 0.81, 0.93, 1.18, 1.65, 2]);
    animate('awaken', finish[id], [0, 0.18, 0.43, 0.65, 0.82, 1.02, 1.18, 1.31, 1.52, 1.84, 2]);
  }

  for (const [key, clip] of Object.entries(rig.animations)) {
    if (key === 'run' || key === 'break') continue;
    const times = Object.values(clip.bones)[0].rotate.map((k) => k.time);
    for (const [joint, delta] of Object.entries(stance)) {
      const jointTrack = (clip.bones[joint] ??= {});
      const frames = (jointTrack.rotate ??= times.map((time) => ({ time, angle: 0 })));
      frames.forEach((frame, i) => {
        if (key === 'idle' || !i || (i === frames.length - 1 && !['down', 'win'].includes(key)))
          frame.angle -= delta;
        if (i) frame.angle -= Math.round((frame.angle - frames[i - 1].angle) / 360) * 360;
      });
    }
  }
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
