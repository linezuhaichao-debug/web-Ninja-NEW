const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true});try{
 const p=await b.newPage({viewport:{width:577,height:927}});
 let errors=[];p.on('pageerror',e=>{console.error(e);errors.push(e)});
 await p.goto('file:///D:/NinjaWars/NinjaWars.html');await p.evaluate(()=>document.fonts.ready);
 const c=async n=>p.locator('[data-do="'+n+'"]').first().click({timeout:3000});
 const shot=async n=>p.screenshot({path:'.test/flip'+n+'.jpg',quality:95});
 const check=async (fn,arg)=>p.waitForFunction(fn,arg,{timeout:5000});
 await p.evaluate(()=>{s.cleared=3;const raw=startFight;startFight=(...args)=>{const f=window.f=raw(...args);f.chances=3;return f};});
 await c('nav:4');await c('stage:2');await c('start');
 await p.evaluate(()=>{let draws=[.4,.4,.91];f.rng=()=>draws.shift()??.6});
 await c('battleSpin');
 await check(()=>document.querySelectorAll('.skillFace:not([hidden])').length===3&&f.spin?.slot===-1);
 assert.deepEqual(await p.locator('.skillFace b').allTextContents(),['烈火斩','烈火斩','狐火']);
 for(let i=0;i<3;i++){await check(i=>f.spin?.slot===i&&f.activeTime>f.spin.next-.47,i);await shot(i);assert.equal(await p.locator('.spent').count(),i);}
 await p.locator('.spinKey:enabled').waitFor({timeout:3500});
 await p.evaluate(()=>{let draws=[.4,.02,.4];f.rng=()=>draws.shift()??.6});
 await c('battleSpin');await check(()=>f.banner?.elapsed>.48);await shot('banner');
 const frozen=await p.evaluate(()=>[f.activeTime,f.time,f.total,f.chakra]);
 await p.locator('.soloStage').waitFor({timeout:2200});await p.waitForTimeout(670);await shot('solo');
 assert.deepEqual(await p.evaluate(()=>[f.activeTime,f.time,f.total,f.chakra]),frozen);
 await p.locator('.soloStage').waitFor({state:'hidden',timeout:2350});
 assert.equal(await p.evaluate(()=>f.awakenings),1);await shot('back');
 if(await p.evaluate(()=>f.phase==='clear'||f.phase==='draft'))await p.locator('.choices button').first().click({timeout:5000}); await p.setViewportSize({width:390,height:844});await c('speed');
 await p.evaluate(()=>{let draws=[.81,.81,.81];f.rng=()=>draws.shift()??.6});
 await c('battleSpin');await check(()=>f.banner?.elapsed>.58);await shot('pet');
 await check(()=>f.solo);await check(()=>f.awakenings===2);
 assert.deepEqual(errors,[]);console.log('verified');
}finally{await b.close()}
})()

