const { chromium } = require('playwright-core'), { spawn } = require('node:child_process'), { once } = require('node:events');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 const enc=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','mjpeg','-framerate','30','-i','pipe:0','-an','-c:v','libx264','-preset','fast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart','.test/attack-slow.mp4'],{stdio:['pipe','ignore','inherit'],windowsHide:true});
 try{
 for(const team of [[2,0,1],[0,3,4]]){
 const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,offline:true});
 p.on('pageerror',err=>{throw err});
 await p.goto('file:///D:/NinjaWars/NinjaWars.html');
 await p.evaluate(async (team)=>{
 await Promise.all([document.fonts.ready,battleAtlas.decode()]);s.sound=false;
 for(const i of team)s.roster[i]??=newHero();s.team=team;
 window.requestAnimationFrame=cb=>{window.stepUI=cb;return 7};
 const f=window.f=startFight(s,0,()=>.78);
 modal='fight';raidAction=battleUI(f,()=>{});let time=1;stepUI(time);
 window.nextFrame=()=>stepUI(time+=1000/60);
 for(let i=0;i<22;i++)nextFrame();
 },team);
 const field=await p.locator('.duel').boundingBox();
 console.log(team,field);
 for(let j=0;j<195;j++){
 await p.evaluate(()=>nextFrame());
 const frame=await p.screenshot({type:'jpeg',quality:97,clip:{x:0,y:Math.floor(field.height)-340,width:390,height:340}});
 if(!enc.stdin.write(frame))await once(enc.stdin,'drain');
 }
 await p.close()
 }
 }finally{enc.stdin.end();await b.close();console.log('exit',await once(enc,'exit'))}
})()
