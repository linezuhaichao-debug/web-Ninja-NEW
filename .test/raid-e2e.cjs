const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
const p=await browser.newPage({viewport:{width:360,height:640},deviceScaleFactor:1.5});
const errors=[];p.on('pageerror',e=>{errors.push(e);console.log(e)});p.on('console',msg=>console.log(msg.text().slice(0,160)));
await p.goto('file:///D:/NinjaWars/'+(process.argv[2]||'index.html'));
await p.evaluate(()=>document.fonts.ready);
const shot=async n=>p.screenshot({path:'.test/raid'+n+'.jpg',quality:92}),c=async n=>p.locator('[data-do="'+n+'"]').first().click({timeout:3000});
await c('nav:4');await c('stage:0');await p.waitForTimeout(400);await shot('setup');await c('starter:1');await c('start');await p.waitForTimeout(1450);await shot('small');
await c('pause');await p.waitForTimeout(400);await shot('pause2');await c('retreat');
await c('stage:0');await c('starter:0');await c('start');
await p.locator('.charged').first().waitFor({timeout:15000});await c('skill:0');await p.waitForTimeout(360);await shot('cast');
await c('auto');await c('speed');
for(let wave=1;wave<=9;wave++){
 if(wave%3===0){
  await p.locator('.sealGrid').waitFor({timeout:60000});await p.waitForTimeout(820);
  await c('seal:4');const old=await p.locator('.seal.fixed').textContent();await shot('wheel'+wave);
  await c('reroll');await p.waitForTimeout(780);assert.equal(await p.locator('.seal.fixed').textContent(),old);await c('take');
 }
 await p.locator('.choices').waitFor({timeout:60000});
 await p.waitForTimeout(350);console.log(wave,await p.locator('.choices strong').allTextContents());
 if(wave===6)await shot('forbid');
 await p.locator('.choices button').first().click();await p.waitForTimeout(1500);await shot('wave'+(wave+1));
}
await p.locator('[data-modal=end]').waitFor({timeout:80000});
await p.waitForTimeout(400);await shot('won');
const state=await p.evaluate(()=>JSON.parse(localStorage.getItem('ninjaWars.v2')));
assert.equal(state.cleared,1);assert.equal(state.tickets,36);assert.equal(state.count,0);assert.equal(state.wins,1);
await c('nextRaid');assert.ok((await p.locator('.briefing').innerText()).includes('夜叉'));
await c('close');await p.reload();await c('nav:4');assert.equal(await p.locator('.stageCard.passed').count(),1);assert.deepEqual(errors,[]);console.log('PASS');
}finally{await browser.close();}
})()
