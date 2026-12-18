const {chromium}=require('playwright-core'),{spawn}=require('node:child_process');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
 const p=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true});
 await p.goto('file:///D:/NinjaWars/index.html');
 const tap=a=>p.locator('button[data-do="'+a+'"]').last().tap({timeout:3000});
 const pause=n=>p.waitForTimeout(n);
 await tap('nav:0');await tap('select:0');
 await p.evaluate(()=>{s.roster[0].shards=2;s.pets[8].shards=3;s.sound=false});
 await pause(600)
 const cdp=await p.context().newCDPSession(p)
 const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-r','30','-c:v','mjpeg','-i','pipe:0','-an','-c:v','libx264','-pix_fmt','yuv420p','-preset','veryfast','-crf','17','-movflags','+faststart','portrait-preview.mp4'],{stdio:['pipe','ignore','inherit']})
 let first,prev,frame=0,count=0;
 cdp.on('Page.screencastFrame',e=>{
   cdp.send('Page.screencastFrameAck',{sessionId:e.sessionId}).catch(()=>{});
   const stamp=e.metadata.timestamp;
   if(!first)first=stamp;
   while(prev && frame<Math.round((stamp-first)*30)){ff.stdin.write(prev);frame++}
   prev=Buffer.from(e.data,'base64');count++;
 });
 await cdp.send('Page.startScreencast',{format:'jpeg',quality:94,maxWidth:780,maxHeight:1688,everyNthFrame:1});
 await pause(1300);await p.locator('canvas.figure').tap();await pause(1450);await tap('profile:1');await pause(1100);
 await tap('upgrade:0');await pause(1450);await tap('profile:2');await pause(1450);await tap('profile:3');await pause(1300);
 await tap('backProfile');await pause(350);await tap('select:1');await pause(1700);await tap('viewFigure');await pause(1400);await tap('viewFigure');await tap('backProfile');await tap('nav:1');await pause(350);await tap('select:8');await pause(1100);await p.locator('canvas.figure').tap();await pause(1300);await tap('profile:2');await pause(1500);
 await cdp.send('Page.stopScreencast');
 console.log({frame,count});
 ff.stdin.end();await new Promise(resolve=>ff.on('exit',resolve))
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
