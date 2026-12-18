const {chromium}=require('playwright-core'),fs=require('fs');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
 const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,offline:true});
 p.on('pageerror',console.error);
 await p.goto('file:///D:/NinjaWars/NinjaWars.html');
 const img=await p.evaluate(async()=>{
 await Promise.all([document.fonts.ready,battleAtlas.decode()]);s.sound=false;
 const sheet=document.createElement('canvas'), dest=sheet.getContext('2d');
 sheet.width=1800;sheet.height=1400;dest.fillStyle=pigment.slate;dest.fillRect(0,0,1800,1400);
 const cvs=document.createElement('canvas');document.body.appendChild(cvs);cvs.style.cssText='width:400px;height:515px;display:block;position:fixed;left:0;top:0';
 let row=0;
 for(const [id,d] of [[0,98],[0,184],[3,180],[4,178],[2,98],[1,192],[4,100]]){
 const f=startFight(s,0,()=>.73);const u=f.units[0];u.id=id;u.x=100;u.cd=0;u.lane=1;
 const e=f.enemies[0];f.units=[u];f.enemies=[e];e.x=100+d;e.cd=99;e.lane=1;e.pushedUntil=2;e.pushedTo=e.x;
 const painter=battlePainter(cvs,f);stepFight(f,0);
 let col=0;
 for(const time of [.22,.26,.28,.293,.35,.405]){
 stepFight(f,time-f.time);painter.draw(1/60);
 dest.drawImage(cvs,80,555,600,400,col++*300,row*200,300,200);
 }
 painter.stop();row++;
 }
 return sheet.toDataURL().split(',')[1]});
 fs.writeFileSync('.test/sweep-grid.png',Buffer.from(img,'base64'));
 }finally{await b.close()}
})()

