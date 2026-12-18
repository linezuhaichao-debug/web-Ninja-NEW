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
