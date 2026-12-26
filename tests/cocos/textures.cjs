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

/** @returns 两档共有的导航、标题和关卡列表，以及供两档复用的角色卡片均达到双倍图要求。 */
async function check() {
  const common = ['hud','plinth','ninjaTitle','petTitle','bagTitle','roadTitle'];
  for(let tab=0;tab<5;tab++) for(const state of [0,1]) common.push('tab'+tab+state);
  for(let i=0;i<6;i++) for(const state of [0,1,2]) common.push('road'+i+state);
  const cards = [0,1,2,3,4,5,7,8,9,10,11].map(id=>'card'+id);
  await verify('skin','ui.',[...common,'team',...cards]);
  await verify('compact','short.',common);
}
check().catch(error=>{console.error(error);process.exitCode=1;});
