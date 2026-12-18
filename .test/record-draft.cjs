const {chromium}=require('playwright-core'),fs=require('fs'),{spawn}=require('node:child_process');
const {once}=require('events');
(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true});
try {
 const p=await b.newPage({viewport:{width:780,height:1688},deviceScaleFactor:1,offline:true});
 p.on('pageerror',console.error);
 await p.goto('file:///D:/NinjaWars/index.html');
 const click=key=>p.locator('button[data-do="'+key+'"]').last().click();
 await click('nav:4'); await click('stage:0');
 await p.evaluate(async()=>{await document.fonts.ready;
 let seed=393, base=startFight;
 startFight=(s,i)=>window.f=base(s,i,()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const spin=startSpin; let reelSeed=9771;
 startSpin=f=>{const rng=f.rng; f.rng=()=>(reelSeed=(Math.imul(reelSeed,1664525)+1013904223)>>>0)/4294967296; const result=spin(f); f.rng=rng;return result};
 const dest=audio.createMediaStreamDestination(),old=AudioNode.prototype.connect;
 AudioNode.prototype.connect=function(out,...args){if(out===audio.destination)old.call(this,dest);return old.call(this,out,...args)};
 const rec=new MediaRecorder(dest.stream);
 window.soundTrack=new Promise(resolve=>{rec.ondataavailable=e=>{const fr=new FileReader();fr.onload=()=>resolve(fr.result);fr.readAsDataURL(e.data)}});
 window.beginCapture=()=>{rec.start();return Date.now()/1000};
 window.endCapture=()=>rec.stop();
 });
 const cdp=await p.context().newCDPSession(p), frames=[];
 cdp.on('Page.screencastFrame',e=>{
 const time=e.metadata.timestamp;
 if(!frames.length || time-frames.at(-1)[0]>.023)frames.push([time,e.data]);
 cdp.send('Page.screencastFrameAck',{sessionId:e.sessionId}).catch(()=>{});
 });
 await cdp.send('Page.startScreencast',{format:'jpeg',quality:94,maxWidth:780,maxHeight:1688,everyNthFrame:1});
 const start=await p.evaluate(()=>beginCapture());
 await click('start'); await click('auto');
 await p.evaluate(()=>new Promise(res=>{
 let n=0,at=0,g=[];
 function review(){
   if(f.options.length){if(!at)at=performance.now()+1900; if(performance.now()>at){document.querySelector('.decision .choices button').click();at=0}}
   if (n!==f.spins) {g.push(f.spin.triple?f.spin.icons[0]:-1);n=f.spins}
   if(f.time>22.0) {endCapture();res(g);return;}requestAnimationFrame(review);
 } review();
 })).then(console.log);
 await cdp.send('Page.stopScreencast');
 const data=await p.evaluate(()=>soundTrack);
 fs.writeFileSync('.test/front-audio.webm',Buffer.from(data.split(',')[1],'base64'));
 const first=start+.24,last=frames.at(-1)[0];
 console.log('frame count',frames.length,'duration',last-first,'fps',frames.length/(last-first));
 const enc=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','mjpeg','-framerate','30','-i','pipe:0','-ss','0.24','-i','.test/front-audio.webm','-c:a','aac','-b:a','128k','-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart','-shortest','.test/draft-preview.mp4'],{stdio:['pipe','inherit','inherit'],windowsHide:true});
 for(let i=0,t=first;t<last;t+=1/30){
 while(i+1<frames.length&&frames[i+1][0]<=t)i++;
 if(!enc.stdin.write(Buffer.from(frames[i][1],'base64')))await once(enc.stdin,'drain');
 }
 enc.stdin.end();console.log('exit',await once(enc,'exit'));
}finally{await b.close()}
})()



