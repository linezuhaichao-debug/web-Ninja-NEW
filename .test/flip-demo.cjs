const {chromium}=require('playwright-core'),fs=require('fs'),{spawnSync}=require('child_process');
(async()=>{
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
const p=await browser.newPage({viewport:{width:720,height:1408},deviceScaleFactor:1});
p.on('pageerror',console.error);
await p.goto('file:///D:/NinjaWars/NinjaWars.html');await p.evaluate(()=>document.fonts.ready);
const c=async n=>p.locator('[data-do="'+n+'"]').first().click({timeout:3000});
const next=async()=>{await p.locator('.choices').waitFor({timeout:45000});await p.waitForTimeout(450);};
const pick=async()=>{for(let k of ['bolt','storm','shade','flare','rush','focus','crush','crit','pact','drain','guard','chain','echo']){if(await p.locator('[data-do="learn:'+k+'"]').isVisible())return c('learn:'+k);}await p.locator('.choices button').first().click();};
await p.evaluate(()=>{s.cleared=3; const original=startSpin;startSpin=(f)=>{const old=f.rng,draws=f.spins===0?[.4,.4,.91]:[.4,.4,.4];f.rng=()=>draws.shift()??old();const ok=original(f);f.rng=old;return ok;}});await c('nav:4');await c('stage:2');await p.waitForTimeout(350);
const cdp=await p.context().newCDPSession(p);
let frames=[];
cdp.on('Page.screencastFrame',async e=>{if(!frames.length||e.metadata.timestamp-frames.at(-1)[0]>.022)frames.push([e.metadata.timestamp,e.data]);while(frames.length&&frames[0][0]<e.metadata.timestamp-32)frames.shift();await cdp.send('Page.screencastFrameAck',{sessionId:e.sessionId}).catch(()=>{});});
await cdp.send('Page.startScreencast',{format:'jpeg',quality:93,maxWidth:720,maxHeight:1408,everyNthFrame:1});
await p.evaluate(()=>{
 window.stamp=Date.now()/1000;const dest=audio.createMediaStreamDestination(),connect=AudioNode.prototype.connect;
 AudioNode.prototype.connect=function(out,...rest){if(out===audio.destination)connect.call(this,dest);return connect.call(this,out,...rest);};
 const recorder=new MediaRecorder(dest.stream);
 window.audiorec=new Promise(resolve=>{recorder.ondataavailable=e=>{const fr=new FileReader();fr.onload=()=>resolve(fr.result);fr.readAsDataURL(e.data);};});
 recorder.start();window.finish=()=>recorder.stop();
});

await c('start');
let jackpot=0,record=Date.now()/1000;
await p.locator('.spinKey:enabled').waitFor();await p.waitForTimeout(230);await c('battleSpin');await c('auto');
while(Date.now()/1000-record<26){
 if(!jackpot&&await p.locator('.jackpot').isVisible()){
   jackpot=Date.now()/1000;console.log('jackpot',jackpot-record);
   await p.waitForTimeout(780);await p.screenshot({path:'.test/reel-jackpot.jpg',quality:93});
 }
 if(jackpot&&Date.now()/1000-jackpot>4)break;
 if(await p.locator('.choices').isVisible()){await p.waitForTimeout(1150);await pick();}
 await p.waitForTimeout(110);
}
await p.evaluate(()=>window.finish());await cdp.send('Page.stopScreencast');
const data=await p.evaluate(()=>window.audiorec);
fs.writeFileSync('.test/reelnew.webm',Buffer.from(data.split(',')[1],'base64'));
const begin=Math.max(frames[0][0],(jackpot||frames.at(-1)[0]-18)-30),end=frames.at(-1)[0];fs.writeFileSync(".test/reeloffset.txt",String(Math.max(0,begin-record)));console.log("lead",begin-frames[0][0]);
console.log('fps',frames.length/(end-begin),'seconds',end-begin);
const all=[];
for(let i=0,t=begin;t<end;t+=1/30){
 while(i+1<frames.length&&frames[i+1][0]<=t)i++;
 all.push(Buffer.from(frames[i][1],'base64'));
}
fs.writeFileSync('.test/reelnew.mjpg',Buffer.concat(all));
}finally{await browser.close();}
})()




