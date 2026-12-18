const {chromium}=require('playwright-core');
(async()=>{ const b=await chromium.launch({channel:'chrome'});try{
const p=await b.newPage();
await p.goto('file:///D:/NinjaWars/index.html');
console.log((await p.evaluate(()=>{
const rows=[];for(let id of [0,2,3,4,6,12,23]){
const sample=createPuppet(id,null);const [dx,dy]=bladeOffsets[id]??[id===12?34:60,0];
for(const clip of ['attack','skill','awaken']){
 if(id>5&&clip!=='attack')continue;
 const times=clip==='attack'?[.07,.14,.18,.2,.22,.24,.25,.26,.27,.28,.29,.32,.35,.4,.48,.54,.58,.66].map(t=>t/.66):clip==='skill'?[.6,.68,.74,.8,.84,.9,.93,1.02,1.18,1.45,1.65,2]:[1.02,1.06,1.12,1.18,1.22,1.26,1.31,1.42,1.52,1.64,1.84,2];
 const y=times.map(t=>{const m=sample(null,clip,t).edge;return Math.round(m.y+dx*m.s+dy*m.c)});
 rows.push([id,clip,...y].join(' '));
}
}return rows})).join('\n'))
}finally{await b.close()}})()
