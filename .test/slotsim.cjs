const fs=require('fs');
eval(['game.js','battle.js'].map(p=>fs.readFileSync(p,'utf8')).join('\n')+`
for(const lv of [1,5,12]){
for(let i=0;i<6;i++){
let counts=0,aw=0,wins=0,time=0,avg=0;
for(let j=0;j<40;j++){
let s=initial();for(let u of Object.values(s.roster))u.lv=lv;
let f=startFight(s,i);
while(!f.over&&f.time<600){
if(f.phase==='draft')chooseScroll(f,f.options[0]);

stepFight(f,1/30,true);f.events.length=0;
}
counts+=f.spins;aw+=f.awakenings;wins+=+(f.over==='胜利'); time+=f.time;avg+=f.wave;
}
console.log(lv,i+1,wins,time/40,avg/40,counts/40,aw/40)
}}
`)

