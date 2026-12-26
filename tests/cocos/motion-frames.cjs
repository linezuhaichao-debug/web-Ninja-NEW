'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {check,player}=require('./player.cjs');

/** @param id 召集角色编号。@returns 使用原版真实初始队伍、关卡和战斗对象，固定下一次转盘结果为目标三连。 */
function setupWeb(id) {
  s=initial();
  s.sound=false;
  if(id<6) {
    s.roster[id]??={lv:1,star:0,shards:0};
    s.team=[id,...[0,1,2].filter(i=>i!==id).slice(0,2)];
  } else {
    s.pet=id;
    s.pets[id]??=newPet();
  }
  navigate(4); modal='fight'; $('#app').classList.remove('moon');
  const f=startFight(s,0,()=>.75);
  f.chances=1;
  const raf=window.requestAnimationFrame;
  let frame,now=1;
  function tick(dt) {
    window.requestAnimationFrame=cb=>{frame=cb;return 0;};
    try { frame(now+=dt*1000); } finally { window.requestAnimationFrame=raf; }
  }
  window.requestAnimationFrame=cb=>{frame=cb;return 0;};
  try { raidAction=battleUI(f,()=>{}); } finally { window.requestAnimationFrame=raf; }
  tick(0);
  const seed=JSON.stringify(f);
  f.rng=()=>id<6?.30:.90;
  raidAction('battleSpin');
  window.sample={f,tick};
  return {id,name:names[id],title:finisher(id),hit:awakeningTiming(id).hit,seed,progress:s};
}

/** @param fixture HTML 入口的真实队伍和初始敌方。@returns 无，重置当前测试场景，沿用原生规则、动画与资源。 */
function setupCocos({id,seed,progress}) {
  const live=window.gameReplay.encounter,raid=live.raid,f=raid.fight;
  const fresh=JSON.parse(seed);
  // 夹具换掉队伍时同步当前页只读快照，后台切走触发暂停也能显示所选角色的真实等级。
  live.p.s=progress;
  delete fresh.sceneTime;
  Object.assign(f,fresh,{rng:()=>id<6?.3:.9});
  live.tick(0);
  if(!raid.spin()) throw Error('三连未能启动 '+id);
  window.sample={f,tick:t=>live.tick(t)};
}

/** @param target 觉醒后经过秒数。@returns 真实施法者与两端均实际到达的时刻，禁止伪造停帧。 */
function advance(target) {
  const {f,tick}=window.sample;
  for(let i=0;i<100&&!f.awake;i++) tick(1/15);
  if(!f.awake) throw Error('没有进入觉醒');
  for(let i=0;i<80&&target-f.awake.elapsed>1e-6;i++) tick(Math.min(1/15,target-f.awake.elapsed));
  return {id:f.awake.cast.id,elapsed:f.awake.elapsed,total:f.total};
}

/** @param browser Chrome。@param width 两档竖屏宽度。@returns 无。双端共享暂停点，只采真实画面，不合成截图内容。 */
async function capture(browser,width) {
  const viewport={width,height:width===390?844:640};
  const out='cocos/local/awakening'+(width===390?'':'360');
  for(const name of ['web','cocos']) fs.mkdirSync(out+'/'+name,{recursive:true});
  const web=await browser.newPage({viewport,offline:true,isMobile:true,hasTouch:true});
  web.on('pageerror',e=>console.error(e.message));
  await web.goto(pathToFileURL(path.resolve('index.html')).href);
  await web.evaluate(async()=>{
    await Promise.all([document.fonts.ready,battleAtlas.decode(),spiritAtlas.decode(),clanRealms.decode(),lotusMoon.decode()]);
    document.querySelector('#opening')?.remove();
  });
  const ui=await player(browser,viewport.width,viewport.height);
  await ui.start();
  await ui.page.evaluate(()=>{
    const game=window.gameReplay=window.ccGame.find('Canvas').components.find(c=>c.play?.session).play;
    game.hidden=true;
    game.page.fight(0);
  });
  await ui.wait('Battle/Deck/Spin');
  const report=[];
  for (const id of [0,1,2,3,4,5,7,8,9,10,11]) {
    const fixture=await web.evaluate(setupWeb,id);
    const {name,title,hit}=fixture;
    await ui.page.evaluate(setupCocos,fixture);
    const times=[.14,[.93,1.91,1.4,1.04,1.34,1.11][id]||.98,hit+.06];
    for(const [i,t] of times.entries()) {
      const shot=i+1;
      const a=await web.evaluate(advance,t);
      const b=await ui.page.evaluate(advance,t);
      assert.equal(a.id,id);
      assert.equal(b.id,id);
      assert(Math.abs(a.elapsed-t)<1e-6&&Math.abs(b.elapsed-t)<1e-6);
      assert.equal(a.total,b.total);
      for(const [side,page] of [['web',web],['cocos',ui.page]]) {
        await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
        await page.screenshot({path:out+'/'+side+'/'+id+'-'+shot+'.png'});
      }
      report.push({id,shot,elapsed:+t.toFixed(3),name,title});
    }
    console.log(width,name,title,times,report.length);
    fs.writeFileSync(out+'/index.json',JSON.stringify(report,null,2)+'\n');
  }
  await ui.close();
  await web.close();
}
check(async browser=>{
  for(const width of [390,360]) await capture(browser,width);
}).catch(e=>{console.error(e);process.exitCode=1;});
