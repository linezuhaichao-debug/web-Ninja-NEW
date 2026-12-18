const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
 const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
 const errors=[];p.on('pageerror',e=>{console.log(e);errors.push(e)});
 await p.goto('file:///D:/NinjaWars/'+(process.argv[2]||'index.html'));
 const tap=a=>p.locator('button[data-do="'+a+'"]').last().tap({timeout:2300});
 const snap=async n=>{await p.waitForTimeout(300);await p.screenshot({path:'.test/'+n+'.jpg',quality:94})};
 await tap('rate:5')
 await p.evaluate(()=>{const seq=[.8,.8,.8,.1,.4,.4,.4,0,0,.1,.2,.3,.4,.9];Math.random=()=>seq.shift()??0})
 const session=await p.context().newCDPSession(p),box=await p.locator('.grip').boundingBox();
 for(const [type,dy] of [['touchStart',0],['touchMove',132],['touchEnd',0]])await session.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:box.x+box.width/2,y:box.y+20+dy}]})
 await p.waitForSelector('.record',{timeout:4000});await snap('copyprizes')
 const state=()=>p.evaluate(()=>[s.tickets,s.gold,Object.keys(s.equips).length,s.equips[12].owner,s.equips[13].owner]);
 assert.deepEqual(await state(),[25,12800,7,0,2]);
 await tap('close');await tap('nav:3');await snap('spares')
 await tap('nav:0');await tap('select:1');await tap('slot:0');await snap('copygear')
 assert.equal(await p.evaluate(()=>inspectedGear),14);
 await tap('wear');await tap('slot:1');await tap('wear');assert.deepEqual(await state(),[25,12800,7,0,2]);
 await tap('slot:0');await tap('upgrade:0');await snap('consumption')
 await tap('close');assert.deepEqual(await state(),[25,12800,7,0,2]);
 await tap('upgrade:0');await tap('consume:15');assert.deepEqual(await state(),[25,12600,6,0,2]);
 await tap('close');await snap('doublewear');await tap('close');
 await tap('nav:3');await snap('copiesbag');await tap('select:12');
 assert.equal(await p.locator('[data-do="wear"]').count(),0);
 await tap('upgrade:0');await tap('consume:16');await tap('close');
 await p.reload();await tap('nav:0');await tap('select:1');await tap('slot:0');
 await snap('copyselect');await tap('copy:17');await tap('wear');await tap('slot:0');await tap('upgrade:0');await snap('higher')
 await tap('close');await tap('close');await tap('close');
 assert.deepEqual(await p.evaluate(()=>[s.equips[12].lv,s.equips[14].lv,s.equips[14].owner,s.equips[17].owner,s.equips[18].owner]),[2,2,null,1,1])
 await tap('nav:4');await tap('start')
 assert.deepEqual(await p.evaluate(()=>fight.units.map(u=>[u.atk,u.hp])),[[26,310],[61,168],[38,211]])
 assert.deepEqual(errors,[]);
 console.log('Mobile independent copies + equipment + confirmation + battle passed')
 }finally{await b.close()}
})()
