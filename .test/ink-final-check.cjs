const {chromium}=require('playwright-core'), {pathToFileURL}=require('url'),path=require('path'),assert=require('node:assert/strict');
(async()=>{
const b=await chromium.launch({channel:'chrome'});try{
const page=await b.newPage({viewport:{width:360,height:640},offline:true});
page.setDefaultTimeout(6000);
page.on('pageerror',e=>{throw e});
await page.goto(pathToFileURL(path.resolve('NinjaWars.html')).href);
await page.evaluate(()=>document.fonts.ready);
await page.addStyleTag({content:'#app {filter:grayscale(1)}'});
const doIt=async id=>page.locator('button[data-do="'+id+'"]').last().click();
const snap=async name=>page.screenshot({path:'.test/g-'+name+'.png'});
await snap('home');
const lever=await page.locator('.lever').boundingBox();
await page.mouse.move(lever.x+lever.width/2,lever.y+22);
await page.mouse.down();await page.mouse.move(lever.x+lever.width/2,lever.y+lever.height*.8,{steps:6});await page.mouse.up();
await page.locator('.panel[data-modal="result"]').waitFor();
assert.deepEqual(await page.evaluate(()=>[s.count,s.tickets]),[1,29]);
await doIt('close');await doIt('nav:4');await doIt('stage:0');
await page.evaluate(()=>{const original=startFight;startFight=(...a)=>{window.f=original(...a);f.chances=1;let cycle=0;f.rng=()=>[.3,.5,.7][cycle++ % 3];return f;};});
await doIt('start');
await page.locator('.forecast.warn').waitFor();await snap('alert');
await doIt('battleSpin');await page.locator('.spent').first().waitFor();await snap('skill');
console.log('Lever pull, spend, battle alert, active and spent Reel states passed')
}finally{await b.close()}})()
