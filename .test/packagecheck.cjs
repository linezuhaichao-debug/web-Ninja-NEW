const {chromium}=require('playwright-core');
(async()=>{
const browser=await chromium.launch({channel:'chrome',headless:true,args:[]})
try{
const p=await browser.newPage({viewport:{width:1440,height:810}})
p.on('pageerror',console.error);p.on('console',msg=>console.log(msg.text()))
await p.goto('file:///D:/NinjaWars/.test/package/index.html')
await p.evaluate(()=>document.fonts.ready)
const shot=async name=>p.screenshot({path:'.test/'+name+'.jpg',quality:88})
const c=async a=>p.locator('button[data-do="'+a+'"]').first().click({timeout:2500})
await shot("home")
await c('spin:10');await p.waitForTimeout(2000);await shot('spin');await c('close')
await c('nav:0');await shot('roster');await c('upgrade:0')
await c('nav:4');await shot('team');await c('start');await shot('fight')
await c('auto');await p.waitForTimeout(3400);await shot("won")
await p.reload()
for(const [width,height] of [[1280,960],[390,844],[844,390]]){await p.setViewportSize({width,height});await shot('home'+width)}
}finally{await browser.close()}
})()


