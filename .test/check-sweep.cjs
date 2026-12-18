const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({channel:'chrome'});try{
for(const [width,height,reducedMotion] of [[390,844,'no-preference'],[360,640,'reduce']]){
const p=await b.newPage({viewport:{width,height},isMobile:true,deviceScaleFactor:2,offline:true,reducedMotion});
p.on('pageerror',e=>{throw e});
await p.goto('file:///D:/NinjaWars/NinjaWars.html');
if(width===360)await p.addStyleTag({content:'#app {filter:grayscale(1)}'});
const report=await p.evaluate(async()=>{
await Promise.all([battleAtlas.decode(),document.fonts.ready]);s.sound=false;
const cvs=document.createElement('canvas');document.body.appendChild(cvs);cvs.style.cssText='width:100vw;height:57vh;display:block;position:fixed;left:0;top:0';
let hits=[],shots=0,sweeps=0,frames=[];
const old=inkEffects;
inkEffects=(ctx)=>{
 const fx=old(ctx),{shape,meleeSweep,meleeImpact}=fx;
 fx.shape=(pts,...args)=>{if(pts.length===4)shots++;return shape(pts,...args)};
 fx.meleeSweep=(p,t,red)=>{if(t>=-.05&&t<0)sweeps++;return meleeSweep(p,t,red)};
 fx.meleeImpact=(id,size,t,far,red)=>{if(!t)hits.push({id,far});return meleeImpact(id,size,t,far,red)};
 return fx;
};
const rows=[];
for(let id=0;id<6;id++)for(const far of [false,true]){
 const f=startFight(s,0,()=>.8),u=f.units[0],e=f.enemies[0];u.id=id;u.x=146;u.cd=0;
 e.x=u.x+(far?176:96);e.cd=99;e.pushedUntil=1;e.pushedTo=e.x;
 f.enemies=[e];f.units=[u];
 const a=battlePainter(cvs,f);stepFight(f,0);shots=sweeps=0;hits=[];
 for(let j=0;j<23;j++){stepFight(f,1/30);a.draw(1/30)}
 rows.push({id,far,hits,shots,sweeps});a.stop();
}
inkEffects=old;
const f=startFight(s,0,()=>.8), a=battlePainter(cvs,f);
for(let i=0;i<360;i++){
 const st=performance.now();stepFight(f,1/60);stepFight(f,1/60);a.draw(1/30);
 frames.push(performance.now()-st);
 if(i%20===0) await new Promise(requestAnimationFrame);
 if(f.phase==='draft')chooseScroll(f,f.options[0]);
}
a.stop();frames.sort((x,y)=>x-y);
return {rows,p95:frames[342],max:frames.at(-1)};
});
for(const {id,far,hits,shots,sweeps} of report.rows){
 const fan=id===1||id===5;
 assert.equal(shots>0,fan);
 assert.equal(sweeps>0,!fan);
 assert.deepEqual(hits,fan?[]:[{id,far}]);
}
console.log(width+'x'+height,'2x',reducedMotion,'12 attack/impact cases passed. p95 CPU time for step and draw in ms',report.p95);
await p.close();
}
}finally{await b.close()}})()
