'use strict';
const path=require('node:path');
const fs=require('node:fs');
const sharp=require(path.resolve('cocos/local/packer/node_modules/sharp'));
const width=400,height=600;
const dest='cocos/assets/bundles/scenery/realms.jpg';

/** @returns 依照角色编号拼接背景，编号 6 保持空白。只编码静态场景，动作和镜头运行时计算。 */
async function build() {
  const pieces=[];
  /** @param key 原版文件名。@param ids 原版从左到右的角色编号。@returns 无。 */
  async function group(key,ids) {
    const picture=sharp('assets/'+key+'.webp');
    const meta=await picture.metadata();
    const panel=meta.width/ids.length;
    for (const [i,id] of ids.entries()) {
      const input=await picture.clone().extract({left:i*panel,top:0,width:panel,height:meta.height})
        .resize(width,height).png().toBuffer();
      pieces.push({input,left:id%4*width,top:Math.floor(id/4)*height});
    }
  }
  await group('lotus-moon',[0]);
  await group('clan-realms',[1,2,3,4,5]);
  await group('contract-realms',[7,9,10,11]);
  await group('inari-gate',[8]);
  const sheet=sharp({create:{width:width*4,height:height*3,channels:3,background:'#101328'}}).composite(pieces);
  for (let quality=90;quality>=48;quality-=2) {
    const jpeg=await sheet.clone().jpeg({quality,mozjpeg:true}).toBuffer();
    if (jpeg.length>435000) continue;
    fs.writeFileSync(dest,jpeg);
    console.log(dest,quality,jpeg.length);
    return;
  }
  throw Error('觉醒场景超过 435000 字节');
}
build().catch(e=>{console.error(e);process.exitCode=1;});
