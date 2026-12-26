'use strict';
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { player, check } = require('./player.cjs');
const portraitRig = require('../../rig.js');

// 在原网页的 pose() 即将计算蒙皮前取出骨骼世界矩阵，不把动画插值重写成另一套基准。
const source=fs.readFileSync('motion.js','utf8');
assert(source.includes('const v = mesh.vertices;') && source.includes('if (manualImage) return renderPose;'));
const original=vm.runInNewContext(source
  .replace('const v = mesh.vertices;', 'return world;')
  .replace('if (manualImage) return renderPose;', 'if (manualImage) return (t,pulse) => pose(t%period,pulse);')
  +'\nanimateFigure', {portraitRig,Float32Array,performance,matchMedia:()=>({matches:false}),
    Path2D:class {lineTo(){} closePath(){} }});

/**
 * @param ui 运行中的引擎。@param id 忍者或通灵兽编号。
 * @returns 实际 Spine 待机与点按偏转相加时的最大误差，单位是原始骨骼坐标。
 */
async function measure(ui,id) {
  const {page,tap,wait}=ui;
  const path='Game/Profile/Portrait/Rig';
  await tap('Game/Character'+id);
  await wait('Game/Profile/Zoom');
  await tap('Game/Profile/Zoom');
  await page.waitForFunction(key=>!!window.find(key)?.getComponent(window.ccGame.sp.Skeleton)?.skeletonData,path);
  // 暂停自动推进，先保留一段非零的待机相位。触发方式仍为真实点按。
  await page.evaluate(key=>{
    const rig=window.portrait=window.find(key).getComponent(window.ccGame.sp.Skeleton);
    rig.paused=true;
  },path);
  await tap('Game/Profile/Pose');
  const rig=portraitRig(id), names=rig.bones.map(b=>b.name);
  const samples=await page.evaluate(names=>{
    const rig=window.portrait;
    const idle=rig.getCurrent(0), pulse=rig.getCurrent(1);
    if (idle?.animation.name!=='idle'||pulse?.animation.name!=='focus') throw Error('两条轨道未同时播放');
    const list=[];
    rig.paused=false;
    for (const dt of [0,.07,.07,.125,.125,.24,.24,.12]) {
      rig.updateAnimation(dt);
      // 同一 JS 任务内尚未进入引擎渲染阶段，读取前显式同步世界矩阵。
      rig._skeleton.updateWorldTransform();
      list.push({idle:idle.trackTime, focus:rig.getCurrent(1)?.trackTime??1,
        bones:names.map(name=>{
          const b=rig.findBone(name);
          return [b.worldX,b.worldY,b.a,b.c];
        })});
    }
    rig.paused=true;
    return list;
  },names);
  const expected=original({getContext:()=>({})},id,{});
  let distance=0,rotation=0;
  if (process.env.TRACK_TRACE) fs.writeFileSync('cocos/local/track-trace.json',JSON.stringify(samples.map(s=>({
    idle:s.idle,focus:s.focus,bones:s.bones,
    target:expected(s.idle,s.focus).map(b=>[b.x-320,rig.skeleton.height+44-b.y,b.cos,b.sin])
  }))));
  for(const s of samples) {
    const world=expected(s.idle,s.focus);
    for (const [i,[x,y,c,sin]] of s.bones.entries()) {
      const target=world[i];
      distance=Math.max(distance,Math.hypot(target.x-320-x,rig.skeleton.height+44-target.y-y));
      rotation=Math.max(rotation,Math.hypot(target.cos-c,target.sin-sin));
    }
  }
  assert(Math.abs(samples.at(-1).idle-samples[0].idle-.99)<.001, '时间推进异常');
  await tap('Game/Profile/Back');
  await tap('Game/Profile/Back');
  return {id,frames:samples.length,bones:names.length,distance,rotation};
}

check(async browser=>{
  for(const width of process.env.TRACK_TRACE?[390]:[390,360]) {
    const ui=await player(browser,width,width===390?844:640);
    await ui.start();
    const rows=[];
    for (const tab of process.env.TRACK_TRACE?[0]:[0,1]) {
      await ui.tap('Game/Dock/Tab'+tab);
      for (const id of process.env.TRACK_TRACE?[0]:tab?[8,9,10,11,7]:[0,1,2,3,4,5]) rows.push(await measure(ui,id));
    }
    await ui.close();
    fs.writeFileSync('cocos/local/portraits-'+width+'.json',JSON.stringify(rows,null,2));
    const max=Math.max(...rows.map(r=>r.distance)), rot=Math.max(...rows.map(r=>r.rotation));
    console.log(width,rows.length,'名角色，最大骨位误差',max,'旋转矩阵误差',rot);
    assert(max<.01&&rot<.0001,'立绘动作偏差超出浮点误差范围');
  }
}).catch(e=>{console.error(e);process.exitCode=1;});
