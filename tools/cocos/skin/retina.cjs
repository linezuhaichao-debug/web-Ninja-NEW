'use strict';
const path = require('node:path');
const { extract } = require('./extract.cjs');

/**
 * @param browser Chrome 实例。@param width 排版宽度。@returns 由原版浏览器按双倍像素栅格化的前景切片。
 * 两档分别导出，避免把长屏版拉伸到短屏。保留一倍布局量尺，高清与标准控件共用同一逻辑边界。
 */
async function foreground(browser,width) {
  const selected = new Set(['hud','tabs','plinth','ninjaTitle','petTitle','bagTitle','roadTitle','road']);
  if (width===390) for(const name of ['team','hero','pet']) selected.add(name);
  const bounds=await extract(browser,width,selected,2);
  const prefix=width===390?'hd-':'hd-short-';
  return Object.fromEntries(Object.entries(bounds).map(([key,[,,w,h]])=>
    [key,{w,h,input:path.resolve('cocos/local/parts',prefix+key+'.png')}]));
}
module.exports={foreground};
