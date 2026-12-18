const {chromium}=require('playwright-core'),fs=require('fs');
(async()=>{
const browser=await chromium.launch({channel:'chrome'});
try{
 for(const [width,height] of [[392,648],[390,844],[360,640]]){
 const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,offline:true});
 p.on('pageerror',e=>{throw e});
 await p.goto('file:///D:/NinjaWars/'+(process.argv[3]||'index.html'));
 await p.evaluate(async()=>{
   await Promise.all([document.fonts.ready,battleAtlas.decode()]);
   s=initial();s.sound=false;
   window.requestAnimationFrame=cb=>{window.stepUI=cb;return 7};
   const f=window.f=startFight(s,3,()=>.7);
   modal='fight';raidAction=battleUI(f,()=>{});
   let time=1;stepUI(time);
   window.run=n=>{for(let j=0;j<n;j++)stepUI(time+=1000/60)};
   run(62);
 });
 await p.waitForTimeout(125);
 const field=await p.locator('.duel').boundingBox();
 const take=async name=>p.screenshot({path:'.test/'+process.argv[2]+'-'+width+'-'+name+'.png',clip:{x:0,y:0,width,height:Math.ceil(field.height)}});
 await take('live');
 await p.evaluate(()=>{for(const u of [...f.units,...f.enemies]){u.cd=30;u.action=null;} run(50)});
 await take('idle');await p.close();
 }
}finally{await browser.close()}
})();
