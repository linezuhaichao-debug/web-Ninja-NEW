'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { verifyOperations } = require('../../../tests/cocos/actions.cjs');
const folder = 'docs/cocos-wechat/preview';
const read = key => JSON.parse(fs.readFileSync('cocos/local/'+key+'.json','utf8'));

/** @param width 原始设备宽度。@returns 只导出无差异、未中断的真实操作序列，禁用的按钮另标。 */
async function actions(width) {
  const routes = read('actions-'+width), summary = read('actions-'+width+'-coverage');
  assert.equal(Object.keys(routes).length,9);
  assert.deepEqual(summary.missing,['watchAd']);
  const steps=Object.values(routes).flatMap(route=>route.steps);
  assert.equal(steps.length,summary.steps);
  for (const [key,r] of Object.entries(routes)) {
    assert.deepEqual(r.differences,[],key);
    assert(!r.error&&!r.pending&&r.steps.length,key+' 未跑完');
  }
  const groups=Object.fromEntries(Object.entries(routes).map(([k,r])=>[k,r.steps]));
  await verifyOperations(groups,summary);
  const taps=steps.filter(s=>s.target), counts=new Map();
  const offsets=taps.map(({html,cocos,target})=>{
    counts.set(target,(counts.get(target)||0)+1);
    return Math.hypot(cocos[0]-html[0],cocos[1]-html[1]);
  });
  console.log(width,'点按',taps.length,'取整中心偏移',offsets.filter(n=>n>0).length,
    '最大距离',Math.max(...offsets).toFixed(2),'px，热区外',taps.filter(r=>!r.inside).length,
    '不同目标',counts.size,'重复目标',[...counts.values()].filter(n=>n>1).length);
  const portraits=read('portraits-'+width);
  assert.equal(portraits.length,11);
  assert(portraits.every(r=>r.frames===8&&r.distance<.01&&r.rotation<.0001));
  return {summary,portraits,routes:groups};
}

/** @returns 固定时间采样图。数值来自两端未缩放 PNG，预览转换为 WebP。 */
async function frames() {
  const sharp = require(path.resolve('cocos/local/packer/node_modules/sharp'));
  const { pixels, measure } = require('./compare.cjs');
  const rows=read('awakening/index');
  const expected=[0,1,2,3,4,5,7,8,9,10,11].flatMap(id=>[1,2,3].map(shot=>id+'-'+shot)).sort();
  assert.deepEqual(rows.map(r=>r.id+'-'+r.shot).sort(),expected);
  fs.mkdirSync(folder+'/awake',{recursive:true});
  for (const row of rows) {
    const pair=[];
    for (const side of ['web','cocos']) {
      const name=side+'-'+row.id+'-'+row.shot;
      const png='cocos/local/awakening/'+side+'/'+row.id+'-'+row.shot+'.png';
      pair.push(await pixels(png,390));
      await sharp(png).webp({quality:88}).toFile(folder+'/awake/'+name+'.webp');
    }
    Object.assign(row,measure(...pair));
  }
  return rows;
}

(async()=>{
  const large=await actions(390),small=await actions(360);
  // 只读预检不转换图片，也不覆盖上一次已导出的离线报告。
  if(process.argv.includes('--check-operations')) return;
  const clips=read('clips');
  assert.equal(clips.length,129);
  assert.equal(new Set(clips.map(c=>c.asset)).size,37);
  const report={390:large,360:small,clips,frames:await frames()};
  fs.writeFileSync(folder+'/audit.js','window.auditData = '+JSON.stringify(report)+';\n');
  console.log('导出双尺寸点按及立绘，觉醒',report.frames.length,'组，逐像素相同',report.frames.filter(r=>r.exact).length);
})().catch(error=>{console.error(error);process.exitCode=1;});
