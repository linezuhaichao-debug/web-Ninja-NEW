'use strict';
// 默认检查新导出的 96 组指标。--png 直接读全部 PNG，--png seven 只复核七组，--png 390/07L 可指定单屏。
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../..');
const file = 'docs/cocos-wechat/preview/metrics.js';
const ids = Object.keys(require('../../design/ui-review/10-match/screens.json'));
const widths = ['390', '360'];
const before = '3d07e97', last = '567a3bc', prior = '19c83c2', baseline = 'a348cca';

/** @param value 待核对的对象。@param expected 允许且必需的键。@param label 数据位置。@returns 无。 */
function keys(value, expected, label) {
  assert(value && typeof value === 'object' && !Array.isArray(value), label+' 应为对象');
  assert.deepEqual(Object.keys(value).sort(), [...expected].sort(), label+' 键不完整或有多余项');
}

/** @param revision 固定提交号，省略时读工作区。@returns 以“宽度/屏号”为键的指标，绝不执行 JS。 */
function report(revision) {
  const text = revision ? execFileSync('git', ['show', revision+':'+file], {cwd:root,encoding:'utf8',windowsHide:true})
    : fs.readFileSync(path.join(root,file),'utf8');
  const label = revision || '当前';
  const match = /^\s*window\.pixelReport\s*=\s*(\{[\s\S]*\})\s*;\s*$/.exec(text);
  assert(match, label+' 未找到单一 pixelReport 数据');
  const data = JSON.parse(match[1]), result = new Map();
  keys(data,widths,label);
  for (const width of widths) {
    keys(data[width],ids,label+' '+width);
    for (const id of ids) {
      const key = width+'/'+id, row = data[width][id], at = label+' '+key;
      keys(row,['mae','changed','exact'],at);
      assert(Number.isFinite(row.mae) && row.mae>=0 && row.mae<=255,at+' MAE 无效');
      assert(Number.isFinite(row.changed) && row.changed>=0 && row.changed<=100,at+' 变化占比无效');
      assert.equal(typeof row.exact,'boolean',at+' 缺少逐像素结论');
      // 两位小数均为零仍可能有不同像素，只允许从完全一致推导误差为零。
      if (row.exact) assert(row.mae===0 && row.changed===0,at+' 逐像素结论矛盾');
      result.set(key,row);
    }
  }
  return result;
}

/** @param key 已验证的宽度/屏号。@returns 直接复用正式 PNG 口径，并额外统计三通道均相同的像素数量。 */
async function png(key) {
  const { pixels,measure } = require('../../tools/cocos/skin/compare.cjs');
  const width = Number(key.split('/')[0]);
  const a = await pixels('cocos/local/original/'+key+'.png',width);
  const b = await pixels('cocos/local/actual/'+key+'.png',width);
  const row = measure(a,b);
  let equal = 0;
  for(let i=0;i<a.length;i+=3) if(a[i]===b[i] && a[i+1]===b[i+1] && a[i+2]===b[i+2]) equal++;
  return {...row,equal,pixels:a.length/3};
}

/** @param n 指标差值。@returns 与导出精度一致的带符号差值。 */
function delta(n) { return (n>0?'+':'')+n.toFixed(2); }

/** @param name 范围。@param rows 当前范围逐屏结果。@returns 无。升降按单屏计数，均值只供查阅。 */
function summary(name, rows) {
  const mean = k => (rows.reduce((n,r)=>n+r[k].mae,0)/rows.length).toFixed(2);
  const exact = k => rows.filter(r=>r[k].exact).length;
  const counts = k => [-1,0,1].map(sign=>rows.filter(r=>Math.sign(r.now.mae-r[k].mae)===sign).length).join('/');
  const sum = k => rows.reduce((n,r)=>n+r.now[k],0);
  console.log(name,rows.length+' 组，平均 MAE', ['base','prev','prior','baseline','now'].map(mean).join(' → '),
    '逐像素一致组数', ['base','prev','prior','baseline','now'].map(exact).join(' → '),
    'MAE 降/平/升，相对 '+before,counts('base'),'相对 '+last,counts('prev'),'相对 '+prior,counts('prior'),'相对 '+baseline,counts('baseline'),
    rows[0].now.pixels?'相同像素 '+sum('equal')+'/'+sum('pixels'):'');
}

/** @param args 命令行选项。@returns 无。原版 HTML 始终是图像参照，提交只用于检查误差变化。 */
async function run(args) {
  process.chdir(root);
  assert.equal(ids.length,48,'原屏数量不符');
  const base=report(before), prev=report(last), previousRows=report(prior), baselineRows=report(baseline), all=[...base.keys()];
  const seven=all.filter(k=>prev.get(k).mae>base.get(k).mae);
  assert.equal(seven.length,7,'两轮历史退步项数量不符');
  const direct=args[0]==='--png';
  assert(!args.length||direct,'用法：node tests/cocos/regressions.cjs [--png [seven | 390/07L …]]');
  const selected=args.length<2?all:args.length===2&&args[1]==='seven'?seven:args.slice(1);
  assert(selected.every(k=>base.has(k))&&new Set(selected).size===selected.length,'屏号无效或重复');
  const current=direct?null:report(), rows=[];
  for(const key of selected) {
    const a=base.get(key), b=prev.get(key), now=direct?await png(key):current.get(key);
    const focus=seven.includes(key), change=now.mae-b.mae, gap=now.mae-a.mae;
    const previous=baselineRows.get(key), earlier=previousRows.get(key);
    const lost=(b.exact||earlier.exact||previous.exact)&&!now.exact;
    rows.push({key,base:a,prev:b,prior:earlier,baseline:previous,now,focus,gap,change,lost,failed:lost||now.mae>earlier.mae||now.mae>previous.mae||(focus?gap>=0:change>0)});
  }
  console.log(direct?'原始 PNG':'工作区 metrics.js',rows.length===96?'全量':'局部复核，不能代替 96 组验收',
    '顺序 '+before+' → '+last+' → '+prior+' → '+baseline+' → 当前');
  for(const w of widths) {
    const group=rows.filter(r=>r.key.startsWith(w+'/'));
    if(group.length)summary(w,group);
  }
  if(rows.length===96)summary('合计',rows);
  // 七组按距退步前的差额降序，其余按相对上一轮的增量降序。另列 MAE 未升但明显变化占比上升的组。
  const focus=rows.filter(r=>r.focus).sort((a,b)=>b.gap-a.gap);
  const rest=rows.filter(r=>!r.focus).sort((a,b)=>b.change-a.change);
  for(const r of [...focus,...rest]) {
    const {key,base:a,prev:b,prior:e,baseline:c,now,failed}=r;
    if(rows.length===96&&!r.focus&&!failed&&now.changed<=c.changed)continue;
    const status=failed?'未达成':r.focus?'已低于退步前':now.changed>c.changed?'变化占比上升':'未回退';
    console.log(r.focus?'重点':'其他',key,status,'MAE',[a,b,e,c,now].map(s=>s.mae.toFixed(2)).join(' → '),
      '较首轮',delta(r.gap),'较上轮',delta(now.mae-c.mae),'明显变化',[a,b,e,c,now].map(s=>s.changed.toFixed(2)+'%').join(' → '),
      now.exact?'逐像素一致':r.lost?'失去逐像素一致':'像素不同');
  }
  const failed=rows.filter(r=>r.failed).length;
  if(focus.length)console.log('重点组严格改善',focus.filter(r=>!r.failed).length+'/'+focus.length);
  if(rest.length)console.log('其他回退',rest.filter(r=>r.failed).length+'/'+rest.length);
  if(failed)process.exitCode=1;
}

run(process.argv.slice(2)).catch(error=>{ console.error(error.message); process.exitCode=2; });
