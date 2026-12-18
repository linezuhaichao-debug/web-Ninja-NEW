const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
 const p=await browser.newPage({viewport:{width:1440,height:810}})
 const errors=[];p.on('pageerror',e=>errors.push(e))
 await p.goto('file:///D:/NinjaWars/'+(process.argv[2]||'')+'index.html')
 const c=a=>p.locator('button[data-do="'+a+'"]').first().click({timeout:3000})
 async function shot(n){await p.waitForTimeout(350);await p.screenshot({path:'.test/'+n+'.jpg',quality:92})}
 await p.evaluate(()=>document.fonts.ready)
 await shot('newhome')
 await c('pool');await shot('prob');await c('close')
 await p.evaluate(()=>{const seq=[0,0.97,.06,.4,.75,.75,.4,.4,.4];Math.random=()=>seq.shift()??0})
 await c('spin:1');await p.waitForSelector('.record');await shot('wins')
 await c('close');await shot('lines')
 await p.reload();await c('history');await shot('records');await c('close')
 await p.setViewportSize({width:390,height:844});await shot('vertical');await c('pool');await shot('vp');await c('close')
 await c('spin:10');await p.waitForSelector('.record',{timeout:12000})
 assert.equal(await p.locator('.record').count(),10)
 await shot('multi')
 await c('close');await c('nav:3');await c('nav:4');await c('start');await c('retreat')
 assert.deepEqual(errors,[])
 console.log('Wheel UI passed')
 }finally{await browser.close()}
})()
