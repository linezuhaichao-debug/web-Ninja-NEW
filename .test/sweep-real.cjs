const {chromium}=require('playwright-core'),fs=require('fs');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
 for(const [width,height,team] of [[390,844,[2,0,1]],[360,640,[0,3,4]]]){
 const p=await b.newPage({viewport:{width,height},deviceScaleFactor:2,offline:true});
 p.on('pageerror',console.error);
 await p.goto('file:///D:/NinjaWars/NinjaWars.html');
 await p.evaluate(async (team)=>{
 await Promise.all([document.fonts.ready,battleAtlas.decode()]);s.sound=false;
 for(const i of team)s.roster[i]??=newHero();s.team=team;
 window.requestAnimationFrame=cb=>{window.stepUI=cb;return 7};
 const f=window.f=startFight(s,0,()=>.78);
 modal='fight';raidAction=battleUI(f,()=>{});let time=1;stepUI(time);
 window.runTo=slot=>{
 const u=f.units[slot];let i=0;
 while(i++<100&&!(u.action?.done&&f.time-u.action.hit<.026)){stepUI(time+=1000/60)}
 for(let j=0;j<2;j++)stepUI(time+=1000/60);
 return [f.time,u.id,u.action?.basic];
 };
 },team);
 const dir='.test/live-sweep';fs.mkdirSync(dir,{recursive:true});
 for(let i=0;i<9;i++){
 console.log(await p.evaluate(i=>runTo(i%3),i));
 await p.screenshot({path:dir+'/'+width+'-'+i+'.png',clip:{x:0,y:width===360?117:180,width,height:width===360?229:308}});
 }
 await p.close()
 }
 }finally{await b.close()}
})()
