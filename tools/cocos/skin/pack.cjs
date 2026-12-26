'use strict';
const path = require('node:path');
const fs = require('node:fs');
const sharp = require(path.resolve('cocos/local/packer/node_modules/sharp'));
const { runChrome } = require('./source.cjs');
const { foreground } = require('./retina.cjs');
const parts = path.resolve('cocos/local/parts');
const target = path.resolve(process.env.COCOS_ATLAS_DIR || 'cocos/assets/bundles/shrine');
const raw = new Map();
const group = (n, keys) => keys.split(' ').forEach(k => raw.set(k, n));
group(105, 'face.00 face.01 face.02 face.03 face.08 face.09 road.cursor road.energy road.spent battle.fightingface battle.combo');
for (let i=0;i<10;i++) raw.set('battle.digit'+i,90);
group(270, 'battle.boss guide.stagePlate');
group(100, 'rate.check lever.stop art.stamp trim.lock trim.check status.check trim.heart mount.plus art.moon');
group(145, 'art.slot mini.sun mini.red mini.sky mini.jade trim.name trim.gearName');
group(284, 'art.cta art.label art.redpaint mid.jade mid.sky trim.alert trim.slate trim.tabSilver trim.tabGold mount.paper mount.name road.brush btn.switch.off trim.inkName');
group(406, 'art.strip mark.bar recap.floor battle.wave1 battle.wave2 battle.wave3 battle.wave4 fx.toast.ink bar.enemy.track bar.enemy.hp recap.stage recap.reward recap.first recap.divider');
group(515, 'v10.nightfield detail.skillFrame detail.skillBrush scene.eaves');
group(515, 'art.hero v10.equipduo art.fox art.rockbase bg.river');
group(760, 'art.akafull v10.wispfox');

/**
 * @param blocks 可复用 CSS 组件和美术切图列表。@param prefix 分组图集文件前缀。@param options 调色板压缩参数。
 * @param directory 目标分包目录，默认使用主界面分包。
 * @param previous 已生成的页索引。续页单独量化，避免新增控件影响原有色板。@returns 图集信息，按行填补剩余宽度。
 * 为相邻图像预留透明边缘，并避免将控件跨纹理裁断。
 */
async function pack(blocks, prefix = 'skin', options = {}, previous, directory = target) {
  const pages = [], cells = {...previous?.cells};
  const start = previous?.count ?? 0;
  for (const b of blocks.sort((a, b) => b.h - a.h || b.w - a.w)) {
    let line = pages.flatMap(p => p.rows).find(r => r.h >= b.h && r.x + b.w + 3 <= 2048);
    if (!line) {
      let page = pages.find(p => p.h + b.h + 6 <= 2048);
      if (!page) { page = { i:start+pages.length, rows:[], pieces:[], h:0 }; pages.push(page); }
      line = { x:3, y:page.h + 3, h:b.h, page };
      page.h += b.h + 6;
      page.rows.push(line);
    }
    line.page.pieces.push({ input:b.input, left:line.x, top:line.y });
    if (Object.hasOwn(cells,b.id)) throw new Error('重复切片 '+b.id);
    cells[b.id] = [line.page.i, line.x, line.y, b.w, b.h];
    line.x += b.w + 6;
  }
  for (const page of pages) {
    const { size } = await sharp({ create:{ width:2048, height:page.h, channels:4, background:'#00000000' } })
      .composite(page.pieces).png({ palette:true, effort:5, dither:0.18, ...options })
      .toFile(path.join(directory,prefix + page.i + '.png'));
    console.log(page.i, page.h, size);
  }
  return { count: start+pages.length, cells };
}

/** @param browser Chrome 实例。@returns 无。长说明分片以适配 2048 纹理上限，美术原件和网页不变。 */
async function run(browser) {
  const hd=await foreground(browser,390);
  const bounds = JSON.parse(fs.readFileSync(path.join(parts,'boxes.json')));
  const blocks = [];
  for (const [key, [, , w, h]] of Object.entries(bounds)) {
    const input = path.join(parts, key + '.png');
    if (h < 2040) blocks.push({ id:'ui.' + key, input, w, h, ...hd[key] });
    else for (let top = 0; top < h; top += 1100) {
      const n = Math.min(1100, h - top);
      blocks.push({ id:'ui.' + key + top, input:await sharp(input).extract({left:0,top,width:w,height:n}).png().toBuffer(), w,h:n });
    }
  }
  // 原版 .nightRaider 取 raiders 的顶行中格，裁切位置对应 410% 的 CSS 缩放。
  const raiders = sharp(path.resolve('assets/ui/raiders.webp'));
  const meta = await raiders.metadata();
  const side = Math.floor(meta.width/4.1);
  const night = await raiders.extract({left:Math.floor((meta.width-side)/2),top:0,width:side,height:side})
    .resize(100,100).png().toBuffer();
  blocks.push({id:'face.night',input:night,w:100,h:100});
  for (const [id, max] of raw) {
    const { data, info } = await sharp(path.resolve('assets/ui',id + '.webp'))
      .resize(max, max, { fit:'inside', withoutEnlargement:true }).png().toBuffer({ resolveWithObject:true });
    blocks.push({ id, input:data, w:info.width, h:info.height });
  }
  const result = await pack(blocks,'skin',{dither:0,compressionLevel:9,effort:8});
  fs.writeFileSync(path.join(target,'skin.json'), JSON.stringify({ ...result, bounds }));
}
module.exports = { pack };
if (require.main === module) runChrome(run).catch(error => { console.error(error); process.exitCode = 1; });
