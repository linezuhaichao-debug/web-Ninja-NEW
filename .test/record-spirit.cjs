const {chromium}=require('playwright-core'),{spawn}=require('node:child_process'),{once}=require('node:events');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 const enc=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','mjpeg','-framerate','30','-i','pipe:0','-an','-c:v','libx264','-preset','fast','-crf','15','-pix_fmt','yuv420p','-movflags','+faststart','.test/spirit-preview.mp4'],{stdio:['pipe','ignore','inherit'],windowsHide:true});
 const ended=once(enc,'exit');
 try{
 const p=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,offline:true});
 p.on('pageerror',err=>{throw err});
 await p.goto('file:///D:/NinjaWars/NinjaWars.html');
 await p.evaluate(async()=>{
   await Promise.all([document.fonts.ready,battleAtlas.decode(),spiritAtlas.decode()]);
   window.requestAnimationFrame=cb=>{window.stepUI=cb;return 7};
   window.newTake=id=>{
     s=initial();s.sound=false;s.pet=id;s.pets[id]={rank:1,shards:0};
     const f=window.f=startFight(s,0,()=>.9); f.chances=1; if(id===10)f.units.forEach(u=>u.hp-=50);
     modal='fight';raidAction=battleUI(f,()=>{});
     let time=1;stepUI(time);window.run=n=>{for(let j=0;j<n;j++)stepUI(time+=1000/60)};
     run(60);raidAction('battleSpin');run(111);
   }
 });
 for(let id=7;id<=11;id++){
   await p.evaluate(id=>newTake(id),id);
   await p.waitForTimeout(100);
   const field=await p.locator('.duel').boundingBox();
   for(let j=0;j<69;j++){
     await p.evaluate(()=>run(2));
     const data=await p.screenshot({type:'jpeg',quality:97,clip:{x:0,y:0,width:390,height:Math.floor(field.height)}});
     if(!enc.stdin.write(data)) await once(enc.stdin,'drain');
   }
   console.log(await p.evaluate(()=>{const done=[f.pet,f.awakenings,f.time];raidAction('pause');raidAction('retreat');return done}));
 }
 }finally{enc.stdin.end();await browser.close();console.log('exit',await ended)}
})();
