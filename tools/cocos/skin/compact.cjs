'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { runChrome } = require('./source.cjs');
const { extract } = require('./extract.cjs');
const { foreground } = require('./retina.cjs');
const { pack } = require('./pack.cjs');

/** @param browser Chrome 实例。@returns 按短屏原生像素导出受断点影响的独立控件，不包含运行时数据。 */
async function compact(browser) {
  const selected=new Set(['hud','tabs','plinth','road','roadTitle','party','summonPet','squad','picker',
    'ninjaTitle','petTitle','bagTitle','odds','daily','tasks']);
  const file=path.join(process.env.COCOS_ATLAS_DIR || 'cocos/assets/bundles/shrine','compact.json');
  const cells=(bounds,hd={})=>Object.entries(bounds).map(([name,[,,w,h]])=>({
    id:'short.'+name,w,h,input:path.resolve('cocos/local/parts','compact-'+name+'.png'),...hd[name]
  }));
  const stock=new Set(['book','rack','materialTitle','filters','materialTabs']);
  const native=new Set(['hud','tabs','plinth','ninjaTitle','petTitle','bagTitle','roadTitle']);
  let base;
  if(process.argv.includes('--stock')) {
    base=JSON.parse(fs.readFileSync(file,'utf8'));
    for(const id of stock) {
      delete base.compact[id];
      delete base.cells['short.'+id];
    }
    for(const id of Object.keys(base.cells)) if(id.startsWith('native.')) delete base.cells[id];
    base.count=1+Math.max(...Object.values(base.cells).map(cell=>cell[0]));
  } else {
    const bounds=await extract(browser,360,selected);
    const hd=await foreground(browser,360);
    base={...await pack(cells(bounds,hd),'compact',{dither:0,compressionLevel:9,effort:8}),compact:bounds};
  }
  // 背包独立存放，保留原图透明边与颜色，也不改变已有短屏图集的调色板或切片位置。
  const extra=await extract(browser,360,stock);
  const atlas=await pack(cells(extra),'compact',{palette:false,compressionLevel:9},base);
  // 短屏一倍画布使用网页按原像素栅格化的静态边框、标签，高清画布仍取原来的双倍切片。
  const measured=await extract(browser,360,native);
  const labels=cells(measured).map(cell=>({...cell,id:cell.id.replace('short.','native.')}));
  const result=await pack(labels,'compact',{palette:false,compressionLevel:9},atlas);
  fs.writeFileSync(file, JSON.stringify({...result,compact:{...base.compact,...extra}}));
}
runChrome(compact).catch(error=>{console.error(error);process.exitCode=1;});
