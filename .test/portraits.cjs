const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
 const file=process.argv[2]||'index.html';
 const w=+process.argv[3]||390,h=+process.argv[4]||844;
 const p=await b.newPage({viewport:{width:w,height:h},hasTouch:true,isMobile:true});
 const errors=[];p.on('pageerror',e=>{console.log(e);errors.push(e)});
 await p.goto('file:///D:/NinjaWars/'+file);
 const tap=a=>p.locator('button[data-do="'+a+'"]').last().tap({timeout:3000});
 const snap=async n=>{await p.waitForTimeout(470);await p.screenshot({path:'.test/pr'+w+n+'.jpg',quality:94})};
 const state=()=>p.evaluate(()=>[s.roster[0].lv,s.roster[0].star,s.roster[0].shards,s.scrolls,s.gold,s.pets[8].rank,s.pets[8].shards]);
 await tap('nav:0');await tap('select:0');await snap('hero');
 await tap('viewFigure');await snap('full');await tap('viewFigure')
 await tap('profile:1');await snap('level');await tap('upgrade:0');
 assert.deepEqual(await state(),[2,1,0,11,12700,1,0])
 await tap('profile:2');await snap('star');await tap('upgrade:1');assert.deepEqual(await state(),[2,1,0,11,12700,1,0])
 await p.evaluate(()=>{s.roster[0].shards=2;s.pets[8].shards=2;refreshDetail()});await tap('upgrade:1');
 assert.deepEqual(await state(),[2,2,1,11,12200,1,2])
 await tap('profile:3');await snap('slots');await tap('slot:0');await tap('wear:14');
 assert.equal(await p.evaluate(()=>profileTab),3);await tap('slot:0');await tap('copy:14');await tap('close');await tap('close');await tap('backProfile');
 await tap('select:3');await snap('locked');await tap('backProfile');
 await tap('nav:1');await tap('select:8');await snap('fox');await tap('profile:2');await snap('petup');await tap('upgrade:1');
 assert.deepEqual(await state(),[2,2,1,11,11900,2,1]);await tap('backProfile');
 await p.evaluate(()=>{for(const group of [0,1])for(const id of ids[group])if(!owned(id))award(s,group,id);render()})
 await tap('select:11');await tap('pet:11');await tap('backProfile')
 assert.equal(await p.evaluate(()=>s.pet),11);
 if(process.argv[5])for(let id of [7,8,9,10,11,0,1,2,3,4,5]){
   if(id===0)await tap('nav:0');
   await tap('select:'+id);await tap('viewFigure');await snap('unit'+id);await tap('viewFigure');await tap('backProfile');
 }
 assert.deepEqual(errors,[]);console.log('passed',w,file)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
