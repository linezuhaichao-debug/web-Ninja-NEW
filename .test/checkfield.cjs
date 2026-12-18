const {chromium}=require('playwright-core');
(async()=>{const b=await chromium.launch({channel:'chrome',headless:true});try{
for(const file of ['NinjaWars.html','index.html']){
 const p=await b.newPage({viewport:{width:577,height:927}});p.on('pageerror',console.error);
 await p.goto('file:///D:/NinjaWars/'+file);await p.evaluate(async()=>{await document.fonts.ready;s.cleared=3;});
 const click=a=>p.locator('button[data-do="'+a+'"]').last().click({timeout:3000});
 await click('nav:4');await click('stage:2');await click('start');
 await p.waitForTimeout(1700);await p.screenshot({path:'.test/'+file+'-field.jpg',quality:92});
 console.log(file,await p.evaluate(async()=>{const el=document.querySelector('.duel'), bg=getComputedStyle(el).backgroundImage, bg2=getComputedStyle(el,'::after').backgroundImage,cs=getComputedStyle(document.documentElement).getPropertyValue('--battlefield');return [cs.length,cs.slice(0,30),bg.length,bg.slice(0,60),bg2.length,el.getBoundingClientRect().width,el.getBoundingClientRect().height];}));
 await p.close()
}
}finally{await b.close()}})()
