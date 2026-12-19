'use strict';
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { chromium } = require(
  require.resolve('playwright-core', { paths: [__dirname, path.join(__dirname, '.test')] }),
);
const read = (name) => fs.readFileSync(path.join(__dirname, name), 'utf8');

/**
 * 按 Spine 的附件名解出原尺寸 PNG。导出器固定关闭旋转和裁边，遇到其他格式时中止。
 * @param {object} page Playwright 页面
 * @param {string} stage 临时包根目录
 * @param {string} atlas 不含扩展名的图集名
 * @returns {Promise<number>} 此图集导出的独立图片数
 */
async function unpack(page, stage, atlas) {
  const list = [];
  const portrait = atlas.startsWith('moon');
  if (portrait) {
    for (const id of [0, 1, 2, 3, 4, 5, 7, 8, 9, 10, 11]) {
      const rig = JSON.parse(read('spine/' + id + '.json'));
      const mesh = rig.skins[0].attachments.figure.figure;
      if (mesh.path !== atlas) continue;
      const { width, height } = rig.skeleton;
      // 网格边缘有留白，向下取整到整格，保留原立绘的脚底锚点。
      const start = (axis, size, span) =>
        Math.floor((Math.min(...mesh.uvs.filter((_, i) => i % 2 === axis)) * span) / size + 1e-5) * size;
      list.push([
        'portraits/' + id,
        start(0, width, mesh.width),
        start(1, height, mesh.height),
        width,
        height,
      ]);
    }
  } else {
    const sheet = read('spine/' + atlas + '.atlas').replaceAll('\r', '');
    const region =
      /^([\w-]+)\n  rotate: false\n  xy: (\d+), (\d+)\n  size: (\d+), (\d+)\n  orig: \4, \5\n  offset: 0, 0$/gm;
    for (const [, key, x, y, w, h] of sheet.matchAll(region)) list.push(['assets/' + key, +x, +y, +w, +h]);
    assert.equal(list.length, sheet.match(/^  rotate:/gm).length);
  }
  const src =
    'data:image/png;base64,' +
    fs
      .readFileSync(path.join(stage, 'assets', (atlas === 'combat' ? 'duel' : atlas) + '.png'))
      .toString('base64');
  const pngs = await page.evaluate(
    async ({ src, list }) => {
      const image = Object.assign(new Image(), { src });
      await image.decode();
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      return list.map(([name, x, y, w, h]) => {
        if (x + w > image.width || y + h > image.height) throw Error(name);
        canvas.width = w;
        canvas.height = h;
        ctx.drawImage(image, x, y, w, h, 0, 0, w, h);
        if (!ctx.getImageData(0, 0, w, h).data.some((v, i) => i % 4 === 3 && v > 0)) throw Error(name);
        return canvas.toDataURL().split(',')[1];
      });
    },
    { src, list },
  );
  list.forEach(([name], i) =>
    fs.writeFileSync(path.join(stage, name + '.png'), Buffer.from(pngs[i], 'base64')),
  );
  return list.length;
}

/** @returns {Promise<void>} 收齐预览、设计图、图集、散件和骨骼，检查全部附件引用后生成 ZIP。 */
async function pack() {
  const tmp = path.resolve(os.tmpdir());
  const stage = fs.mkdtempSync(path.join(tmp, 'moonrise-'));
  try {
    fs.mkdirSync(path.join(stage, 'portraits'));
    const scripts = Array.from(read('Moonrise.html').matchAll(/(?:src|href)="([\w./]+)"/g), (m) => m[1]);
    const sheets = ['combat', 'beasts', 'signs', 'moonlegends', 'moonwanderers', 'moonspirits'];
    for (const name of [
      'Moonrise.html',
      'output/Moonrise-Contracts.png',
      'output/Moonrise-Lineup.png',
      'output/Moonrise-Parts.png',
      'output/Moonrise-Five.png',
      'output/Moonrise-Assembly.gif',
      'output/Moonrise-Akakage.gif',
      'output/Moonrise-Akakage.png',
      'output/Moonrise-Akakage-Walk.gif',
      'output/Moonrise-Akakage-Run.gif',
      'output/Moonrise-Akakage-Grip.png',
      'output/Moonrise-Akakage-Gait.gif',
      'output/Moonrise-Akakage-Gait.mp4',
      ...scripts,
      'assets/OFL.txt',
      'assets/pass.png',
      'assets/clan-realms.webp',
      'assets/lotus-moon.webp',
      'assets/lotus-edge.webp',
      'assets/lotus-ink.webp',
      'assets/ember-rain.webp',
      'spine',
      ...[
        'guard.png',
        'akakage.png',
        'five-forms.png',
        'five-realms.png',
        '五人动作提示词.txt',
        'ember-rain.png',
        'ember-icon.png',
        '焰雨阵提示词.txt',
        'veil.png',
        'raid.png',
        'shrine.png',
        'swamp.png',
        'parts',
        'README.md',
        '绘图提示词.txt',
        '通灵兽提示词.txt',
      ].map((n) => 'design/moonrise/' + n),
      ...sheets.map((s) => 'assets/' + (s === 'combat' ? 'duel' : s) + '.png'),
    ])
      fs.cpSync(path.join(__dirname, name), path.join(stage, name), { recursive: true });
    const browser = await chromium.launch({ channel: 'chrome' });
    try {
      const page = await browser.newPage({ offline: true });
      await require('./artwork/source.cjs').originals(page, path.join(stage, 'originals'));
      for (const name of sheets) console.log(name, await unpack(page, stage, name));
    } finally {
      await browser.close();
    }
    for (const file of fs.readdirSync(path.join(stage, 'spine')).filter((f) => f.endsWith('.json'))) {
      const rig = JSON.parse(read('spine/' + file));
      for (const skin of rig.skins)
        for (const slot of Object.values(skin.attachments))
          for (const item of Object.values(slot))
            assert.ok(
              fs.existsSync(path.join(stage, 'spine', rig.skeleton.images, item.path + '.png')),
              file + ' ' + item.path,
            );
    }
    assert.equal(fs.readdirSync(path.join(stage, 'portraits')).length, 11);
    const output = path.join(__dirname, 'output', 'Moonrise-Spine-3.8.zip');
    fs.mkdirSync(path.dirname(output), { recursive: true });
    const zip = stage + '.zip';
    if (process.platform === 'win32') execFileSync('tar.exe', ['-a', '-cf', zip, '--options', 'zip:hdrcharset=UTF-8', '.'], { cwd: stage });
    else execFileSync('zip', ['-qr', zip, '.'], { cwd: stage });
    fs.copyFileSync(zip, output);
    fs.unlinkSync(zip);
    console.log(output);
  } finally {
    if (path.dirname(path.resolve(stage)) === tmp && path.basename(stage).startsWith('moonrise-'))
      fs.rmSync(stage, { recursive: true, force: true });
  }
}
pack();
