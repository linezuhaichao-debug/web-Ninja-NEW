'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const sharp = require(path.resolve('cocos/local/packer/node_modules/sharp'));
const layers = require('./layers.cjs');
const { runChrome, open } = require('./source.cjs');
const work = path.resolve('cocos/local/parts');
fs.mkdirSync(work, { recursive: true });

/** @param input 透明 RGBA 图块。@param name 运行时图块标识。@returns 非透明包围盒，保留原页面锚点。 */
async function trim(input, name) {
  const { data, info: { width: w, height: h } } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let x = w, y = h, r = -1, b = -1;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    if (data[(j * w + i) * 4 + 3] <= 2) continue;
    x = Math.min(x, i); r = Math.max(r, i);
    y = Math.min(y, j); b = Math.max(j, b);
  }
  if (r < 0) return null;
  const width = r + 1 - x, height = b + 1 - y;
  assert(height < h || name === 'chances' || name === 'rulesList', name + ' 背景未分离');
  await sharp(input).extract({ top:y, left:x, width, height }).png().toFile(path.join(work, name + '.png'));
  return [x, y, width, height];
}

/**
 * 只显示一个控件，所有兄弟与祖先仅参与排版。动态内容、触摸区域和整页截图不导入工程。
 * @param page 真实 HTML 入口。@param selector 控件。@param hide 屏蔽的子节点。@param index 序号。
 * @returns 原生 CSS 栅格化的透明切片。
 */
async function isolate(page, selector, hide, index, long) {
  const dims = await page.evaluate(({ selector, hide, index, long }) => {
    document.getElementById('isolation')?.remove();
    document.querySelector('[data-cut]')?.removeAttribute('data-cut');
    const el = document.querySelectorAll(selector)[index];
    if (!el) throw new Error(selector + '[' + index + ']');
    el.dataset.cut = '';
    // 只保留底纹和边框，数量与卷名必须由对局实时绘制。
    if (selector === '.drawSummary' || selector === '.ownedScrolls') {
      el.style.setProperty('color','transparent','important');
      el.style.setProperty('text-shadow','none','important');
    }
    const style = document.createElement('style');
    style.id = 'isolation';
    style.textContent = [
      'html,body,#app { background:transparent!important; }',
      'html body #app,html body #app * { visibility:hidden!important; animation:none!important; transition:none!important }',
      'html body #app [data-cut],html body #app [data-cut] * { visibility:visible!important }',
      hide ? 'html body #app [data-cut] :is(' + hide + '){opacity:0!important}' : '',
    ].join('\n');
    document.head.append(style);
    const box = el.getBoundingClientRect();
    return { w: Math.round(box.width), h: Math.ceil(el.scrollHeight), x: Math.round(box.x), y: Math.round(box.y) };
  }, { selector, hide, index, long });
  await page.evaluate(async () => {
    await Promise.all([...document.images].map(i => i.decode()));
    await document.fonts.ready;
  });
  if (!long) return page.screenshot({ omitBackground: true });
  // 长图在原滚动窗口内分段绘制，避免改变组件的容器查询和字体。
  const parts = [];
  const { x, y, w, h } = dims;
  const step = 275;
  for (let pos = 0; pos < h; pos += step) {
    const actual = await page.evaluate(pos => { const el = document.querySelector('[data-cut]'); el.style.scrollBehavior = 'auto'; el.scrollTop = pos; return el.scrollTop; }, pos);
    parts.push({ input: await page.screenshot({ omitBackground: true, clip: { x, y:y+pos-actual, width: w, height: Math.min(step,h-pos) } }),
      top:pos, left:0 });
  }
  return sharp({ create:{width:w,height:h,channels:4,background:'#00000000'} }).composite(parts).png().toBuffer();
}

/** @param browser 无头 Chrome。@param width CSS 画布宽度。@param selected 需要重排的控件。@param density 屏幕倍率。@returns 控件透明边界，单位为实际像素。 */
async function extract(browser,width=390,selected,density=1) {
  const { page, load } = await open(browser, width, density);
  assert(density===1 || selected, '高清图必须按控件导出，保留原始布局数据');
  const prefix=density!==1?(width===390?'hd-':'hd-short-'):selected?'compact-':'';
  const boxes = {};
  for (const [id, items] of Object.entries(layers)) {
    if(selected && !items.some(([key])=>selected.has(key))) continue;
    if (!selected && process.env.LAYERS && !process.env.LAYERS.split(',').includes(id)) continue;
    await page.evaluate(() => document.getElementById('isolation')?.remove());
    await load(id);
    for (const [key, selector, hide, mode] of items) {
      if(selected && !selected.has(key)) continue;
      const save = async (name, i = 0) => {
        const box = await trim(await isolate(page, selector, hide, i, mode === 'long'), prefix+name);
        assert(!boxes[name], name + ' 控件重名');
        assert(box, name + ' 没有可见内容');
        boxes[name] = box;
      };
      if (mode === 'tabs') {
        for (let tab = 0; tab < 5; tab++) for (const state of [0,1]) {
          await page.evaluate(({ tab, state }) => {
            [...document.querySelectorAll('nav button')].forEach((n,i) => n.classList.toggle('chosen', tab === i && !!state));
          }, { tab, state });
          await save('tab' + tab + state, tab);
        }
      } else if (mode === 'cards') {
        await page.evaluate(() => {
          document.querySelectorAll('.rosterCard .lockSeal').forEach(n => n.remove());
          document.querySelectorAll('.rosterCard').forEach(n => n.classList.remove('unowned'));
        });
        const ids = await page.locator(selector).evaluateAll(items => items.map(n => n.dataset.do.split(':')[1]));
        for (const [i, id] of ids.entries()) await save('card' + id, i);
      } else if (mode === 'quality') {
        for (let tier=0; tier<5; tier++) {
          await page.evaluate(i => {
            const id = ids[2].find(k => quality[k] === i);
            document.querySelector('.stockTile').innerHTML = qualityIcon(id, { stars:1 });
            document.querySelector('.gearSquare').querySelectorAll(':scope > :not(svg)').forEach(e => e.remove());
          },tier);
          await save('frame' + tier);
        }
      } else if (mode === 'roads') {
        for (let i = 0; i < 6; i++) {
          for (let stage = -1; stage <= 1; stage++) {
            await page.evaluate(value => { s.cleared = value; render(); }, i + stage);
            await save('road' + i + (stage + 1), i);
          }
        }
      } else await save(key);
    }
    console.log(id, Object.keys(boxes).length);

  }
  await page.close();
  if (!selected && !process.env.LAYERS) fs.writeFileSync(path.join(work, 'boxes.json'), JSON.stringify(boxes));
  return boxes;
}
module.exports = { isolate, trim, extract };
if (require.main === module) runChrome(extract).catch(e => { console.error(e); process.exitCode = 1; });
