'use strict';
// 同一次烘焙输出收藏图、通灵兽战斗页和 Spine 文件。仅依赖现有 Chrome / playwright-core。
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(
  require.resolve('playwright-core', { paths: [__dirname, path.join(__dirname, '.test')] }),
);
const { spiritRig, spiritRegions } = require('./spiritRig');
const rigs = [7, 8, 9, 10, 11].map(spiritRig);
const write = (file, data) => fs.writeFileSync(path.join(__dirname, file), data);

/** @returns {Promise<void>} 按已审原稿分件，校验完全部画布再写入资源。 */
async function build() {
  const sources = {};
  for (const name of ['legends', 'wanderers', 'spirits', 'sky', 'paws', 'signs']) {
    const png = fs.readFileSync(path.join(__dirname, 'design/moonrise', name + '.png'));
    sources[name] = 'data:image/png;base64,' + png.toString('base64');
  }
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const page = await browser.newPage();
    for (const file of ['art.js', 'cinematics.js', 'atlasCuts.js'])
      await page.addScriptTag({ path: path.join(__dirname, file) });
    const pages = await page.evaluate(
      async ({ sources, regions }) => {
        const images = {};
        for (const [key, src] of Object.entries(sources)) {
          images[key] = Object.assign(new Image(), { src });
          await images[key].decode();
        }
        const sprites = {
          paws: cutIslands(images.paws, [5, 5, 5]),
          sky: cutIslands(images.sky, [4, 2, 4]),
        };
        // 第四行分别是夜叉紫月、面具兵苦无、赤鬼怒面与裂地冲击。
        const fx = Object.assign(document.createElement('canvas'), { width: 1448, height: 1448 });
        const pen = fx.getContext('2d');
        pen.drawImage(images.signs, 0, 0);
        pen.save();
        pen.translate(181, 1267);
        inkEffects(pen).crescent(0, 0, 161, 0, 0.98, inkPalette[3]);
        pen.restore();
        pen.fillStyle = '#101328';
        pen.beginPath();
        pen.arc(430, 1267, 42, 0, Math.PI * 2);
        pen.arc(430, 1267, 22, 0, Math.PI * 2, true);
        pen.fill();
        pen.fill(new Path2D('M455 1254H502L545 1221L709 1267L545 1313L502 1280H455Z'));
        pen.fillStyle = '#FFF2CF';
        pen.fill(new Path2D('M509 1267L548 1233L677 1267Z'));
        pen.fillStyle = '#485C86';
        pen.fill(new Path2D('M509 1267L548 1300L677 1267Z'));
        // 以对称半脸刻出双角和獠牙，眉弓留出负形，缩小后仍能看清视线。
        const { ink, red, wine, paper, gold } = pigment;
        for (const side of [-1, 1]) {
          pen.save();
          pen.translate(905, 1267);
          pen.scale(side, 1);
          function fill(d, color) {
            pen.fillStyle = color;
            pen.fill(new Path2D(d));
          }
          fill('M-1 -87L47 -105L80 -85Q120 -99 144 -171Q160 -78 120 -31L164 -45L125 23L93 35L103 97L59 67L39 109L0 145Z', ink);
          fill('M0 -65L47 -96L93 -63L116 -26L151 -36L116 6L73 22L95 80L48 39L62 9L0 -10Z', wine);
          fill('M0 -64L32 -79L17 -56L53 -80L87 -54L66 -56L103 -30L41 -42L0 -19Z', red);
          fill('M84 -73Q125 -95 140 -143Q141 -70 105 -43Z', gold);
          fill('M102 -68L133 -116L118 -74Z', paper);
          fill('M15 -25L97 -39L56 -10Z', ink);
          fill('M23 -24L85 -35L55 -16Z', gold);
          fill('M27 -23L59 -27L51 -20Z', paper);
          fill('M20 46L47 60L39 115Z', paper);
          pen.restore();
          pen.save();
          pen.translate(1267, 1267);
          pen.scale(side, 1);
          fill('M-1 -137L35 -40L121 -123L81 -28L175 10L82 30L151 86L32 52L0 113Z', ink);
          fill('M-1 -102L35 -16L99 -93L67 -13L156 11L64 16L116 65L22 32L0 91Z', red);
          fill('M-1 -69L21 -7L49 -30L33 1L105 12L28 11L0 51Z', gold);
          fill('M-1 -26L16 1L61 10L13 8L-1 31Z', paper);
          pen.restore();
        }
        const data = { signs: fx.toDataURL().split(',')[1] };
        for (const name of ['legends', 'wanderers', 'spirits']) {
          const canvas = portraitAtlas(images[name], name === 'spirits');
          data['moon' + name] = canvas.toDataURL().split(',')[1];
        }
        const sheet = Object.assign(document.createElement('canvas'), { width: 1827, height: 1890 });
        const c = sheet.getContext('2d');
        c.scale(3, 3);
        c.imageSmoothingQuality = 'high';
        for (const {
          x,
          y,
          w,
          h,
          source: [name, index, cut],
        } of Object.values(regions)) {
          if (name === 'signs') {
            c.drawImage(images.signs, (index % 4) * 362, Math.floor(index / 4) * 362, 362, 362, x, y, w, h);
            continue;
          }
          const src = sprites[name][index];
          if (cut) {
            // 完整腿高 47，前后片共享 9 像素以覆盖弯曲部位；弧形遮罩避免肘部出现方角。
            c.save();
            c.translate(x, y);
            const clip = new Path2D(
              cut === 'upper' ? 'M0 0H' + w + 'V22 Q15 34 0 22Z' : 'M0 6Q14 -5 ' + w + ' 6V28H0Z',
            );
            c.clip(clip);
            c.drawImage(src, 0, cut === 'upper' ? 0 : -19, w, 47);
            c.restore();
          } else c.drawImage(src, x, y, w, h);
        }
        data.beasts = sheet.toDataURL().split(',')[1];
        return data;
      },
      { sources, regions: spiritRegions },
    );
    for (const [key, base64] of Object.entries(pages))
      write('assets/' + key + '.png', Buffer.from(base64, 'base64'));
  } finally {
    await browser.close();
  }
  let atlas =
    '../assets/beasts.png\nsize: 1827,1890\nformat: RGBA8888\nfilter: Linear,Linear\nrepeat: none\n';
  for (const [key, { x, y, w, h }] of Object.entries(spiritRegions)) {
    const size = 3 * w + ', ' + 3 * h;
    atlas +=
      key +
      '\n  rotate: false\n  xy: ' +
      3 * x +
      ', ' +
      3 * y +
      '\n  size: ' +
      size +
      '\n  orig: ' +
      size +
      '\n  offset: 0, 0\n  index: -1\n';
  }
  write('spine/beasts.atlas', atlas);
  rigs.forEach((rig, i) => write('spine/combat-' + (i + 7) + '.json', JSON.stringify(rig)));
}
build();
