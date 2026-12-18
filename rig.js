'use strict';
// Build a Spine 3.8 weighted mesh. The source sheets use top-left coordinates;
// skeleton bind positions are relative to the bottom centre, with Y up.
function portraitRig(id) {
  const beast = id >= 7;
  const sheet = beast ? 'spirits' : id < 3 ? 'legends' : 'wanderers';
  const index = beast ? (id === 7 ? 4 : id - 8) : id % 3;
  const height = beast ? 512 : 1024;
  const ox = (index % 3) * 512,
    oy = Math.floor(index / 3) * 512;
  const rig = {
    skeleton: { spine: '3.8.99', x: -256, y: 0, width: 512, height, images: '../assets/' },
    bones: [],
    slots: [{ name: 'figure', bone: 'root', attachment: 'figure' }],
    skins: [],
    animations: {},
  };
  const anchors = [];
  function joint(name, parent, x, y) {
    const bone = { name, x: x - 256, y: height - y };
    if (parent !== null) {
      bone.parent = rig.bones[parent].name;
      bone.x = x - anchors[parent][0];
      bone.y = anchors[parent][1] - y;
    }
    rig.bones.push(bone);
    anchors.push([x, y]);
  }
  joint('root', null, 256, height);
  const necks = [
    [283, 209],
    [310, 319],
    [288, 235],
    [282, 223],
    [265, 183],
    [269, 245],
  ];
  const heads = { 7: [345, 183], 8: [329, 223], 9: [367, 111], 10: [350, 135], 11: [364, 294] };
  const [nx, ny] = beast ? heads[id] : necks[id];
  joint('core', 0, beast ? 239 : 291, beast ? 285 : 460);
  joint('neck', 1, nx, ny);
  joint('head', 2, nx + 37, ny - 52);
  joint(beast ? 'tail' : 'mantle', 1, 218, beast ? 260 : 225);
  joint(beast ? 'tip' : 'ribbons', 4, 118, beast ? 238 : 305);
  joint(beast ? 'forelimb' : 'hem', beast ? 1 : 0, beast ? 303 : 200, beast ? 275 : 526);
  joint(beast ? 'wing' : 'hair', beast ? 1 : 2, beast ? 217 : nx - 65, beast ? 208 : 97);
  const mesh = {
    type: 'mesh',
    path: 'moon' + sheet,
    width: 1536,
    height: 1024,
    uvs: [],
    vertices: [],
    triangles: [],
    hull: 0,
  };
  rig.skins.push({ name: 'default', attachments: { figure: { figure: mesh } } });
  const ease = (a, b, v) => {
    const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  function weights(x, y) {
    const w = Array(8).fill(0);
    w[1] = 1;
    function bind(i, a) {
      for (let k = 0; k < w.length; k++) w[k] *= 1 - a;
      w[i] += a;
    }
    if (!beast) {
      bind(0, ease(300, 580, y));
      bind(2, ease(ny + 68, ny - 16, y));
      bind(3, ease(ny - 5, ny - 70, y));
      const left = ease(243, 90, x);
      bind(4, left * ease(105, 200, y) * ease(540, 300, y));
      bind(5, ease(135, 43, x) * ease(150, 220, y) * ease(530, 330, y));
      bind(6, ease(400, 695, y) * ease(965, 773, y) * ease(181, 48, x));
      bind(7, ease(nx - 33, nx - 180, x) * ease(205, 101, y));
    } else {
      bind(2, ease(219, 340, x) * ease(ny + 130, ny + 36, y));
      bind(3, ease(nx, nx + 83, x) * ease(ny + 105, ny + 50, y));
      const tail = id === 9 || id === 10 ? ease(190, 351, y) : ease(418, 236, y);
      bind(4, ease(290, 125, x) * tail);
      bind(5, ease(158, 51, x) * tail);
      bind(6, ease(232, 347, x) * ease(ny + 53, ny + 171, y));
      bind(7, ease(314, 122, x) * ease(245, 78, y));
    }
    return w;
  }
  // Follow the gaps between silhouettes, including the wide sleeves near the hem.
  const columns = 9,
    rows = beast ? 9 : 17,
    grid = [];
  // 新分件页按等宽格打包，采样边界再内收 2 px 防止线性过滤串色。
  function vertex(i, j) {
    const y = (height * j) / rows;
    const x = 2 + (508 * i) / columns;
    const u = ox + x;
    grid[j * (columns + 1) + i] = mesh.uvs.length / 2;
    mesh.uvs.push(u / 1536, (oy + y) / 1024);
    const w = weights(x, y);
    mesh.vertices.push(w.filter((n) => n > 0).length);
    w.forEach((f, k) => {
      if (f > 0) mesh.vertices.push(k, x - anchors[k][0], anchors[k][1] - y, f);
    });
  }
  for (let i = 0; i < columns; i++) vertex(i, 0);
  for (let j = 0; j < rows; j++) vertex(columns, j);
  for (let i = columns; i > 0; i--) vertex(i, rows);
  for (let j = rows; j > 0; j--) vertex(0, j);
  mesh.hull = mesh.uvs.length / 2;
  for (let j = 1; j < rows; j++) for (let i = 1; i < columns; i++) vertex(i, j);
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < columns; i++) {
      const a = j * (columns + 1) + i,
        b = a + columns + 1;
      mesh.triangles.push(grid[a], grid[a + 1], grid[b], grid[b], grid[a + 1], grid[b + 1]);
    }
  const angles = beast
    ? [0, 1.6, 2.8, -1.4, 4, 5.5, -3.5, id === 11 ? 9 : 4]
    : [0, 0.85, 1.3, -0.48, 3, 4, 2.2, id === 5 ? 0.4 : 3.4];
  const duration = beast ? 3.2 : 3.8;
  const idle = {},
    focus = {};
  rig.animations.idle = { bones: idle };
  rig.animations.focus = { bones: focus };
  rig.bones.forEach(({ name }, k) => {
    const r = (idle[name] = { rotate: [] });
    if (k === 1) r.translate = [];
    for (let i = 0; i <= 20; i++) {
      const time = (i * duration) / 20,
        t = (i * Math.PI) / 10;
      r.rotate.push({ time, angle: angles[k] * Math.sin(t - k * 0.59) });
      if (k === 1) r.translate.push({ time, x: Math.sin(t) * 2, y: Math.sin(t - 0.9) * (beast ? 10 : 6) });
    }
    focus[name] = {
      rotate: [
        { time: 0, angle: 0 },
        { time: 0.14, angle: -angles[k] * 1.4 },
        { time: 0.39, angle: angles[k] * 1.9 },
        { time: 0.87, angle: 0 },
      ],
    };
  });
  return rig;
}
if (typeof module !== 'undefined') module.exports = portraitRig;
