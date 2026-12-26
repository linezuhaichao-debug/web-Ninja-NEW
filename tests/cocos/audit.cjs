'use strict';
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const { check } = require('./player.cjs');

const ids = [0,1,2,3,4,5,7,8,9,10,11];
const routes = ['records','wallet','gear','forge','maps','battle','collection','victory','defeat'];
const url = pathToFileURL(path.resolve('docs/cocos-wechat/audit.html'));

/** @param page 离线验收页。@param frame 期望的角色、阶段及采样指标。@returns 无。核对实际解码的图和原图链接。 */
async function verifyFrame(page, frame) {
  const { id, shot, elapsed, mae, changed } = frame;
  const key = id+'-'+shot;
  const current = await page.evaluate(async () => {
    const images = await Promise.all(['web','cocos'].map(async side => {
      const link = document.getElementById(side);
      const img = link.querySelector('img');
      await img.decode();
      return [link.href, img.currentSrc, img.naturalWidth, img.naturalHeight];
    }));
    return { id:+document.querySelector('#actor').value, shot:document.querySelector('#phase').selectedIndex+1,
      text:document.querySelector('#frame').textContent, images };
  });
  assert([elapsed,mae,changed].every(Number.isFinite), key+' 采样指标缺失');
  assert.deepEqual([current.id,current.shot],[id,shot],key);
  assert.equal(current.text,'觉醒后 '+elapsed+' 秒　RGB 平均绝对误差 '+mae+'　任一通道差值超过 32 的像素占 '+changed+'%',key);
  for (const [index,side] of ['web','cocos'].entries()) {
    const src = new URL('preview/awake/'+side+'-'+key+'.webp',url).href;
    assert.deepEqual(current.images[index],[src,src,390,844],side+' '+key);
  }
}

/** @param page 离线验收页。@param frames 两端觉醒对照数据。@returns 无。单独切换角色和阶段，检查跨角色及首尾循环。 */
async function verifyAwakening(page, frames) {
  const actors = frames.filter(f=>f.shot===1);
  assert.equal(frames.length,33);
  assert.deepEqual(actors.map(f=>f.id).sort((a,b)=>a-b),ids);
  assert.deepEqual(await page.locator('#actor option').allTextContents(),actors.map(f=>f.name+' · '+f.title));
  assert.deepEqual(await page.locator('#phase option').allTextContents(),['特写','揭幕','命中']);
  await verifyFrame(page,actors[0]);
  for (const {id} of actors) {
    await page.selectOption('#actor',String(id));
    for (const shot of [1,2,3]) {
      if (shot>1) await page.selectOption('#phase',{index:shot-1});
      const frame = frames.find(f=>f.id===id && f.shot===shot);
      assert(frame,'缺少觉醒帧 '+id+'-'+shot);
      await verifyFrame(page,frame);
    }
    if (id!==actors.at(-1).id) await page.selectOption('#phase',{index:0});
  }
  await page.click('#next');
  await verifyFrame(page,actors[0]);
  await page.click('#next');
  await verifyFrame(page,frames.find(f=>f.id===actors[0].id && f.shot===2));
}

/** @param page 离线验收页。@param selector 表格所在容器。@returns 界面上按行排列的数据单元格，不含表头。 */
function rows(page, selector) {
  return page.locator(selector+' tr:has(td)').evaluateAll(list=>list.map(tr=>Array.from(tr.cells,c=>c.textContent)));
}

/** @param page 离线验收页。@param report 单个尺寸的报告。@returns 无。按原始步骤重新统计，点按中含指令表外的操作。 */
async function verifySummary(page, { routes:groups, summary:s }) {
  const steps = Object.values(groups).flat();
  const taps = steps.filter(r=>r.target);
  assert.equal(s.taps,taps.length);
  assert.equal(s.inputs,steps.filter(r=>r.action==='input').length);
  assert.equal(s.swipes,steps.filter(r=>r.action==='swipe').length);
  const counts = Object.entries(s.counts);
  assert.equal(s.commands,counts.length);
  assert.equal(s.covered,counts.filter(([,n])=>n>0).length);
  for (const [key,n] of counts) {
    assert.equal(n,taps.filter(r=>r.action.split(':')[0]===key).length,key+' 点按次数');
  }
  assert.equal(await page.textContent('#counts'),counts.map(([key,n])=>key+' × '+n).join('　'));
}

/** @param page 离线验收页。@param width 设备宽度。@param data 离线报告。@returns 九条路线实际显示的总步数。 */
async function verifyRecords(page, width, data) {
  await page.setViewportSize({width,height:width===390?844:640});
  await page.selectOption('#size',String(width));
  const { routes:groups, summary:s, portraits } = data[width];
  assert.deepEqual(Object.keys(groups).sort(),[...routes].sort());
  await verifySummary(page,data[width]);
  assert.deepEqual(portraits.map(r=>r.id).sort((a,b)=>a-b),ids);
  assert(portraits.every(r=>r.frames===8 && r.bones>0 && r.distance<.01 && r.rotation<.0001));
  const names = new Map(data.frames.map(f=>[f.id,f.name]));
  assert.deepEqual(await rows(page,'#posesTable'),portraits.map(r=>[
    names.get(r.id),String(r.frames),String(r.bones),r.distance.toFixed(6),r.rotation.toExponential(3)
  ]),width+' 立绘表');
  let total = 0;
  for (const route of routes) {
    await page.selectOption('#route',route);
    const steps = groups[route], actual = await rows(page,'#result');
    const label = width+' '+route;
    assert(steps.length,label+' 无操作记录');
    assert.equal(actual.length,steps.length,label);
    for (const [i,r] of steps.entries()) {
      assert.deepEqual(actual[i],[String(i+1),r.action+(r.disabled?'（已禁用）':''),
        r.html?.join(', ')||'—',r.cocos?.join(', ')||'—',r.modal||'—',r.target||r.value||'—'],label+' 第 '+(i+1)+' 步');
    }
    assert.equal(await page.textContent('#summary'),'当前尺寸共 '+s.steps+' 步，含 '+s.taps+' 次点按、'+s.inputs+
      ' 次输入和 '+s.swipes+' 次横滑。覆盖 '+s.covered+' / '+s.commands+' 类点击指令。当前路线 '+actual.length+' 步。',label);
    total += actual.length;
  }
  assert.equal(total,s.steps,width+' 总步数');
  return total;
}

/** @param browser 无头 Chrome。@returns 无。使用本地文件和离线网络环境验证交付目录可独立打开。 */
async function run(browser) {
  const page = await browser.newPage({offline:true,viewport:{width:390,height:844}});
  const errors = [];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(url.href);
  const data = await page.evaluate(()=>window.auditData);
  assert(data,'未加载 preview/audit.js');
  await verifyAwakening(page,data.frames);
  assert.deepEqual(await page.locator('#route option').evaluateAll(opts=>opts.map(o=>o.value)),routes);
  const large = await verifyRecords(page,390,data);
  const small = await verifyRecords(page,360,data);
  assert.deepEqual(errors,[]);
  console.log('离线验收通过，33 对觉醒图及切帧，双尺寸各 9 条路线',large,'+',small,'步，各 11 组立绘');
}

check(run).catch(error=>{ console.error(error); process.exitCode=1; });
