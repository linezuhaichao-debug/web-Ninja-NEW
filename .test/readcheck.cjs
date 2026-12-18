const {chromium}=require('playwright-core');
const {pathToFileURL}=require('url');
const path=require('path');
(async()=>{let b=await chromium.launch({channel:'chrome'});try{
for(let width of [320,360,390,768,1100]){
const p=await b.newPage({viewport:{width,height:width===320?568:width===360?640:844},reducedMotion:'reduce',offline:true});
p.on('pageerror',console.error);
await p.goto(pathToFileURL(path.resolve('ArtBible.html')).href);
console.log(width,await p.evaluate(async()=>{await readyForPrint;return [document.body.scrollWidth,...Array.from(document.querySelectorAll('section'),e=>e.scrollWidth)]}))
if(width>=768)continue;
await p.goto(pathToFileURL(path.resolve('index.html')).href);await p.evaluate(()=>document.fonts.ready)
const click=a=>p.locator('button[data-do="'+a+'"]').last().click({timeout:3000})
const shot=async n=>{await p.waitForTimeout(170);if(width===360||n==='home')await p.screenshot({path:'.test/audit'+width+n+'.png'});let issues=await p.evaluate(()=> {
const root=document.querySelector('#overlay').firstElementChild||document.querySelector('#app');
const results=new Set();
for(const el of root.querySelectorAll('*')) {
 if(!el.offsetWidth || el.getBoundingClientRect().top>innerHeight || el.getBoundingClientRect().bottom<0)continue;
 const st=getComputedStyle(el)
 if([...el.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()) && parseFloat(st.fontSize)<12)results.add(el.tagName+'.'+el.className+':'+Math.round(parseFloat(st.fontSize)));
 if(el.matches('button')&&(el.offsetWidth<44||el.offsetHeight<44||el.getBoundingClientRect().right>innerWidth))results.add('target '+el.dataset.do+' '+el.offsetWidth+'x'+el.offsetHeight);
 if(el.scrollWidth-el.clientWidth>3&&el.matches('.content,.row,.itemActions,.candidate,.player,.raidTools,.memberRow,.squad,.slotMessage,.odds,.preview,.gearSlot,.book,.collection,header,.resources,.tile,button'))results.add('wide '+el.tagName+el.className+' '+(el.scrollWidth-el.clientWidth))
}
return [...results];
});if(issues.length)console.log(n,issues.join(', '))}
await shot('home');for(const id of ['pool','history','daily','tasks','settings']){await click(id);await shot(id);await click('close')}
await click('nav:0');await shot('list');await click('select:0');await shot('profile');await click('profile:1');await shot('upgrade');await click('profile:3');await shot('equip');await click('slot:0');await shot('candidates');await click('close');await click('backProfile');await click('nav:3');await shot('bag');await click('bag:1');await shot('materials');await click('nav:4');await shot('stages');await click('stage:0');await shot('setup');await click('start');await shot('battle');await click('pause');await shot('pause');await click('inspect:rules');await shot('rules');await p.close()
}
}finally{await b.close()}})()
