const { chromium }=require('playwright-core'),fs=require('fs');
(async()=>{
const b=await chromium.launch({channel:'chrome'});try{
let p=await b.newPage();
await p.goto('file:///D:/NinjaWars/index.html');
let buf=await p.evaluate(code=>{
  const c=document.createElement('canvas');c.width=1500;c.height=1180;
  const ctx=c.getContext('2d');ctx.fillStyle=pigment.slate;ctx.fillRect(0,0,1500,1180);ctx.lineJoin='round';ctx.lineCap='round';
  const rig=eval('('+code.split('function drawCast(')[0]+';return {beast,dragon:typeof dragon==="function"?dragon:null,eagle:typeof eagle==="function"?eagle:null}})')(ctx,inkEffects(ctx),false);
  for(let id=7;id<=11;id++)for(let j=0;j<4;j++){
   let v=[.33,.72,1.01,1.42][j];ctx.save();ctx.translate(198+372*j,181+232*(id-7));ctx.scale(1.65,1.65);
   if(id<=9)rig.beast(id,v,v*1.31);if(id===10)rig.dragon?.(v,v*1.31);if(id===11)rig.eagle?.(v,v*1.31);
   ctx.restore()
  }
  return c.toDataURL().split(',')[1]
},fs.readFileSync('spiritBattle.js','utf8').replace("'use strict';",""));
fs.writeFileSync('.test/spirits-view.png',Buffer.from(buf,'base64'))
}finally{await b.close()}
})()
