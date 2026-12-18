const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
 const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
 const errors=[];p.on('pageerror',e=>{console.log(e);errors.push(e)})
 await p.goto('file:///D:/NinjaWars/'+(process.argv[2]||'index.html'))
 const c=a=>p.locator((a==='close'||a==='nav:2'&&awaitable?'#overlay ':'')+'button[data-do="'+a+'"]').last().tap({timeout:2500})
 let awaitable=false
 const shot=async n=>{await p.waitForTimeout(280);await p.screenshot({path:'.test/phone-'+n+'.jpg',quality:94})}
 const check=async n=>{
 assert.equal(await p.locator('main .detail,#overlay .detail').count(),0)
 assert.equal(await p.locator('.collection .stars').count(),n)
 assert.equal(await p.locator('.collection').evaluate(e=>getComputedStyle(e).scrollbarWidth),'none')
 assert.equal(await p.locator('.collection').evaluate(e=>e.scrollWidth<=e.clientWidth),true)
 }
 await p.evaluate(()=>document.fonts.ready)
 await p.evaluate(()=>{s.roster[0].shards=2;s.roster[1].star=4;s.pets[9]={rank:7,shards:4};s.stones=4;s.equips[13].lv=12;save()})
 await c('nav:0');await check(6);await shot('ninjas')
 await c('select:3');await shot('locked');awaitable=true;await c('nav:2');awaitable=false;await c('nav:0')
 await c('select:0');await shot('details');await c('upgrade:0');await c('upgrade:1')
 assert.equal(await p.locator('#overlay .stars').getAttribute('aria-label'),'星级 2/5')
 await c('close');await check(6)
 assert.equal(await p.locator('[data-do="select:0"] .stars').getAttribute('aria-label'),'星级 2/5')
 await c('nav:1');await check(4);await c('select:9');await c('pet:9');await c('upgrade:0')
 await p.keyboard.press('Escape');await check(4);await shot('pets')
 assert.equal(await p.locator('[data-do="select:9"] em').count(),1)
 assert.equal(await p.locator('[data-do="select:8"] em').count(),0)
 await p.setViewportSize({width:390,height:844})
 await c('nav:3');await check(2);await shot('gears');console.log(await p.evaluate(()=>[innerWidth,document.body.scrollWidth,scrollX,visualViewport.offsetLeft,document.querySelector('#app').getBoundingClientRect()]))
 await c('select:12');await c('equip');await c('close');await c('equip');await c('owner:1')
 await c('upgrade:0');assert.equal(await p.locator('.detail').count(),1)
 await shot('equipment');await c('close');await c('bag:1');await c('nav:0');await shot('mobilelist')
 await p.evaluate(()=>{for(let i=0;i<6;i++)s.roster[i]??=newHero();for(let i=8;i<12;i++)s.pets[i]??=newPet()})
 await p.setViewportSize({width:360,height:640})
 await c('nav:3');await c('bag:1')
 await p.locator('.book').evaluate(e=>e.scrollTop=e.scrollHeight)
 assert.ok(await p.locator('.book').evaluate(e=>e.scrollTop>0))
 await c('nav:0');await check(6);await c('select:3');await shot('narrowdetail')
 await p.touchscreen.tap(8,110);await check(6)
 await c('nav:4');await c('swap:0');await c('replace:4');await c('start');await c('retreat')
 assert.deepEqual(errors,[]);console.log('Collection interactions passed')
 }finally{await browser.close()}
})()

