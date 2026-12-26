'use strict';
const path = require('node:path');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const sharp = require(path.resolve('cocos/local/packer/node_modules/sharp'));
const { open } = require('../../tools/cocos/skin/source.cjs');
const { measure } = require('../../tools/cocos/skin/compare.cjs');
const { player, check } = require('./player.cjs');
const { visitPage } = require('./review.cjs');
const tag = process.argv[2] || 'local';
assert.match(tag,/^[a-z0-9_-]+$/i);

/**
 * @param browser 隔离的本机浏览器。@param width CSS 宽度。@param height CSS 高度。
 * @param dpr 画布像素比。@returns 无。直接按 HTML 两个文本框的并集裁出相同区域，保留字后面的火焰。
 * 不根据 Cocos 字形移动框，也不缩放截图。输出包含描边和背景的误差，不能视为纯文字识别率。
 */
async function banner(browser,width,height,dpr) {
  const ref = await open(browser,width,dpr,height);
  await ref.load('08R');
  const base = await ref.page.evaluate(() => {
    const labels = [...document.querySelectorAll('.awakeStrip span,.awakeStrip strong')];
    const bounds = labels.map(n=>n.getBoundingClientRect());
    return { text:labels.map(n=>n.textContent.trim()), left:Math.min(...bounds.map(r=>r.left)),
      top:Math.min(...bounds.map(r=>r.top)),right:Math.max(...bounds.map(r=>r.right)),
      bottom:Math.max(...bounds.map(r=>r.bottom)) };
  });
  assert.equal(base.text.length,2);
  const x = Math.floor(base.left*dpr), y = Math.floor(base.top*dpr);
  const rect = {left:x,top:y,width:Math.ceil(base.right*dpr)-x,height:Math.ceil(base.bottom*dpr)-y};
  const folder = path.resolve('cocos/local/banner',tag,width+'-'+dpr);
  fs.mkdirSync(folder,{recursive:true});

  /** @param page 已停在同一三连时刻的页面。@param side 来源名称。@returns 未配准的 RGB 原图。 */
  async function sample(page,side) {
    const img = sharp(await page.screenshot({animations:'disabled'}));
    const size = await img.metadata();
    assert.deepEqual([size.width,size.height],[width*dpr,height*dpr]);
    const crop = img.extract(rect).removeAlpha().toColourspace('srgb');
    await crop.clone().png().toFile(path.join(folder,side+'.png'));
    return crop.raw().toBuffer();
  }
  const web = await sample(ref.page,'html');
  await ref.page.close();
  const ui = await player(browser,width,height,undefined,dpr);
  await ui.page.emulateMedia({reducedMotion:'reduce'});
  await ui.start();
  await visitPage(ui,'08R');
  await ui.page.waitForTimeout(210);
  const text = await ui.page.evaluate(() => {
    const cc = window.ccGame;
    const labels = cc.director.getScene().getComponentsInChildren(cc.Label)
      .filter(l=>l.node.parent.name==='Banner'&&l.node.activeInHierarchy);
    return ['Mark','Title'].map(key=>labels.find(l=>l.node.name===key)?.string);
  });
  assert.deepEqual(text,base.text);
  const actual = await sample(ui.page,'cocos');
  await ui.close();
  console.log(width,dpr,rect,measure(web,actual));
}

check(async browser=>{
  for (const [w,h] of [[390,844],[360,640]]) {
    for (const d of [1,2]) await banner(browser,w,h,d);
  }
}).catch(err=>{console.error(err);process.exitCode=1;});
