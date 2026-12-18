const {chromium}=require('playwright-core'),fs=require('fs'),{spawnSync}=require('child_process');
(async()=>{
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
const p=await browser.newPage({viewport:{width:720,height:1408},deviceScaleFactor:1});
p.on('pageerror',console.error);
await p.goto('file:///D:/NinjaWars/index.html');await p.evaluate(()=>document.fonts.ready);
const c=async n=>p.locator('[data-do="'+n+'"]').first().click({timeout:3000});
const next=async()=>{await p.locator('.choices').waitFor({timeout:45000});await p.waitForTimeout(450);};
const pick=async()=>{for(let k of ['bolt','storm','shade','flare','rush','focus','crush','crit','pact','drain','guard','chain','echo']){if(await p.locator('[data-do="learn:'+k+'"]').isVisible())return c('learn:'+k);}await p.locator('.choices button').first().click();};
await c('nav:4');await c('stage:0');await c('start');await c('auto');await c('speed');
await next();await pick();await next();
const cdp=await p.context().newCDPSession(p);
let frames=[];
cdp.on('Page.screencastFrame',async e=>{frames.push([e.metadata.timestamp,e.data]);await cdp.send('Page.screencastFrameAck',{sessionId:e.sessionId}).catch(()=>{});});
await cdp.send('Page.startScreencast',{format:'jpeg',quality:93,maxWidth:720,maxHeight:1408,everyNthFrame:1});
await p.evaluate(()=>{
 window.stamp=Date.now()/1000;const dest=audio.createMediaStreamDestination(),connect=AudioNode.prototype.connect;
 AudioNode.prototype.connect=function(out,...rest){if(out===audio.destination)connect.call(this,dest);return connect.call(this,out,...rest);};
 const recorder=new MediaRecorder(dest.stream);
 window.audiorec=new Promise(resolve=>{recorder.ondataavailable=e=>{const fr=new FileReader();fr.onload=()=>resolve(fr.result);fr.readAsDataURL(e.data);};});
 recorder.start();window.finish=()=>recorder.stop();
});
await p.waitForTimeout(1350);await pick();await c('speed');
await p.waitForTimeout(1650);await p.screenshot({path:'.test/raidcoverhd.jpg',quality:95});
await p.locator('.sealGrid').waitFor({timeout:54000});await p.waitForTimeout(1450);
const lit=await p.locator('.seal.lit').count();
if(lit>0&&lit<9)for(let i=0;i<lit;i++){await p.locator('.seal.lit').nth(i).click();await p.waitForTimeout(170);}
else await c('seal:4');
await p.waitForTimeout(300);await c('reroll');await p.waitForTimeout(1350);await p.screenshot({path:'.test/raidrollhd.jpg',quality:95});
await c('take');await p.waitForTimeout(1550);await pick();await p.waitForTimeout(4400);
await p.evaluate(()=>window.finish());await cdp.send('Page.stopScreencast');
const data=await p.evaluate(()=>window.audiorec);
fs.writeFileSync('.test/raidhd.webm',Buffer.from(data.split(',')[1],'base64'));
const begin=await p.evaluate(()=>window.stamp),end=frames.at(-1)[0];console.log("lead",begin-frames[0][0]);
console.log('fps',frames.length/(end-begin),'seconds',end-begin);
const all=[];
for(let i=0,t=begin;t<end;t+=1/30){
 while(i+1<frames.length&&frames[i+1][0]<=t)i++;
 all.push(Buffer.from(frames[i][1],'base64'));
}
fs.writeFileSync('.test/raidhd.mjpg',Buffer.concat(all));
}finally{await browser.close();}
})()

