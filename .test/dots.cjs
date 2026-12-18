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
 const snap=async n=>{await p.waitForTimeout(320);await p.screenshot({path:'.test/dots'+w+'-'+n+'.jpg',quality:95})};
 const dots=async (a,n=1)=>assert.equal(await p.locator('button[data-do="'+a+'"] > .growthDot').count(),n,a);
 await dots('nav:0');await dots('nav:1',0);await dots('nav:3',0);
 await tap('nav:0');await dots('select:0');await dots('select:3',0);
 await tap('select:0');await dots('profile:1');await dots('profile:2',0);await dots('profile:3',0);
 await tap('profile:1');await dots('upgrade:0');await snap('level');
 await p.evaluate(()=>{s.scrolls=1;refreshDetail()});await tap('upgrade:0');await dots('upgrade:0',0);await dots('profile:1',0);await dots('nav:0',0);await tap('backProfile');
 await p.evaluate(()=>{s.roster[1].shards=1;s.pets[8].shards=1;addGear(s,12);s.scrolls=0;save();render()});
 await dots('nav:1');await dots('nav:3');await dots('select:0');await dots('select:1');await dots('select:2',0);await snap('heroes');
 await tap('nav:3');await dots('bag:0');await dots('select:12');await dots('select:16',0);await snap('bag');
 await tap('bag:1');await dots('bag:0');await dots('bag:1',0);await tap('bag:0');
 await tap('nav:0');await tap('select:0');await dots('profile:3');await dots('profile:1',0);await tap('profile:3');await dots('slot:0');await dots('slot:1',0);await snap('slots');
 await tap('slot:0');await dots('copy:12');await dots('copy:16',0);await snap('picker');await tap('copy:12');
 await dots('upgrade:0');await tap('upgrade:0');await tap('consume:16');await dots('upgrade:0',0);await dots('nav:3',0);await dots('select:0',0);
 await tap('close');await dots('copy:12',0);await tap('close');await dots('profile:3',0);await dots('slot:0',0);await tap('backProfile');
 await tap('select:1');await dots('profile:2');await tap('profile:2');await dots('upgrade:1');await tap('upgrade:1');await dots('nav:0',0);await tap('backProfile');
 await tap('nav:1');await dots('select:8');await tap('select:8');await dots('profile:2');await tap('profile:2');await dots('upgrade:1');await snap('pet');await tap('upgrade:1');await dots('nav:1',0);await tap('backProfile');
 await p.evaluate(()=>{addGear(s,13);render()});await dots('nav:0');await dots('nav:3');
 await tap('nav:0');await tap('select:2');await tap('profile:3');await dots('slot:1');await tap('slot:1');await tap('wear:13');await dots('nav:3',0);await dots('nav:0',0);await dots('profile:3',0);
 await tap('slot:1');await tap('wear:13');await dots('slot:1');await dots('nav:3');await tap('backProfile');
 await tap('nav:3');await tap('select:13');await tap('upgrade:0');await tap('consume:17');await dots('bag:0',0);await dots('nav:3',0);await dots('nav:0',0);
 assert.deepEqual(errors,[]);console.log('Passed',file,w,h);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
