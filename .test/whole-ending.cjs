const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
 const page=await browser.newPage({viewport:{width:390,height:844},offline:true});
 page.on('pageerror',err=>{throw err});
 await page.goto('file:///D:/NinjaWars/NinjaWars.html');
 const run=async(index,speed)=>page.evaluate(async({index,speed})=>{
  await Promise.all([document.fonts.ready,battleAtlas.decode(),spiritAtlas.decode()]);
  s=initial();s.sound=false;stage=index;page=4;render();
  window.requestAnimationFrame=cb=>{window.frame=cb;return 7};
  let seed=810,delivered=0,ms=10;
  const f=startFight(s,index,()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  let firstDraft=-1,ending=-1;
  const durations=[];
  modal='fight';
  raidAction=battleUI(f,result=>{delivered++;endRaid(result)});
  frame(ms);
  raidAction('auto');
  if(speed===2)raidAction('speed');
  let casts=0;
  for(let i=0;i<15000&&!f.over;i++){
   frame(ms+=1000/30);
   casts+=!!f.awake;
   if(f.phase==='fall'&&firstDraft<0)firstDraft=ms;
   if(f.phase==='clear'&&ending<0)ending=ms;
   if(f.phase==='draft'){
    const menu=document.querySelector('.decision .choices button');
    if(!menu)throw Error('menu hidden');
    durations.push(Math.round(ms-firstDraft));firstDraft=-1;
    menu.click();
   }
   if((f.phase==='fall'||f.phase==='clear')&&document.querySelector('.decision:not([hidden]),[data-modal=end]'))throw Error('too early');
  }
  return {index,speed,delivered,casts,result:f.over,phase:f.phase,total:f.total,elapsed:f.time,scrolls:f.scrolls,durations,outro:Math.round(ms-ending),wins:s.wins};
 },{index,speed});
 for(const [index,speed] of [[0,1],[5,1],[0,2],[5,2]]){
   const r=await run(index,speed); console.log(r);
   assert.equal(r.delivered,1);
   assert.equal(r.phase,'end');
   assert.ok(r.outro>=2640&&r.outro<=2720);
   assert.ok(r.durations.every(x=>x>=910&&x<=990));
   if(!index&&speed===1)assert.equal(r.wins,1);
   if(index===5&&speed===1)assert.equal(r.wins,0);
 }
 }finally{await browser.close()}
})()
