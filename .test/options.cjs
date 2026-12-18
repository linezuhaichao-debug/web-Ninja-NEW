const { chromium }=require('playwright-core');
(async()=>{
 const b=await chromium.launch({channel:'chrome'}), p=await b.newPage();
 await p.goto('file:///D:/NinjaWars/ArtBible.html');
 const data=await p.evaluate(async(src)=>{
 await readyForPrint; sheet.src=src;await sheet.decode();
 let canvas=document.createElement('canvas');canvas.width=1536;canvas.height=1180;
 const ctx=canvas.getContext('2d');ctx.scale(2.2,2.2);ctx.fillStyle=pigment.mist;ctx.fillRect(0,0,710,570);
 const opt={
 0:[[-23,-78,-15,53,32],[-31,-76,16,62,40],[-17,-86,-18,-35,-72],[-30,-80,6,-45,-132]],
 2:[[-42,-75,13,43,22],[-36,-69,19,37,16],[-42,-66,17,-11,-77],[-30,-85,28,-24,-60]],
 12:[[29,-40,20,-60,-135],[27,-54,-24,-43,-93],[41,-37,145,-54,-82],[39,-47,147,-35,-119]],
 1:[[-34,-77,0,64,43],[-26,-76,0,58,34],[-27,-80,-7,-31,-89],[-26,-80,0,-47,-135]]
 };
 for(let j=0;j<4;j++)for(let i=0;i<4;i++){
 const id=[0,2,12,1][j];const [arm,fore,edge,free,fist]=opt[id][i];
 Object.assign(guardPoses[id],{arm,fore,edge,free,fist});
 ctx.save();ctx.translate(83+174*i,125+133*j);ctx.fillStyle=pigment.slate;ctx.fillRect(-55,0,110,2);
 const draw=createPuppet(id,sheet);
 draw(ctx,'idle',0);ctx.restore()}
 return canvas.toDataURL().split(',')[1]},'data:image/png;base64,'+require('fs').readFileSync('assets/combat.png').toString('base64'));
 require('fs').writeFileSync('.test/opts.png',Buffer.from(data,'base64'));
 await b.close()
})()
