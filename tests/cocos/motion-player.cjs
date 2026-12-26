'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {check,player}=require('./player.cjs');

/** @param triple 是否强制三连。@returns HTML 帧事件。挂到原播放器读取真实渲染调用，离开后恢复。 */
async function htmlReplay(triple) {
  await Promise.all([battleAtlas.decode(),spiritAtlas.decode()]);
  s=initial(); s.sound=false;
  navigate(4); modal='fight';
  $('#app').classList.remove('moon');
  const f=startFight(s,0,()=>.75);
  f.chances=1;
  const play=new Map(puppets);
  let clips={};
  for(const [id,draw] of play) if(id<=5) puppets.set(id,(ctx,clip,t,...args)=>{
    if(ctx&&!clips[id]&&clip!=='awaken') {
      const {hit,duration}=skillTiming(id);
      clips[id]=[clip,combatSeconds(clip,t,hit,duration-hit)];
    }
    return draw(ctx,clip,t,...args);
  });
  const raf=window.requestAnimationFrame;
  let frame,now=1;
  window.requestAnimationFrame=cb=>{frame=cb;return 0;};
  try {
    raidAction=battleUI(f,()=>{});
    frame(now);
    const snapshots=[];
    for(let i=0;i<300;i++) {
      if(i===33) {
        const rolls=triple?[.5,.5,.5]:[.7,.3,.5];
        f.rng=()=>rolls.shift()??.75;
        raidAction('battleSpin');
      }
      clips={};
      frame(now+=1000/60);
      const cue=document.querySelector('.castCue');
      const button=document.querySelector('.spinKey strong');
      const action=button.classList.contains('srOnly')?'':button.textContent;
      const close=document.querySelector('.raid').classList.contains('closeUp');
      const strip=!document.querySelector('.awakeStrip').hidden;
      snapshots.push({clips,action,close,strip,awake:!!f.awake,skill:cue.hidden?'':cue.firstElementChild.textContent});
      if(f.phase==='draft') break;
    }
    return snapshots;
  } finally {
    window.requestAnimationFrame=raf;
    for(const [id,draw] of play) puppets.set(id,draw);
  }
}

/** @param triple 与 HTML 相同盘面。@returns Cocos Web 发布包中的原生 Spine 轨道和实际 HUD 状态。 */
function nativeReplay(triple) {
  const view=window.gameReplay.encounter,raid=view.raid,f=raid.fight;
  f.chances=1;
  const snapshots=[];
  for(let i=0;i<300;i++) {
    if(i===33) {
      const rolls=triple?[.5,.5,.5]:[.7,.3,.5];
      f.rng=()=>rolls.shift()??.75;
      raid.spin();
    }
    view.tick(1/60);
    const clips={};
    for(const u of f.units) {
      const b=view.actors.bodies.get(u);
      const track=b.sk.getCurrent(0);
      clips[u.id]=[track.animation.name,track.trackTime];
    }
    const bar=view.hud;
    snapshots.push({clips,action:bar.command.string,close:!window.find('Battle/Deck').active,
      strip:bar.banner.active,awake:!!f.awake,skill:bar.cues.cue.active?bar.cues.move.string:''});
    if(f.phase==='draft') break;
  }
  return snapshots;
}

/** @param browser 本地 Chrome。@param width 视口。@param triple 是否三连。@returns 无。动画不关闭或降速。 */
async function compare(browser,width,triple) {
  const height=width===390?844:640;
  const web=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,offline:true});
  await web.goto(pathToFileURL(path.resolve('index.html')).href);
  const expected=await web.evaluate(htmlReplay,triple);
  await web.close();
  const ui=await player(browser,width,height);
  await ui.start();
  await ui.page.evaluate(()=>{
    const game=window.gameReplay=window.ccGame.find('Canvas').components.find(c=>c.play?.session).play;
    game.hidden=true;
    game.session.random=()=>.75;
    game.page.fight(0);
  });
  await ui.wait('Battle/Deck/Spin');
  const actual=await ui.page.evaluate(nativeReplay,triple);
  await ui.close();
  assert.equal(actual.length,expected.length);
  assert(expected.some(a=>triple?a.awake:a.skill),'没有进入指定演出');
  let count=0,maxError=0;
  const differences=[];
  for(const [i,a] of expected.entries()) {
    const b=actual[i];
    for (const key of ['action','strip','awake','skill','close']) {
      if(a[key]!==b[key]&&differences.length<8) differences.push([i,key,a[key],b[key]]);
    }
    // 近景接管时不比较未绘制的角色。战斗待机循环的 trackTime 保留累计秒数。
    if (a.awake) continue;
    for (const [id,[clip,time]] of Object.entries(a.clips)) {
      const [name,seconds]=b.clips[id];
      const dt=Math.abs(time-seconds);
      const diff=clip==='run'?Math.abs(dt-Math.round(dt/.52)*.52):dt;
      if ((clip!==name||!(diff<1e-4))&&differences.length<8) differences.push([i,id,clip,time,name,seconds]);
      maxError=Math.max(maxError,diff);
      count++;
    }
  }
  console.log(width,triple?'觉醒':'顺序施放',actual.length,'帧',count,'轨道采样',maxError,'秒最大误差');
  assert.deepEqual(differences,[]);
}

check(async browser=>{
  for(const width of process.env.REVIEW_WIDTH?[Number(process.env.REVIEW_WIDTH)]:[390,360])
    for(const triple of [false,true]) await compare(browser,width,triple);
}).catch(e=>{console.error(e);process.exitCode=1;});
