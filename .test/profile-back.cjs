const assert = require('node:assert/strict');
const {chromium}=require('playwright-core');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
 for(const file of process.argv.slice(2)){
 const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto('file:///D:/NinjaWars/'+file);
 const tap=key=>p.locator('button[data-do="'+key+'"]').last().tap({timeout:2400});
 const checkList=async id=>{
   assert.equal(await p.locator('#overlay > *').count(),0);
   assert.ok(await p.locator('.collection [data-do="select:'+id+'"]').isVisible());
 };
 for(const [page,id,tabs] of [[0,0,[0,1,2,3]],[1,8,[0,2]]]){
   await tap('nav:'+page);
   for (const tab of tabs){
     await tap('select:'+id);
     await tap('profile:'+tab);
     await tap('backProfile');
     await checkList(id);
   }
   await tap('select:'+id);
   await tap('profile:2');
   await tap('viewFigure');
   await tap('backProfile');
   assert.ok(await p.locator('.chosen[data-do="profile:2"]').isVisible());
   await p.keyboard.press('Escape');
   await checkList(id);
 }
 await tap('nav:0');await tap('select:0');await tap('profile:1');await tap('profile:3');await tap('slot:0');await tap('close');
 assert.ok(await p.locator('.chosen[data-do="profile:3"]').isVisible());
 await tap('backProfile');await checkList(0);
 assert.deepEqual(errors,[]);
 console.log(file,'one-tap returns from all 6 tabs, Escape, full art and equipment picker passed');
 await p.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
