'use strict';
const fs=require('node:fs');
const path=require('node:path');
const sharp=require(path.resolve('cocos/local/packer/node_modules/sharp'));

/**
 * 复用 lotusArt.js 的切片。宽度按手机上的实际显示范围压缩，行间留两像素防止插值串色。
 * @returns {Promise<void>} 写到战场分包，预算超出时失败，不覆盖旧文件。
 */
async function build() {
  const rows=[
    ['ink',0,718,120],['ink',719,266,56],['ink',986,272,40],
    ['edge',1010,200,36],['edge',1238,298,46],['ink',1259,277,32]
  ];
  let top=0;
  const slices=[];
  for(const [name,y,h,base] of rows) {
    const height=base*1.5;
    const input=await sharp('assets/lotus-'+name+'.webp')
      .extract({left:0,top:y,width:1024,height:h})
      .resize(336,height,{fit:'fill'}).png().toBuffer();
    slices.push({input,left:0,top});
    top+=height+2;
  }
  const atlas=sharp({create:{width:336,height:top,channels:4,background:'#00000000'}}).composite(slices);
  for(const colours of [112,88,64,48,32]) {
    const png=await atlas.clone().png({palette:true,colours,dither:0,effort:8}).toBuffer();
    if(png.length>28500) continue;
    const dest='cocos/assets/bundles/scenery/lotus.png';
    fs.writeFileSync(dest,png);
    console.log(dest,png.length,colours);
    return;
  }
  throw Error('红莲切片超过 28500 字节');
}
build().catch(e=>{console.error(e);process.exitCode=1;});
