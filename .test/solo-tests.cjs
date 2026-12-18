const fs=require('fs');
let t=fs.readFileSync('test.cjs','utf8').replaceAll('isAwake','SOLO_DURATION').replace('runFor(tiger, 1.35)','runFor(tiger, 1.45)').replace('runFor(run, 1.35)','runFor(run, 1.45)').replace("  const rig = combatRig(id),","  const rig = combatRig(id),");
t=t.replace("  for (const bone of rig.bones) {",`  if(id<6){
    assert.notDeepEqual(rig.animations.attack.bones.arm,rig.animations.skill.bones.arm);
    assert.notDeepEqual(rig.animations.awaken.bones.arm,rig.animations.skill.bones.arm);
    assert.equal(rig.animations.awaken.bones.arm.rotate.at(-1).time,SOLO_DURATION);
  }
  for (const bone of rig.bones) {`);
t=t.slice(0,t.indexOf('for (const slot of [0, 1, 2, 3, 4])'))+`// Test every caster, every pet, and the all-wild fallback. Only the isolated move clock advances.
for (const id of [...ids[0],...ids[1],-1]) {
  const party=initial();
  let slot=4;
  if(id>=7){party.pet=id;party.pets[id]={rank:1,shards:0};slot=3;}
  else if(id>=0){
    party.roster[id]={lv:1,star:1,shards:0};
    slot=party.team.indexOf(id);
    if(slot===-1){slot=0;party.team[0]=id;}
  }
  const f=reelTest(party,[slot,4,slot]);
  runFor(f,1.04);assert.equal(f.solo.cast.id,id===-1?party.team[0]:id);
  const snapshot=()=>JSON.stringify([f.time,f.activeTime,f.chakra,f.units,f.enemies,f.casts,f.queue,f.spin,f.events]);
  const before=snapshot();
  for(let i=0;i<105;i++)stepFight(f,1/60,true);
  assert.equal(snapshot(),before);assert.equal(f.awakenings,0);
  runFor(f,.34);
  assert.equal(f.solo,null);
  assert.equal(f.casts,1);assert.equal(f.awakenings,1);
  assert.equal(f.events.filter(e=>e.type==='hit').length,f.enemies.length);
  assert.ok(f.events.filter(e=>e.type==='hit').every(e=>e.kind==='awakening'));
  f.units[0].cd=f.time;runFor(f,.41);
  assert.equal(f.events.filter(e=>e.kind==='cut').length,1);
  gainChakra(f,100);roll(f,[3,0,2]);runFor(f,3.55);
  assert.equal(f.casts,4);assert.equal(f.awakenings,1);
}
console.log('All 125 reel outcomes, double casts, solo time stop, single impact and normal resumption passed');
`;
fs.writeFileSync('test.cjs',t);
