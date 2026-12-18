// Demo fixtures from the real draw function. No player data is read or modified.
const {fs}=require('./lib.cjs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=file=>fs.readFileSync('../../../'+file,'utf8');
const {lines,ids,names,initial,draw,matchLine,itemOdds,wheelOdds,symbolOdds}=vm.runInNewContext(
 read('game.js')+'\n;({lines,ids,names,initial,draw,matchLine,itemOdds,wheelOdds,symbolOdds})');
const lineNames=JSON.parse(read('ui.js').match(/const lineNames = (\[[^;]+\]);/)[1].replaceAll("'",'"'));
const groups=JSON.parse(read('ui.js').match(/const groups = (\[[^;]+\]);/)[1].replaceAll("'",'"'));
const midpoint=(p,i)=>(p.slice(0,i).reduce((a,b)=>a+b,0)+p[i]*.5)/100;
const state=initial();state.tickets=1000;
let seed=1702;
const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
function sample(s,board,m,forced=[],wild=[]){
 const tape=board.map(i=>midpoint(symbolOdds,i));
 let star=0;
 for(const [j,cells] of lines.entries()){
  let k=matchLine(board,cells);
  if(k===-1)continue;
  if(k===3){k=wild[star++]??2;tape.push((k+.5)/3)}
  for(let q=0;q<m;q++){
    const id=forced[j]?.[q];
    const index=id===undefined?(k===2?Math.floor(rand()*10):k===1?0:Math.floor(rand()*3)):ids[k].indexOf(id);
    assert.ok(index>=0);tape.push(midpoint(itemOdds[k],index))
  }
 }
 const roll=draw(s,m,()=>tape.shift());
 assert.equal(tape.length,0);assert.deepEqual([...roll.board],board);
 return roll
}
const plain=[0,1,2,2,0,1,1,2,0],cross=[0,1,2,2,3,0,1,1,0],blank=[2,0,1,1,2,0,0,1,0];
const only=line=>{
 for(let n=0;n<19683;n++){
  const b=Array.from({length:9},(_,j)=>Math.floor(n/3**j)%3);
  if(lines.every((cells,j)=>(matchLine(b,cells)!==-1)===(line===j)))return b
 }
};
for(let i=0;i<48;i++)sample(state,Array.from({length:9},()=>Math.floor(rand()*3)),[1,2,5,10][i%4]);
for(let j=0;j<8;j++)sample(state,only(j),[5,2,1,10][j%4]);
sample(state,[3,3,3,1,0,2,2,2,1],5,[],[2]);
sample(state,[2,1,0,1,0,2,0,2,1],2,{7:[0,2]});
sample(state,blank,1);
sample(state,cross,5,{4:[9,8,8,9,8],6:[3,0,2,0,2]});
const stress=initial(),all=Array(9).fill(3),forced={};
[0,1,2,0,1,2,2,2].forEach((k,j)=>forced[j]=Array.from({length:10},(_,i)=>ids[k][(i+j)%ids[k].length]));
const full=sample(stress,all,10,forced,[0,1,2,0,1,2,2,2]);
const same=sample(initial(),Array(9).fill(2),10,Array.from({length:8},()=>Array(10).fill(12)));
const cases=[['交叉双线 · ×5',state.history[0]],['八线全中 · ×10',full],['三星随机类别',state.history[3]],
 ...lineNames.map((label,j)=>[label,state.history[11-j]]),['未连线',state.history[1]],['单条斜线 · ×5',sample(initial(),plain,5)],['同名忍具 ×80',same]];
assert.equal(cases[0][1].rewards.length,2);
assert.equal(cases[2][1].rewards[0].group,2);
assert.equal(cases[11][1].rewards.length,0);
const data={lines,lineNames,groups,names,odds:wheelOdds().hit,history:state.history,cases};
fs.writeFileSync('spin-samples.json',JSON.stringify(data,null,1));
console.log('Recorded',state.history.length,'outcomes',cases.map(([label,r])=>[label,r.rewards.map(x=>x.line)]),data.odds)
