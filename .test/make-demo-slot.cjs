const fs=require('fs');
let t=fs.readFileSync('.test/demohd.cjs','utf8');
t=t.slice(0,t.indexOf("await c('nav:4')"))+"await c('nav:4');await c('stage:0');await p.waitForTimeout(350);\n"+t.slice(t.indexOf('const cdp'));
t=t.replace("frames.push([e.metadata.timestamp,e.data]);","if(!frames.length||e.metadata.timestamp-frames.at(-1)[0]>.022)frames.push([e.metadata.timestamp,e.data]);while(frames.length&&frames[0][0]<e.metadata.timestamp-32)frames.shift();");
t=t.slice(0,t.indexOf('await p.waitForTimeout(1350)'))+`
await c('start');
let jackpot=0,record=Date.now()/1000;
await p.locator('.spinKey:enabled').waitFor();await p.waitForTimeout(230);await c('battleSpin');await c('auto');
while(Date.now()/1000-record<135){
 if(!jackpot&&await p.locator('.jackpot').isVisible()){
   jackpot=Date.now()/1000;console.log('jackpot',jackpot-record);
   await p.waitForTimeout(225);await p.screenshot({path:'.test/slot-jackpot.jpg',quality:93});
 }
 if(jackpot&&Date.now()/1000-jackpot>18)break;
 if(await p.locator('.choices').isVisible()){await p.waitForTimeout(1150);await pick();}
 await p.waitForTimeout(110);
}
`+t.slice(t.indexOf("await p.evaluate(()=>window.finish())"));
t=t.replaceAll('raidhd','slotnew').replace('const begin=await p.evaluate(()=>window.stamp),end=frames.at(-1)[0];','const begin=Math.max(frames[0][0],(jackpot||frames.at(-1)[0]-18)-10),end=frames.at(-1)[0];fs.writeFileSync(".test/slotoffset.txt",String(Math.max(0,begin-record)));');
fs.writeFileSync('.test/slot-demo.cjs',t);
