'use strict';
const fs = require('node:fs');
const path = require('node:path');
const sharp = require(path.resolve('cocos/local/packer/node_modules/sharp'));
const { open, runChrome } = require('./source.cjs');
const { isolate, trim } = require('./extract.cjs');
const { pack } = require('./pack.cjs');

/** @param browser 无头 Chrome。@returns 仅导出独立控件和背景，运行时文字与状态仍由游戏填入。 */
async function components(browser) {
  const { page, load } = await open(browser, 390);
  const bounds = {}, blocks = [];
  const clear = () => page.evaluate(() => document.getElementById('isolation')?.remove());
  /** @param id 切片名。@param selector 原控件。@param hide 动态元素。@param index 控件编号。 */
  async function cut(id, selector, hide = '', index = 0) {
    const data = await isolate(page,selector,hide,index);
    const box = await trim(data,id);
    if (!box) throw Error('空图层 ' + id);
    bounds[id] = box;
    blocks.push({id:'ui.' + id,input:path.resolve('cocos/local/parts',id+'.png'),w:box[2],h:box[3]});
  }
  for (const [id, key] of Object.entries({'01':'home','02L':'heroes','02C':'spirits','02R':'store','07L':'chapters'})) {
    await clear();
    await load(id);
    // 只对原背景烘焙 CSS 蒙版、局部模糊与色调。使用与原背景相同的 cover 定位。
    const data = await isolate(page,'#scene','',0);
    // 背包和忍者页独占两张旧背景的资源键，复用原文件和 UUID，避免在分包内保留两份。
    const target = key==='heroes'?'collection':key==='store'?'bag':'';
    if (target) await sharp(data).jpeg({quality:91,chromaSubsampling:'4:4:4'})
      .toFile('cocos/assets/bundles/shrine/'+target+'.jpg');
    else blocks.push({id:'scene.'+key,input:data,w:390,h:844});
  }
  await clear(); await load('03L');
  await page.evaluate(() => inspectAbility(0,0));
  await cut('technique','.accountSheet','.sheetHeading,.sheetInside');
  await cut('activeSkill','.accountSheet .abilityInfo button','span');
  for (const i of [0,1]) await cut('skillTag'+i,'.accountSheet .abilityInfo small','',i);
  await clear(); await load('02L');
  await page.evaluate(() => { selected=5; showDetail(); });
  await cut('unowned','.dossier .lockedSeal');
  await clear(); await load('16C');
  await cut('restore','.viewFigure');
  await clear(); await load('14R');
  await cut('full','.settingRow .uiButton');
  await clear(); await page.evaluate(() => { s.sound=false; settings(); });
  await cut('audioOff','.soundSwitch');
  await clear(); await load('07C');
  await page.evaluate(() => { s.cleared=6; showFormation(1); });
  await cut('raider','.nightRaider');
  await cut('raiderName','.scout strong');
  await cut('question','.scoutMark');
  await clear(); await load('17L');
  await cut('shortage','#toast');
  await clear(); await load('08L');
  await page.evaluate(()=>{ raidAction('tome',0); document.querySelector('#tomeTitle').textContent=''; });
  await cut('tomeDetail','.tomeDetail','.tomeRail,#tomeEffect');
  await cut('vacantSeal','.tomeDetail .tomeSeal');
  await cut('vacantRare','.tomeDetail .tomeSeal','',3);
  await cut('cursor','.tomeDetail .tomeKey','.tomeSeal');
  await clear(); await load('09L');
  await page.evaluate(()=>{ raidAction('resume'); raidAction('tome',0); });
  await cut('activeSeal','.tomeDetail .tomeSeal','img');
  await cut('activeRare','.tomeDetail .tomeSeal','img',3);
  await page.close();
  // 这些资源不含动态数据，保留原件的透明边缘和长宽比。
  for (const [id,max] of Object.entries({'v10.gearburst':228,'trim.paper':313,'trim.statRow':305,
    'detail.tag':100,'detail.level':100,'trim.laurel':42})) {
    const {data,info}=await sharp('assets/ui/'+id+'.webp')
      .resize(max,max,{fit:'inside',withoutEnlargement:true}).png().toBuffer({resolveWithObject:true});
    blocks.push({id,input:data,w:info.width,h:info.height});
  }
  const result = await pack(blocks,'parts');
  fs.writeFileSync('cocos/assets/bundles/shrine/parts.json',JSON.stringify({...result,bounds}));
  console.log(bounds);
}
runChrome(components).catch(error=>{ console.error(error); process.exitCode=1; });
