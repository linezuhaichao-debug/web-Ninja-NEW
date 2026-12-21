'use strict';
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../..');
const sharp = require(require.resolve('sharp', { paths: [path.join(root, 'cocos/local/packer')] }));
const bundle = path.join(root, 'cocos/assets/bundles/shrine');
const names = new Map();
const add = (size, list) => list.split(' ').forEach(name => names.set(name, size));
add(900, 'cabinet.clean scene.duo art.deck');
add(780, 'nav.plinth v10.battleframe');
add(510, 'art.spin recap.cheerPose recap.restPose recap.victoryMark recap.defeatMark');
add(384, 'road.scene1 road.scene2 road.scene3 road.scene4 road.scene5 road.scene6');
add(224, 'cell symbol.ninja symbol.fox symbol.blade symbol.star lantern lever.socket lever.ball');
add(154, 'trim.ticket trim.ticketOn hud.avatar hud.settings nav.summon nav.fox nav.battle nav.bag lever.guard lever.arm lever.axle');
add(125, 'daily.plate pool.plate pool.icon daily.icon pool.cord daily.cord trim.down rate.check money.coin money.ticket money.ruby hud.plus');
add(174, 'v10.head0 v10.head1 v10.head2 v10.head3 face.04 face.05 face.06 v10.beast0 v10.beast1');
add(128, 'v10.shuriken v10.fanleaf v10.bloomcloak item.13 item.15 item.16 item.17 item.19 item.20 item.21 item.22');
add(148, 'detail.spiritfire skill.scroll art.fire art.bolt art.ice art.lotus art.luna art.demon');
for (const name of fs.readdirSync(path.join(root, 'assets/ui'))) {
  if (/^(skill|awaken|tome)\./.test(name)) names.set(name.slice(0, -5), 148);
}

/** @param input sharp 解码的原图。@param name 帧名。@param size 最长边的物理像素。@returns 带原始比例的图块。 */
async function frame(input, name, size) {
  const { data, info } = await input.resize(size, size, { fit: 'inside', withoutEnlargement: true })
    .png().toBuffer({ resolveWithObject: true });
  return { name, input: data, w: info.width, h: info.height };
}

/** 按高度对现有切图装箱，每边留 3 像素。@returns 生成普通分包的纹理页和矩形索引。 */
async function pack() {
  fs.mkdirSync(bundle, { recursive: true });
  const source = name => path.join(root, 'assets', name);
  const frames = [await frame(sharp(path.join(root, 'output/wechat-avatar-144.png')), 'avatar', 128)];
  names.set('glyph.gear', 80);
  for (const [name, size] of names) frames.push(await frame(sharp(source('ui/' + name + '.webp')), name, size));
  const { width, height } = await sharp(source('faces.png')).metadata();
  for (const id of [7, 10, 11]) {
    const crop = { top: Math.floor(id / 4) * height / 3, left: id % 4 * width / 4, width: width / 4, height: height / 3 };
    frames.push(await frame(sharp(source('faces.png')).extract(crop), 'head' + id, 174));
  }
  const cells = {}, pages = [];
  for (const f of frames.sort((a, b) => b.h - a.h || b.w - a.w)) {
    let page = pages.at(-1);
    if (!page || page.x + f.w + 3 > 2048 && page.height + f.h + 6 > 2048) {
      page = { x: 3, y: 3, height: 0, pieces: [] };
      pages.push(page);
    }
    if (page.x + f.w + 3 > 2048) { page.x = 3; page.y = page.height + 3; }
    if (page.y + f.h + 3 > 2048) throw Error(f.name);
    page.pieces.push({ input: f.input, top: page.y, left: page.x });
    cells[f.name] = [pages.length - 1, page.x, page.y, f.w, f.h];
    page.x += f.w + 6;
    page.height = Math.max(page.height, page.y + f.h + 3);
  }
  for (const [i, p] of pages.entries()) {
    const img = sharp({ create: { width: 2048, height: p.height, channels: 4, background: '#00000000' } });
    const result = await img.composite(p.pieces).png({ palette: true, effort: 5, dither: 0.22 })
      .toFile(path.join(bundle, 'sheet' + i + '.png'));
    console.log(i, p.height, result.size);
  }
  fs.writeFileSync(path.join(bundle, 'cells.json'), JSON.stringify({ count: pages.length, cells }));
  for (const name of ['bag', 'collection', 'profile', 'stage.01']) {
    await sharp(source('ui/bg.' + name + '.webp')).resize(540).jpeg({ quality: 84 })
      .toFile(path.join(bundle, name.replace('.', '-') + '.jpg'));
  }
  const realms = source('ui/forbidden.realms.webp');
  const meta = await sharp(realms).metadata();
  const w = Math.floor(meta.width / 3);
  for (const [i, name] of ['sun', 'moon', 'star'].entries()) {
    await sharp(realms).extract({ left: i * w, top: 0, width: w, height: meta.height })
      .resize(405).jpeg({ quality: 87 }).toFile(path.join(bundle, name + '.jpg'));
  }
}
pack().catch(e => { console.error(e); process.exitCode = 1; });
