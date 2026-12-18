const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
 const p=await b.newPage({viewport:{width:+process.argv[3]||390,height:+process.argv[4]||844},hasTouch:true,isMobile:true});
 const errors=[];p.on('pageerror',e=>{console.log(e);errors.push(e)});
 await p.goto('file:///D:/NinjaWars/'+(process.argv[2]||'index.html'));
 const tap=a=>p.locator('button[data-do="'+a+'"]').last().tap({timeout:3000});
 const snap=async n=>{await p.waitForTimeout(295);await p.screenshot({path:'.test/'+n+'.jpg',quality:94})};
 await tap('rate:5')
 await p.evaluate(()=>{const seq=[.8,.8,.8,.1,.4,.4,.4,0,0,.1,.6,.80,.92,.985];Math.random=()=>seq.shift()??0})
 const session=await p.context().newCDPSession(p),box=await p.locator('.grip').boundingBox();
 for(const [type,dy] of [['touchStart',0],['touchMove',132],['touchEnd',0]])await session.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:box.x+box.width/2,y:box.y+20+dy}]})
 await p.waitForSelector('.record',{timeout:5000});await snap('qresult');
 assert.deepEqual(await p.evaluate(()=>s.history[0].rewards[0].picks.map(x=>x.id)),[12,14,15,16,17])
 await tap('close');await tap('pool');await snap('qodds');
 await p.evaluate(()=>{let c=document.querySelector('.content');c.scrollTop=c.scrollHeight});await snap('qodds2');
 await tap('close');
 await p.evaluate(()=>{for(const k of [18,19,20,21,17,17])addGear(s,k);award(s,1,7); save()});
 const state=()=>p.evaluate(()=>[s.equips[12].owner,equippedItem(s,1,0)??null,equippedItem(s,1,1)??null,s.equips[20].lv]);
 await tap('nav:0');await snap('qninjas');await tap('select:1');await tap('profile:3');await tap('slot:0');await snap('qweapons')
 assert.deepEqual(await state(),[0,null,null,1]);
 assert.equal(await p.locator('.candidate').count(),6);
 await tap('copy:12');await tap('close');assert.deepEqual(await state(),[0,null,null,1])
 await tap('wear:20');assert.deepEqual(await state(),[0,20,null,1]);
 await tap('slot:1');await snap('qarmor'); await tap('wear:23');await snap('qdetail');
 assert.deepEqual(await state(),[0,20,23,1]);
 await tap('slot:0'); await tap('copy:20');await snap('qgear');await tap('upgrade:0');await tap('consume:25');
 await tap('close');await snap('qworn');
 await tap('wear:18');assert.deepEqual(await state(),[0,18,23,2]);
 await tap('slot:0');await tap('transfer:12');await tap('wear:12');assert.deepEqual(await state(),[1,12,23,2]);
 await tap('slot:0');await tap('wear:12');assert.deepEqual(await state(),[null,null,23,2]);
 await tap('backProfile');await tap('nav:3');await snap('qbag');await tap('select:20');
 assert.equal(await p.locator('[data-do^="wear:"]').count(),0);await tap('upgrade:0');await tap('consume:26');
 assert.deepEqual(await state(),[null,null,23,3]);
 await tap('close');await tap('bag:1');await snap('qscroll');
 await tap('nav:1');await snap('qpets');await tap('select:7');await tap('pet:7');await snap('qtiger');await tap('backProfile');
 await tap('nav:4');await tap('stage:0');await tap('swap:7');await tap('replace:8');await tap('swap:8');await tap('replace:7');await snap('qteam')
 await p.reload();assert.equal(await p.evaluate(()=>s.pet),7);assert.deepEqual(await state(),[null,null,23,3]);
 assert.equal(errors.length,0);console.log('Mobile UI passed '+p.url())
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
