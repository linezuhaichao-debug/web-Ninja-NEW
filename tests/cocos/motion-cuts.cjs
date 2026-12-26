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
  try {
    for(const id of [0,1,2,3,4,5,7,8,9,10,11]) {
      const cast={id,slot:id>=7?3:0,u:f.units[0],target:f.enemies[0],targets:f.enemies,super:true};
      const {hit,duration}=awakeningTiming(id);
      const times=[0,.12,.32,.55,.75,.79,.8,.88,.90,1.10,1.31,1.5,1.67,1.81,hit,hit+.06,duration-.03];
      for(const elapsed of [...new Set(times)].sort((a,b)=>a-b)) {
        f.awake={cast,elapsed,landed:elapsed>=hit};
        out.push({id,elapsed,hit,close:painter.draw(0)});
      }
    }
  } finally { painter.stop();canvas.remove(); }
  return out;
}

/** @param frames 原版采样时刻。@returns 逐动作核对原生觉醒轨、对应场景裁切、HUD 隐藏区间的差异。 */
function nativeCuts(frames) {
  const view=window.gameReplay.encounter,f=view.raid.fight;
  let last=-1;
  const diff=[];
  for(const {id,elapsed,hit,close} of frames) {
    if(last!==id) {
      f.awake=null;
      view.actors.render(f);
      last=id;
    }
    const cast={id,slot:id>=7?3:0,u:f.units[0],target:f.enemies[0],targets:f.enemies,super:true};
    f.awake={cast,elapsed,landed:elapsed>=hit};
    view.actors.render(f);
    view.hud.render();
    const track=view.actors.finisher.getCurrent(0);
    const rect=view.actors.scene.rect;
    const layout=!window.find('Battle/Deck').active;
    if(layout!==close||track.animation.name!=='awaken'||Math.abs(track.trackTime-elapsed)>1e-4||
      Math.floor(rect.x/400)+4*Math.floor(rect.y/600)!==id) diff.push({id,elapsed,close,layout,seconds:track.trackTime});
  }
  return diff;
}

check(async browser=>{
  for(const width of process.env.REVIEW_WIDTH?[+process.env.REVIEW_WIDTH]:[390,360]) {
    const height=width===390?844:640;
    const page=await browser.newPage({viewport:{width,height},offline:true,hasTouch:true,isMobile:true});
    await page.goto(pathToFileURL(path.resolve('index.html')).href);
    const frames=await page.evaluate(reference,width);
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
    assert.deepEqual(differences,[]);
    console.log(width,'十一组觉醒场景、原生轨道和战场 HUD',frames.length,'个时刻');
  }
}).catch(e=>{console.error(e);process.exitCode=1;});
