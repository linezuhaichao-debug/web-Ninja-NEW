'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {check,player}=require('./player.cjs');

/** @param width 视口。@returns 从 HTML 真实绘制函数读取六忍五兽的占屏区间，含切镜前后、命中与收招。 */
async function reference(width) {
  await Promise.all([battleAtlas.decode(),spiritAtlas.decode(),clanRealms.decode(),lotusMoon.decode()]);
  const f=startFight(initial(),0,()=>.75),out=[];
  s.sound=false;
  const canvas=document.createElement('canvas');
  canvas.style.cssText='position:fixed;left:0;top:0;width:'+width+'px;height:'+(width===390?497:409)+'px';
  document.body.append(canvas);
  const painter=battlePainter(canvas,f,canvas);
  const restore=[];
  let samples=[];
  try {
    for(const id of [0,1,2,3,4,5,7,8,9,10,11]) {
      // HTML 会先探测头骨、刃尖，也会在同一帧采样残影。按调用顺序保留全部原始秒数。
      const bank=id>=7?beasts:puppets,draw=bank.get(id);
      restore.push(()=>bank.set(id,draw));
      bank.set(id,(ctx,clip,time,...args)=>{
        if(clip==='awaken') samples.push({time,draw:!!ctx,alpha:ctx?.globalAlpha??0});
        return draw(ctx,clip,time,...args);
      });
      const cast={id,slot:id>=7?3:0,u:f.units[0],target:f.enemies[0],targets:f.enemies,super:true};
      const {hit,duration}=awakeningTiming(id);
      const times=[0,.12,.32,.55,.75,.79,.8,.88,.90,.94,.98,1.10,1.31,1.5,1.56,1.67,1.81,hit,hit+.06,duration-.03];
      if(id===4) times.push(1.19,1.21,1.26,1.33,1.34);
      // 重复采样验证暂停，倒退后再继续，覆盖轨道重置和同帧多次调用。
      const steps=[...new Set(times)].sort((a,b)=>a-b);
      steps.push(.75,.75,.32,.55);
      for(const elapsed of steps) {
        f.awake={cast,elapsed,landed:elapsed>=hit};
        samples=[];
        const close=painter.draw(0);
        out.push({id,elapsed,hit,duration,close,samples});
      }
    }
  } finally { for(const reset of restore) reset();painter.stop();canvas.remove(); }
  return out;
}

/** @param frame HTML 本次渲染的完整调用记录。@returns 主演员的原骨架秒和导入后轨道秒。
 * 空画笔只取关节。残影先画，主体最后画。完全离场时没有姿势可比，改查实际演员的不可见状态。
 * 两段线性映射与 import-spine.cjs 的 1.31 秒原始命中、2 秒片长一致，目标时长只取 HTML。
 */
function expected(frame) {
  const {hit,duration,samples}=frame;
  for(const shot of samples) assert.ok(Number.isFinite(shot.time),'原版采样时刻无效');
  const draws=samples.filter(s=>s.draw);
  const mapTime=t=>t<=1.31?t*hit/1.31:hit+(t-1.31)*(duration-hit)/.69;
  const actor=draws.at(-1);
  // 雷牙的旧景先画，两个同姿势的俯冲残影随后叠加，最后一次绘制才是前景演员。
  const charge=frame.id===4&&draws.find(s=>s.time!==actor.time);
  return {...frame,seconds:actor?mapTime(actor.time):null,charge:charge?mapTime(charge.time):null};
}

/** @param frames 原版采样时刻。@returns 逐动作核对原生觉醒轨、对应场景裁切、HUD 隐藏区间的差异。 */
function nativeCuts(frames) {
  const view=window.gameReplay.encounter,f=view.raid.fight;
  let last=-1;
  const diff=[];
  for(const {id,elapsed,hit,close,seconds,samples,charge} of frames) {
    if(last!==id) {
      f.awake=null;
      view.actors.render(f);
      last=id;
    }
    const cast={id,slot:id>=7?3:0,u:f.units[0],target:f.enemies[0],targets:f.enemies,super:true};
    f.awake={cast,elapsed,landed:elapsed>=hit};
    view.actors.render(f);
    view.hud.render();
    const actor=view.actors.finisher,track=actor.getCurrent(0);
    const rect=view.actors.scene.rect;
    const layout=!window.find('Battle/Deck').active;
    if(layout!==close) diff.push({id,elapsed,close,layout});
    if(!track||track.animation.name!=='awaken'||actor.getCurrent(1)) diff.push({id,elapsed,track:track?.animation.name});
    if(rect.x!==id%4*400+1||rect.y!==Math.floor(id/4)*600+1||rect.width!==398||rect.height!==598)
      diff.push({id,elapsed,rect:[rect.x,rect.y,rect.width,rect.height]});
    const hidden=!actor.node.activeInHierarchy||!actor.color.a||Math.abs(actor.node.scale.x)<.001;
    if(seconds===null?!hidden:!(Math.abs(track?.trackTime-seconds)<=1e-4))
      diff.push({id,elapsed,seconds,actual:track?.trackTime,hidden,samples:samples.filter(s=>s.draw)});
    const old=view.actors.charge;
    if(charge!==null) {
      const layer=old?.getCurrent(0);
      if(!old?.node.activeInHierarchy||layer?.animation.name!=='awaken'||old.getCurrent(1)||
        !(Math.abs(layer.trackTime-charge)<=1e-4)) diff.push({id,elapsed,charge,actual:layer?.trackTime});
    } else if(old?.node.activeInHierarchy) diff.push({id,elapsed,extra:'charge'});
  }
  return diff;
}

check(async browser=>{
  const failures=[];
  for(const width of process.env.REVIEW_WIDTH?[+process.env.REVIEW_WIDTH]:[390,360]) {
    const height=width===390?844:640;
    const page=await browser.newPage({viewport:{width,height},offline:true,hasTouch:true,isMobile:true});
    await page.goto(pathToFileURL(path.resolve('index.html')).href);
    const frames=(await page.evaluate(reference,width)).map(expected);
    assert.equal(new Set(frames.filter(frame=>frame.seconds!==null).map(frame=>frame.id)).size,11);
    const multi=frames.filter(f=>f.samples.filter(s=>s.draw).length>1).length;
    assert.ok(multi>0,'未采到多重绘制');
    await page.close();
    const ui=await player(browser,width,height);
    await ui.start();
    await ui.page.evaluate(()=>{
      const game=window.gameReplay=window.ccGame.find('Canvas').components.find(c=>c.play?.session).play;
      game.hidden=true;
      game.page.fight(0);
    });
    await ui.wait('Battle/Deck/Spin');
    const differences=await ui.page.evaluate(nativeCuts,frames);
    await ui.close();
    if(differences.length) failures.push({width,count:differences.length,first:differences[0]});
    console.log(width,'十一组觉醒场景、原生轨道和战场 HUD',frames.length,'个时刻，多重绘制',multi,'帧，差异',differences.length);
  }
  assert.deepEqual(failures,[]);
}).catch(e=>{console.error(e);process.exitCode=1;});
