const fs = require('node:fs'),
  path = require('node:path');
const rig = require('./rig.js');
const folder = path.join(__dirname, 'spine');
fs.mkdirSync(folder, { recursive: true });
for (const id of [0, 1, 2, 3, 4, 5, 7, 8, 9, 10, 11]) {
  const data = rig(id);
  const sheet = data.skins[0].attachments.figure.figure.path;
  const base = path.join(folder, String(id));
  fs.writeFileSync(
    base + '.json',
    JSON.stringify(data, (k, v) => (typeof v === 'number' ? +v.toFixed(7) : v)),
  );
  fs.writeFileSync(
    base + '.atlas',
    `../assets/${sheet}.png
size: 1536,1024
format: RGBA8888
filter: Linear,Linear
repeat: none
${sheet}
  rotate: false
  xy: 0, 0
  size: 1536, 1024
  orig: 1536, 1024
  offset: 0, 0
  index: -1
`,
  );
}

// 立绘和战斗 JSON 共用同一次导出，防止运行时和资源包姿势分叉。
const { combatIds, combatRig } = require('./combatRig');
const { spiritRig } = require('./spiritRig');
for (const id of [...combatIds, 7, 8, 9, 10, 11]) {
  const make = id >= 7 && id <= 11 ? spiritRig : combatRig;
  for (const [prefix, clip] of [
    ['combat-', id === 12 ? 'idle' : 'skill'],
    ['awaken-', 'awaken'],
  ]) {
    if (make === combatRig && id >= 6 && clip === 'awaken') continue;
    fs.writeFileSync(path.join(folder, prefix + id + '.json'), JSON.stringify(make(id, clip)));
  }
}
