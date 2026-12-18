const fs=require('fs'),{chromium}=require('playwright-core');
(async()=>{
const b=await chromium.launch({channel:'chrome'});try{
const p=await b.newPage({viewport:{width:1500,height:310},offline:true});
await p.goto('file:///D:/NinjaWars/NinjaWars.html');
const png=await p.evaluate(async()=>{
 await Promise.all([document.fonts.ready,battleAtlas.decode()]);
 const canvas=document.createElement('canvas');canvas.width=1500;canvas.height=310;
 const ctx=canvas.getContext('2d'),fx=inkEffects(ctx);ctx.lineJoin='round';
 const draw=createPuppet(0,battleAtlas);
 const {paper,gold,mist,ink,slate}=pigment;
 ctx.fillStyle=mist;ctx.fillRect(0,0,1500,310);
 ctx.fillStyle=ink;ctx.fillRect(0,250,1500,60);
 const phases=['提刀','下劈','命中','压刀','收势'];
 for(const [i,ms] of [180,265,290,370,550].entries()){
   const x=300*i+137;
   ctx.save();ctx.translate(x,220);ctx.scale(1.51,1.51);
   fx.oval(0,1,40,4,slate);
   let t=ms/1000;
   if(t>=.29)t=.29+.37*clamp01((t-.29-2/60)/(.37-2/60)); t/=.66;
   const world=draw(ctx,'attack',t);
   fx.meleeSweep({x:0,y:0,u:{id:0},size:1,t,hand:world.edge},ms/1000-.29,false);
   ctx.restore();
   ctx.font='bold 29px "Microsoft YaHei",sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.fillStyle=i===2?gold:paper;ctx.fillText(phases[i],x-36,279);
   ctx.font='bold 21px "Microsoft YaHei",sans-serif';ctx.fillStyle=i===2?gold:mist;ctx.fillText(ms+' ms',x+49,280);
   if(i!==4)fx.line([[x+154,274],[x+161,280],[x+154,286]],slate,3);
 }
 return canvas.toDataURL().split(',')[1];
});
fs.writeFileSync('.test/cut-frames.png',Buffer.from(png,'base64'));
}finally{await b.close()}})()
