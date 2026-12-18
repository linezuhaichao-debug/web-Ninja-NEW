const fs = require('fs');
const code=fs.readFileSync('game.js','utf8')+'\n'+fs.readFileSync(process.argv[2]||'battle.js','utf8');
const {initial,startFight,stepFight,chooseScroll}=new Function(code+'\nreturn {initial,startFight,stepFight,chooseScroll}')();
const count=+(process.argv[3]||100)
for(const [lv,stage] of [[1,0],[4,1],[7,2],[10,3],[12,4],[12,5],[1,5]]) {
 const s=initial();
 for(const h of Object.values(s.roster)) h.lv=lv;
 const results=[], waves=[],loss=[];
 for(let k=0;k<count;k++) {
 let seed=810+k;
 const f=startFight(s,stage,()=> (seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
 let last=0, times=[];
 for(let i=0;i<60000&&!f.over;i++) {
   if(f.phase==='draft') {times.push(f.time-last);last=f.time;chooseScroll(f,f.options[0])}
   stepFight(f,1/60,true);f.events.length=0;
 }
 if(f.lost) loss[f.wave]=(loss[f.wave]||0)+1;
 else {times.push(f.activeTime-last);results.push(f.activeTime);times.forEach((t,i)=>(waves[i]??=[]).push(t))}
 if(!k) process.stdout.write('seed810 '+(f.lost?'L':'W')+Math.round(f.activeTime)+' ')
 }
 const avg=a=>+(a.reduce((s,v)=>s+v,0)/a.length).toFixed(1)
 console.log('lv',lv,'stage',stage+1,results.length+'/'+count,'avg',avg(results),'times',waves.map(avg).join(','),'zero',waves.map(a=>a.filter(t=>t<1).length).join(','),'loss',loss.join(','))
}
