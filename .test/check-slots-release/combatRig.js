'use strict';
// Spine 3.8 region attachments. Art is painted in local, y-down coordinates.
// Both the offline export and the in-game player use the same skeleton data.
const combatIds = [0, 1, 2, 3, 4, 5, 6, 23, 12];
const combatTints = [
  '#ff4330',
  '#59e6cb',
  '#ffc359',
  '#cf81ff',
  '#60bbff',
  '#ffcf76',
  '#ff482e',
  '#be73ff',
  '#ee694a',
];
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
  clip(
    'run',
    [0, 0.13, 0.26, 0.39, 0.52],
    {
      body: [22, 25, 22, 25, 22],
      arm: [34, 6, -42, 5, 34],
      hand: [45, 25, 15, 32, 45],
      offArm: [-35, 14, 90, 10, -35],
      leg: [-24, 18, 90, 58, -24],
      foot: [8, -43, -4, 22, 8],
      backLeg: [25, -23, -86, -45, 25],
      backFoot: [5, 47, 31, 60, 5],
      sash: [-1, 18, 0, 12, -1],
    },
    [-4, -7, -4, -7, -4],
  );
  for (const strong of [false, true]) {
    const d = strong ? 1.24 : 1;
    clip(
      strong ? 'skill' : 'attack',
      [0, 0.12, 0.225, 0.29, 0.38, 0.51, 0.66].map((t) => t * d),
      {
        body: [0, -26, -13, 25, 29, 13, 0],
        head: [0, 18, 12, -19, -23, -10, 0],
        arm: [0, -87, -130, -126, -105, -52, 0],
        hand: [0, -22, 10, 58, 76, 35, 0],
        edge: [0, -26, -9, 19, 36, 27, 0],
        offArm: [0, 15, 46, 112, 104, 52, 0],
        offHand: [0, 18, 31, 72, 49, 25, 0],
        leg: [0, -10, -15, -8, -6, -4, 0],
        foot: [0, 14, 28, 22, 18, 6, 0],
        backLeg: [0, 7, 22, 26, 25, 14, 0],
        sash: [0, 6, 26, -9, -2, 19, 0],
        lock: [0, 9, 28, 12, -8, -4, 0],
      },
      [0, -4, 3, -6, -7, -3, 0],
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
      if (t <= b.time) return a[prop] + ((b[prop] - a[prop]) * (t - a.time)) / (b.time - a.time);
    }
    return keys.at(-1)[prop];
  }
  return (ctx, clip, time) => {
    const { bones, duration } = tracks[clip],
      t = clip === 'idle' || clip === 'run' ? time % duration : time;
    for (const b of data.bones) {
      const p = world[b.parent],
        k = bones[b.name],
        m = (world[b.name] ??= {});
      const r = (-(b.rotation + at(k?.rotate, t, 'angle')) * Math.PI) / 180 + (p?.r || 0);
      const y = -b.y - at(k?.translate, t, 'y');
      m.x = p ? p.x + b.x * p.c - y * p.s : 0;
      m.y = p ? p.y + b.x * p.s + y * p.c : 0;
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
  };
}
if (typeof module !== 'undefined') module.exports = { combatIds, combatLayout, combatRig };
