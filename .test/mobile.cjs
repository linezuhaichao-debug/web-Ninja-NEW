const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
 const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
 const errors=[];p.on('pageerror',e=>{console.log(e);errors.push(e)})
 await p.goto('file:///D:/NinjaWars/'+(process.argv[2]||'index.html'))
 const c=a=>p.locator('button[data-do="'+a+'"]').first().tap({timeout:2500})
 async function shot(n){await p.waitForTimeout(300);await p.screenshot({path:'.test/'+n+'.jpg',quality:95})}
 await p.evaluate(()=>document.fonts.ready)
 await shot('start')
 await c('pool');await shot('mprob');await c('close')
 await c('rate:5')
 await p.evaluate(()=>{const seq=[0,.97,.06,.4,.75,.75,.4,.4,.4];Math.random=()=>seq.shift()??0})
 const session=await p.context().newCDPSession(p)
 const box=await p.locator('.grip').boundingBox()
 const pull=async distance=>{
 for(const [type,dy] of [['touchStart',0],['touchMove',distance],['touchEnd',0]])await session.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:box.x+box.width/2,y:box.y+20+dy}]})
 }
 await pull(8);await p.waitForTimeout(120)
 assert.equal(await p.evaluate(()=>s.tickets),30)
 await pull(131);await p.waitForSelector('.record',{timeout:4000});await shot('prizes')
 assert.deepEqual(await p.evaluate(()=>[s.count,s.tickets,s.roster[0].soul,s.pets[8].jade]),[1,25,5,5])
 await c('close');await c('nav:0');await shot('mhero')
 await c('nav:1');await shot('mpet')
 await c('nav:3');await shot('mbag')
 await c('nav:4');await shot('mteam');await c('start');await shot('mfight');await c('retreat')
 await c('nav:2')
 await p.setViewportSize({width:360,height:640});await shot('short')
 await c('nav:4');await c('start');await shot('shortfight');await c('retreat')
 await p.setViewportSize({width:1440,height:900});await c('nav:2');await shot('pc')
 assert.deepEqual(errors,[])
 console.log('Mobile flow passed')
 }finally{await browser.close()}
})()
