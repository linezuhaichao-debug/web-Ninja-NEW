const {chromium}=require('playwright-core'),{pathToFileURL}=require('url'),path=require('path');
(async()=>{let b=await chromium.launch({channel:'chrome'});try{for (const [width,height] of [[390,844],[360,640]]){
const p=await b.newPage({viewport:{width,height},deviceScaleFactor:width===390?2:1,offline:true,hasTouch:true,isMobile:true});
const shot=async s=>{await p.waitForTimeout(120);await p.screenshot({path:width===390?'output/Workshop-'+s+'.png':'.test/small-'+s+'.png'})};
await p.goto(pathToFileURL(path.resolve('index.html')).href);p.on('pageerror',console.error);
await p.evaluate(()=>document.fonts.ready);await p.locator('[data-do="rate:5"]').tap();await shot('Summon');
await p.locator('[data-do="nav:0"]').tap();await shot('Roster');
await p.locator('[data-do="select:0"]').tap();await p.waitForTimeout(340);await shot('Hero');
await p.locator('[data-do="backProfile"]').tap();
await p.evaluate(async()=>{
await Promise.all([battleAtlas.decode(),spiritAtlas.decode()]);
window.requestAnimationFrame=cb=>{window.stepUI=cb;return 1};
s.sound=false;
const f=startFight(s,0,()=>.7);
f.wave=f.cleared=FINAL_WAVE-1;
f.scrolls=['guard','crit','moon','nova'];
f.enemies=[];f.incoming=[];f.queue=[];
sendReinforcements(f);
const boss=f.enemies[0];boss.hp-=3060;boss.x=289;boss.poise=98;
f.chances=1;f.chakra=50;f.combo=12;
modal='fight';raidAction=battleUI(f,()=>{});window.demo=f;
let now=1;stepUI(now);window.advance=n=>{for(let j=0;j<n;j++)stepUI((now+=1000/60))};
advance(38);
for(const u of f.units){u.cd=20;u.action=null}
boss.action={target:f.units[0],basic:'close',all:true,start:f.time-.12,hit:f.time+.44,end:f.time+.88};
const u=f.units.find(u=>u.id===0);u.action={target:boss,basic:'close',start:f.time-.28,hit:f.time+.01,end:f.time+.38};
advance(3)
});
await shot('Battle');
await p.evaluate(()=>{raidAction('battleSpin');advance(103)});
await shot('Skill');
await p.close()}}finally{await b.close()}})()
