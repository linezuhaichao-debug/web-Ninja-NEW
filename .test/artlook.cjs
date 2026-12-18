const {chromium}=require('playwright-core');
const {pathToFileURL}=require('url');
const path=require('path');
(async()=>{let b=await chromium.launch({channel:'chrome'});try{
for(let w of [390,360]){
const p=await b.newPage({viewport:{width:w,height:w===360?640:844},reducedMotion:'reduce',offline:true});
p.on('pageerror',console.error);p.on('console',m=>console.log(m.text().slice(0,140)))
await p.goto(pathToFileURL(path.resolve('index.html')).href);await p.evaluate(()=>document.fonts.ready)
const click=a=>p.locator('button[data-do="'+a+'"]').first().click({timeout:3000})
const shot=async n=>{await p.waitForTimeout(285);await p.screenshot({path:'.test/art'+w+n+'.png'});console.log(n,await p.evaluate(()=>[...document.querySelectorAll('button')].filter(el=>el.offsetWidth>0&&[...document.querySelectorAll('#overlay>*')].every(x=>x.contains(el))&&(el.offsetWidth<44||el.offsetHeight<44||el.getBoundingClientRect().right>innerWidth)).map(el=>[el.dataset.do,el.offsetWidth,el.offsetHeight])))}
await shot('home');await click('nav:0');await shot('list');await click('select:0');await shot('profile');await click('profile:3');await shot('equip');await click('backProfile');await click('nav:3');await shot('bag');await click('nav:4');await shot('stages');await click('stage:0');await shot('setup');await click('start');await shot('battle');await click('pause');await shot('pause');
}
}finally{await b.close()}})()
