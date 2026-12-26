'use strict';
const { chromium } = require(require.resolve('playwright-core', { paths: [process.cwd(), '.test'] }));
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const assert = require('node:assert/strict');
const scenes = require('../../design/ui-review/10-match/screens.json');

/** @param page 离线对照页。@returns 无。以原版清单逐一检查屏号、两个视口和 PNG 指标，排序不得丢失同分行。 */
async function verifyList(page) {
  const report=await page.evaluate(()=>window.pixelReport);
  const ids=Object.keys(scenes);
  // 旧清单和原版页面共用屏号；页面里的部分中文标题已更新，必须沿用页面名。
  const labels=await page.evaluate(()=>screens);
  assert.equal(ids.length,48);
  assert.deepEqual(Object.keys(labels),ids);
  assert.deepEqual(Object.keys(report).sort(),['360','390']);
  for(const width of [390,360])assert.deepEqual(Object.keys(report[width]),ids);
  const rows=[];
  for(const id of ids)for(const width of [390,360]) {
    const r=report[width][id];
    assert(Number.isFinite(r.mae)&&r.mae>=0&&r.mae<=255);
    assert(Number.isFinite(r.changed)&&r.changed>=0&&r.changed<=100);
    assert.equal(typeof r.exact,'boolean');
    if(r.exact)assert.deepEqual([r.mae,r.changed],[0,0]);
    rows.push({...r,key:id+'-'+width,cells:[id+'　'+labels[id],width===390?'390 × 844':'360 × 640',
      'MAE '+r.mae.toFixed(2),'明显 '+r.changed.toFixed(2)+'%',r.exact?'逐像素一致':'有差异']});
  }
  assert.equal(await page.textContent('#summary'),'差异列表 · 96 组　逐像素一致 '+rows.filter(r=>r.exact).length+' 组');
  assert.equal(await page.locator('#differences').evaluate(el=>el.open),false);
  await page.click('#summary');
  assert.equal(await page.inputValue('#sort'),'mae');
  for(const by of ['mae','changed','id']) {
    await page.selectOption('#sort',by);
    const actual=await page.locator('#pairs button').evaluateAll(buttons=>buttons.map(b=>[
      b.dataset.pair,...Array.from(b.children,c=>c.textContent)
    ]));
    const sorted=by==='id'?rows:rows.slice().sort((a,b)=>b[by]-a[by]);
    assert.deepEqual(actual,sorted.map(r=>[r.key,...r.cells]),by+' 排序或指标不符');
  }
  await page.click('#summary');
}

/** @param page 对照页。@returns 无。在两种手机宽度下交叉选择不同尺寸和场景，核对当前行、链接、图片与叠图。 */
async function verifyNavigation(page) {
  await page.click('#toggle');
  for(const [viewport,width,id] of [[360,390,'17R'],[390,360,'02L']]) {
    await page.setViewportSize({width:viewport,height:viewport===390?844:640});
    await page.click('#summary');
    await page.selectOption('#sort','id');
    const key=id+'-'+width;
    assert(await page.evaluate(()=>{
      const list=document.getElementById('pairs');
      return document.documentElement.scrollWidth<=innerWidth && list.scrollWidth<=list.clientWidth &&
        Array.from(list.children).every(el=>el.getBoundingClientRect().height>=44);
    }),'手机列表横向溢出或点击区过小 '+viewport);
    await page.click('#pairs [data-pair="'+key+'"]');
    assert.equal(await page.locator('#differences').evaluate(el=>el.open),false);
    assert.equal(await page.inputValue('#scene'),id);
    assert.equal(await page.inputValue('#size'),String(width));
    assert.equal(new URL(page.url()).hash,'#'+key);
    assert.equal(await page.locator('section.overlay').evaluate(el=>el.style.maxWidth),width+'px');
    for(const [selector,dir] of [['#web','preview/web/'],['#creator','preview/']]) {
      const src=dir+width+'/'+id+'.webp';
      assert.equal(await page.getAttribute(selector,'href'),src);
      const actual=await page.locator(selector+' img').evaluate(async img=>{
        await img.decode();
        return [img.getAttribute('src'),img.naturalWidth,img.naturalHeight];
      });
      assert.deepEqual(actual,[src,width,width===390?844:640]);
    }
    await page.click('#summary');
    await page.selectOption('#sort','mae');
    await page.click('#locate');
    const current=page.locator('#pairs [aria-current="true"]');
    assert.equal(await current.getAttribute('data-pair'),key);
    assert(await current.evaluate(el=>{
      const row=el.getBoundingClientRect(),box=el.parentElement.getBoundingClientRect();
      return el===document.activeElement&&row.top>=box.top-1&&row.bottom<=box.bottom+1;
    }),'当前画面未定位 '+key);
    await page.click('#summary');
  }
}

/** @param page 保留上一步排序及叠图的页面。@returns 无。核对原 7 组、当前报告和每行的实际跳转。 */
async function verifyRechecks(page) {
  // 从 3d07e97 和 567a3bc 的 preview/metrics.js 逐项对比得到，离线运行时无需 Git 历史。
  const history = [
    ['07L',390,'8.76','11.62'],['07C',390,'10.20','10.25'],['13L',390,'11.19','13.68'],
    ['15L',390,'5.06','5.23'],['15C',390,'8.21','8.22'],['16R',390,'8.93','9.09'],['16R',360,'8.45','8.59']
  ];
  const {report,labels}=await page.evaluate(()=>({report:window.pixelReport,labels:screens}));
  assert.equal(await page.locator('#rechecks button').count(),history.length);
  for(const [id,width,before,previous] of history) {
    const key=id+'-'+width,height=width===390?844:640;
    await page.setViewportSize({width,height});
    await page.click('#regressions summary');
    const row=page.locator('#rechecks [data-pair="'+key+'"]');
    assert.deepEqual(await row.locator('span').allTextContents(),[
      id+'　'+labels[id]+' · '+width+' × '+height,'回退前 '+before,'上版 '+previous,'当前 '+report[width][id].mae.toFixed(2)
    ]);
    assert(await row.evaluate(el=>el.getBoundingClientRect().height>=44&&document.documentElement.scrollWidth<=innerWidth),key);
    await row.click();
    assert.equal(await page.inputValue('#scene'),id);
    assert.equal(await page.inputValue('#size'),String(width));
    assert.equal(new URL(page.url()).hash,'#'+key);
    assert.equal(await page.locator('#regressions').evaluate(el=>el.open),false);
    assert.equal(await page.getAttribute('#pairs [aria-current]','data-pair'),key);
    assert.equal(await row.getAttribute('aria-current'),'true');
    assert.equal(await page.locator('section.overlay').evaluate(el=>el.style.getPropertyValue('--cut')),'35%');
    assert.equal(await page.inputValue('#sort'),'mae');
    assert.equal(await page.getAttribute('#creator','href'),'preview/'+width+'/'+id+'.webp');
  }
}

/** @returns 无。以另一台电脑直接双击 HTML 的方式核对图片、指标、页码、叠图和切换尺寸。 */
async function verify() {
  const browser = await chromium.launch({ channel:'chrome' });
  try {
    const page = await browser.newPage({offline:true});
    const errors = [];
    page.on('pageerror',err => errors.push(err.message));
    await page.goto(pathToFileURL(path.resolve('docs/cocos-wechat/compare.html')).href);
    const result = await page.evaluate(async () => {
      const ids = Array.from(document.querySelector('#scene').options, opt=>opt.value);
      const out = [];
      for (const w of [390,360]) {
        const size = document.querySelector('#size');
        size.value = String(w);
        size.dispatchEvent(new Event('change'));
        for (const id of ids) {
          const scene = document.querySelector('#scene');
          scene.value = id;
          scene.dispatchEvent(new Event('change'));
          const images = Array.from(document.querySelectorAll('section img'));
          if (images.length !== 2) throw new Error('需要并排对照');
          for (const img of images) {
            await img.decode();
            if (img.naturalWidth!==w || img.naturalHeight!==(w===390?844:640)) throw new Error(img.src);
          }
          const row = window.pixelReport[w][id];
          const expected='平均误差 '+row.mae+'　任一通道差值超过 32 的像素占 '+row.changed+'%　'+(row.exact?'逐像素一致':'有差异');
          if (!Number.isFinite(row.mae) || document.querySelector('#metric').textContent!==expected) {
            throw new Error('指标缺失 '+w+'/'+id);
          }
          out.push({w,id});
        }
      }
      return out;
    });
    assert.equal(result.length,96);
    await page.click('#toggle');
    await page.locator('#mix').fill('35');
    assert.equal(await page.locator('section.overlay').evaluate(el=>el.style.getPropertyValue('--cut')),'35%');
    await page.click('#toggle');
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.locator('#scene').inputValue(),'01');
    await verifyList(page);
    await verifyNavigation(page);
    await verifyRechecks(page);
    assert.deepEqual(errors,[]);
    console.log('离线对照 96 组图片、分辨率、指标、叠图操作、排序、跨尺寸定位和复查原 7 组通过');
  } finally { await browser.close(); }
}
verify().catch(error=>{console.error(error);process.exitCode=1;});
