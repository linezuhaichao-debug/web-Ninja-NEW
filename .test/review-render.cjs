const {chromium}=require('playwright-core'),{pathToFileURL}=require('url'),path=require('path'),fs=require('fs');
(async()=>{let b=await chromium.launch({channel:'chrome'});try{
const dest=path.resolve(__dirname,'../design/ui-review');
const finish=process.argv.includes('release');
if(finish)fs.mkdirSync(dest,{recursive:true});
const samples=process.argv.includes('home')?['home']:process.argv.includes('battle')?['battle']:['home','battle'];
for(let [w,h] of [[390,844],[360,640]]){
 const dpr=finish?2:1;
 let p=await b.newPage({viewport:{width:w,height:h},offline:true,deviceScaleFactor:dpr,reducedMotion:w==360?'reduce':'no-preference'});
 p.on('pageerror',e=>console.error(e.message));
 for(let a of ['A','B']){
 let files=[];
 for(let s of samples){
 let u=pathToFileURL(path.resolve(__dirname,'review.html')).href+'?a='+(a==='A'?1:0);
 await p.goto(u);
 await p.evaluate(async s=>{
  window.asset=new Image();asset.src='../assets/combat.png';await asset.decode();
  if(s==='home')home();else battle();
  await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
 },s);
 let png=path.resolve(__dirname,a+'-'+s+'-'+w+'.png');
 await p.screenshot({path:png});
 const check=await p.evaluate(()=>{
   const word=[...document.querySelectorAll('main div')].filter(e=>!e.firstElementChild&&e.textContent.trim());
   let bad=word.filter(e=>parseFloat(getComputedStyle(e).fontSize)<12||/undefined|NaN/.test(e.textContent));
   if(bad.length)throw Error(bad.map(e=>e.textContent));
   return [word.length,getComputedStyle(document.querySelector("main")).width];
 });
 console.log(a,w,s,check);
 if(finish){
   await p.addStyleTag({content:'main{filter:grayscale(1)}'});
   await p.screenshot({path:png.replace('.png','-grey.png')});
 }
 files.push(pathToFileURL(png).href);
 }
 if(finish&&files.length===2){
 const margin=14;
 await p.setViewportSize({width:w*2+margin,height:h});
 await p.evaluate(async ([files,w,h,margin])=>{
 document.body.innerHTML='';document.body.style='background:#485C86;display:flex;gap:'+margin+'px';
 for(let f of files){let img=new Image();img.src=f;img.style='width:'+w+'px;height:'+h+'px';document.body.append(img);await img.decode()}
 },[files,w,h,margin]);
 await p.screenshot({path:path.join(dest,a+'-'+w+'.png')});
 await p.setViewportSize({width:w,height:h})
 }
 }
 await p.close()
}
}finally{await b.close()}})()
