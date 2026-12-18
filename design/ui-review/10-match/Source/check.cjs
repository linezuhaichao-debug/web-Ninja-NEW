const {run,file,fs}=require('./lib.cjs');
const a=require('node:assert/strict');
run(async p=>{
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));p.on('requestfailed',req=>errors.push(req.url()));
 await p.setViewportSize({width:1350,height:890});
 await p.goto(file('index.html'));
 await p.waitForFunction(()=>window.document.querySelectorAll('#layers input').length>3,undefined,{timeout:12000});
 await p.screenshot({path:'Proof/viewer.png'});
 let checks=await p.evaluate(async()=>{
 const tests=[];
 for(let k of ids){
   await openPage(k);
   for(let size of [390,360]){
    w=size;paint();
    if(!current.used.length||current.canvas.height!==(w===390?2337:1920))throw Error(id);
    tests.push([id,w,current.hits.length]);
   }
 }
 return tests
 });
 for(let [k,name] of [['08C','art.spin'],['05C','v10.geardialog'],['05L','v10.equipfloor'],['06C','v10.trainframe'],['09L','v10.pauseframe'],['10C','v10.bloodframe'],['16L','v10.petselect'],['15R','trim.heal'],['01','trim.ticketOn'],['09L','trim.paper'],['10L','tome.paper'],['10C','tome.long'],['09R','tome.short'],['09R','guide.stagePlate'],['09R','tome.fortune'],['10L','tome.learned'],['03C','art.page'],['02L','art.card'],['07C','road.ogre'],['07C','road.clouds'],['07C','road.seal'],['07L','road.paper'],['07L','road.scene5'],['10L','art.fire'],['13C','art.welcome'],['13L','art.chance'],['12R','art.pout'],['12R','mark.chevron'],['12L','mark.bar'],['09R','recap.shield'],['10R','recap.foxBook'],['10R','recap.emptyInk'],['10R','art.spin'],['11L','recap.victoryMark'],['11L','recap.reward'],['11L','recap.stage'],['11R','recap.defeatMark'],['11R','recap.life'],['11R','recap.track'],['11L','art.goldedge'],['03L','tab.four.active'],['05C','mini.jade'],['05C','mini.red'],['05C','mini.sun'],['14R','btn.switch.thumb']]){
  let diff=await p.evaluate(async([k,name])=>{w=390;await openPage(k);
    function snap(){return current.canvas.getContext('2d').getImageData(0,0,1080,2337).data}
    let prev=snap();hidden.add(name);paint();let next=snap(),changed=0;
    for(let j=0;j<next.length;j+=4)if(next[j]!==prev[j])changed++;
    return changed
  },[k,name]);a(diff>1000,name+' did not affect the image');console.log(k,name,diff)
 }
 await p.evaluate(async()=>{await openPage('03C')});
 async function touch(name,hold=false){
  const pt=await p.evaluate(name=>{
   let r=document.querySelector('#display').getBoundingClientRect(),[,x,y,w,h]=current.hits.find(h=>h[0]===name);
   return [r.x+(x+w/2)*r.width/1080,r.y+(y+h/2)*r.height/current.canvas.height]
  },name);
  await p.mouse.move(...pt);await p.mouse.down();if(!hold)await p.mouse.up();
 }
 await touch('tab3');await p.waitForFunction(()=>id==='05L');await touch('gear0');await p.waitForFunction(()=>id==='05C');
 await p.click('#bare');a(await p.evaluate(()=>current.hits.length===0));await p.click('#bare');
 for(let [screen,k] of [['05C','up0'],['05C','equip0'],['05C','equip1'],['05C','equip2'],['11L','return'],['11L','again'],['13L','history']]){
  await p.evaluate(async id=>openPage(id),screen);await touch(k,true);
  a.equal(await p.evaluate(()=>st.down),k);await p.mouse.up();
 }
 await p.waitForFunction(()=>id==='12R');await p.click('#bare');a(await p.evaluate(()=>current.used.includes('scene.duo')&&!current.used.includes('art.ledger')));await p.click('#bare');
 await p.evaluate(async()=>{await openPage('14R')});await touch('switch');a(await p.evaluate(()=>current.used.includes('btn.switch.off')));
 await p.evaluate(async()=>{await openPage('08C')});await touch('spin',true);a(await p.evaluate(()=>st.down==='spin'));await p.mouse.up();
 await p.setViewportSize({width:360,height:640});await p.click('#short');
 let box=await p.locator('canvas').boundingBox();a(Math.abs(box.width/box.height-360/640)<.002);
 await p.click('#gray');await p.click('#guide');await p.click('#noText');await p.click('#reset');
 await p.evaluate(async()=>{await openPage('01')});await touch('pool',true);a(await p.evaluate(()=>current.used.includes('pool.shine')));await p.mouse.up();
 await p.waitForFunction(()=>id==='13L');
 a.deepEqual(errors,[]);console.log('Verified',checks.length,'offline views, state checks and PNG visibility.');
})
