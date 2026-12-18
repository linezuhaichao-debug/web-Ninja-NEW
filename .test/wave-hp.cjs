const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
 for(const [width,height] of [[390,844],[360,640]]){
  const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,offline:true,hasTouch:true,isMobile:true,reducedMotion:width===360?'reduce':'no-preference'});
  p.on('pageerror',e=>{throw e});
  await p.goto('file:///D:/NinjaWars/NinjaWars.html');
  await p.evaluate(async(width)=>{
   await Promise.all([document.fonts.ready,battleAtlas.decode(),spiritAtlas.decode()]);
   s.sound=false;
   if(width===360)document.documentElement.style.filter='grayscale(1)';
   window.requestAnimationFrame=cb=>{window.stepUI=cb;return 7};
   window.take=(i,w,ratio)=>{
    const f=startFight(s,i,()=>.74);
    f.enemies=[];f.incoming=[];f.wave=f.cleared=w-1;
    f.scrolls=['focus','star','fortune','moon'].slice(0,w-1);
    sendReinforcements(f);
    f.total=9999;
    f.units.forEach((u,j)=>{u.x=[170,125,85][j];u.cd=99;});
    f.enemies.push(...f.incoming.splice(0));
    f.enemies.forEach((e,j)=>{e.hp=Math.floor(e.max*ratio);e.x=[266,291,278,324,346][j];e.cd=99;});
    modal='fight';raidAction=battleUI(f,()=>{});
    stepUI(1);stepUI(10);
    const sel=(q)=>document.querySelector(q);
    const [a,b,c]=['.waveInfo span','.waveTarget','.waveInfo small'].map(q=>sel(q).getBoundingClientRect());
    return [sel('.waveInfo').innerText,sel('.foeHp i').style.transform,b.left-a.right,c.left-b.right,sel('.forecast').innerText];
   };
  },width);
  for(const [i,w,ratio] of [[5,1,1],[4,2,.613],[4,3,.5],[5,4,1],[5,5,1]]){
   const details=await p.evaluate(args=>take(...args),[i,w,ratio]);
   console.log(width,w,details);
   await p.screenshot({path:'.test/health-'+width+'-'+w+'.png'});
   assert.ok(details[2]>=3&&details[3]>=3);
  }
  await p.close();
 }
 }finally{await browser.close()}
})()
