'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const assert = require('node:assert/strict');
const sharp = require(path.resolve('cocos/local/packer/node_modules/sharp'));
const scenes = require('../../../design/ui-review/10-match/screens.json');
const review = path.resolve('docs/cocos-wechat/preview');

/** @param input 图片路径或字节。@param width 原始屏宽。@returns 同尺寸 RGB 缓冲，不缩放或配准。 */
async function pixels(input,width) {
  const { data,info } = await sharp(input).removeAlpha().toColourspace('srgb').raw().toBuffer({resolveWithObject:true});
  assert.deepEqual([info.width,info.height,info.channels],[width,width===390?844:640,3]);
  return data;
}

/** @param a 原始网页 PNG 像素。@param b 截图 RGB。@returns 各通道平均绝对误差和显著变化的像素占比。 */
function measure(a,b) {
  let total=0,changed=0,exact=0;
  for (let i=0;i<a.length;i+=3) {
    const r=Math.abs(a[i]-b[i]), g=Math.abs(a[i+1]-b[i+1]), blue=Math.abs(a[i+2]-b[i+2]);
    total+=r+g+blue;
    if (r+g+blue===0) exact++;
    if (Math.max(r,g,blue)>32) changed++;
  }
  return { mae:+(total/a.length).toFixed(2), changed:+(300*changed/a.length).toFixed(2), exact:exact===a.length/3 };
}

/** @param width 画布宽度。@returns 每个状态的尺寸、误差和可选的旧版基准。 */
async function compare(width) {
  const folder=path.join(review,'web',String(width));
  fs.mkdirSync(folder,{recursive:true});
  const rows={};
  for (const id of Object.keys(scenes)) {
    const file=width+'/'+id+'.webp';
    const source='cocos/local/original/'+width+'/'+id+'.png';
    const reference=await pixels(source,width);
    const row=measure(reference,await pixels(path.join(review,file),width));
    if (process.env.BASELINE) {
      assert.match(process.env.BASELINE,/^[0-9a-f]{7,40}$/);
      const old=execFileSync('git',['show',process.env.BASELINE+':docs/cocos-wechat/preview/'+file],{windowsHide:true});
      row.previous=measure(reference,await pixels(old,width)).mae;
    }
    // PNG 是实际比较基准。网页查看器另存 WebP，仅用于缩小 Git 中的预览体积。
    await sharp(source).webp({quality:93}).toFile(path.join(folder,id+'.webp'));
    rows[id]=row;
  }
  return rows;
}
(async()=>{
  const data={};
  for(const w of [390,360]) {
    data[w]=await compare(w);
    const rows=Object.values(data[w]);
    const mean=k=>+(rows.reduce((n,r)=>n+r[k],0)/rows.length).toFixed(2);
    console.log(w,rows.length,'MAE',mean('mae'),'旧版',mean('previous'),'通道差超 32 的像素占比',mean('changed'),
      '逐像素完全相同',rows.filter(r=>r.exact).length,'改善',rows.filter(r=>r.mae<r.previous).length);
    console.log(Object.entries(data[w]).sort((a,b)=>b[1].mae-a[1].mae).slice(0,7).map(([k,v])=>k+' '+v.mae));
  }
  fs.writeFileSync(path.join(review,'metrics.js'),'window.pixelReport = '+JSON.stringify(data,null,2)+';\n');
})().catch(error=>{console.error(error);process.exitCode=1;});
