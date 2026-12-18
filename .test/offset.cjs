const {chromium}=require('playwright-core')
;(async()=>{
 const b=await chromium.launch({channel:'chrome'})
 const p=await b.newPage({viewport:{width:360,height:640},hasTouch:true,isMobile:true})
 await p.goto('file:///D:/NinjaWars/index.html')
 for(const a of ['nav:0','select:1','slot:0','wear','slot:1','wear']){
 await p.locator('button[data-do="'+a+'"]').tap()
 await p.waitForTimeout(310)
 console.log(a,await p.evaluate(()=>[scrollX,visualViewport.offsetLeft, ...['#app','.backdrop','.panel','#motes'].map(q=>{const el=document.querySelector(q);return el&&[el.scrollWidth,el.scrollLeft,el.getBoundingClientRect().x]})]))
 }
 await b.close()
})()
