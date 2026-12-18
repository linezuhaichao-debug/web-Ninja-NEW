const { chromium }=require('playwright-core');
(async()=>{
 const b=await chromium.launch({channel:'chrome'}), p=await b.newPage();
 await p.goto('file:///D:/NinjaWars/ArtBible.html');
 const data=await p.evaluate(async(src)=>{
 await readyForPrint; sheet.src=src;await sheet.decode();
 let canvas=document.createElement('canvas');canvas.width=1296;canvas.height=1080;
 const ctx=canvas.getContext('2d');ctx.scale(2.4,2.4);ctx.fillStyle=pigment.mist;ctx.fillRect(0,0,540,450);
 for(let i=0;i<9;i++){ctx.save();ctx.translate(85+180*(i%3),130+150*Math.floor(i/3));ctx.fillStyle=pigment.slate;ctx.fillRect(-50,0,100,2);createPuppet(combatIds[i],sheet)(ctx,'idle',0);ctx.restore()}
 return canvas.toDataURL().split(',')[1]},'data:image/png;base64,'+require('fs').readFileSync('assets/combat.png').toString('base64'));
 require('fs').writeFileSync('.test/look-combat.png',Buffer.from(data,'base64'));
 await b.close()
})()

