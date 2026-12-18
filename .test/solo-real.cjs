const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true});try{
 const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1.25});
 let errors=[];p.on('pageerror',e=>{console.error(e);errors.push(e)});
 await p.goto('file:///D:/NinjaWars/'+(process.argv[2]||'index.html'));await p.evaluate(()=>document.fonts.ready);
 const c=async n=>p.locator('[data-do="'+n+'"]').first().click({timeout:3000});
 const shot=async n=>p.screenshot({path:'.test/raidFX'+n+'.jpg',quality:95});
 await p.evaluate(()=>{const raw=startFight;startFight=(...args)=>{const f=window.f=raw(...args);for(const e of f.enemies)e.max=e.hp=100000;f.chances=4;return f};});
 await c('nav:4');await c('stage:0');await c('start');
 await p.evaluate(()=>{let draws=[.4,.63,.19];f.rng=()=>draws.shift()??.6});
 await c('battleSpin');
 for(let i=0;i<3;i++){await p.waitForFunction(i=>f.spin?.slot===i&&f.activeTime>f.spin.next-.36,i);await shot(i);}
 await p.locator('.spinKey:enabled').waitFor();
 await p.evaluate(()=>{let draws=[.4,.4,.4];f.rng=()=>draws.shift()??.6});
 await c('battleSpin');await p.locator('.soloStage').waitFor();await p.waitForTimeout(300);
 const frozen=await p.evaluate(()=>[f.activeTime,f.time,f.total,f.chakra]);await shot('start');await p.waitForTimeout(425);await shot('swing');await p.waitForTimeout(425);await shot('end');
 assert.deepEqual(await p.evaluate(()=>[f.activeTime,f.time,f.total,f.chakra]),frozen);
 await p.locator('.soloStage').waitFor({state:'hidden',timeout:2350});
 assert.equal(await p.evaluate(()=>f.awakenings),1);await shot('back');assert.deepEqual(errors,[]);console.log('verified');
 }finally{await b.close()}
})()
