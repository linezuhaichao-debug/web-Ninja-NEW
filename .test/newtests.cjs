const fs=require('fs');
let src=fs.readFileSync('test.cjs','utf8').replaceAll('\r\n','\n');
src=src.replace('  turn,','  stepFight, chooseScroll, takeSeals, spinSeals, release, scrollBook, waveHealth,')
.replace('stats,startFight,turn,settle','stats,startFight,stepFight,chooseScroll,takeSeals,spinSeals,release,scrollBook,waveHealth,settle')
.replace("fs.readFileSync(__dirname + '/game.js', 'utf8') +","fs.readFileSync(__dirname + '/game.js', 'utf8') + '\\n' +fs.readFileSync(__dirname + '/battle.js','utf8') +")
.replace(`  const f = startFight(state, i);
  for (let r = 0; r < 100 && !f.over; r++) turn(f, state.team, true);`,`  let seed = 810;
  const rng = () => (seed = (Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
  const f = startFight(state, i,'fire',rng);
  const snapshot=JSON.stringify(state);
  let wheels=0,drafts=0;
  for(let r=0;r<60000&&!f.over;r++){
    if(f.phase==='wheel'){
      wheels++;
      assert.ok([3,6,9].includes(f.wave));
      const v=f.board[4];f.locked.add(4);
      spinSeals(f);assert.equal(f.board[4],v);
      const board=f.board;
      spinSeals(f);assert.equal(f.board,board);
      takeSeals(f);
      const count=f.blessings.join();
      takeSeals(f);assert.equal(f.blessings.join(),count);
    }
    if(f.phase==='draft'){
      drafts++;
      assert.equal(new Set(f.options).size,3);
      for(const k of f.options){
        assert.ok(!f.scrolls.includes(k));
        assert.equal(scrollBook[k][0]==='禁',f.wave===6);
      }
      chooseScroll(f,'invalid');assert.equal(f.phase,'draft');
      chooseScroll(f,f.options[0]);
    }
    stepFight(f,1/60,true);
    f.events.length=0;
  }
  assert.ok(f.over);
  if(f.over==='胜利'){
    assert.equal(f.wave,10);
    assert.equal(wheels,3);assert.equal(drafts,9);
    assert.equal(f.scrolls.length,10);
    assert.ok(f.awake);
    assert.equal(f.total,Array.from({length:10},(_,w)=>waveHealth(i,w+1)).reduce((a,b)=>a+b));
  }
  assert.equal(JSON.stringify(state),snapshot);`)
.replace("f.round + ' rounds","Math.round(f.time) + ' seconds")
.replace(`tiger.charge = 3;
turn(tiger, [], true);
assert.ok(tiger.log.join('').includes('炎虎·焚天啸'));`,`tiger.charge=100;
assert.equal(release(tiger,3),true);
assert.equal(release(tiger,3),false);
assert.ok(tiger.events.some(e=>e.type==='summon'&&e.id===7));
for(let n=0;n<30;n++)stepFight(tiger,1/60);
assert.ok(tiger.total>=petValue(full,7)*2);
const {combatRig,combatIds,combatLayout}=require('./combatRig');
for(const id of combatIds){
  const rig=combatRig(id),parents=new Set();
  assert.deepEqual(rig,JSON.parse(fs.readFileSync(__dirname+'/spine/combat-'+id+'.json','utf8')));
  for(const bone of rig.bones){
    if(bone.parent)assert.ok(parents.has(bone.parent));
    parents.add(bone.name);
  }
  for(const slot of rig.slots){
    assert.ok(parents.has(slot.bone));
    assert.ok(combatLayout.parts[slot.name]);
  }
  for(const clip of Object.values(rig.animations))for(const [name,tracks] of Object.entries(clip.bones)){
    assert.ok(parents.has(name));
    for(const keys of Object.values(tracks))assert.ok(keys.every((key,j)=>Number.isFinite(key.time)&&(!j||key.time>keys[j-1].time)));
  }
}
console.log('Combat skeletons, ten waves, draft, seal locks, awakening and payouts passed');`);
fs.writeFileSync('test.cjs',src);
