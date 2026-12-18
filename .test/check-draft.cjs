const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
 for (const [width,height] of [[360,640],[390,844]]){
 const p=await b.newPage({viewport:{width,height},offline:true,hasTouch:true,isMobile:true,reducedMotion:width===360?'reduce':'no-preference'});
 p.on('pageerror',e=>{throw e});
 await p.goto('file:///D:/NinjaWars/NinjaWars.html');
 p.setDefaultTimeout(12000);
 const tap=key=>p.locator('button[data-do="'+key+'"]').last().tap();
 await tap('nav:4'); await tap('stage:0');
 await p.evaluate(async()=>{await document.fonts.ready;
 let seed=393, base=startFight;
 startFight=(s,i)=>window.f=base(s,i,()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const spin=startSpin; let reelSeed=9771;
 startSpin=f=>{const rng=f.rng; f.rng=()=>(reelSeed=(Math.imul(reelSeed,1664525)+1013904223)>>>0)/4294967296; const result=spin(f); f.rng=rng;return result};});
 if(width===360)await p.addStyleTag({content:'#app {filter:grayscale(1)}'});
 await tap('start'); await tap('auto');await tap('speed');
 for (let i=1;i<=9;i++){
  if(i>1 && (width===360 || i>2))await p.evaluate(()=>{f.incoming.length=0;for(const e of f.enemies){e.hp=0;e.dead=f.time}});
  const choices=p.locator('.decision .choices');
  await choices.waitFor();
  const info=await p.evaluate(()=>{const s=document.querySelector('.raidSheet');return [s.clientHeight,s.scrollHeight,s.clientWidth,s.scrollWidth,document.querySelector('#draftTitle').innerText,f.scrolls.length]});
  console.log(width,i,info);
  assert.equal(info[0],info[1]);assert.equal(info[2],info[3]);assert.equal(info[4],i===6?'禁术现世':'秘卷三选一');assert.equal(info[5],i-1);
  if([1,2,6,9].includes(i)){
   await p.waitForTimeout(360);
   await p.screenshot({path:'.test/draft-'+width+'-'+i+'.png'});
  }
  await choices.locator('button').first().tap();
  assert.equal(await p.locator('[data-do=auto]').innerText(),'自动中');
  assert.equal(await p.locator('[data-do=speed]').innerText(),'2×');
 }
 await p.close();
 }
 }finally{await b.close()}
})();
