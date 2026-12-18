const {chromium}=require('playwright-core'),{pathToFileURL}=require('url'),path=require('path');
(async()=>{const b=await chromium.launch({channel:'chrome'});try{for(const [width,height] of [[390,844],[360,640]]){
const p=await b.newPage({viewport:{width,height},offline:true,isMobile:true,hasTouch:true,deviceScaleFactor:process.argv.includes('export')?2:1,reducedMotion:'reduce'});
p.on('pageerror',e=>console.error(e.message));p.setDefaultTimeout(3700)
await p.goto(pathToFileURL(path.resolve(process.argv.includes('offline')?'NinjaWars.html':'index.html')).href);
await p.evaluate(()=>document.fonts.ready);
const snap=async n=>{await p.waitForTimeout(150);await p.screenshot({path:path.join(__dirname,'shop-'+width+'-'+n+'.png')})};
const tap=a=>p.locator('[data-do="'+a+'"]').last().tap()
await snap('home');
if(process.argv.includes('home'))continue;
await tap('rate:5');await snap('rate');
await tap('pool');await snap('pool');await tap('close');
await tap('nav:0');await snap('heroes');
await tap('select:0');await snap('hero');await tap('backProfile');
await tap('nav:1');await snap('pets');
await tap('nav:3');await snap('bag');
await tap('nav:4');await snap('stages');await tap('stage:0');await snap('team');
await p.evaluate(()=>{const start=startFight;startFight=(...args)=>{const f=start(...args);window.t=f;f.chances=2;return f}})
await tap('start');await p.waitForTimeout(750);await snap('battle');
await tap('pause');await snap('pause');await tap('resume');
await tap('battleSpin');await p.waitForTimeout(1150);await snap('cast');
await p.close();
}}finally{await b.close()}})()
