'use strict';
const fs = require('node:fs');
const path = require('node:path');
const sharp = require(path.resolve('cocos/local/packer/node_modules/sharp'));
const { pack } = require('./pack.cjs');

/** @returns 新增动态控件的透明图集。沿用已有图集 UUID，原版按键和边框按需加载。 */
async function details() {
  const blocks=[], standard=[];
  const sizes={
    'guide.section':329, 'trim.yellow':320, 'mark.chevron':48, 'trim.inset':108, 'recap.track':286,'recap.life':266,
    'recap.stat':126,'recap.shield':84,'bar.enemy.guard':284,'road.pill':102,
    'detail.counter':88,'guide.oni':132,'trim.gain':62,'trim.materialBar':306,
    'trim.empty':95,'trim.picked':102,'trim.choice':136,'trim.transfer':160,
    'trim.wash':295,'trim.rays':208,'bar.ally.track':224,'bar.ally.hp':222,
    'trim.inkShort':162,'art.token':86,'art.sun':196,'trim.formation':305,'trim.position':57,'glyph.next':64,'fx.cast.speed':395,
  };
  for (const [id,max] of Object.entries(sizes)) {
    const { data,info }=await sharp('assets/ui/'+id+'.webp')
      .resize(max,max,{fit:'inside',withoutEnlargement:true}).png().toBuffer({resolveWithObject:true});
    const page = id==='guide.section'||id==='trim.yellow' ? standard : blocks;
    page.push({id,input:data,w:info.width,h:info.height});
  }
  // 原生像素屏直接显示 HTML 的标准切片。高密度屏仍用双倍栅格，避免二次缩放模糊。
  const parts=path.resolve('cocos/local/parts');
  const boxes=JSON.parse(fs.readFileSync(path.join(parts,'boxes.json'),'utf8'));
  for (const [key,[,,w,h]] of Object.entries(boxes)) {
    if (/^(road\d\d|roadTitle|hud|plinth|tab\d\d|team|ninjaTitle|petTitle|bagTitle)$/.test(key)) {
      standard.push({id:'normal.'+key,input:path.join(parts,key+'.png'),w,h});
    }
  }
  const original=await pack(blocks,'details');
  const index=await pack(standard,'details',{dither:0,compressionLevel:9,effort:8},original);
  const root='cocos/assets/bundles/';
  fs.writeFileSync(root+'shrine/details.json',JSON.stringify({...index,bounds:{}}));
  fs.copyFileSync('design/ui-review/10-match/Fonts/MoonriseNumerals-Bold.ttf',root+'shrine/MoonDigits.ttf');
  // 全屏立绘的水岸需要覆盖整个视口。徽标沿用原始宽高，单独量化颜色，避免再次压缩多处共用的首页背景。
  await sharp('assets/ui/bg.river.webp').resize(512).jpeg({quality:90,mozjpeg:true}).toFile(root+'shrine/river.jpg');
  await sharp('assets/ui/scene.logo.webp').png({palette:true,effort:9,dither:0.12,compressionLevel:9})
    .toFile('cocos/assets/resources/logo.png');
  // 加载页手掌在 390 逻辑像素屏最大宽 489，使用 2.2 倍切图，避免首屏解码整张设计稿。
  await sharp('assets/ui/v10.palm.webp').resize(1078).png({palette:true,effort:9,dither:0.12,compressionLevel:9})
    .toFile(root+'home/palm.png');
}
details().catch(error=>{console.error(error);process.exitCode=1;});
