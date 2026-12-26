'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const sharp = require(path.resolve('cocos/local/packer/node_modules/sharp'));
const { open } = require('../../tools/cocos/skin/source.cjs');
const { check, player } = require('./player.cjs');

const name = process.argv[2];
assert(/^[a-z0-9][a-z0-9_-]*$/i.test(name || ''), '请指定独立目录名，如 node tests/cocos/sharpness.cjs match-k');
const dir = path.resolve('cocos/local/sharpness', name);
const viewports = [[390,844,2], [393,852,2], [442,876,1]];
const scenes = { '02L': '忍者', '07L': '月隐之境' };
const labels = { cards:'前景卡片', text:'卡片文字与标志', title:'页标题', nav:'底部导航', full:'全屏' };
const round = n => +n.toFixed(3);

/** @returns 当前浏览器视口、DPR 与可见画布的真实缓冲尺寸，DOM 页不假定有画布。 */
function resolution() {
  const canvases = [];
  for (const el of document.querySelectorAll('canvas')) {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height || getComputedStyle(el).visibility === 'hidden') continue;
    canvases.push({ id:el.id, css:[r.width,r.height], pixels:[el.width,el.height],
      scale:[el.width/r.width,el.height/r.height] });
  }
  return { viewport:[innerWidth,innerHeight], dpr:devicePixelRatio, canvases };
}

/** @param id 手册页编号。@returns HTML 实测的可见区域和场景档。坐标以设备像素计，扣除滚动裁切。 */
function reference(id) {
  const roster = id === '02L';
  const screen = { left:0, top:0, right:innerWidth, bottom:innerHeight };
  const region = selector => Array.from(document.querySelectorAll(selector), el => {
    const r = el.getBoundingClientRect();
    const clip = el.closest('.scrollPaper')?.getBoundingClientRect() || screen;
    return [Math.max(r.left,clip.left,0),Math.max(r.top,clip.top,0),
      Math.min(r.right,clip.right,innerWidth),Math.min(r.bottom,clip.bottom,innerHeight)]
      .map(v => Math.round(v*devicePixelRatio));
  }).filter(([x,y,u,v]) => x<u && y<v);
  const areas = {
    cards:region(roster ? '.rosterCard' : '.roadCard'),
    text:region(roster ? '.cardLine, .teamSeal' : '.roadName, .roadClear, .roadChallenge, .roadLock'),
    title:region('.menuTitle'), nav:region('#app > nav'),
    full:[[0,0,innerWidth*devicePixelRatio,innerHeight*devicePixelRatio]]
  };
  return { areas, progress:s, multiple };
}

/** @param ui 原生预览页面。@param id 屏号。@param state 来自当前 HTML 页面的临时档。
 * @returns 无。只替换测试会话读取的进度，页面仍由实际导航逻辑渲染。
 */
async function navigate(ui,id,state) {
  await ui.page.evaluate(({tab,progress,multiple}) => {
    const app = window.ccGame.find('Canvas').components.find(c=>c.play?.session).play;
    const read = app.session.read.bind(app.session);
    app.session.read = () => ({ ...read(), progress });
    app.multiple = multiple;
    app.navigate(tab);
  }, { tab:id==='02L'?0:4, progress:state.progress, multiple:state.multiple });
  await ui.wait(id==='02L'?'Game/Character0':'Game/Stage0');
  await ui.page.waitForTimeout(210);
  await ui.page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
}

/** @param page 实例。@param key 输出文件名。@param viewport CSS 宽、高与设备倍率。
 * @returns 原始截图和无缩放解码的 RGB。禁止以拉伸图片补足错误视口。
 */
async function capture(page,key,viewport) {
  const [w,h,d] = viewport;
  const info = await page.evaluate(resolution);
  assert.deepEqual([...info.viewport,info.dpr],viewport,key+' 实际视口不符');
  const png = await page.screenshot({ path:path.join(dir,key+'.png'), scale:'device', animations:'disabled' });
  const {data,info:raw} = await sharp(png).removeAlpha().toColourspace('srgb').raw().toBuffer({resolveWithObject:true});
  assert.deepEqual([raw.width,raw.height,raw.channels],[w*d,h*d,3],key+' 实际截图分辨率不符');
  return { png, data, info:{...info,screenshot:[raw.width,raw.height]} };
}

/** @param rgb 原始 RGB。@returns 逐像素亮度，供相邻差分使用。 */
function luminance(rgb) {
  const y = new Float32Array(rgb.length/3);
  for(let i=0;i<y.length;i++) y[i]=.2126*rgb[3*i]+.7152*rgb[3*i+1]+.0722*rgb[3*i+2];
  return y;
}

/** @param web,cocos 同分辨率真机视口截图。@param regions 原版屏幕矩形。
 * @returns 卡片、标签等区域分别统计，重叠像素只计一次。相邻差分不穿过选区边界。
 */
function measure(web,cocos,regions) {
  const [w,h] = web.info.screenshot;
  const a=web.data,b=cocos.data,la=luminance(a),lb=luminance(b);
  const mask = new Uint8Array(w*h),stats={};
  for(const [group,rects] of Object.entries(regions)) {
    assert(rects.length,group+' 无可见区域');
    mask.fill(0);
    for(const [left,top,right,bottom] of rects)
      for(let y=top;y<bottom;y++) mask.fill(1,y*w+left,y*w+right);
    let pixels=0,error=0,changed=0,pairs=0,webEnergy=0,cocosEnergy=0;
    const edge=(p,q)=>{
      if(!mask[q]) return;
      webEnergy+=(la[p]-la[q])**2;
      cocosEnergy+=(lb[p]-lb[q])**2;
      pairs++;
    };
    for(let p=0;p<mask.length;p++) {
      if(!mask[p]) continue;
      const i=p*3,r=Math.abs(a[i]-b[i]),g=Math.abs(a[i+1]-b[i+1]),blue=Math.abs(a[i+2]-b[i+2]);
      pixels++;
      error+=r+g+blue;
      if(Math.max(r,g,blue)>32) changed++;
      if(p%w) edge(p,p-1);
      if(p>=w) edge(p,p-w);
    }
    assert(pixels && pairs && webEnergy>0,group+' 参考图为空');
    stats[group]={ pixels,mae:round(error/(3*pixels)),changed:round(100*changed/pixels),
      webEdge:round(Math.sqrt(webEnergy/pairs)),cocosEdge:round(Math.sqrt(cocosEnergy/pairs)),
      relativeEdge:round(100*Math.sqrt(cocosEnergy/webEnergy)) };
  }
  return stats;
}

/** @param page 已显示忍者列表的 Creator 页面。@returns 同一段文字在三次尺寸变化中的纹理尺寸。
 * 只读游戏的 Label 和纹理。切换尺寸后等待画布匹配，避免把旧帧的尺寸记录为结果。
 */
async function checkResize(page) {
  const trace=[];
  for(const [width,height] of [[393,852],[442,876],[393,852]]) {
    await page.setViewportSize({width,height});
    // 浏览器修改画布尺寸和 Creator 下一次调度刷新不是同一步。高负载时按固定
    // 浏览器帧数取样可能读到旧纹理，等引擎报告倍率更新且刷新已结束再验证实际尺寸。
    await page.waitForFunction(() => {
      const canvas=document.getElementById('GameCanvas');
      const boot=window.ccGame.find('Canvas').components.find(c=>c.play?.session);
      return canvas.width===innerWidth*2 && canvas.height===innerHeight*2 &&
        boot && !boot.refreshPending && Math.abs(boot.labelScale-canvas.width/390)<1e-5;
    },undefined,{timeout:5000});
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(done)))));
    trace.push(await page.evaluate(()=>{
      const label=window.find('Game/Character0').getComponentsInChildren(window.ccGame.Label)
        .find(l=>l.enabledInHierarchy && l.node.name==='Name');
      const { width,height }=label.spriteFrame.texture;
      return [width,height];
    }));
  }
  assert(trace[1].every((n,i)=>n>trace[0][i]),'放大预览后仍沿用旧文字纹理');
  assert.deepEqual(trace[0],trace[2],'切回原尺寸时文字纹理未还原');
  return trace;
}

/** @param browser 隔离浏览器。@param viewport CSS 宽、高、设备像素比。@param rows 本次验收记录。
 * @returns 无。两页共用原版加载器，每次 Cocos 采集使用全新的临时会话。
 */
async function runViewport(browser,viewport,rows) {
  const [w,h,d]=viewport,source=await open(browser,w,d,h);
  const errors=[];
  source.page.on('pageerror',e=>errors.push(e.message));
  try {
    for(const id of Object.keys(scenes)) {
      const key=id+'-'+w+'x'+h+'@'+d+'x';
      await source.load(id);
      const state=await source.page.evaluate(reference,id);
      const web=await capture(source.page,key+'-web',viewport);
      assert.deepEqual(errors,[]);
      const ui=await player(browser,w,h,undefined,d);
      try {
        await ui.page.emulateMedia({reducedMotion:'reduce'});
        await ui.start();
        await navigate(ui,id,state);
        const cocos=await capture(ui.page,key+'-cocos',viewport);
        const canvas=cocos.info.canvases.find(c=>c.id==='GameCanvas');
        assert(canvas,key+' 缺少游戏画布');
        assert.deepEqual(canvas.pixels,[w*d,h*d],key+' 画布与预览分辨率不一致');
        if(w===393 && id==='02L') {
          cocos.info.labelResize=await checkResize(ui.page);
          console.log('393 → 442 → 393 角色名纹理',cocos.info.labelResize);
        }
        const stats=measure(web,cocos,state.areas);
        const [width,height]=web.info.screenshot;
        await sharp({create:{width:width*2,height,channels:3,background:'#101328'}})
          .composite([{input:web.png,left:0,top:0},{input:cocos.png,left:width,top:0}])
          .png().toFile(path.join(dir,key+'-pair.png'));
        rows.push({key,id,web:web.info,cocos:cocos.info,regions:state.areas,stats});
        console.log(key,'前景 MAE',stats.cards.mae,'边缘强度比',stats.cards.relativeEdge+'%');
      } finally { await ui.close(); }
    }
  } finally { await source.page.close(); }
}

/** @param rows 全部截图和指标。@returns 独立 HTML，本地查看原生像素和两端尺寸。 */
function report(rows) {
  const describe = o => 'DPR '+o.dpr+' · 截图 '+o.screenshot.join('×')+' · '+
    (o.canvases.map(c=>c.id+' '+c.pixels.join('×')+' · '+c.scale.map(round).join('×')+' 倍').join(' / ')||'DOM 排版');
  return `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
    <title>前景清晰度 · ${name}</title><style>
    body{max-width:1120px;margin:auto;padding:24px;background:#101328;color:#fff2cf;font:16px/1.6 system-ui}
    section{margin:24px 0 64px}h2,a{color:#ffca47}table{width:100%;text-align:right;border-collapse:collapse}
    th,td{padding:7px;border-bottom:1px solid #485c86}th:first-child,td:first-child{text-align:left}
    .scroll{overflow:auto}.pair{display:grid;grid-template-columns:1fr 1fr;gap:12px;min-width:650px}
    img{display:block;width:100%;margin-top:8px}a{text-underline-offset:3px}small{color:#93b8cd}
    </style><h1>转个忍者 · 前景清晰度 / ${name}</h1>
    <p>左为 HTML，右为 Cocos。点击单图查看原始像素。误差按原始截图计算，未做缩放或位置校正。</p>
    <p>MAE 为 RGB 通道平均绝对误差，明显差异为任一通道相差超过 32 的像素占比。边缘强度为相邻像素亮度差的均方根，强度比为 Cocos 除以 HTML。位置、内容和对比度也会影响这些指标。</p>
    ${rows.map(r=>`<section><h2>${scenes[r.id]} · ${r.key}</h2><div class="scroll"><table>
    <tr><th>区域</th><th>MAE</th><th>明显差异</th><th>HTML 边缘</th><th>Cocos 边缘</th><th>强度比</th></tr>
    ${Object.entries(r.stats).map(([k,s])=>`<tr><td>${labels[k]}</td><td>${s.mae}</td><td>${s.changed}%</td>
    <td>${s.webEdge}</td><td>${s.cocosEdge}</td><td>${s.relativeEdge}%</td></tr>`).join('')}</table>
    <p><a href="${r.key}-pair.png">打开等尺寸并排原图</a></p><div class="pair">
    ${['web','cocos'].map(side=>`<div>${side==='web'?'HTML':'Cocos'}<br><small>${describe(r[side])}</small>
    <a href="${r.key}-${side}.png"><img src="${r.key}-${side}.png" alt="${side} ${r.key}"></a></div>`).join('')}
    </div></div></section>`).join('')}</html>`;
}

check(async browser=>{
  fs.mkdirSync(dir,{recursive:true});
  const rows=[];
  for(const viewport of viewports) await runViewport(browser,viewport,rows);
  fs.writeFileSync(path.join(dir,'metrics.json'),JSON.stringify({name,build:process.env.COCOS_WEB_MOBILE||'cocos/build/web-mobile',rows},null,2));
  fs.writeFileSync(path.join(dir,'index.html'),report(rows));
  console.log(path.join(dir,'index.html'));
}).catch(e=>{console.error(e);process.exitCode=1;});
