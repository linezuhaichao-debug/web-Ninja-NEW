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

/**
 * @param {string} stage 已校验的临时目录
 * @param {string} label 导出文件名中的角色前缀，空字符串表示全员
 * @param {string[]} entries 包内相对路径，默认为整个目录
 * @returns {string} 生成的 ZIP 路径。压缩成功后才替换上次的可用包。
 */
function archive(stage, label, entries = ['.']) {
  for (const entry of entries) assert.ok(fs.existsSync(path.join(stage, entry)), '导出包缺少 ' + entry);
  const output = path.join(__dirname, 'output', 'Moonrise-' + label + 'Spine-3.8.zip');
  fs.mkdirSync(path.dirname(output), { recursive: true });
  const zip = stage + '.zip';
  try {
    if (process.platform === 'win32') execFileSync('tar.exe', ['-a', '-cf', zip, '--options', 'zip:hdrcharset=UTF-8', ...entries], { cwd: stage });
    else execFileSync('zip', ['-qr', zip, ...entries], { cwd: stage });
    fs.copyFileSync(zip, output);
  } finally {
    if (fs.existsSync(zip)) fs.unlinkSync(zip);
  }
  return output;
}

/**
 * @param {number} id 有独立觉醒骨架的忍者或通灵兽编号
 * @returns {string[]} 两份骨架及其实际引用的去重散件。编辑器可直接按 skeleton.images 找图。
 */
function fighterFiles(id) {
  const rigs = ['combat', 'awaken'].map(clip => 'spine/' + clip + '-' + id + '.json');
  const files = new Set(rigs);
  for (const file of rigs) {
    const rig = JSON.parse(read(file));
    for (const skin of rig.skins)
      for (const slot of Object.values(skin.attachments))
        for (const item of Object.values(slot)) {
          files.add(path.posix.join('spine', rig.skeleton.images, item.path + '.png'));
          files.add('originals/' + item.path + '.png');
        }
  }
  return [...files];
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
      'output/Moonrise-Contracts.mp4',
      'output/Moonrise-Inari.png',
      'output/Moonrise-Inari-Stance.png',
      'output/Moonrise-Inari-Foxfire.png',
      'output/Moonrise-Inari-Foxfire.gif',
      'output/Moonrise-Inari-Blaze.png',
      'output/Moonrise-Inari-Blaze.gif',
      'output/Moonrise-Inari.mp4',
      'artwork/inari.cjs',
      'artwork/contracts.cjs',
      'artwork/hunt.cjs',
      'artwork/elements.cjs',
      'artwork/joints.cjs',
      'output/Moonrise-Lineup.png',
      'output/Moonrise-Parts.png',
      'output/Moonrise-Five.png',
      'output/Moonrise-Finishes.mp4',
      'output/Moonrise-Iwazo.mp4',
      'output/Moonrise-Sakura-vs-Akakage.mp4',
      'output/Moonrise-Sakura-Dance.mp4',
      'output/Moonrise-Sakura-Joints.png',
      'output/Moonrise-Sakura-Silk.png',
      'output/Moonrise-Sakura-Flow.png',
      'output/Moonrise-Sakura-Flow.mp4',
      'output/Moonrise-Sakura-Continuity.png',
      'output/Moonrise-Sakura-Continuity.mp4',
      'artwork/sakura.cjs',
      'clanSound.js',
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
      'assets/sakura-dance.webp',
      'assets/lotus-moon.webp',
      'assets/lotus-edge.webp',
      'assets/lotus-ink.webp',
      'assets/ember-rain.webp',
      'assets/contract-elements.webp',
      'assets/contract-realms.webp',
      'assets/contract-vistas.webp',
      'assets/inari-gate.webp',
      'assets/inari-foxfire.webp',
      'spine',
      ...[
        'guard.png',
        'akakage.png',
        'five-forms.png',
        'five-realms.png',
        'spirit-realms',
        'four-realms.png',
        'realms',
        '五人动作提示词.txt',
        '千樱乱舞提示词.txt',
        'sakura-dance.png',
        'sakura-break.png',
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
        '四兽拆件提示词.txt',
        '九尾流火提示词.txt',
        '通灵兽模板.md',
        'inari.png',
        'inari-gate.png',
        'inari-foxfire.png',
        '狐火特效提示词.txt',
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
    console.log(archive(stage, 'Iwazo-', [
      ...fighterFiles(2), 'design/moonrise/realms/hammer.png', 'output/Moonrise-Iwazo.mp4',
    ]));
    console.log(archive(stage, 'Inari-', [
      ...fighterFiles(8), 'design/moonrise/inari.png', 'output/Moonrise-Inari.png',
      'output/Moonrise-Inari-Stance.png', 'output/Moonrise-Inari-Foxfire.png', 'output/Moonrise-Inari-Blaze.png',
    ]));
    // 每个单兽包附带两种构图的场景原画，保留独立文件，避免把战场背景绑到躯干。
    for (const [id, name] of [[7, 'Taiko'], [9, 'Komainu'], [10, 'Kaeru'], [11, 'Kamaitachi']]) {
      console.log(archive(stage, name + '-', [
        ...fighterFiles(id),
        ...fs.readdirSync(path.join(stage, 'design/moonrise/parts'))
          .filter(file => file.startsWith(id + '-') && file.endsWith('.png'))
          .map(file => 'design/moonrise/parts/' + file),
        'design/moonrise/spirit-realms/' + name.toLowerCase() + '.png',
        'design/moonrise/spirit-realms/' + name.toLowerCase() + '-wide.png',
        'output/Moonrise-Contracts.png',
      ]));
    }
    console.log(archive(stage, ''));
  } finally {
    if (path.dirname(path.resolve(stage)) === tmp && path.basename(stage).startsWith('moonrise-'))
      fs.rmSync(stage, { recursive: true, force: true });
  }
}
pack();
