const {chromium}=require('playwright-core'),fs=require('fs');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
 const p=await browser.newPage({viewport:{width:390,height:844}});
 p.on('pageerror',console.error);
 await p.goto('file:///D:/NinjaWars/'+(process.argv[2]||'index.html'));await p.evaluate(()=>Promise.all([document.fonts.ready,battleAtlas.decode(),battleSheets[2].decode()]));
 const out=await p.evaluate(()=>{
 const canvas=document.createElement('canvas');canvas.style.cssText='width:400px;height:800px;position:absolute;left:0;top:0';document.body.append(canvas);
 const paint=soloPainter(canvas),sheets=[];
 for(const group of [[0,1,2,3,4,5],[7,8,9,10,11]]){
  const grid=document.createElement('canvas');grid.width=group.length*195;grid.height=390*3;const c=grid.getContext('2d');
  for(const [i,id] of group.entries()){
   const solo={cast:{id},elapsed:0};
   for(const [j,t] of [.42,.86,1.35].entries()){solo.elapsed=t;paint(solo);c.drawImage(canvas,i*195,j*390,195,390);}
  }
  sheets.push(grid.toDataURL('image/jpeg',.93).split(',')[1]);
 }
 return sheets;
 });
 out.forEach((v,i)=>fs.writeFileSync('.test/solo-grid'+i+'.jpg',Buffer.from(v,'base64')));
 }finally{await browser.close()}
})()
