'use strict';
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { measure, pixels } = require('../../tools/cocos/skin/compare.cjs');
const repo = path.resolve(__dirname,'../..');
const revision = 'a348cca';
const file = 'docs/cocos-wechat/preview/audit.js';

/** @param text 离线报告内容。@param field 视口对应的采样字段。@returns 只读取 JSON，不执行历史版本的脚本。 */
function frames(text, field = 'frames') {
  const json = /^\s*window\.auditData\s*=\s*(\{[\s\S]*\})\s*;\s*$/.exec(text);
  assert(json,'缺少觉醒报告');
  const list = JSON.parse(json[1])[field];
  assert.equal(list.length,33);
  const keyed = new Map(list.map(item=>[item.id+'-'+item.shot,item]));
  assert.equal(keyed.size,33);
  return keyed;
}

/** @returns 无。检查每个动作的采样时间和图像，单帧退步不能被别的动作改善抵消。 */
async function check() {
  process.chdir(repo);
  const history = rev => execFileSync('git',['show',rev+':'+file],{encoding:'utf8',windowsHide:true});
  const base = history(revision), prev = frames(base), short = frames(base,'frames360');
  const prior = frames(history('19c83c2'));
  const report = fs.readFileSync(file,'utf8');
  const now = frames(report), small = frames(report,'frames360');
  const losses = [];
  let reduced = 0, exact = 0, reducedSmall = 0;
  for (const [key,a] of prev) {
    const b = now.get(key);
    assert(b && b.elapsed === a.elapsed && b.name === a.name && b.title === a.title,key+' 动作或采样时间变化');
    const c = small.get(key);
    assert(c && c.elapsed === b.elapsed && c.name === b.name && c.title === b.title,key+' 两档采样不一致');
    if (process.argv.includes('--png')) {
      for (const [w,row] of [[390,b],[360,c]]) {
        const dir = 'cocos/local/awakening'+(w===390?'':'360');
        const raw = await Promise.all(['web','cocos'].map(side=>pixels(dir+'/'+side+'/'+key+'.png',w)));
        assert.deepEqual(measure(...raw),{mae:row.mae,changed:row.changed,exact:row.exact},w+'/'+key+' 原图与报告不符');
      }
    }
    for(const [width,previous,current] of [[390,a,b],[360,short.get(key),c],[390,prior.get(key),b]]) {
      assert(previous && previous.elapsed === current.elapsed && previous.title === current.title && previous.name === current.name);
      if(current.mae>previous.mae || (previous.exact&&!current.exact)) {
        losses.push([width,key,current.name,previous.mae,current.mae]);
      }
    }
    if(c.mae<short.get(key).mae) reducedSmall++;
    if (b.mae < a.mae) reduced++;
    if (b.exact) exact++;
  }
  const average = group => ([...group.values()].reduce((n,r)=>n+r.mae,0)/group.size).toFixed(2);
  console.log('390 宽觉醒',now.size,'帧，平均误差',average(prev),'→',average(now),'下降',reduced,'上升',losses.filter(x=>x[0]===390).length,'逐像素一致',exact);
  console.log('360 宽觉醒',small.size,'帧，平均误差',average(short),'→',average(small),'下降',reducedSmall,'上升',losses.filter(x=>x[0]===360).length,'逐像素一致',[...small.values()].filter(r=>r.exact).length);
  assert.deepEqual(losses,[]);
}
check().catch(error=>{console.error(error);process.exitCode=1;});
