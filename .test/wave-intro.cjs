const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),{spawn}=require('node:child_process'),{once}=require('node:events');
const movie=process.argv.includes('movie');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 const enc=movie&&spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','mjpeg','-framerate','30','-i','pipe:0','-an','-c:v','libx264','-preset','fast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart','.test/wave-intro.mp4'],{stdio:['pipe','ignore','inherit'],windowsHide:true});
 try{
 for(const width of (movie?[390]:[360,390])){
  const p=await browser.newPage({viewport:{width,height:width===390?844:640},deviceScaleFactor:movie?2:1,isMobile:true,hasTouch:true,offline:true,reducedMotion:width===360?'reduce':'no-preference'});
  p.on('pageerror',err=>{throw err});
  await p.goto('file:///D:/NinjaWars/NinjaWars.html');
  await p.evaluate(async width=>{
   await Promise.all([document.fonts.ready,battleAtlas.decode(),spiritAtlas.decode()]);
   s=initial();s.sound=false;stage=4;s.cleared=4;page=4;
   for(const h of Object.values(s.roster))h.lv=12;
   render();
   if(width===360)document.documentElement.style.filter='grayscale(1)';
   window.requestAnimationFrame=cb=>{window.frame=cb;return 7};
   let seed=810,ms=10;
   const f=window.f=startFight(s,stage,()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
   modal='fight';raidAction=battleUI(f,endRaid);frame(ms);raidAction('auto');
   if(width===360)raidAction('speed');
   window.runNext=()=>{
    for(let i=0;i<9000&&!f.over&&f.phase!=='draft';i++)frame(ms+=1000/30);
    if(f.phase!=='draft')throw Error('could not reach draft at '+f.wave+' '+f.phase);
    return [f.wave,f.time,f.total,f.enemies.length,f.incoming.length,document.querySelector('#draftTitle').textContent];
   };
   window.advance=(n)=>{
    if(n===0)document.querySelector('.choices button').click();
    frame(ms+=1000/30);
    if(f.phase==='transition'&&(f.enemies.length||f.incoming.length||!document.querySelector('.spinKey').disabled))throw Error('early '+f.phase);
    return [f.wave,f.phase,f.transition?.elapsed,f.time,f.enemies.length,document.querySelector('.waveIntro').innerText]
   };
  },width);
  for(let w=1;w<=4;w++){
    const r=await p.evaluate(()=>runNext());console.log(width,r);
    assert.equal(r[0],w);assert.equal(r[3]+r[4],0);
    assert.equal(r[5],w===3?'禁术现世':'秘卷三选一');
    await p.waitForTimeout(280);
    const show=movie&&(w===2||w===4);
    if(show){
      const snap=await p.screenshot({type:'jpeg',quality:97});
      for(let j=0;j<26;j++)if(!enc.stdin.write(snap))await once(enc.stdin,'drain');
    }
    for(let n=0;n<(show?106:55);n++){
     const row=await p.evaluate(n=>advance(n),n);
     if(n===14){console.log(width,row);assert.equal(row[1],'transition');assert.equal(row[3],r[1]);assert.equal(row[4],0)}
     if(n===35){assert.equal(row[1],'battle');assert.equal(row[0],w+1);assert.ok(row[4])}
     if(!movie&&(n===14||n===52))await p.screenshot({path:'.test/intro-'+width+'-'+(w+1)+'-'+n+'.png'});
     if(show){const snap=await p.screenshot({type:'jpeg',quality:97});if(!enc.stdin.write(snap))await once(enc.stdin,'drain')}
    }
  }
  await p.close()
 }
 }finally{if(movie)enc.stdin.end();await browser.close();if(movie)console.log('exit',await once(enc,'exit'))}
})()
