const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
const p=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1.3});
const errors=[];p.on('pageerror',e=>{errors.push(e);console.log(e)});p.on('console',msg=>console.log(msg.text().slice(0,140)));
await p.goto('file:///D:/NinjaWars/'+(process.argv[2]||'index.html'));await p.evaluate(()=>document.fonts.ready);
const shot=async n=>p.screenshot({path:'.test/raidS'+n+'.jpg',quality:93}),c=async n=>p.locator('[data-do="'+n+'"]').first().click({timeout:3400});
await c('nav:4');await c('stage:0');await p.waitForTimeout(330);await shot('setup');
assert.equal(await p.locator('.starterPick').count(),0);
await p.evaluate(()=>{const original=startFight;startFight=(...args)=>{window.run=original(...args);return run;}});
await c('start');await p.waitForTimeout(1350);await shot('initial');
await p.locator('.spinKey:enabled').waitFor({timeout:9000});await shot('ready');
await p.evaluate(()=>{let seq=[.4,.4,.05];run.rng=()=>seq.shift()??.6;});
await c('battleSpin');await p.waitForTimeout(1150);await shot('triple');await p.waitForTimeout(790);await shot('awake');
await c('pause');await p.waitForTimeout(300);await shot('pause');const t=await p.evaluate(()=>run.activeTime);await p.waitForTimeout(350);assert.equal(t,await p.evaluate(()=>run.activeTime));await c('resume');
await p.locator('.spinKey:enabled,.choices').first().waitFor({timeout:8000});
if(await p.locator('.choices').isVisible()){
 await p.waitForTimeout(350);await shot('draft');const old=await p.evaluate(()=>run.activeTime);
 await p.waitForTimeout(400);assert.equal(await p.evaluate(()=>run.activeTime),old);
 await p.locator('.choices button').first().click();
}
await p.locator('.spinKey:enabled').waitFor({timeout:7000});await p.evaluate(()=>{let seq=[.15,.58,.93];run.rng=()=>seq.shift()??Math.random()});await c('battleSpin');await p.waitForTimeout(1190);await shot('enhanced');
assert.ok(await p.evaluate(()=>run.result.enhanced));await c('auto');await c('speed');await p.locator('.choices').waitFor({timeout:15000});await p.waitForTimeout(380);await shot('draft');
assert.ok(await p.evaluate(()=>run.awakenings>=1));assert.deepEqual(errors,[]);
console.log(await p.evaluate(()=>[run.spins,run.activeTime,run.casts,run.awakenings,run.awakeUntil]));
}finally{await browser.close();}
})()
