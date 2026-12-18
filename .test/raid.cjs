const {chromium}=require('playwright-core');
(async()=>{
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
const p=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1.5});
p.on('pageerror',e=>console.error(e));p.on('console',msg=>console.log(msg.text().slice(0,130)));
await p.goto('file:///D:/NinjaWars/'+(process.argv[2]||'index.html'));
await p.evaluate(()=>document.fonts.ready);
const shot=async n=>p.screenshot({path:'.test/raid'+n+'.jpg',quality:92}),c=async n=>p.locator('[data-do="'+n+'"]').first().click({timeout:2000});
await c('nav:4');await c('stage:0');await shot('team');await c('start');await p.waitForTimeout(1450);await shot('1');
await p.waitForTimeout(1300);await shot('2');
await c('auto');await c('speed');await p.waitForTimeout(980);await shot('3');
await c('pause');await shot('pause');await c('resume');
await p.locator('.choices').waitFor({timeout:24000});await p.waitForTimeout(300);await shot('choice');
}finally{await browser.close();}
})()
