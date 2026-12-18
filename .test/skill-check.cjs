const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
const browser=await chromium.launch({channel:'chrome'});
try {
const page=await browser.newPage({viewport:{width:320,height:568},hasTouch:true,isMobile:true});
let errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.goto('file:///D:/NinjaWars/'+(process.argv[2]||'index.html'))
const tap=a=>page.locator('button[data-do="'+a+'"]').last().tap({timeout:3000});
await page.evaluate(()=>{for(const group of [0,1])for(const id of ids[group])if(!owned(id))award(s,group,id);render()});
const cells=new Set(), names=[];
for(const id of [0,1,2,3,4,5,8,9,10,11,7]){
 if(id===0||id===8)await tap('nav:'+(id===0?0:1));
 await tap('select:'+id)
 const info=await page.evaluate(()=>{const img=document.querySelector('.skillIcon i'),css=getComputedStyle(img);return [css.backgroundPosition,css.backgroundImage!=='none',document.querySelector('.skillLine h3').textContent,document.querySelectorAll('.profileTabs svg').length,document.querySelector('.profileTabs').scrollWidth<=document.querySelector('.profileTabs').clientWidth]})
 assert.ok(info[1]&&info[4]);assert.equal(info[3],id<6?4:2);
 cells.add(info[0]);names.push(info[2]);
 await tap('profile:2');
 const fragment=await page.evaluate(()=>{const f=document.querySelector('.fragment');return [getComputedStyle(f.querySelector('.art')).clipPath, f.children.length,getComputedStyle(f.querySelector('.item')).backgroundImage!=='none']})
 assert.deepEqual(fragment,['none',1,true])
 if(id===8){await page.waitForTimeout(270);await page.screenshot({path:'.test/fox320.jpg',quality:96})}
 await tap('backProfile');
}
assert.equal(cells.size,11);assert.deepEqual(names,['烈火斩','樱吹雪','不动阵','蝶毒','落雷','明镜','狐火','冰封','灵雨','破空','焚天啸'])
await tap('nav:3');await tap('bag:1');
assert.equal(await page.locator('.materials .fragment .art').count(),11)
await page.screenshot({path:'.test/fragmentbag.jpg',quality:92})
assert.deepEqual(errors,[]);console.log('Passed all 11 icons, tab symbols, rank and inventory portraits',page.url())
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
