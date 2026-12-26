'use strict';
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const root=path.join(__dirname,'../..');
const read=name=>fs.readFileSync(path.join(root,name),'utf8').replaceAll('\r','');
const editor=process.env.COCOS_CREATOR||'C:/ProgramData/cocos/editors/Creator/3.8.8/CocosCreator.exe';
const compiler=require(path.join(path.dirname(editor),'resources/resources/3d/engine/node_modules/typescript'));
const cache=new Map();
let reduced=false;

/** @param name 相对项目脚本路径。@returns 转译后的纯模块。无构建目录写入，可和其他验收并行运行。 */
function load(name) {
  if (cache.has(name)) return cache.get(name);
  const src=read('cocos/assets/scripts/'+name+'.ts');
  const js=compiler.transpileModule(src,{compilerOptions:{target:compiler.ScriptTarget.ES2019,module:compiler.ModuleKind.CommonJS}}).outputText;
  const exports={};
  cache.set(name,exports);
  vm.runInNewContext(js,{exports,matchMedia:()=>({matches:reduced}),
    require:rel=>{
      // 从渲染类只调用无副作用的提示计算，骨骼和 UI 真实节点由 motion-player.cjs 另验。
      if (/\/(TomeRail|BattleCues)$/.test(name)&&!rel.startsWith('../domain/')) return {};
      return load(path.posix.join(path.posix.dirname(name),rel));
    }});
  return exports;
}
const {Field}=load('combat-view/Field');

/** @param file HTML 实际使用的脚本。@param from,to 源码边界。@returns 原版函数体，符号改名应显式失败。 */
function excerpt(file,from,to) {
  const text=read(file), i=text.indexOf(from), j=text.indexOf(to,i+from.length);
  assert(i>=0&&j>i,file+' 缺少 '+from);
  return text.slice(i,j);
}
const base=[read('game.js'),read('battle.js'),excerpt('battleView.js','const clamp01','let combatNoise'),
  excerpt('cinematics.js','const easePhase','// Weapon tip'),excerpt('swordsmanMoves.js','const swordsmanGait','/**'),
  excerpt('combatRig.js','function combatSeconds','/**')].join('\n');
const web=vm.runInNewContext(base+'\n({initial,ids,newPet,startFight,startSpin,stepFight,chooseScroll,skillTiming,awakeningTiming,combatSeconds})');
const source=base+'\nconst bridgeLine=.715,fieldTop=0,fieldHeight=height;\n'+
  excerpt('battleView.js','function spot(u)','function puppet(')+excerpt('battleView.js','function transition(p)','function fighter(')+
  '\n(u)=>transition(actor(u))';
const oracle=new vm.Script(source);
const shots=load('combat-view/Shot');
const {observe}=load('combat-view/TomeRail');
const {castSummary}=load('combat-view/BattleCues');
const captions=vm.runInNewContext(base+'\n'+read('ui/battleCues.js')+'\ncastSummary');
const cutClock=vm.runInNewContext(base+'\n'+excerpt('clanScene.js','function poseClock','/**')+'\n'+read('clanIntro.js')+'\nclanTime');
const marksOracle=new vm.Script(base+'\nconst forbiddenArt={signs:{}};\n'+
  excerpt('tomeEffects.js','const marks =','/**\n   * @param {number} x,y')+'\n({marks,observe})');
let cuts=0,cues=0,signs=0;
for (let id=1;id<=5;id++) {
  for (let n=0;n<=Math.floor(web.awakeningTiming(id).duration*60);n++) {
    assert(Math.abs(cutClock(id,n/60)-shots.clanTime(id,n/60))<1e-10,'分镜 '+id+' 帧 '+n);
    cuts++;
  }
}
for (const id of [0,1,2,3,4,5,7,8,9,10,11]) for(const big of [false,true])
  for (const target of [undefined,{lane:0},{lane:1},{lane:2},{boss:true,id:6},{boss:true,id:23}]) {
    const cast={id,target,super:big};
    assert.equal(castSummary(cast),captions(cast));
    cues++;
  }
const tracks=new Map();
const seen={};
let count=0, timelines=0;

/** @param id 图鉴编号。@param type 正常或觉醒骨架。@returns Cocos 构建的原始动画轨道。 */
function rig(id,type='combat') {
  const key=type+'-'+id;
  if (!tracks.has(key)) tracks.set(key,JSON.parse(read('cocos/assets/bundles/arena/'+key+'.json')).animations);
  return tracks.get(key);
}
/** @param clip 骨架导出轨道。@returns 以秒表示的最后一帧。 */
function length(clip) {
  return Math.max(...Object.values(clip.bones).flatMap(b=>Object.values(b).map(keys=>keys.at(-1).time||0)));
}
for (const id of [0,1,2,3,4,5,7,8,9,10,11]) {
  for (const [clip,timing] of [[rig(id).skill,web.skillTiming(id)],[rig(id,'awaken').awaken,web.awakeningTiming(id)]]) {
    assert.equal(clip.events.find(e=>e.name==='hit').time,timing.hit,'命中 '+id);
    assert.equal(length(clip),timing.duration,'时长 '+id);
    timelines++;
  }
}

/** @param index 关卡编号。@param width 设计视口。@returns 无。对比 HTML 每个战斗步的落点、阴影、动作、骨架时钟和消隐。 */
function replay(index,width) {
  const s=web.initial();
  let seed=810+index;
  for (const id of web.ids[0]) s.roster[id]={lv:12,star:1,shards:0};
  s.cleared=index;
  s.pet=7+index%5;
  s.pets[s.pet]=web.newPet();
  if (index%2) s.team=[3,4,5];
  const f=web.startFight(s,index,()=> (seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const top=width===390?422-80.889*0.58:640*195/360;
  const bottom=width===390?80.889*0.42-422:-top;
  const field=new Field({top,bottom});
  const height=(top-bottom-Math.min(26.5*9.75,Math.max(22.5*9.75,(top-bottom)*.35))-.8*9.75)/.975;
  const sample=oracle.runInNewContext({f,height,reduced});
  const refs=marksOracle.runInNewContext({f});
  const marks=new Map();
  for(let tick=0;!f.over&&tick<65000;tick++) {
    if(f.phase==='draft') assert(web.chooseScroll(f,f.options[index%3]));
    if(tick%120===0) web.startSpin(f);
    web.stepFight(f,1/60,true,1/60/(1+index%2));
    for(const e of f.events) {
      if(!f.awake) refs.observe(e);
      if(e.type==='awaken') refs.marks.clear();
    }
    observe(f,marks);
    if(marks.size!==refs.marks.size||[...marks].some(([key,at])=>refs.marks.get(key)!==at)) {
      assert.fail('卷印触发不一致，关卡 '+index+' 帧 '+tick);
    }
    signs+=f.events.length;
    for(const u of [...f.units,...f.enemies]) {
      const a=sample(u),b=field.sample(f,u),track=rig(u.id)[a.clip];
      assert(track,'缺失动作 '+u.id+' '+a.clip);
      assert.equal(b.clip,a.clip,'关卡 '+index+' 帧 '+tick);
      const skill=rig(u.id).skill, hit=skill?.events?.[0].time;
      const seconds=web.combatSeconds(a.clip,a.t,hit,skill?({0:1.67,6:1.55,23:1.55}[u.id]||.82)-hit:undefined);
      for(const [key,target] of [['x',(a.x-200)*.975],['y',top-a.y*.975],['air',a.air*.975],
        ['seconds',seconds],['opacity',a.opacity],['scale',a.size*.975]]) {
        const actual=key==='scale'?field.scale(u):b[key];
        if(!(Math.abs(target-actual)<1e-6)) assert.fail(JSON.stringify({index,tick,width,reduced,id:u.id,clip:a.clip,key,target,actual}));
      }
      seen[a.clip]=(seen[a.clip]||0)+1;
      count++;
    }
    f.events.length=0;
  }
  assert(f.over);
}
for (reduced of [false,true]) for (const w of [390,360]) for (let i=0;i<6;i++) replay(i,w);
assert.deepEqual(Object.keys(seen).sort(),['attack','break','down','hurt','idle','run','skill','win']);
console.log('逐帧对照 HTML 战斗', {timelines,count,seen,cuts,cues,signs});
