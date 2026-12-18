const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
 const file=process.argv[2]||'index.html';
 for(const [w,h] of [[390,844],[320,568],[620,900]]){
 const p=await b.newPage({viewport:{width:w,height:h},hasTouch:true,isMobile:true});
 const errors=[];p.on('pageerror',e=>{console.log(e);errors.push(e)});
 await p.goto('file:///D:/NinjaWars/'+file);
 const tap=a=>p.locator('button[data-do="'+a+'"]').last().tap({timeout:2400});
 const snap=async n=>{await p.waitForTimeout(275);await p.screenshot({path:'.test/st'+w+n+'.jpg',quality:94})};
 const flag=()=>p.evaluate(()=>modal);
 await tap('nav:4');await snap('list');
 assert.ok(await p.evaluate(()=>getComputedStyle(document.querySelector('.landscape')).backgroundImage!=='none'));
 assert.equal(await flag(),'');assert.equal(await p.locator('.stageCard').count(),6);
 assert.equal(await p.locator('.stageCard:disabled').count(),5);
 console.log(w,await p.evaluate(()=>{let b=document.querySelector('.book');return [b.clientHeight,b.scrollHeight,getComputedStyle(document.querySelector('.landscape')).backgroundImage.length]}));
 await tap('stage:0');await snap('form');
 assert.equal(await flag(),'formation');assert.equal(await p.locator('.stageLoot>div').count(),4);
 console.log(await p.evaluate(()=>{let b=document.querySelector('.content');return [b.clientHeight,b.scrollHeight]}))
 await tap('swap:2');await tap('close');assert.equal(await flag(),'formation');
 await tap('swap:2');await tap('replace:1');assert.equal(await flag(),'formation');
 assert.deepEqual(await p.evaluate(()=>s.team),[1,0,2]);
 await tap('swap:1');await tap('replace:2');await tap('close');
 assert.equal(await flag(),'');
 await tap('stage:0');await tap('start');assert.equal(await flag(),'fight');await tap('retreat');assert.equal(await flag(),'')
 if(w===390){
 await tap('stage:0');await tap('start');
 for(let i=0;i<12 && await flag()==='fight';i++)await tap('turn')
 assert.equal(await flag(),'end');await tap('close');await snap('unlocked');
 assert.equal(await p.locator('.stageCard:disabled').count(),4);
 await tap('stage:0');assert.equal(await p.locator('.stageLoot>div').count(),3);await tap('close');
 await p.evaluate(()=>award(s,1,7))
 await tap('stage:1');await tap('swap:8');await tap('replace:7');await snap('second');
 assert.equal(await flag(),'formation');assert.equal(await p.evaluate(()=>stage),1);
 await tap('start');assert.deepEqual(await p.evaluate(()=>[fight.pet,fight.index]),[7,1]);await tap('retreat');
 await p.evaluate(()=>{s.cleared=6;render()});await tap('stage:5');await snap('last')
 }
 assert.deepEqual(errors,[]);await p.close()
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
