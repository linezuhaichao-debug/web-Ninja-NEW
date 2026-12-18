const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true});try{
const p=await b.newPage({viewport:{width:360,height:640},offline:true});
const errors=[];p.on('pageerror',e=>errors.push(e.message));
await p.goto('file:///D:/NinjaWars/NinjaWars.html');await p.evaluate(()=>document.fonts.ready);
const click=async a=>p.locator('[data-do="'+a+'"]').first().click({timeout:3200});
await p.evaluate(()=>{const old=startFight;startFight=(...a)=>window.f=old(...a)});
await click('nav:4');await click('stage:0');await click('start');await click('pause');
assert.match(await p.locator('.archive').innerText(),/万能星 20%，其余四种头像各 20%/);
await click('resume');
await p.evaluate(()=>{for(const e of f.enemies)e.hp=0;const old=draft;draft=(f)=>{old(f);f.options=['fortune','starlight','rebound']}});
await p.locator('.choices').waitFor({timeout:4500});await p.waitForTimeout(250);await p.screenshot({path:'.test/new-scrolls.jpg',quality:95});
await click('learn:fortune');await p.evaluate(()=>{f.chances=1;f.misses=3;f.scrolls.push('starlight','rebound','luck');const rolls=[.1,.58,.85];f.rng=()=>rolls.shift()??.7;});
await click('pause');assert.match(await p.locator('.archive').innerText(),/万能星 30%，其余四种头像各 17.5%/);await click('resume');
await click('battleSpin');await p.waitForFunction(()=>f.banner?.elapsed>.47,null,{timeout:4000});
console.log(await p.locator('.slotMessage').innerText());await p.screenshot({path:'.test/new-turn.jpg',quality:95});
assert.deepEqual(await p.evaluate(()=>[f.spin.guaranteed,f.spin.refund,f.spin.starGain,f.chances]),[true,true,25,1]);assert.deepEqual(errors,[]);console.log('passed');
}finally{await b.close()}
})()
