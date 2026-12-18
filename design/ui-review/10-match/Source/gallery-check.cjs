const {file,run,fs}=require('./lib.cjs'),assert=require('node:assert/strict');
run(async p=>{
 let errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('requestfailed',req=>errors.push(req.url()));
 await p.setViewportSize({width:1350,height:925});
 await p.goto(file('compare.html')+'#05L');
 await p.waitForFunction(()=>document.querySelector('#pages').value==='05L',undefined,{timeout:5000});
 const checks=await p.evaluate(async()=>{
  let num=0;
  for(let e of pages){
   location.hash=e.id;draw();
   for(let w of [390,360]){
    by(w===390?'long':'short').click();
    const a=by('actual'),r=by('original'),pair=new Image;pair.src=by('jpg').href;
    await Promise.all([a.decode(),r.decode(),pair.decode()]);
    if(r.naturalHeight!==r.naturalWidth*2||a.naturalWidth!==w*2||a.naturalHeight!==(w===390?1688:1280)||pair.naturalWidth!==1120||!by('open').href.endsWith('index.html'+(w===360?'?360':'')+'#'+e.id)||by('pages').value!==e.id)throw Error(e.id);
    ++num
   }
  }return num
 });
 assert.equal(checks,96);await p.selectOption('#pages','05L');await p.click('#long');
 await p.waitForFunction(()=>document.querySelector('#actual').src.endsWith('390/05L.png'));
 await p.evaluate(async()=>Promise.all([...document.images].map(im=>im.decode())));
 await p.screenshot({path:'Proof/gallery.png',fullPage:true});
 await p.click('#next');await p.waitForFunction(()=>location.hash==='#05C');
 await p.click('#open');await p.waitForFunction(()=>document.getElementById('now')?.textContent.includes('05C'));
 await p.goto(file('compare.html')+'#10C');await p.setViewportSize({width:360,height:640});
 await p.click('#short');await p.waitForFunction(()=>document.querySelector('#actual').src.endsWith('360/10C.png'));
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),360);
 await p.click('#open');await p.waitForFunction(()=>document.getElementById('now')?.textContent.includes('10C'));assert.equal(await p.evaluate(()=>w),360);await p.click('#bare');
 await p.click('#bare');await p.click('#pairs');await p.waitForFunction(()=>document.getElementById('pages')?.value==='10C');
 assert.deepEqual(errors,[]);console.log('Gallery OK',checks)
})
