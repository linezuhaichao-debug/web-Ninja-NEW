const {chromium} = require('playwright-core'), fs=require('fs'), assert=require('assert/strict');
(async()=>{
const b=await chromium.launch({channel:'chrome'});
try{
const p=await b.newPage({viewport:{width:360,height:640},offline:true});
const errors=[];p.on('pageerror',e=>errors.push(e.message));
await p.goto('file:///D:/NinjaWars/NinjaWars.html');
await p.evaluate(async()=>{
await document.fonts.ready;
await Promise.all([battleAtlas.decode(),spiritAtlas.decode()]);
s.sound=false;
window.requestAnimationFrame=cb=>{window.stepUI=cb;return 7};
window.castAt=(id,ghost=false)=>{
 const state=s=initial();s.sound=false;
 let slot;
 if(id<6){
 state.roster[id]??={lv:1,star:1,shards:0};
 if(!state.team.includes(id))state.team[1]=id;
 slot=state.team.indexOf(id);
 } else{state.pet=id;state.pets[id]={rank:1,shards:0};slot=3}
 const f=window.f=startFight(state,0,()=>.27+slot*.2);
 if(ghost){f.units[slot].hp=0;f.units[slot].dead=-3}
 f.chances=1;modal='fight';raidAction=battleUI(f,()=>{});
 let time=1;stepUI(time);
 const run=window.run=(n)=>{for(let j=0;j<n;j++)stepUI(time+=1000/60)};
 run(60);raidAction('battleSpin');run(182);
 return [f.awake?.cast.id,f.awake.elapsed,f.awakenings,getComputedStyle(document.querySelector('.battlePortrait i')).backgroundImage.slice(0,22)]
}
});
const dir='.test/spirits-cast-sm';fs.mkdirSync(dir,{recursive:true});
for(let i=0;i<12;i++){
const id=i===6?0:i;
const [who,time,hit,image]=await p.evaluate(([id,ghost])=>castAt(id,ghost),[id,i===6]);
assert.equal(who,id);assert.ok(time>.9&&time<1.31);assert.equal(hit,0);assert.ok(image.includes('data:image'));
await p.waitForTimeout(52);await p.evaluate(()=>run(1));await p.screenshot({path:dir+'/'+i+'.png',clip:{x:0,y:0,width:360,height:365}});
const logged=await p.evaluate(()=>{run(22);const out=[f.awakenings,f.awake.landed,f.time];raidAction('pause');raidAction('retreat');return out});
assert.deepEqual(logged.slice(0,2),[1,true]);
}
assert.deepEqual(errors,[]);console.log('Passed on offline bundle: six ninjas, five pets, fallen ally, one earned impact per activation and reel portrait.');
}finally{await b.close()}
})()






