const {chromium}=require('playwright-core'),{spawn}=require('child_process'),{once}=require('events');
(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true}); 
try{
const p=await b.newPage({viewport:{width:720,height:1408}}); await p.goto('file:///D:/NinjaWars/NinjaWars.html');
await p.evaluate(async()=>{await Promise.all([battleAtlas.decode(),battleSheets[2].decode()]);const a=document.createElement('canvas'); a.style.cssText='position:absolute;left:0;top:0;width:720px;height:1408px';document.body.append(a);const paint=soloPainter(a);let active; window.frameFor=(id,n)=>{if(!n)active={cast:{id},elapsed:0};active.elapsed=n/30;paint(active);return a.toDataURL('image/jpeg',.94).split(',')[1]};});
const ff=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','pipe:0','-c:v','libx264','-preset','fast','-crf','20','-pix_fmt','yuv420p','-movflags','+faststart','awakening-showcase.mp4'],{stdio:['pipe','ignore','inherit'],windowsHide:true}); const done=once(ff,'close');
try{for(const id of [0,1,2,3,4,5,7,8,9,10,11])for(let n=0;n<60;n++){const jpg=Buffer.from(await p.evaluate(([id,n])=>frameFor(id,n),[id,n]),'base64'); if(!ff.stdin.write(jpg))await once(ff.stdin,'drain');}}finally{ff.stdin.end();console.log(await done);}
}finally{await b.close()}
})()
