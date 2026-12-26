'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const sharp = require(path.resolve('cocos/local/packer/node_modules/sharp'));
const { pixels, measure } = require('./compare.cjs');
const folder = 'docs/cocos-wechat/preview';
const read = key => JSON.parse(fs.readFileSync('cocos/local/'+key+'.json','utf8'));

/** @param width 原始设备宽度。@returns 只导出无差异、未中断的真实操作序列，禁用的按钮另标。 */
function actions(width) {
  const routes = read('actions-'+width), summary = read('actions-'+width+'-coverage');
  assert.equal(Object.keys(routes).length,9);
  assert.deepEqual(summary.missing,['watchAd']);
  const steps=Object.values(routes).flatMap(route=>route.steps);
  assert.equal(steps.length,summary.steps);
  for (const [key,r] of Object.entries(routes)) {
    assert.deepEqual(r.differences,[],key);
    assert(!r.error&&!r.pending&&r.steps.length,key+' 未跑完');
  }
  const portraits=read('portraits-'+width);
  assert.equal(portraits.length,11);
  assert(portraits.every(r=>r.frames===8&&r.distance<.01&&r.rotation<.0001));
  return {summary,portraits,routes:Object.fromEntries(Object.entries(routes).map(([k,r])=>[k,r.steps]))};
}

/** @returns 固定时间采样图。数值来自两端未缩放 PNG，预览转换为 WebP。 */
async function frames() {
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
  const clips=read('clips');
  assert.equal(clips.length,129);
  assert.equal(new Set(clips.map(c=>c.asset)).size,37);
  const report={390:actions(390),360:actions(360),clips,frames:await frames()};
  fs.writeFileSync(folder+'/audit.js','window.auditData = '+JSON.stringify(report)+';\n');
  console.log('导出双尺寸点按及立绘，觉醒',report.frames.length,'组，逐像素相同',report.frames.filter(r=>r.exact).length);
})().catch(error=>{console.error(error);process.exitCode=1;});
