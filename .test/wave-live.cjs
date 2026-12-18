const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,offline:true,hasTouch:true,isMobile:true});
  p.on('pageerror',e=>{throw e});
  await p.goto('file:///D:/NinjaWars/NinjaWars.html');
  await p.evaluate(async()=>{
   await Promise.all([document.fonts.ready,battleAtlas.decode(),spiritAtlas.decode()]);
   s=initial();s.sound=false;stage=4;s.cleared=4;page=4;
   for(const h of Object.values(s.roster))h.lv=12;
   render();
   window.requestAnimationFrame=cb=>{window.frame=cb;return 7};
   let seed=810,ms=10,last=0,priorHp=-1,active=0,captured=false;
   const f=startFight(s,stage,()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
   window.states=[];
   let samples=0;
   const bar=document.querySelector.bind(document);
   modal='fight';raidAction=battleUI(f,endRaid);frame(ms);raidAction('auto');
   window.runUntil=()=>{
    for(let i=0;i<15000&&!f.over;i++){
      frame(ms+=1000/30);
      const {wave,max,hp,progress,solo}=waveStatus(f);
      if(wave<last||wave>last+1)throw Error('wave jump');
      if(wave!==last){
       if(last&&priorHp)throw Error('previous HP left '+priorHp);
       states.push([wave,hp,max,progress]);priorHp=max;last=wave;captured=false;
      }
      if((wave===5)!==solo || (wave<5 && f.enemies.some(e=>e.id!==12||e.boss))) throw Error("early boss"); if(f.phase==="transition"&&(f.enemies.length||f.incoming.length))throw Error("early wave"); if(hp>priorHp||hp<0||Math.abs(parseFloat(bar('.foeHp i').style.transform.slice(7))-hp/max)>0.00001)throw Error('wrong HP at '+f.time);
      if(solo&&[...f.enemies,...f.incoming].some(e=>e.wave!==wave))throw Error('boss overlap');
      if(!solo&&bar('.waveInfo small').textContent!=='守关 '+progress+'%')throw Error('bad percentage');
      if(solo&&bar('.waveInfo small').textContent!==fmt(hp)+' / '+fmt(max))throw Error('bad boss');
      priorHp=hp;samples++;
      if(f.phase==='draft'){
        if(hp!==0||progress!==100)throw Error('early popup');
        states.at(-1).push('empty at '+f.time.toFixed(1));document.querySelector('.choices button').click();
      }
      if(!captured&&progress>=25&&progress<=77&&!f.outro&&f.phase==='battle'&&!f.banner&&!f.awake&&[2,5].includes(wave)&&f.enemies.every(e=>e.x<339)&&!f.incoming.length){
       captured=true;return {snap:wave,hp,max,progress};
      }
    }
    return {states,result:f.over,samples};
   }
  });
  for(let i=0;i<3;i++){
   const r=await p.evaluate(()=>runUntil());console.log(r);
   if(r.snap){await p.screenshot({path:'.test/wave-live-'+r.snap+'.png'})}
   else {assert.equal(r.result,'胜利');assert.equal(r.states.length,5);break}
  }
 }finally{await browser.close()}
})();

