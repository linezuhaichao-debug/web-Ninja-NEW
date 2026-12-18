const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
for(const [width,height] of [[320,568],[430,932],[1440,810]]){
 const p=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
 const errors=[];p.on('pageerror',e=>errors.push(e));await p.goto('file:///D:/NinjaWars/index.html');
 await p.evaluate(()=>{for(const id of [3,4,5])s.roster[id]={lv:8,star:3,shards:0};s.team=[3,4,5];s.cleared=5;s.pet=9;s.pets[9]={rank:1,shards:2};save();});
 await p.reload();await p.evaluate(()=>document.fonts.ready);
 const c=async n=>p.locator('[data-do="'+n+'"]').first().click({timeout:3000});
 await c('nav:4');await c('stage:5');await c('start');await p.waitForTimeout(1330);
 await p.screenshot({path:'.test/raidL'+width+'.jpg'});
 assert.ok(await p.evaluate(()=>{let r=document.querySelector('.spinKey').getBoundingClientRect();return r.bottom<=innerHeight&&r.left>0&&r.right<innerWidth&&s.cleared===5&&s.team.join()==='3,4,5';}));
 await c('pause');await c('retreat');assert.deepEqual(errors,[]);await p.close();console.log('layout passed',width,height);
}
}finally{await browser.close();}
})();
