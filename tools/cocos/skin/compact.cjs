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
  const bounds=await extract(browser,360,selected);
  const hd=await foreground(browser,360);
  const cells=Object.entries(bounds).map(([name,[,,w,h]])=>({
    id:'short.'+name, w,h, input:path.resolve('cocos/local/parts','compact-'+name+'.png'), ...hd[name]
  }));
  const atlas=await pack(cells,'compact',{dither:0,compressionLevel:9,effort:8});
  fs.writeFileSync(path.join(process.env.COCOS_ATLAS_DIR || 'cocos/assets/bundles/shrine','compact.json'), JSON.stringify({...atlas,compact:bounds}));
}
runChrome(compact).catch(error=>{console.error(error);process.exitCode=1;});
