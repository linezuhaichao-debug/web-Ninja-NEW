'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(
  require.resolve('playwright-core', { paths: [__dirname, path.join(__dirname, '.test')] }),
);
const guards = require('./artwork/guards.cjs'),
  contracts = require('./artwork/contracts.cjs'),
  strikes = require('./artwork/strikes.cjs');
const overlap = require('./artwork/overlap.cjs');
for (const [id, padding] of Object.entries(overlap)) strikes[id].padding = padding;
const base = { ...guards, ...contracts };
const limbKeys = [
  'body',
  'head',
  'arm',
  'hand',
  'edge',
  'offArm',
  'offHand',
  'offGrip',
  'foot',
  'backFoot',
  'lock',
  'sash',
];
for (const [key, g] of Object.entries(guards)) {
  if (g.joints.length !== limbKeys.length) throw Error('关节标注数量异常 ' + key);
  const joints = Object.fromEntries(limbKeys.map((name, i) => [name, g.joints[i]]));
  g.center = joints.body;
  joints.backLeg = [g.center[0] - 19, g.center[1]];
  joints.leg = [g.center[0] + 19, g.center[1]];
  g.parts = Object.fromEntries(Object.entries(g.cuts).map(([name, poly]) => [name, [...joints[name], poly]]));
}
for (const [id, g] of Object.entries(base)) {
  const name = id < 3 ? 'guard' : id < 6 ? 'veil' : contracts[id] ? (id < 10 ? 'shrine' : 'swamp') : 'raid';
  for (const p of [g, strikes[id]]) Object.assign(p, { id, name, paper: !contracts[id] });
}
const size = { combat: [3072, 3072], beasts: [1827, 1890] };
const file = (name) => path.join(__dirname, name);
const save = (name, contents) => fs.writeFileSync(file(name), contents);
const png = (name) => 'data:image/png;base64,' + fs.readFileSync(file(name + '.png')).toString('base64');

/** @returns {Promise<void>} 先分件并校验整页，再输出运行时与 Spine 共用的像素和轴心。 */
async function build() {
  const sources = { faces: png('assets/faces') };
  for (const n of ['guard', 'veil', 'raid', 'shrine', 'swamp']) sources[n] = png('design/moonrise/' + n);
  const browser = await chromium.launch({ channel: 'chrome' });
  let result;
  try {
    const page = await browser.newPage();
    await page.addScriptTag({ path: file('artwork/partition.js') });
    result = await page.evaluate(
      async ({ sources, base, strikes, size }) => {
        const images = {};
        for (const [name, src] of Object.entries(sources)) {
          images[name] = Object.assign(new Image(), { src });
          await images[name].decode();
        }
        const canvas = (width, height) =>
          Object.assign(document.createElement('canvas'), { width, height }).getContext('2d');
        const portraits = canvas(1536, 1024),
          heads = canvas(1448, 1086);
        heads.drawImage(images.faces, 0, 0);
        const profiles = [
          [265, 216, 232],
          [276, 698, 278],
          [268, 1181, 266],
          [310, 264, 396],
          [357, 975, 260],
        ];
        const bg = ['#FFCA47', '#FF503D', '#65CFFF', '#53E0B0', '#FFCA47'];
        const layers = { combat: [], beasts: [] },
          poses = {};
        for (const [id, g] of Object.entries(base)) {
          const group = g.paper ? 'combat' : 'beasts';
          const data = (poses[id] = {});
          for (const [variant, pose] of [
            ['base', g],
            ['strike', strikes[id]],
          ]) {
            const { flat, pieces } = separate(images[g.name], pose);
            const partData = {};
            for (const p of pieces.reverse()) {
              if (g.paper && variant === 'strike' && !['arc', 'wing'].includes(p.name)) continue;
              const key = (variant === 'strike' ? 'strike' : g.paper ? 'c' : 'beast') + id + '_' + p.name;
              layers[group].push({ ...p, key });
              partData[p.name] = [key, ...p.pos];
            }
            data[variant] = partData;
            if (g.paper || variant === 'strike') continue;
            const j = id - 7,
              index = j === 0 ? 4 : j - 1;
            const s = Math.min(493 / flat.width, 490 / flat.height);
            portraits.drawImage(
              flat,
              (index % 3) * 512 + (512 - flat.width * s) / 2,
              Math.floor(index / 3) * 512 + (512 - flat.height * s) / 2,
              flat.width * s,
              flat.height * s,
            );
            const [x, y, d] = profiles[j];
            heads.save();
            heads.translate((id % 4) * 362, Math.floor(id / 4) * 362);
            heads.beginPath();
            heads.rect(0, 0, 362, 362);
            heads.clip();
            heads.fillStyle = bg[j];
            heads.fillRect(0, 0, 362, 362);
            heads.fillStyle = '#FFF2CF88';
            heads.fill(new Path2D('M0 122L175 0H221L0 175ZM0 348L362 60V191L140 362H39L283 155Z'));
            heads.drawImage(flat, x - g.box[0] - d / 2, y - g.box[1] - d / 2, d, d, 0, 0, 362, 362);
            heads.restore();
          }
        }
        const combat = packLayers(layers.combat, size.combat, 3);
        const beasts = packLayers(layers.beasts, size.beasts, 2.6);
        return {
          poses,
          combat,
          beasts,
          faces: heads.canvas.toDataURL().split(',')[1],
          moonspirits: portraits.canvas.toDataURL().split(',')[1],
        };
      },
      { sources, base, strikes, size },
    );
  } finally {
    await browser.close();
  }
  const lookup = {};
  for (const [name, [width, height]] of Object.entries(size)) {
    const { regions, used, png } = result[name];
    const texture = name === 'combat' ? 'duel' : 'beasts';
    console.log(texture, Object.keys(regions).length, used);
    save('assets/' + texture + '.png', Buffer.from(png, 'base64'));
    let atlas =
      '../assets/' +
      texture +
      '.png\nsize: ' +
      width +
      ',' +
      height +
      '\nformat: RGBA8888\nfilter: Linear,Linear\nrepeat: none\n';
    Object.assign(lookup, regions);
    for (const [key, [x, y, w, h]] of Object.entries(regions))
      atlas +=
        key +
        '\n  rotate: false\n  xy: ' +
        x +
        ', ' +
        y +
        '\n  size: ' +
        w +
        ', ' +
        h +
        '\n  orig: ' +
        w +
        ', ' +
        h +
        '\n  offset: 0, 0\n  index: -1\n';
    save('spine/' + name + '.atlas', atlas);
  }
  for (const key of ['faces', 'moonspirits'])
    save('assets/' + key + '.png', Buffer.from(result[key], 'base64'));
  const data = Object.entries(result.poses).map(([id, variant]) => {
    for (const parts of Object.values(variant))
      for (const value of Object.values(parts)) value.push(...lookup[value[0]]);
    return '  ' + id + ': ' + JSON.stringify(variant);
  });
  save(
    'poseData.js',
    "'use strict';\n// Generated by export-poses.cjs. Path, pivot XY, size, center offset, swing, atlas XYWH.\nconst poseData = {\n" +
      data.join(',\n') +
      "\n};\nif(typeof module!=='undefined') module.exports=poseData;\n",
  );
}
build();
