const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true});try{
const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1.3,offline:true});
const errors=[];p.on('pageerror',e=>{console.log(e);errors.push(e.message)});
await p.goto('file:///D:/NinjaWars/'+(process.argv[2]||'index.html'));await p.evaluate(()=>document.fonts.ready);
const click=async a=>p.locator('[data-do="'+a+'"]').first().click({timeout:3000});
const shot=async name=>{await p.waitForTimeout(280);await p.screenshot({path:'.test/panel-'+name+'.jpg',quality:95});console.log(name,await p.evaluate(()=>{const box=document.querySelector('.inspectBody:not([hidden])');return [box.clientWidth,box.scrollWidth,box.clientHeight,box.scrollHeight]}))};
await p.evaluate(()=>{const old=startFight;startFight=(...a)=>window.f=old(...a)});
await click('nav:4');await click('stage:0');await click('start');
await p.waitForTimeout(1650);await click('pause');const stamp=await p.evaluate(()=>f.time);
await shot('team');
assert.equal(await p.locator('#teamTab[aria-selected="true"]').count(),1);
assert.equal(await p.locator('#teamView .memberRow').count(),4);
assert.equal(await p.locator('.decision .scrollRow').count(),0);
await click('inspect:rules');await shot('rules');
assert.equal(await p.locator('.ruleList li').count(),6);
assert.equal(await p.evaluate(()=>f.time),stamp);
await click('resume');await click('scrolls');const bookTime=await p.evaluate(()=>f.time);await shot('empty');
assert.equal(await p.evaluate(()=>f.time),bookTime);
assert.equal(await p.locator('.decision [role="tab"],.decision [data-do="retreat"]').count(),0);
await click('resume');await p.evaluate(()=>{f.scrolls.push('fortune','luck','starlight','trio','crush','star','crit','focus','rebound');f.misses=2;});
await click('scrolls');await shot('book');assert.equal(await p.locator('.scrollEntry').count(),9);
await p.locator('.scrollEntry').last().scrollIntoViewIfNeeded();await shot('bookend');await click('resume');
await p.setViewportSize({width:577,height:927});await click('pause');await shot('small');
await click('inspect:rules');await shot('smallrules');await click('retreat');
await p.evaluate(()=>{s.team=[3,4,5];for(let i of s.team)s.roster[i]={lv:20,star:5,shards:5};s.pet=11;s.pets[11]={rank:8,shards:4}});
await click('stage:0');await click('start');await p.evaluate(()=>{f.units[0].hp=0;f.units[1].hp=12});await click('pause');await shot('long');
await click('inspect:rules');await p.keyboard.press('ArrowLeft');assert.equal(await p.locator('#teamView').isVisible(),true);
await click('resume');await p.waitForTimeout(260);await click('pause');assert.equal(await p.locator('#teamView').isVisible(),true);await click('retreat');
assert.deepEqual(errors,[]);console.log('passed');
}finally{await b.close()}
})()
