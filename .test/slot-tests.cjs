const fs=require('fs');
let t=fs.readFileSync('test.cjs','utf8');
function replace(a,b,sub=''){const i=t.indexOf(a),j=t.indexOf(b,i);if(i<0||j<0)throw Error(a);t=t.slice(0,i)+sub+t.slice(j);}
replace('  takeSeals,','  scrollBook,','  startSpin, resolveIcons, gainChakra, isAwake,\n');
t=t.replace('takeSeals,spinSeals,release','startSpin,resolveIcons,gainChakra,isAwake').replace("startFight(state, i, 'fire', rng)","startFight(state, i, rng)").replace("let wheels = 0,\n    drafts = 0;","let drafts=0;assert.equal(f.scrolls.length,0);");
replace("    if (f.phase === 'wheel')", "    if (f.phase === 'draft')");
t=t.replace('assert.equal(wheels, 3);','assert.ok(f.spins>0);').replace('assert.equal(f.scrolls.length, 10);','assert.equal(f.scrolls.length,9);').replace('assert.ok(f.awake);','assert.ok(f.casts>0);').replace('seal locks','reel icons');
replace('const tiger = startFight', 'const { combatRig',`function runFor(f,seconds){for(let i=0;i<Math.round(seconds*60);i++)stepFight(f,1/60);}
function reelTest(state,icons) {
  const f=startFight(state,0,()=>.8);
  for(const u of [...f.units,...f.enemies])u.cd=99;
  for(const v of f.enemies)v.hp=v.max=100000;
  assert.equal(startSpin(f),false);gainChakra(f,100);roll(f,icons);return f;
}
function roll(f,icons){
 const draws=icons.map(k=>k===4?.02:.22*(k+1));
 f.rng=()=>draws.shift()??.8;
 assert.equal(startSpin(f),true);assert.equal(startSpin(f),false);
}
const tiger=reelTest(full,[3,2,1]);runFor(tiger,1.35);
assert.ok(tiger.events.some(e=>e.type==='summon'&&e.id===7));
assert.equal(tiger.total,petValue(full,7)*2);
`);
replace("  const run = startFight(party", "// A miss gives",`  const run=reelTest(party,[3,2,1]);
  run.units.forEach(u=>u.hp-=50);runFor(run,1.35);
  if(pet===9)assert.ok(run.freeze>run.time);
  if(pet===10)assert.ok(run.units.every(u=>u.hp===u.max));
  if(pet===11)assert.equal(run.chakra,35);
  assert.equal(fight(party,0).over,'胜利');
}
`);
t=t.slice(0,t.indexOf('// A miss gives'))+`// Baseline is strictly basic hits. Banked attempts and overflow are independent of summon tickets.
{
 const s=initial(),f=startFight(s,0,()=>.75);
 runFor(f,9);
 const hits=f.events.filter(e=>e.type==='hit'&&!e.u.enemy);
 assert.ok(hits.length>=16&&hits.every(e=>e.kind==='cut'));
 assert.equal(f.chances,Math.floor(hits.length/8));
 assert.equal(f.chakra,hits.length%8*12.5);
 assert.equal(f.casts,0);assert.equal(f.awakenings,0);
 assert.ok(startSpin(f));assert.equal(f.chances,Math.floor(hits.length/8)-1);
 assert.equal(startSpin(f),false);assert.equal(s.tickets,30);
}
for(let a=0;a<5;a++)for(let b=0;b<5;b++)for(let c=0;c<5;c++){
 const raw=[a,b,c],r=resolveIcons(raw),nonStars=raw.filter(v=>v!==4);
 assert.equal(r.triple,new Set(nonStars).size<=1);
 assert.deepEqual([...r.icons],raw.map(v=>v===4?nonStars[0]??0:v));
}
{
 const f=reelTest(initial(),[1,4,3]);
 runFor(f,.9);assert.equal(f.casts,0);runFor(f,2.5);
 assert.equal(f.casts,3);assert.equal(f.awakenings,0);
 assert.deepEqual(Array.from(f.events.filter(e=>e.title&&['cast','summon'].includes(e.type)),e=>e.id),[0,0,8]);
}
for(const slot of [0,1,2,3,4]){
 const f=reelTest(initial(),[4,slot,slot]);
 runFor(f,1.2);assert.equal(isAwake(f),false);assert.equal(f.events.at(-1).super,true);
 runFor(f,1);assert.equal(isAwake(f),true);assert.equal(f.casts,1);
 assert.equal(f.awakenings,1);
 f.units[0].cd=f.time;runFor(f,.42);
 assert.ok(f.events.some(e=>e.kind==='radiant'));
 gainChakra(f,100);roll(f,[3,0,2]);runFor(f,3.3);
 assert.equal(f.casts,4);assert.ok(f.result.enhanced);
 runFor(f,5.4);assert.ok(isAwake(f));runFor(f,.4);assert.ok(!isAwake(f));
}
console.log('Basic attacks, banked chakra, all 125 reel outcomes, double casts, timed awakening and companions passed');
`;
fs.writeFileSync('test.cjs',t);

