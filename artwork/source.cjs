'use strict';
const path = require('node:path');
const fs = require('node:fs');
const human = require('./guards.cjs');
const spirit = require('./contracts.cjs');
const swordsman = require('./swordsman.cjs');
const roles = [0, 1, 2, 3, 4, 5, 6, 12, 23, 7, 8, 9, 10, 11];
const cells = {
  7: 'head body shout tail leg hand drum stick reverse',
  8: 'head shout body ruff ribbon bell tail tail1 tail2',
  9: 'head body shout tail hand leg orb charm paw',
  10: 'head body shout hat leg hand gourd palm grip',
  11: 'head body shout tail hand leg scarf blade scroll',
};
const actors = {};
const sources = {};
for (const id of roles) {
  if (id === 0) {
    actors[id] = swordsman(id, sources);
    continue;
  }
  const animal = id in cells;
  const group = animal ? 'beasts' : 'combat';
  const names = (cells[id] || 'head body lock sash arm hand leg foot edge').split(' ');
  const keys = [''];
  names.forEach((name, i) => {
    const key = name === 'shout' ? 'strike' + id + '_head' : (animal ? 'beast' : 'c') + id + '_' + name;
    sources[key] = { sheet: animal && id !== 8 ? id + '-contract' : String(id), cell: i, group };
    keys.push(key);
  });
  for (let i = 0; i < 9; i++) keys.push('strike' + id + '_fx' + i);
  if (id === 8) {
    actors[id] = require('./inari.cjs')(keys, sources);
    continue;
  }
  if (animal) {
    actors[id] = spirit(id, keys, sources);
    // 四只的宽袍、头冠和长尾保留约 3.1 倍战场像素，给细小手指和武器保留 3.6 倍采样。
    // 特大兽灵沿用各自的特写倍率。完整散件从原稿另存，不受战斗图集的容量限制。
    for (const pose of Object.values(actors[id])) {
      for (const [key, , , w, h] of Object.values(pose)) {
        if (Math.max(w, h) >= 46) sources[key].closeUpScale ??= .86;
      }
    }
    continue;
  }
  const pose = human(id, keys, sources);
  for (const [name, part] of Object.entries(pose.strike)) {
    if (sources[part[0]]) continue;
    const cell = keys.indexOf(part[0]) - 10;
    if (cell < 0) throw Error('法术原件丢失 ' + id + name);
    part[0] = 'strike' + id + '_' + name;
    sources[part[0]] = { sheet: 'guard-fx', cell, group };
  }
  actors[id] = pose;
}
/**
 * 读取原件的完整矩形并命名。额外的手势图保留在原件目录中，未绑定的图不占游戏显存。
 * @param {object} page 导出专用离线浏览器页面
 * @param {string} folder 输出原始分辨率的独立透明 PNG 目录
 * @returns {Promise<void>} 原件映射保留在当前页，供同一次导出打包
 */
async function originals(page, folder) {
  fs.mkdirSync(folder, { recursive: true });
  await page.addScriptTag({ path: path.join(__dirname, 'sheets.js') });
  // 实战逐笔显露卷焰。离线导出使用同一组曲线生成展开后的整件，沿用红莲原稿第七格的路径。
  await page.addScriptTag({ path: path.join(__dirname, '../lotusCrescent.js') });
  for (const sheet of new Set(Object.values(sources).map((s) => s.sheet))) {
    // 独立矢量件使用稿件自身的像素尺寸，和多格原稿共用透明边缘检查与图集导出。
    const vector = sheet.endsWith('.svg');
    const file = vector ? sheet : sheet + '.png';
    const src =
      (vector ? 'data:image/svg+xml;base64,' : 'data:image/png;base64,') +
      fs.readFileSync(path.join(__dirname, '../design/moonrise/parts', file), 'base64');
    const table = Object.entries(sources).filter(([, s]) => s.sheet === sheet);
    const files = await page.evaluate(
      async ({ src, table, sheet, colors }) => {
        const image = Object.assign(new Image(), { src });
        await image.decode();
        const items = sheetPieces(image, sheet, table[0][1].single);
        window.materials ??= {};
        return table.map(([key, { cell }]) => {
          const canvas = key === 'strike0_arc' ? lotusCrescentFrame(colors) : items[cell];
          window.materials[key] = canvas;
          return [key, canvas.toDataURL().split(',')[1]];
        });
      },
      { src, table, sheet, colors: require('../art').pigment },
    );
    for (const [key, png] of files)
      fs.writeFileSync(path.join(folder, key + '.png'), Buffer.from(png, 'base64'));
  }
}
module.exports = { actors, sources, originals };
