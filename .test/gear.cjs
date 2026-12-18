const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
const browser=await chromium.launch({channel:'chrome'});
try{
 const errors=[];
 for (const [width,height] of [[390,844],[360,640],[600,928]]){
 const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true});
 p.on('pageerror',e=>{console.log(e);errors.push(e)});
 await p.goto('file:///D:/NinjaWars/'+(process.argv[2]||'index.html'));
 await p.evaluate(()=>{s.stones=5;save();return document.fonts.ready});
 const tap=a=>p.locator('button[data-do="'+a+'"]').last().tap({timeout:2200});
 const shot=async name=>{await p.waitForTimeout(265);assert.ok(await p.evaluate(()=>Math.abs(document.querySelector('.panel').getBoundingClientRect().x+document.querySelector('.panel').getBoundingClientRect().width/2-innerWidth/2)<2));await p.screenshot({path:'.test/'+width+name+'.jpg',quality:95})};
 const text=()=>p.locator('.panel').innerText();
 const checkFits=async()=>assert.equal(await p.locator('.panel .content').evaluate(e=>e.scrollWidth<=e.clientWidth+1&&e.scrollHeight<=e.clientHeight+1),true);
 await tap('nav:0');await tap('select:1');
 assert.equal(await p.locator('.gearSlot').count(),2);
 await checkFits();await tap('slot:0');
 assert.match(await text(),/转给雪樱/);await checkFits();
 await tap('wear');await shot('one');await tap('slot:1');await shot('transfer');await tap('wear');
 await checkFits();await shot('both');
 assert.match(await text(),/攻击 38.*生命 211/);
 await tap('slot:0');await tap('upgrade:0');
 assert.equal(await p.evaluate(()=>s.roster[1].lv),1);
 const shared=await p.locator('.gearDetail .desc').innerText();
 await tap('close');assert.match(await text(),/攻击 47.*生命 211/);
 await tap('close');await tap('nav:3');await tap('select:12');
 assert.equal(await p.locator('.gearDetail .desc').innerText(),shared);
 assert.equal(await p.locator('button[data-do="wear"]').count(),0);
 assert.equal(await p.locator('.panel footer button').count(),1);
 await shot('bag');await tap('upgrade:0');await tap('close');
 await p.reload();await tap('nav:0');await tap('select:1');assert.match(await text(),/攻击 56.*生命 211/);
 await tap('slot:0');await tap('wear');assert.match(await text(),/攻击 29.*生命 211/);
 await tap('slot:0');await tap('wear');await p.keyboard.press('Escape');
 await tap('select:3');assert.equal(await p.locator('.gearSlot').count(),0);
 await tap('close');await tap('nav:4');await tap('start');
 assert.deepEqual(await p.evaluate(()=>{const u=fight.units.find(x=>x.id===1);return [u.atk,u.hp,s.stones]}),[56,211,3]);
 console.log(width,'passed');await p.close();
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
})()

