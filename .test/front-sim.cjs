const fs=require('fs');
eval(['game.js','battle.js'].map(p=>fs.readFileSync(p,'utf8')).join('\n')+`
for(const [lv,stage,choose,auto] of [[1,0,1,1],[1,0,0,1],[1,0,1,0],[1,1,1,1],[1,5,1,1],[12,5,1,1]]){
let wins=0,t=0,overlap=0,count=0,peaks=0,spins=0,from=0;
for(let j=1;j<=40;j++){
let s=initial(),seed=810*j;for(const u of Object.values(s.roster))u.lv=lv;
let f=startFight(s,stage,()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
while(!f.over&&f.time<600){
if(choose && f.options.length)chooseScroll(f,f.options[0]);
stepFight(f,1/30,auto);f.events.length=0;
if(f.time%1<.034){let active=living(f.enemies);if(new Set(active.map(u=>u.wave)).size>1)overlap++;count++;peaks=Math.max(peaks,active.length);}
}
if(!f.over)throw Error('hang');
wins+=+(f.over==='胜利');t+=f.time;spins+=f.spins;from+=f.wave;
}
console.log({lv,stage,choose,auto,wins,seconds:Math.round(t/40),spins:Math.round(spins/40),overlap:Math.round(overlap/count*100),peaks,wave:from/40})
}
`)
