const {chromium}=require('playwright-core'), {pathToFileURL}=require('url'),path=require('path');
(async()=>{
const b=await chromium.launch({channel:'chrome'});try{
const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,offline:true});
p.on('pageerror', e=>console.error(e.message));
const snap=async n=>{await p.waitForTimeout(240);await p.screenshot({path:'.test/ink-'+n+'.png'});};
const press=async n=>p.locator('button[data-do="'+n+'"]').last().click({timeout:3500});
const go=async name=>{await p.goto(pathToFileURL(path.resolve(name)).href);await p.evaluate(()=>document.fonts.ready)};
await go('ArtBible.html'); await snap('cover'); await p.locator('#play').scrollIntoViewIfNeeded();await snap('play');
await go('index.html'); await p.evaluate(()=>{const t=document.createElement('template');t.innerHTML='<div id="opening"><strong>忍战</strong><span>月下召集</span><small>正在载入…</small></div>';document.querySelector('#app').prepend(t.content)});await snap('load');await p.evaluate(()=>document.querySelector('#opening').remove());
await p.evaluate(()=>{s.gold=178421;s.tickets=125;s.rubies=3850;render()});await snap('header');
await p.evaluate(()=>{s=initial();render()});
await press('nav:1');await press('select:8');await snap('pet');await press('backProfile');
await press('nav:4');await press('stage:0');await p.evaluate(()=>{const orig=startFight;startFight=(...a)=>window.f=orig(...a)});await press('start');await p.waitForTimeout(1300);await snap('live');
await p.evaluate(()=>{const c=document.querySelector('.soloStage');window.paint=soloPainter(c);});for(const id of [0,8]){
await p.evaluate(id=>{paint({cast:{id},elapsed:0.91})},id);await snap('aw'+id);}
}finally{await b.close()}})()
