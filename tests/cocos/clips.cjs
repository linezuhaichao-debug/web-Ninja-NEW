'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {groups,portraits}=require('../../tools/cocos/import-spine.cjs');
const read=f=>fs.readFileSync(f,'utf8');
const timing=vm.runInNewContext(read('game.js')+'\n'+read('battle.js')+'\nawakeningTiming');

/**
 * @param expected HTML 工程的源动画。@param actual Creator 中同名片段。
 * @param map 觉醒片段使用原版命中前后两段时钟。@returns 实际核对的时间键数量。
 */
function compare(expected,actual,map) {
  if (!expected||typeof expected!=='object') {
    assert.equal(actual,expected);
    return 0;
  }
  assert.deepEqual(Object.keys(actual).sort(),Object.keys(expected).sort());
  let keys=0;
  for (const [k,value] of Object.entries(expected)) {
    if(k==='time' && typeof value==='number'){
      assert(Math.abs(actual[k]-map(value))<.000001, '关键帧时间与原版不符');
      keys++;
    } else keys+=compare(value,actual[k],map);
  }
  return keys;
}

/** @param asset 公开文件名。@param kind 骨架目录。@returns 逐片段结果，与动作在实战中有无触发分开记录。 */
function inspect(asset,kind) {
  const source=JSON.parse(read('spine/'+asset.replace('hero-','')+'.json'));
  const imported=JSON.parse(read('cocos/assets/bundles/'+kind+'/'+asset+'.json'));
  assert.deepEqual(imported.bones,source.bones);
  assert.deepEqual(imported.skins,source.skins);
  assert.deepEqual(Object.keys(imported.animations).sort(),Object.keys(source.animations).sort());
  return Object.entries(source.animations).map(([clip,data])=>{
    let map=t=>t;
    if(asset.startsWith('awaken-')&&clip==='awaken'){
      const {hit,duration}=timing(+asset.slice(7));
      const pivot=data.events.find(e=>e.name==='hit').time;
      map=t=>t<=pivot?t/pivot*hit:hit+(duration-hit)*((t-pivot)/(2-pivot));
    }
    return {asset,clip,keys:compare(data,imported.animations[clip],map)};
  });
}
const rows=[...groups,...portraits].flatMap(([type,,assets])=>
  assets.flatMap(asset=>inspect(asset,type==='portrait'?'gallery':'arena')));
const count=new Set(rows.map(r=>r.asset)).size;
assert.equal(count,37);
assert.equal(rows.length,129);
fs.mkdirSync('cocos/local',{recursive:true});
fs.writeFileSync('cocos/local/clips.json',JSON.stringify(rows,null,2));
console.log(count,'份骨骼',rows.length,'个动作',rows.reduce((n,r)=>n+r.keys,0),'个时间键');
