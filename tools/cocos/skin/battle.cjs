'use strict';
const fs = require('node:fs');
const path = require('node:path');
const sharp = require(path.resolve('cocos/local/packer/node_modules/sharp'));
const { extract } = require('./extract.cjs');
const { runChrome } = require('./source.cjs');
const target = path.resolve('cocos/assets/bundles/scenery');
const { pack } = require('./pack.cjs');
const parts = path.resolve('cocos/local/parts');

/** @returns 原始火雨图对应的三块双倍像素画笔。保留 4 像素间距，禁止跨格插值。 */
async function brushes() {
  const cuts = [[773,0,371,638,4,56],[688,640,566,614,66,96],[0,748,685,434,168,152]];
  const pieces = await Promise.all(cuts.map(async ([left,top,width,height,x,w])=>({
    input:await sharp('assets/ember-rain.webp').extract({left,top,width,height})
      .resize(w,96,{fit:'fill'}).png().toBuffer(),left:x,top:4
  })));
  await sharp({create:{width:324,height:104,channels:4,background:'#00000000'}})
    .composite(pieces).png({compressionLevel:9}).toFile(path.join(target,'ember.png'));
  await sharp('assets/ui/art.strip.webp').png({compressionLevel:9}).toFile(path.join(target,'banner.png'));
}

/** @param browser Chrome 实例。@returns 各视口静态控件及实际 CSS 边界。角色、战果、技能和按钮均由运行时决定。 */
async function battle(browser) {
  const common=['learnedRow','basicBrush','specialBrush','moveRim','memberCard'];
  const bounds=await extract(browser,390,new Set(common));
  const normal=Object.entries(bounds).map(([name,[,,w,h]])=>({
    id:'ui.'+name,w,h,input:fs.readFileSync(path.join(parts,'compact-'+name+'.png'))
  }));
  const compact=await extract(browser,360,new Set(['paused','rules','rulesList','scrolls','row',...common,
    'draft','forbidden','empty']));
  const pieces=Object.entries(compact).map(([name,[,,w,h]])=>({
    id:'short.'+name, w,h,input:path.join(parts,'compact-'+name+'.png')
  }));
  pieces.push(...normal);
  // 标题和技能角标在小屏依旧很细，给高像素比设备保留双倍笔画和边框。
  const labels=new Set(['basicBrush','specialBrush','moveRim']);
  for(const width of [360,390]){
    const clips=await extract(browser,width,labels,2);
    for(const [name,[,,w,h]] of Object.entries(clips)){
      pieces.push({id:(width===360?'battleSmall.':'battleWide.')+name,w,h,
        input:path.join(parts,(width===360?'hd-short-':'hd-')+name+'.png')});
    }
  }
  const index=await pack(pieces,'panels',{palette:false,compressionLevel:9},undefined,target);
  fs.writeFileSync(path.join(target,'panels.json'),JSON.stringify({...index,bounds,compact}));
  console.log('战场控件', index.count, Object.keys(index.cells).length);
}
brushes().then(()=>runChrome(battle)).catch(e=>{console.error(e);process.exitCode=1;});
