const {chromium}=require('playwright-core');
(async()=>{const browser=await chromium.launch({channel:'chrome',headless:true});
try{
const p=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1.5,offline:true});
await p.goto('file:///D:/NinjaWars/NinjaWars.html');
await p.evaluate(()=>document.fonts.ready);
const click=async n=>p.locator('[data-do="'+n+'"]').first().click({timeout:4500});
const shot=async n=>{await p.waitForTimeout(360);await p.screenshot({path:'.test/live-'+n+'.jpg',quality:95})};
await click('nav:4');await click('stage:0');await click('start');await click('speed');await click('auto');
for(let i=0;i<3;i++){
 await p.locator('.choices').waitFor({timeout:45000});
 await p.waitForTimeout(300);
 let choice=p.locator('[data-do="learn:fortune"],[data-do="learn:luck"],[data-do="learn:rebound"],[data-do="learn:focus"]');
 if(!await choice.count())choice=p.locator('.choices button');console.log(await choice.first().innerText());await choice.first().click();
}
await click('scrolls');await shot('scrolls');await click('resume');
await click('pause');await shot('team');await click('inspect:rules');await shot('rules');
}finally{await browser.close()}})()
