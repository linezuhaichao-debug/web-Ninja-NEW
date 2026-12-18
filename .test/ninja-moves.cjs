const {chromium}=require('playwright-core'),fs=require('fs');(async()=>{const b=await chromium.launch({channel:'chrome'});try{
const p=await b.newPage();await p.goto('file:///D:/NinjaWars/NinjaWars.html');
const result=await p.evaluate(async()=>{
 await battleAtlas.decode();let c=document.createElement('canvas');c.width=1596;c.height=1450;let ctx=c.getContext('2d');
 ctx.fillStyle=pigment.mist;ctx.fillRect(0,0,c.width,c.height);let i=0;
 for(let id of [0,1,2,3,4,5,0,0,0,1]){let j=0,clip=i===6?'run':i===7?'attack':i>=8?'skill':'awaken';
 for(let t of clip==='run'?[0,.06,.13,.19,.26,.32,.39,.45]:clip==='attack'?[0,.18,.28,.38,.45,.56,.66,.81]:clip==='skill'?[0,.28,.6,.81,.93,1.18,1.65,2]:[.18,.43,.65,.82,1.02,1.18,1.31,1.52]){
 ctx.save();ctx.translate(90+j*199.5,128+i*145);ctx.fillStyle=pigment.slate;ctx.fillRect(-73,0,145,2);puppets.get(id)(ctx,clip,t);ctx.restore();j++;
 }i++}return c.toDataURL().split(',')[1]});fs.writeFileSync('.test/poses.png',Buffer.from(result,'base64'));}finally{await b.close()}})()
