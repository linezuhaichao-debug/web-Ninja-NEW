const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
 const file=process.argv[2]||'index.html';
 const w=+process.argv[3]||390,h=+process.argv[4]||844;
 const p=await b.newPage({viewport:{width:w,height:h},hasTouch:true,isMobile:true});
 const errors=[];p.on('pageerror',e=>{console.log(e);errors.push(e)});
 await p.goto('file:///D:/NinjaWars/'+file);
 const tap=a=>p.locator('button[data-do="'+a+'"]').last().tap({timeout:3000});
 const snap=async n=>{await p.waitForTimeout(330);await p.screenshot({path:'.test/slotdots'+w+'-'+n+'.jpg',quality:95})};
 const dots=async (a,n=1)=>assert.equal(await p.locator('button[data-do="'+a+'"] > .growthDot').count(),n,a);
 await p.evaluate(()=>{s.scrolls=s.gold=0;render()});
 await dots('nav:0');await dots('nav:3',0);await tap('nav:0');
 await dots('select:0');await dots('select:1');await dots('select:2');await dots('select:3',0);
 await tap('select:1');await dots('profile:3');await dots('profile:1',0);await tap('profile:3');
 await dots('slot:0');await dots('slot:1');await snap('both');
 await tap('slot:0');await dots('transfer:12',0);await dots('wear:14');await dots('copy:14',0);await snap('picker');
 await tap('wear:14');await dots('slot:0',0);await dots('slot:1');await dots('profile:3');await dots('select:2',0);await snap('one');
 await tap('slot:1');await dots('transfer:13',0);await dots('wear:15');await tap('wear:15');
 await dots('slot:0',0);await dots('slot:1',0);await dots('profile:3',0);await dots('nav:0',0);await dots('select:0',0);
 await tap('slot:0');await dots('wear:14',0);await tap('wear:14');
 await dots('slot:0');await dots('profile:3');await dots('select:2');await dots('nav:0');
 await tap('slot:0');await tap('wear:14');await tap('backProfile');
 await p.evaluate(()=>{s.gold=1000;addGear(s,12);render()});
 await dots('nav:0');await dots('nav:3');await dots('select:0');await dots('select:2');await dots('select:1',0);
 await tap('select:2');await tap('profile:3');await dots('slot:0');await dots('slot:1',0);
 await tap('slot:0');await dots('copy:12');await dots('wear:16');await dots('transfer:12',0);await tap('copy:12');await tap('upgrade:0');await tap('consume:16');
 await dots('nav:0',0);await dots('nav:3',0);await tap('close');await tap('close');await dots('slot:0',0);await dots('profile:3',0);
 await tap('backProfile');await dots('select:0',0);await dots('select:2',0);
 assert.deepEqual(errors,[]);console.log('Passed',file,w,h);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
