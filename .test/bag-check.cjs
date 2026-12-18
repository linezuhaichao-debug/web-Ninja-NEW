const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
 for(const [w,h] of [[390,844],[320,568],[620,900]]){
 const p=await b.newPage({viewport:{width:w,height:h},hasTouch:true,isMobile:true});
 const errors=[];p.on('pageerror',e=>errors.push(e));
 await p.goto('file:///D:/NinjaWars/'+(process.argv[2]||'index.html'));
 const tap=a=>p.locator('button[data-do="'+a+'"]').last().tap({timeout:2800});
 const snap=async n=>{await p.waitForTimeout(250);await p.screenshot({path:'.test/newbag'+w+n+'.jpg',quality:95})};
 await tap('nav:3');await snap('base');
 await p.evaluate(()=>{
    const orange=addGear(s,21),blue=addGear(s,15),purple=addGear(s,16);
    setEquipment(s,1,1,orange);setEquipment(s,2,0,blue);
    setEquipment(s,0,0,purple);
    setEquipment(s,1,0,addGear(s,16));
    s.equips[13].lv=12;s.equips[12].lv=12;
    s.equips[15].lv=3;addGear(s,18);addGear(s,14);addGear(s,20);addGear(s,21);save();render()
 });
 await snap('mixed');
 const cards=await p.evaluate(()=>Array.from(document.querySelectorAll('.itemGroup'),g=>Array.from(g.querySelectorAll('.tile'),c=>[c.querySelector('strong').textContent,c.querySelector('.wearer')?.textContent||'',c.querySelector('small').textContent])));
 assert.deepEqual(cards[0].map(x=>x[1]),['雪樱','赤影','雪樱','岩藏','岩藏']);
 assert.deepEqual(cards[1].map(x=>x[0]),['金凰战甲','鬼面护腕','青枫披风','翠竹扇','青枫披风','风魔手里剑']);
 assert.equal(await p.locator('.wearer .art').count(),5)
 assert.equal(await p.locator('.tile em').innerText(),'×2')
 assert.ok(await p.evaluate(()=>Array.from(document.querySelectorAll('.tile,.bagItemMeta')).every(x=>x.scrollWidth<=x.clientWidth+1)))
 await tap('select:16');assert.equal(await p.locator('[data-do^="wear:"]').count(),0);
 await tap('upgrade:0');await tap('consume:23');await tap('close');
 assert.deepEqual(await p.evaluate(()=>[s.equips[16].lv,s.equips[16].owner,document.querySelector('.itemGroup .wearer').textContent]),[2,1,'雪樱']);
 await p.evaluate(()=>{const book=document.querySelector('.book');book.scrollTop=book.scrollHeight});
 await snap('idle')
 await tap('bag:1');await tap('bag:0');
 assert.equal(await p.locator('.wearer .art').count(),5)
 assert.equal(errors.length,0);console.log('bag passed',w);await p.close()
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
