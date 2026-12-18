const fs = require('node:fs');
const path = require('node:path');
const {
  combatIds,
  combatRig,
  combatLayout: { parts, row, ratio, width },
} = require('./combatRig');
const { chromium } = require(
  require.resolve('playwright-core', { paths: [__dirname, path.join(__dirname, '.test')] }),
);
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const page = await browser.newPage();
    for (const name of ['art.js', 'combatMoves.js', 'combatRig.js', 'atlasCuts.js', 'combatArt.js'])
      await page.addScriptTag({ path: path.join(__dirname, name) });
    const sources = ['ninja', 'raiders', 'moonrise/faces'].map(
      (name) =>
        'data:image/png;base64,' +
        fs.readFileSync(path.join(__dirname, 'design', name + '.png')).toString('base64'),
    );
    const png = await page.evaluate(async (src) => {
      const canvas = document.createElement('canvas');
      const images = src.map((url) => Object.assign(new Image(), { src: url }));
      await Promise.all(images.map((image) => image.decode()));
      paintAtlas(canvas, images);
      return canvas.toDataURL().split(',')[1];
    }, sources);
    fs.writeFileSync(path.join(__dirname, 'assets/combat.png'), Buffer.from(png, 'base64'));
  } finally {
    await browser.close();
  }
  let atlas = `../assets/combat.png
size: ${width * ratio},${row * combatIds.length * ratio}
format: RGBA8888
filter: Linear,Linear
repeat: none
`;
  combatIds.forEach((id, i) => {
    fs.writeFileSync(path.join(__dirname, 'spine/combat-' + id + '.json'), JSON.stringify(combatRig(id)));
    for (const [key, { x, y, w, h }] of Object.entries(parts)) {
      atlas += `c${id}_${key}
  rotate: false
  xy: ${x * ratio}, ${(y + i * row) * ratio}
  size: ${w * ratio}, ${h * ratio}
  orig: ${w * ratio}, ${h * ratio}
  offset: 0, 0
  index: -1
`;
    }
  });
  fs.writeFileSync(path.join(__dirname, 'spine/combat.atlas'), atlas);
})();
