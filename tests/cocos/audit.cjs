'use strict';
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const { check } = require('./player.cjs');
const { verifyOperations } = require('./actions.cjs');
const { verifyWatch } = require('../../tools/cocos/skin/audit.cjs');

const ids = [0,1,2,3,4,5,7,8,9,10,11];
const routes = ['records','wallet','gear','forge','maps','battle','collection','victory','defeat'];
const url = pathToFileURL(path.resolve('docs/cocos-wechat/audit.html'));

/** @param page 离线验收页。@param width 采样屏宽。@param frame 期望的角色、阶段及采样指标。@returns 无。核对实际解码的图和原图链接。 */
async function verifyFrame(page, width, frame) {
  const { id, shot, elapsed, mae, changed } = frame;
  const key = id+'-'+shot;
  const current = await page.evaluate(async () => {
    const images = await Promise.all(['web','cocos'].map(async side => {
      const link = document.getElementById(side);
      const img = link.querySelector('img');
      await img.decode();
      return [link.href, img.currentSrc, img.naturalWidth, img.naturalHeight];
    }));
    return { width:+document.querySelector('#frameSize').value, jump:document.querySelector('#differences').value,
      id:+document.querySelector('#actor').value, shot:document.querySelector('#phase').selectedIndex+1,
      text:document.querySelector('#frame').textContent, images };
  });
  assert([elapsed,mae,changed].every(Number.isFinite), key+' 采样指标缺失');
  assert.deepEqual([current.width,current.id,current.shot],[width,id,shot],key);
  assert.equal(current.jump,frame.exact?'':key,width+' 误差跳转 '+key);
  assert.equal(current.text,'觉醒后 '+elapsed+' 秒　RGB 平均绝对误差 '+mae+'　任一通道差值超过 32 的像素占 '+changed+'%',key);
  for (const [index,side] of ['web','cocos'].entries()) {
    const folder = width===390?'awake':'awake360';
    const src = new URL('preview/'+folder+'/'+side+'-'+key+'.webp',url).href;
    assert.deepEqual(current.images[index],[src,src,width,width===390?844:640],side+' '+width+' '+key);
  }
}

/** @param page 离线验收页。@param width 采样屏宽。@param frames 两端觉醒对照数据。@returns 无。单独切换角色和阶段，检查跨角色及首尾循环。 */
async function verifyAwakening(page, width, frames) {
  const actors = frames.filter(f=>f.shot===1);
  const verify = frame=>verifyFrame(page,width,frame);
  assert.equal(frames.length,33);
  assert.deepEqual(actors.map(f=>f.id).sort((a,b)=>a-b),ids);
  assert.deepEqual(await page.locator('#actor option').allTextContents(),actors.map(f=>f.name+' · '+f.title));
  assert.deepEqual(await page.locator('#phase option').allTextContents(),['特写','揭幕','命中']);
  await verify(actors[0]);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),width+' 觉醒对照横向溢出');
  await page.click('#prev');
  await verify(frames.find(f=>f.id===actors.at(-1).id && f.shot===3));
  await page.click('#next');
  await verify(actors[0]);
  for (const {id} of actors) {
    await page.selectOption('#actor',String(id));
    for (const shot of [1,2,3]) {
      if (shot>1) await page.selectOption('#phase',{index:shot-1});
      const frame = frames.find(f=>f.id===id && f.shot===shot);
      assert(frame,'缺少觉醒帧 '+id+'-'+shot);
      await verify(frame);
    }
    if (id!==actors.at(-1).id) await page.selectOption('#phase',{index:0});
  }
  await page.click('#next');
  await verify(actors[0]);
  await page.click('#next');
  await verify(frames.find(f=>f.id===actors[0].id && f.shot===2));
  assert(frames.every(r=>typeof r.exact==='boolean' && (!r.exact||(!r.mae&&!r.changed))),'缺少无损对比结论');
  const different=frames.filter(f=>!f.exact).sort((a,b)=>b.mae-a.mae);
  assert.equal(await page.textContent('#pixelStatus'),'共 '+frames.length+' 组采样，逐像素相同 '+(frames.length-different.length)+
    ' 组，仍有差异 '+different.length+' 组。采样不覆盖整段动画。');
  assert.deepEqual(await page.locator('#differences option').evaluateAll(opts=>opts.map(o=>o.value)),
    ['',...different.map(f=>f.id+'-'+f.shot)]);
  const phases=['特写','揭幕','命中'];
  assert.deepEqual((await page.locator('#differences option').allTextContents()).slice(1),
    different.map(f=>f.name+' · '+phases[f.shot-1]+'　误差 '+f.mae));
  if(different.length) {
    await page.selectOption('#differences',{index:1});
    await verify(different[0]);
  }
}

/** @param page 离线验收页。@param data 报告。@returns 无。两档逐帧独立检查，跨尺寸保留时刻，不联动操作和广告筛选。 */
async function verifyFrameSizes(page,data) {
  const {frames,frames360}=data;
  assert(Array.isArray(frames360),'缺少 360 × 640 觉醒采样');
  assert.deepEqual(await page.locator('#frameSize option').allTextContents(),['390 × 844','360 × 640']);
  assert.equal(await page.inputValue('#frameSize'),'390');
  const timeline=rows=>rows.map(({id,shot,elapsed,name,title})=>[id,shot,elapsed,name,title])
    .sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  assert.deepEqual(timeline(frames360),timeline(frames),'双尺寸采样时刻或角色不一致');
  const controls=()=>page.evaluate(()=>['size','route','watchSize'].map(key=>document.getElementById(key).value));
  const original=await controls();
  await verifyAwakening(page,390,frames);
  // 使用非首个角色的命中帧切换，防止切换后回到第一帧而误判为保留选择。
  const last=frames.filter(f=>f.shot===1).at(-1).id;
  await page.selectOption('#actor',String(last));
  await page.selectOption('#phase',{index:2});
  await page.setViewportSize({width:360,height:640});
  await page.selectOption('#frameSize','360');
  await verifyFrame(page,360,frames360.find(f=>f.id===last&&f.shot===3));
  assert.deepEqual(await controls(),original);
  await page.click('#next');
  await verifyAwakening(page,360,frames360);
  const id=+await page.inputValue('#actor');
  const shot=await page.locator('#phase').evaluate(el=>el.selectedIndex+1);
  await page.selectOption('#frameSize','390');
  await verifyFrame(page,390,frames.find(f=>f.id===id&&f.shot===shot));
  assert.deepEqual(await controls(),original);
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

/** @param report 已通过完整性校验的报告。@returns 无。仅破坏内存副本，验证重复节点、错序及缺失字段不会被当作正常记录。 */
async function verifyRejections(report) {
  const changes=[
    r=>r.collection.splice(4,1),
    r=>{r.collection[2]=r.collection[3];},
    r=>{r.collection[4].target='Game/Profile/Back';},
    r=>{r.collection[4].action='select:1';},
    r=>{r.wallet.find(s=>s.action==='input').value='0';},
    r=>{r.gear.find(s=>s.action==='swipe').direction=1;},
    r=>{delete r.wallet.find(s=>s.disabled).disabled;},
    r=>{delete r.gear[1].html;},
    r=>{r.gear[1].size=[0,0];}
  ];
  for(const mutate of changes) {
    const copy=structuredClone(report.routes);
    mutate(copy);
    await assert.rejects(verifyOperations(copy,report.summary),{code:'ERR_ASSERTION'},String(mutate));
  }
  await assert.rejects(verifyOperations(report.routes,{...report.summary,covered:-1}),{code:'ERR_ASSERTION'});
}

/** @param page 离线验收页。@param width 设备宽度。@param data 离线报告。@returns 九条路线实际显示的总步数。 */
async function verifyRecords(page, width, data) {
  await page.setViewportSize({width,height:width===390?844:640});
  await page.selectOption('#size',String(width));
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'页面横向溢出 '+width);
  const { routes:groups, summary:s, portraits } = data[width];
  assert.deepEqual(Object.keys(groups).sort(),[...routes].sort());
  await verifyOperations(groups,s);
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
      const parameter=r.value!==undefined?JSON.stringify(r.value):({1:'下一页','-1':'上一页'})[r.direction];
      assert.deepEqual(actual[i],[String(i+1),r.action+(r.disabled?'（已禁用）':''),
        r.html?.join(', ')||'—',r.cocos?.join(', ')||'—',r.modal||'—',r.target||parameter||'—'],label+' 第 '+(i+1)+' 步');
    }
    assert.equal(await page.textContent('#summary'),'当前尺寸共 '+s.steps+' 步，含 '+s.taps+' 次点按、'+s.inputs+
      ' 次输入和 '+s.swipes+' 次横滑。覆盖 '+s.covered+' / '+s.commands+' 类点击指令。当前路线 '+actual.length+' 步。',label);
    total += actual.length;
  }
  assert.equal(total,s.steps,width+' 总步数');
  return total;
}

/** @param groups 原始操作数组。@returns 依原始步骤重新计算偏移与全局节点频次，不读取页面生成的统计对象。 */
function tapStats(groups) {
  const taps=Object.values(groups).flat().filter(r=>r.target);
  const counts=new Map();
  let shifted=0,max=0,total=0,outside=0;
  const moved=new Set();
  for(const r of taps) {
    const [dx,dy]=r.html.map((v,i)=>r.cocos[i]-v);
    const distance=Math.sqrt(dx*dx+dy*dy);
    total+=distance;
    max=Math.max(max,distance);
    counts.set(r.target,1+(counts.get(r.target)||0));
    if(distance) { shifted++; moved.add(r.target); }
    if(!r.inside) outside++;
  }
  return {shifted,counts,max,outside,mean:total/taps.length,moved:moved.size,n:taps.length,
    repeated:[...counts.values()].filter(n=>n>1).length};
}

/** @param page 浏览器。@param data 原始离线日志。@returns 两档偏移次数。逐步核对两档坐标、重复次数、排序、禁用、搜索及空结果。 */
async function verifyOffsets(page,data) {
  const stats=[tapStats(data[390].routes),tapStats(data[360].routes)];
  for(const [index,s] of stats.entries()) {
    const card=page.locator('#stats p').nth(index);
    assert.equal(await card.locator('strong').textContent(),(index?'360 × 640':'390 × 844')+'　偏移 '+s.shifted+' / '+s.n+' 次');
    assert.equal(await card.locator('small').textContent(),'平均 '+s.mean.toFixed(2)+' px · 最大 '+s.max.toFixed(2)+' px · 热区外 '+s.outside+' 次');
    assert((await card.textContent()).endsWith(s.counts.size+' 个节点 · '+s.moved+' 个偏移 · '+s.repeated+' 个重复'));
  }
  const labels=await page.locator('#route option').allTextContents();
  const entries=[];
  for(const [j,route] of routes.entries()) {
    for(const [i,a] of data[390].routes[route].entries()) {
      const b=data[360].routes[route][i];
      for(const k of ['action','target','value','direction','disabled','modal','tab']) {
        assert.equal(a[k],b[k],route+' 第 '+(i+1)+' 步，双尺寸 '+k+' 不一致');
      }
      if(!a.target)continue;
      const d=[a,b].map(r=>r.html.map((n,k)=>r.cocos[k]-n));
      const dist=d.map(([x,y])=>Math.sqrt(x*x+y*y));
      const count=stats.map(s=>s.counts.get(a.target));
      const cells=[a.action+(a.disabled?'（已禁用）':''),
        ...d.map((pair,k)=>pair.map(v=>v>0?'+'+v:String(v)).join(', ')+' · '+dist[k].toFixed(2)),
        labels[j]+' · '+(i+1),count.join(' / '),a.target,
        ...[a,b].map(r=>r.size.join('×')+(r.inside?'':'（热区外）'))];
      entries.push({cells,route,dist,max:Math.max(...dist),repeat:count.some(n=>n>1),
        outside:!a.inside||!b.inside,disabled:a.disabled,target:a.target});
    }
  }
  const verify=async (list,label)=>{
    const actual=await rows(page,'#offsets');
    assert.equal(actual.length,list.length,label);
    for(const [i,r] of list.entries())assert.deepEqual(actual[i],r.cells,label+' '+r.cells[3]);
  };
  await verify([...entries].sort((a,b)=>b.max-a.max),'最大距离优先');
  await page.selectOption('#order','step');
  await verify(entries,'全部点按');
  const filters={shift:r=>r.max>0,zero:r=>r.dist.every(d=>d===0),390:r=>r.dist[0]>0,360:r=>r.dist[1]>0,repeat:r=>r.repeat,
    outside:r=>r.outside,disabled:r=>r.disabled,different:()=>false};
  for(const [key,match] of Object.entries(filters)) {
    await page.selectOption('#filter',key);
    const hits=entries.filter(match);
    await verify(hits,key);
    assert.equal(await page.isVisible('#offsets'),hits.length>0,key+' 明细显示');
    const status=await page.textContent('#shown');
    assert(status.includes(hits.length+' / '+entries.length+' 步'),key+' 计数');
    assert.equal(status.includes('没有符合条件的点按'),hits.length===0,key+' 空结果');
  }
  await page.selectOption('#filter','repeat');
  await page.selectOption('#scope','collection');
  await page.fill('#search','profile/pose');
  const pose=entries.filter(r=>r.route==='collection'&&r.repeat&&r.target.toLowerCase().includes('profile/pose'));
  assert(pose.length>1);
  await verify(pose,'重复点按不可合并');
  await page.fill('#search','__absent__');
  await verify([],'无匹配');
  assert.match(await page.textContent('#shown'),/没有符合条件的点按/);
  return stats.map(s=>s.shifted);
}

/** @param page 离线页。@param data 报告数据。@returns 无。按真实记录逐项核对补测信息及常规路线的统计边界。 */
async function verifyAds(page,data) {
  assert.deepEqual(Object.keys(data.watch).sort(),['360','390']);
  assert.match(await page.textContent('#watchNote'),/模拟微信广告回调，未请求真实广告/);
  const normal=await page.textContent('#summary');
  const counts=await page.textContent('#stats');
  const coverage=[];
  for(const width of [390,360]){
    const w=verifyWatch(width,data.watch[width]),s=data[width].summary;
    for(const tap of w.touches)assert.deepEqual(tap.cocos,tap.html,width+' 广告路径中心变化 '+tap.target);
    assert.equal(s.counts.watchAd,0);
    assert.deepEqual(s.missing,['watchAd']);
    const taps=w.touches.filter(t=>t.action==='watchAd');
    coverage.push([width+' × '+w.height,s.covered+' / '+s.commands,taps.length+' 次',w.touches.length+' 次']);
    await page.setViewportSize({width,height:w.height});
    await page.selectOption('#watchSize',String(width));
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),width+' 补测表溢出页面');
    const {created,loads,shows,closes}=w.signals;
    assert.equal(await page.textContent('#watchSummary'),'初始红玉 '+w.initial+'，关闭钱包后顶栏显示 '+w.header+
      '。模拟组件创建 '+created+' 次、加载 '+loads+' 次、展示 '+shows+' 次。');
    const state=['cancelled','paid','duplicate','restored'].map((key,i)=>{
      const item=w[key],timer=[w.early,w.complete][i];
      return [['提前退出','观看完成','重复关闭','重启后再开钱包'][i],String(item.rubies),String(item.lastAd),
        String(item.revision),i<3?String(closes[i]):'—',timer?timer.seconds.join(' → '):'—',timer?timer.elapsedMs+' ms':'—'];
    });
    assert.deepEqual(await rows(page,'#watchState'),state);
    assert.deepEqual(await rows(page,'#watchTaps'),w.touches.map((t,i)=>
      [String(i+1),t.action,t.html.join(', '),t.cocos.join(', '),t.target]));
    for(const change of [v=>v.cancelled.rubies++,v=>v.duplicate.revision++,v=>v.complete.seconds.pop(),
      v=>v.signals.closes[0]=true,v=>v.touches.splice(1,1),v=>v.restored.lastAd--]) {
      const invalid=structuredClone(w);
      change(invalid);
      assert.throws(()=>verifyWatch(width,invalid),{code:'ERR_ASSERTION'});
    }
  }
  assert.deepEqual(await rows(page,'#watchCoverage'),coverage);
  assert.equal(await page.textContent('#summary'),normal);
  assert.equal(await page.textContent('#stats'),counts);
}

/** @param page 验收页。@param clips 原版骨架逐片段结果。@returns 无。只核对数据与显示，不代替实机动画验收。 */
async function verifyClips(page,clips) {
  assert.equal(new Set(clips.map(r=>r.asset)).size,37);
  assert.equal(new Set(clips.map(r=>r.asset+'/'+r.clip)).size,129);
  assert.equal(clips.length,129);
  assert(clips.every(c=>Number.isInteger(c.keys)&&c.keys>=0));
  assert.deepEqual(await rows(page,'#clipTable'),clips.map(c=>[c.asset,c.clip,String(c.keys)]));
  assert.equal(await page.textContent('#clipCount'),'展开 37 份骨架的 129 个动作，共 '+clips.reduce((n,c)=>n+c.keys,0)+' 个时间键');
}

/** @param browser 无头 Chrome。@returns 无。使用本地文件和离线网络环境验证交付目录可独立打开。 */
async function run(browser) {
  const page = await browser.newPage({offline:true,viewport:{width:390,height:844}});
  const errors = [];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(url.href);
  const data = await page.evaluate(()=>window.auditData);
  assert(data,'未加载 preview/audit.js');
  await verifyFrameSizes(page,data);
  assert.deepEqual(await page.locator('#route option').evaluateAll(opts=>opts.map(o=>o.value)),routes);
  const large = await verifyRecords(page,390,data);
  const small = await verifyRecords(page,360,data);
  await verifyRejections(data[390]);
  const shifted=await verifyOffsets(page,data);
  assert.deepEqual(shifted,[0,0],'双尺寸点按中心偏移，请到离线报告查看对应路线和节点');
  await verifyAds(page,data);
  await verifyClips(page,data.clips);
  assert.deepEqual(errors,[]);
  const different=[data.frames,data.frames360].map(frames=>frames.filter(r=>!r.exact).length);
  console.log('离线页核对通过，双尺寸各 9 条路线',large,'+',small,'步，各 11 组立绘，129 个动作。');
  console.log('实测差异仍单列，390 / 360 取整中心偏移',shifted.join(' / '),'次，觉醒帧像素不同',different.join(' / '),'组，各采样 33 组。');
}

check(run).catch(error=>{ console.error(error); process.exitCode=1; });
