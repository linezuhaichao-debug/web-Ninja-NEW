const {chromium}=require('playwright-core');
const path=require('node:path'), {pathToFileURL}=require('node:url');
(async()=>{
const b=await chromium.launch({channel:'chrome'});
try{
for(const [width,height,reducedMotion] of [[390,844,'no-preference'],[360,640,'reduce']]){
 const p=await b.newPage({viewport:{width,height},offline:true,reducedMotion});
 p.on('pageerror',e=>console.error(e));
 await p.goto(pathToFileURL(path.resolve('index.html')).href);
 await p.evaluate(async()=>{
 await document.fonts.ready; s.sound=false;
 window.requestAnimationFrame=cb=>{window.renderBattle=cb;return 4};
 let seed=304;
 const rng=()=> (seed=(1664525*seed+1013904223)>>>0)/4294967296;
 modal='fight'; window.f=startFight(s,0,rng); raidAction=battleUI(f,()=>{});
 window.ms=10;renderBattle(ms);
 window.go=(n)=>{for(let j=0;j<n;j++)renderBattle(ms+=1000/60)};
 window.cast=(n)=>{f.chances++;let tmp=f.rng;f.rng=()=>.29+.20*n;startSpin(f);f.rng=tmp};
 });
 async function shot(t,tick=0){
 await p.evaluate(n=>go(n),tick);
 await p.screenshot({path:'.test/line'+width+'-'+t+'.png'});
 }
 await shot('ready',49);await shot('in',130);
 await p.evaluate(()=>cast(1));
 await shot('announce',96); await shot('cut',95);await shot('hit',13);
 await p.evaluate(()=>{raidAction('auto');go(270)});
 await shot('rewards');
 await p.evaluate(()=>raidAction('scrolls'));
 await shot('info');await p.evaluate(()=>raidAction('resume'));
 await p.evaluate(()=>{go(610);});
 await shot('boss');
 if(width===360){await p.addStyleTag({content:'body{filter:grayscale(1)}'});await shot('gray');}
 console.log(await p.evaluate(()=>[f.wave,f.time,f.phase,f.cleared,f.scrolls,f.options,f.units.map(u=>u.hp)]));
 await p.close()
}
}finally{await b.close()}
})()
