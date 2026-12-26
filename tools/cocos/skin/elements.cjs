'use strict';
const fs = require('node:fs');
const path = require('node:path');
const sharp = require(path.resolve('cocos/local/packer/node_modules/sharp'));

/**
 * @returns {Promise<void>} 从原版 spirits/elements.js 的九格图集分格取样，保留透明留白和原有次序。
 * 每格单独缩小，防止相邻笔触的颜色渗进透明边缘。图集仅由本地战场分包加载。
 */
async function build() {
  const side = 192, source = sharp('assets/contract-elements.webp');
  const {width,height} = await source.metadata();
  if (width !== 1152 || height !== 1152) throw Error('通灵兽原图规格变化，请核对九格分区');
  const slices = await Promise.all(Array.from({length:9},async (_,i)=>{
    const x=i%3,y=Math.floor(i/3);
    const input=await source.clone().extract({left:x*384,top:y*384,width:384,height:384})
      .resize(side,side).png().toBuffer();
    return {input,left:x*side,top:y*side};
  }));
  // 同一图集第四行复用 inariFire.js 的四笔狐火。前两笔依次叠放，后两笔各占一格。
  const fox=sharp('assets/inari-foxfire.webp');
  const strokes=[
    [0,0,1254,472,0,0,192,72],[22,477,1222,293,0,74,192,46],
    [47,773,516,473,192,0,192,176],[604,775,605,461,384,0,192,146]
  ];
  for(const [x,y,w,h,left,dy,width,height] of strokes) {
    const input=await fox.clone().extract({left:x,top:y,width:w,height:h})
      .resize(width,height,{fit:'fill'}).png().toBuffer();
    slices.push({input,left,top:side*3+dy});
  }
  const png = await sharp({create:{width:side*3,height:side*4,channels:4,background:'#00000000'}})
    .composite(slices).png({palette:true,colours:192,dither:0,compressionLevel:9}).toBuffer();
  const dest = 'cocos/assets/bundles/scenery/elements.png';
  fs.writeFileSync(dest,png);
  console.log(dest,png.length,'bytes');
}
build().catch(error=>{console.error(error);process.exitCode=1;});
