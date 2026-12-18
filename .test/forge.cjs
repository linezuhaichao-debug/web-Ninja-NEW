const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
 const p=await b.newPage({viewport:{width:+process.argv[3]||390,height:+process.argv[4]||844},hasTouch:true,isMobile:true});
 const errors=[];p.on('pageerror',e=>{console.log(e);errors.push(e)});
 await p.goto('file:///D:/NinjaWars/'+(process.argv[2]||'index.html'));
 const tap=a=>p.locator('button[data-do="'+a+'"]').last().tap({timeout:2900});
 const snap=async n=>{await p.waitForTimeout(290);await p.screenshot({path:'.test/f'+n+'.jpg',quality:94})};
 await p.evaluate(()=>{for(let i of [16,16,16,16,12,12,13,13])addGear(s,i);save()});
 const state=()=>p.evaluate(()=>[s.equips[16].lv,s.gold,s.equips[16].owner,s.equips[12].owner,Object.keys(s.equips).length])
 await tap('nav:0');await tap('select:0');await tap('slot:0');await tap('copy:16');await snap('gear');
 assert.equal(await p.locator('[data-do^="wear:"]').count(),0);
 await tap('upgrade:0');await snap('single');await tap('close');
 assert.deepEqual(await state(),[1,12800,null,0,12]);
 await tap('close');await tap('wear:16');await tap('slot:0');await tap('copy:16');
 assert.equal(await p.locator('[data-do^="wear:"]').count(),0);
 await p.evaluate(()=>{s.equips[18].lv=3;s.equips[19].lv=12})
 await tap('upgrade:0');await tap('material:18');await snap('multi');
 assert.equal(await p.locator('.warning').isVisible(),true);
 await tap('material:17');assert.equal(await p.locator('.warning').isVisible(),false);
 await tap('consume:17');assert.deepEqual(await state(),[2,12600,0,null,11]);
 await tap('close');await tap('close');await tap('close');await tap('select:1');await tap('slot:0');await tap('transfer:16');await snap('transfer');await tap('close');
 assert.deepEqual(await state(),[2,12600,0,null,11]);await tap('transfer:16');await tap('wear:16');
 assert.deepEqual(await state(),[2,12600,1,null,11]);
 await tap('close');await tap('nav:3');await tap('select:19');await snap('max');
 assert.equal(await p.locator('[data-do="upgrade:0"]').isDisabled(),true)
 await tap('close');await tap('select:12');await tap('upgrade:0');await snap('white');await tap('close');await tap('close');
 await tap('select:13');await tap('upgrade:0');await snap('armor');await tap('consume:22');
 assert.equal(await p.evaluate(()=>s.equips[13].lv),2)
 assert.equal(errors.length,0);console.log('Forge UI passed '+p.url())
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
