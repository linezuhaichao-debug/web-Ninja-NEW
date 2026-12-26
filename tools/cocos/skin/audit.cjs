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

/** @param width 实测屏宽。@param sample 隔离广告回调测试的原始 JSON。
 * @returns 原记录。未跑完的倒计时、重复入账或缺少点按时中止导出，不合并进常规路线。 */
function verifyWatch(width,sample) {
  const {early,complete,initial,cancelled,paid,duplicate,restored,touches,signals,header}=sample;
  assert.equal(sample.width,width);
  assert.equal(sample.height,width===390?844:640);
  assert.deepEqual(early.seconds,[5,4]);
  assert.deepEqual(complete.seconds,[5,4,3,2,1]);
  assert(Number.isInteger(early.elapsedMs)&&early.elapsedMs>0);
  assert(Number.isInteger(complete.elapsedMs)&&complete.elapsedMs>=4900);
  assert.equal(signals.created,1);
  assert.equal(signals.shows,2);
  assert(Number.isInteger(signals.loads)&&signals.loads>=2);
  assert.deepEqual(signals.closes,[false,true,true]);
  assert(Number.isSafeInteger(initial)&&initial>=0);
  for(const state of [cancelled,paid,duplicate,restored]) {
    for(const k of ['rubies','revision','lastAd'])assert(Number.isSafeInteger(state[k])&&state[k]>=0,k);
  }
  assert.equal(cancelled.rubies,initial);
  assert.equal(paid.rubies,initial+1000);
  assert.equal(paid.lastAd,cancelled.lastAd+1);
  assert(paid.revision>cancelled.revision);
  assert.deepEqual(duplicate,paid);
  assert.equal(restored.rubies,paid.rubies);
  assert.equal(restored.lastAd,paid.lastAd);
  assert(typeof header==='string'&&header.length);
  const panel='Game/WalletDialog/Border/Sheet/';
  const targets={'wallet:1':'Game/Header/ruby',watchAd:panel+'Watch',close:panel+'Close'};
  assert.deepEqual(touches.map(r=>r.action),['wallet:1','watchAd','watchAd','close','wallet:1','close','wallet:1']);
  for(const r of touches) {
    assert.equal(r.target,targets[r.action]);
    for(const point of [r.html,r.cocos]) {
      assert(Array.isArray(point)&&point.length===2&&point.every(Number.isInteger));
      assert(point[0]>=0&&point[0]<width&&point[1]>=0&&point[1]<sample.height);
    }
  }
  return sample;
}

/** @param width 窗口宽度。@returns 固定时间采样图。数值来自两端未缩放 PNG，预览转换为 WebP。 */
async function frames(width) {
  const suffix=width===390?'':'360';
  const source='awakening'+suffix, dest=folder+'/awake'+suffix;
  const sharp = require(path.resolve('cocos/local/packer/node_modules/sharp'));
  const { pixels, measure } = require('./compare.cjs');
  const rows=read(source+'/index');
  const expected=[0,1,2,3,4,5,7,8,9,10,11].flatMap(id=>[1,2,3].map(shot=>id+'-'+shot)).sort();
  assert.deepEqual(rows.map(r=>r.id+'-'+r.shot).sort(),expected);
  fs.mkdirSync(dest,{recursive:true});
  for (const row of rows) {
    const pair=[];
    for (const side of ['web','cocos']) {
      const name=side+'-'+row.id+'-'+row.shot;
      const png='cocos/local/'+source+'/'+side+'/'+row.id+'-'+row.shot+'.png';
      pair.push(await pixels(png,width));
      await sharp(png).webp({quality:88}).toFile(dest+'/'+name+'.webp');
    }
    Object.assign(row,measure(...pair));
  }
  return rows;
}

/** @returns 无。先核验两档的原始日志，成功后再生成可离线打开的报告。 */
async function main(){
  const large=await actions(390),small=await actions(360);
  // 只读预检不转换图片，也不覆盖上一次已导出的离线报告。
  if(process.argv.includes('--check-operations')) return;
  const watch=Object.fromEntries([390,360].map(w=>[w,verifyWatch(w,read('agentWallet/watch-'+w))]));
  const clips=read('clips');
  assert.equal(clips.length,129);
  assert.equal(new Set(clips.map(c=>c.asset)).size,37);
  const report={390:large,360:small,watch,clips,frames:await frames(390),frames360:await frames(360)};
  const samples=[...report.frames,...report.frames360];
  const times=rows=>rows.map(({id,shot,elapsed})=>[id,shot,elapsed]);
  assert.deepEqual(times(report.frames360),times(report.frames),'两档觉醒采样时刻不匹配');
  fs.writeFileSync(folder+'/audit.js','window.auditData = '+JSON.stringify(report)+';\n');
  console.log('导出双尺寸点按及立绘，觉醒',samples.length,'组，逐像素相同',samples.filter(r=>r.exact).length);
}

module.exports={verifyWatch};
if(require.main===module)main().catch(error=>{console.error(error);process.exitCode=1;});
