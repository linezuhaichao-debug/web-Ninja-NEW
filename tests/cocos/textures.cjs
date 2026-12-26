'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const sharp = require(path.resolve('cocos/local/packer/node_modules/sharp'));
const root = path.resolve('cocos/assets/bundles/shrine');

/**
 * @param key 图集文件名前缀。@param prefix 控件运行时前缀。@param names 应当独立栅格化的控件名。
 * @returns 检查实际 PNG 宽高、全部切片边界和高清前景密度，防止只放大布局或复用旧的一倍图。
 */
async function verify(key, prefix, names) {
  const {count, cells, bounds, compact} = require(path.join(root, key+'.json'));
  const boxes = bounds || compact;
  const pages = await Promise.all(Array.from({length:count}, (_,i)=>
    sharp(path.join(root,key+i+'.png')).metadata()));
  for (const [id,[page,x,y,w,h]] of Object.entries(cells)) {
    const image = pages[page];
    assert(image && x >= 0 && y >= 0 && w > 0 && h > 0 &&
      x+w <= image.width && y+h <= image.height, key+' 图集越界 '+id);
  }
  for (const name of names) {
    assert(cells[prefix+name] && boxes[name], key+' 缺少高清控件 '+name);
    const [,,,w,h] = cells[prefix+name], [,,cssW,cssH] = boxes[name];
    // 浏览器按物理像素裁切阴影与透明边缘，两种倍率独立栅格化后尺寸可能相差几个像素。
    assert(w >= 1.9*cssW && h >= 1.9*cssH, key+' 控件密度过低 '+name+' '+w+'×'+h);
  }
  console.log(key, Object.keys(cells).length, '个切片均在图内，高清前景', names.length, '个');
}

/** @returns 分格对照 HTML 通灵兽图集的透明轮廓，避免切片错位、串格或压缩成实心底色。 */
async function verifyElements() {
  const atlas=sharp(path.resolve(root,'../scenery/elements.png'));
  const original=sharp('assets/contract-elements.webp');
  const {width,height,hasAlpha}=await atlas.metadata();
  assert(width===576 && height===768 && hasAlpha,'特效图集需包含九格通灵兽和第四行狐火');
  const side=width/3;
  for(let i=0;i<9;i++) {
    const cell=d=>({left:i%3*d,top:Math.floor(i/3)*d,width:d,height:d});
    const alpha=img=>img.extractChannel('alpha').raw().toBuffer();
    const a=await alpha(original.clone().extract(cell(384)).resize(side,side));
    const b=await alpha(atlas.clone().extract(cell(side)));
    assert.equal(a.length,b.length);
    const delta=a.reduce((sum,value,j)=>sum+Math.abs(value-b[j]),0);
    assert(delta/a.length<5,'特效图集透明轮廓偏移 '+i);
  }
  const fox=sharp('assets/inari-foxfire.webp');
  for(const [left,top,width,height,x,y,h] of [[0,0,1254,472,0,576,72],[22,477,1222,293,0,650,46],
    [47,773,516,473,192,576,176],[604,775,605,461,384,576,146]]) {
    const a=await fox.clone().extract({left,top,width,height}).resize(side,h,{fit:'fill'}).extractChannel('alpha').raw().toBuffer();
    const b=await atlas.clone().extract({left:x,top:y,width:side,height:h}).extractChannel('alpha').raw().toBuffer();
    assert.equal(a.length,b.length);
    assert(a.reduce((sum,value,j)=>sum+Math.abs(value-b[j]),0)/a.length<5,'狐火轮廓偏移 '+x+','+y);
  }
  console.log('通灵兽九格与四笔狐火透明轮廓通过');
}

/** @returns 两档共有的导航、标题和关卡列表，以及供两档复用的角色卡片均达到双倍图要求。 */
async function check() {
  const common = ['hud','plinth','ninjaTitle','petTitle','bagTitle','roadTitle'];
  for(let tab=0;tab<5;tab++) for(const state of [0,1]) common.push('tab'+tab+state);
  for(let i=0;i<6;i++) for(const state of [0,1,2]) common.push('road'+i+state);
  const cards = [0,1,2,3,4,5,7,8,9,10,11].map(id=>'card'+id);
  await verify('skin','ui.',[...common,'team',...cards]);
  await verify('compact','short.',common);
  await verifyElements();
}
check().catch(error=>{console.error(error);process.exitCode=1;});
