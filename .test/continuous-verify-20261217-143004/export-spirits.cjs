// Pack the illustrated poses. The art sources in design/ are never overwritten.
const fs = require('node:fs'),
  path = require('node:path');
const { chromium } = require(
  require.resolve('playwright-core', { paths: [__dirname, path.join(__dirname, '.test')] }),
);
const { pigment } = require('./art');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const page = await browser.newPage();
    const src = [7, 8, 9, 10, 11].map(
      (id) =>
        'data:image/png;base64,' +
        fs.readFileSync(path.join(__dirname, 'design', 'spirit-' + id + '.png')).toString('base64'),
    );
    const png = await page.evaluate(
      async ({ src, pigment }) => {
        // Six columns, ten rows, two rows per spirit. Keep the filmstrip in reading order.
        const atlas = document.createElement('canvas');
        atlas.width = 2400;
        atlas.height = 3480;
        const ctx = atlas.getContext('2d', { willReadFrequently: true });
        for (let i = 0; i < 5; i++) {
          const sheet = Object.assign(new Image(), { src: src[i] });
          await sheet.decode();
          if (sheet.naturalWidth !== 1536 || sheet.naturalHeight !== 1024)
            throw Error('Unexpected frame sheet');
          for (let n = 0; n < 12; n++) {
            const row = Math.floor(n / 4),
              col = n % 4;
            const oy = [0, 338, 681][row],
              bottom = [338, 681, 1024][row];
            const x = (n % 6) * 400 + 8,
              y = (i * 2 + Math.floor(n / 6)) * 348 + 2;
            // The tiger's paw and the following tail share a narrow vertical gutter.
            ctx.save();
            if (i === 0 && (n === 6 || n === 7)) {
              ctx.translate(x + 20, y + 4);
              ctx.scale(0.955, 0.955);
              ctx.translate(-x, -y);
            }
            ctx.beginPath();
            if (!i && row === 1) {
              const left = [0, 371, 753, 1149, 1536];
              const boundary = (j, v) => left[j] + (j === 3 && v >= 530 ? -21 : 0);
              for (let v of [oy, 520, 530, bottom]) ctx.lineTo(x + boundary(col, v) - 384 * col, y + v - oy);
              for (let v of [bottom, 530, 520, oy])
                ctx.lineTo(x + boundary(col + 1, v) - 384 * col, y + v - oy);
            } else ctx.rect(x, y, 384, bottom - oy);
            ctx.clip();
            ctx.drawImage(sheet, x - col * 384, y - oy);
            ctx.restore();
          }
        }
        const data = ctx.getImageData(0, 0, atlas.width, atlas.height);
        const pixels = data.data,
          colors = Object.values(pigment).map((v) =>
            v
              .slice(1)
              .match(/../g)
              .map((n) => parseInt(n, 16)),
          );
        const lookup = new Map();
        for (let i = 0; i < pixels.length; i += 4) {
          const alpha = pixels[i + 3];
          if (alpha < 105) {
            pixels[i + 3] = 0;
            continue;
          }
          pixels[i + 3] = Math.min(255, (alpha - 105) * 2.65);
          const r = pixels[i],
            g = pixels[i + 1],
            b = pixels[i + 2];
          const row = Math.floor(i / 4 / 2400 / 696);
          const key = (row << 24) | (r << 16) | (g << 8) | b;
          let entry = lookup.get(key);
          if (!entry) {
            let best = Infinity;
            // Keep the jade dragon's green midtones and the eagle's gold feathers
            // distinct from the cool backdrop and the fox's vermilion tips.
            for (const rgb of colors) {
              const d = (r - rgb[0]) ** 2 + (g - rgb[1]) ** 2 + (b - rgb[2]) ** 2;
              if (d < best) {
                entry = rgb;
                best = d;
              }
            }
            if (row === 3 && g > r * 1.16 && g > b * 1.07 && g > 109) entry = colors[8];
            if (row >= 3 && r > g && g > b * 1.28 && r > 130 && g > 92 && entry === colors[6])
              entry = colors[11];
            lookup.set(key, entry);
          }
          pixels.set(entry, i);
        }
        ctx.putImageData(data, 0, 0);
        return atlas.toDataURL().split(',')[1];
      },
      { src, pigment },
    );
    fs.writeFileSync(path.join(__dirname, 'assets', 'spirit-actions.png'), Buffer.from(png, 'base64'));
  } finally {
    await browser.close();
  }
})();
