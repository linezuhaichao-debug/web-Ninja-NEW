const fs=require('fs');
eval(['game.js','battle.js'].map(p=>fs.readFileSync(p,'utf8')).join('\n')+`
for(let i=1; i<3000; i++){
 let seed=i, f=startFight(initial(),0,()=>(seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
 let groups=[],prev=0,at=0;
 while(!f.over&&f.time<26){
 if (f.options.length) { if(!at)at=f.time+.86; if(f.time>at){chooseScroll(f,f.options[0]);at=0;} }
 stepFight(f,1/60,true);f.events.length=0;
 if(f.spins>prev){prev=f.spins;groups.push(f.spin.triple?f.spin.icons[0]:-1);}
 }
 if(groups[0]===1 && groups[1]===-1 && (groups[2]===0||groups[3]===0) && groups.includes(3)){console.log(i,groups);break;}
}`)
