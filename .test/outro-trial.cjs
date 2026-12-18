const {chromium}=require('playwright-core'),{spawn}=require('node:child_process'),{once}=require('node:events'),assert=require('node:assert/strict');
const movie=process.argv.includes('record');
(async()=>{
const browser=await chromium.launch({channel:'chrome'});
const enc=movie&&spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','mjpeg','-framerate','30','-i','pipe:0','-an','-c:v','libx264','-preset','fast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart','.test/outro.mp4'],{stdio:['pipe','ignore','inherit'],windowsHide:true});
try{
for(const width of (movie?[390]:[390,360]))for(const scene of ['wave','win','lose']){
 const height=width===390?844:640;
 const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:movie?2:1,isMobile:true,hasTouch:true,offline:true,reducedMotion:width===360?'reduce':'no-preference'});
 p.on('pageerror',e=>{throw e});
 await p.goto('file:///D:/NinjaWars/NinjaWars.html');
 if(width===360)await p.addStyleTag({content:'#app{filter:grayscale(1)}'});
 await p.evaluate(async({scene,width})=>{
   await Promise.all([document.fonts.ready,battleAtlas.decode(),spiritAtlas.decode()]);
   const click=window.tap=k=>document.querySelector('button[data-do="'+k+'"]').click();
   s.sound=false;
   click('nav:4');click('stage:0');
   const orig=startFight, pay=settle;
   window.paid=0;
   settle=(...args)=>{paid++;return pay(...args)};
   startFight=(state,index)=>{
    const f=window.f=orig(state,index,()=>.72);
    const lost=scene==='lose';
    if(scene==='wave'){
      f.enemies.length=1;f.enemies[0].lane=2;
      f.enemies[0].hp=25;f.total=waveHealth(0,1)-25;
    }else{
      f.enemies=[];f.wave=4;f.cleared=4;f.scrolls=['focus','crit','moon','nova'];sendReinforcements(f);
      f.enemies[0].hp=lost?1102:25;
      f.total=waves.reduce((v,_,i)=>v+waveHealth(0,i+1),0)-f.enemies[0].hp;
      f.enraged=true;f.spins=13;f.awakenings=3;
    }
    f.record=scene==='wave'?9:47;f.combo=scene==='wave'?8:14;f.lastHit=0;
    f.chakra=62.5;
    f.units.forEach((u,i)=>{u.x=[166,121,81][i];u.cd=!lost&&i===0?.32:99;if(lost)u.hp=14});
    if(lost){f.enemies[0].attacks=2;f.enemies[0].cd=.14}
    f.enemies[0].x=scene==='wave'?244:270;
    return f;
   };
   window.requestAnimationFrame=cb=>{window.stepUI=cb;return 7};
   click('start');
   if(width===360||scene==='lose')click('speed');
   let time=1;stepUI(time);
   window.run=n=>{for(let j=0;j<n;j++)if(!f.over)stepUI(time+=1000/60)};
   window.read=()=>({t:time/1000,sim:f.time,screen:f.sceneTime,phase:f.phase,delay:f.outro?.elapsed,options:f.options.length,title:document.querySelector('[data-modal=end] h2')?.textContent,paid,cleared:s.cleared});
 },{scene,width});
 const max=scene==='wave'?90:138, samples=[0,18,23,30,40,48,55,63,69,76,86,94,105,118,128];
 let phase='',cover=0,lastFrame;
 for(let j=0;j<max;j++){
   const r=await p.evaluate(()=>{run(2);return read()});
   if(r.phase!==phase){console.log(width,scene,j,r);phase=r.phase;cover=0}
   if(r.phase==='fall'||r.phase==='clear'){assert.equal(r.options,0);assert(!r.title);assert.equal(r.paid,0);assert.equal(r.cleared,0)}
   if(r.phase==='end'||r.phase==='draft'){
     if(++cover<=11&&movie)await p.evaluate(t=>document.querySelector(".panel,.raidSheet")?.getAnimations().forEach(a=>{a.pause();a.currentTime=t}),cover*1000/30);else if(cover===1)await p.waitForTimeout(360);
     assert.equal(r.paid,scene==='wave'?0:1);
     assert.equal(r.cleared,scene==='win'?1:0);
     if(scene==='wave')assert.equal(r.options,3);
   }
   if(movie){
    if(cover<=11)lastFrame=await p.screenshot({type:'jpeg',quality:97});
    if(!enc.stdin.write(lastFrame))await once(enc.stdin,'drain');
   }else if(samples.includes(j))await p.screenshot({path:'.test/end-'+scene+width+'-'+j+'.png'});
 }
 assert.equal(phase,scene==='wave'?'draft':'end');
 if(scene==='wave'){
  const after=await p.evaluate(()=>{document.querySelector('.choices button').click();run(105);return read()});
  assert.equal(after.phase,'battle');assert(after.sim>.9);
 }else{
  const r=await p.evaluate(()=>read());assert.equal(r.title,scene==='lose'?'战斗败北':'战斗胜利');
 }
 await p.close()
}
}finally{if(movie)enc.stdin.end();await browser.close();if(movie)console.log('exit',await once(enc,'exit'))}
})()



