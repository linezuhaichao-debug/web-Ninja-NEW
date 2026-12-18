const fs=require('fs');
const game=fs.readFileSync('game.js','utf8'),base=fs.readFileSync('battle.js','utf8');
const test=(label,src)=>{
 const {initial,startFight,stepFight,chooseScroll}=new Function(game+'\n'+src+'\nreturn {initial,startFight,stepFight,chooseScroll}')();
 const state=initial();
 const stats=[];
 for(let i=-1;i<6;i++){
  if(i>=0)for (const hero of Object.values(state.roster)) hero.lv=12;
  let seed=810;
  const f=startFight(state,Math.max(i,0),()=>(seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const hp=[];
  for(let j=0;j<60000&&!f.over;j++){
    if(f.phase==='draft'){hp.push(f.units.map(u=>u.hp));chooseScroll(f,f.options[0]);}
    stepFight(f,1/60,true); f.events.length=0;
  }
  stats.push((f.lost?'lose'+f.wave:'win')+'@'+Math.round(f.time));
  if(i===5) console.log(label,f.scrolls,Math.round(f.enemies.reduce((a,b)=>a+b.hp,0)),hp);
 }
 console.log(label,stats.join(' '));
}
test('previous',fs.readFileSync('.test/continuous-verify-20261217-143004/battle.js','utf8'));
test('separate',base);
test('solo opening',base.replace('x: w === 1 ?', 'x: w === 1 || boss ?'));
test('first of each solo wave near',base.replace('x: w === 1 ?', 'x: w === 1 || (w>2 && !slot) ?'));
