// Exercise the packaged viewer, including dynamic selection, rather than a separate mockup.
const {fs,run,file}=require('./lib.cjs');
run(async p=>{
 await p.goto(file('index.html')+'#09C');
 await p.waitForFunction(()=>document.querySelectorAll('#layers input').length>4);
 const data=await p.evaluate(async()=>{
  function check(v,what){if(!v)throw Error(what)}
  check([...document.fonts].some(f=>f.family==='MoonDigits'&&f.status==='loaded'),'embedded digits');
  const draws=[],teams=[],guides=[],proto=CanvasRenderingContext2D.prototype,fill=proto.fillText;
  let marks=[];
  proto.fillText=function(str,x,y){
   if(/\d/.test(str)){
    const m=this.getTransform();
    check(this.font.includes('MoonDigits')&&!/italic|oblique/.test(this.font),id+' font '+str);
    check(Math.abs(Math.hypot(m.a,m.b)-Math.hypot(m.c,m.d))<.001,id+' distorted '+str);
    marks.push(String(str))
   }
   return fill.apply(this,arguments)
  };
  for(const key of ids){
   await openPage(key);
   for(w of [390,360]){
    marks=[];paint();
    draws.push({id,w,values:marks});
    if(id==='07R'){
     for(const position of ['前排','中排','后排']){
      await openPage('07R',position);
      check(st.pick===({'前排':2,'中排':0,'后排':1})[position],position);
      for(let n=0;n<6;n++){
       activate('pick'+n);
       const {letters,log,hits}=compose(id,w,w===390?844:640,{...st,record:true});
       const name=['赤影','雪樱','岩藏','夜蝶','雷牙','空山'][n];
       check(letters.at(-5)[0]==='当前出战：'&&letters.at(-4)[0]===name&&letters.at(-3)[0]==='位置：'&&letters.at(-2)[0]===position,'status '+name);
       const badges=log.filter(a=>a[1]==='trim.check'),card=hits.find(h=>h[0]==='pick'+n);
       const [,x,y,b,h]=card;
       const [l,t,a,d]=badges[0].slice(6,10);
       check(badges.length===1&&l>x&&l+a<=x+b+3&&t>=y-4&&t+d<=y+h,'badge '+name);
       const box=log.find(a=>a[1]==='trim.formation'),pill=log.find(a=>a[1]==='trim.position');
       check(box[7]>hits.find(r=>r[0]==='pick5')[2]+hits.find(r=>r[0]==='pick5')[4]&&box[7]+box[9]<hits.at(-1)[2],'frame gap');
       check(pill[7]>box[7]&&pill[7]+pill[9]<box[7]+box[9],'pill');
       teams.push({w,position,name})
      }
     }
    }
    if(id==='09C'){
     const {log,letters}=compose(id,w,w===390?844:640,{record:true});
     const counts={};
     for(const [key,n] of Object.entries({section:3,mask:4,oni:1,arrow:2,spark:2,attention:2,burst:1,flare:1,stagePlate:1,tabOn:1,tabOff:1})){
       counts[key]=log.filter(r=>r[1]==='guide.'+key).length;
       check(counts[key]===n,key)
     }
     const body=letters.flatMap(r=>r[0]).join('');
     for(const phrase of ['第5波将出现强敌赤鬼','按队伍顺序从左到右自动释放技能','同一名忍者连续3次释放技能','大幅强化下一次技能'])check(body.includes(phrase),phrase);
     guides.push({w,counts})
    }
   }
  }
  proto.fillText=fill;
  return {draws,teams,guides}
 });
 fs.writeFileSync('Proof/numbers-check.json',JSON.stringify(data,null,1));
 console.log('screens',data.draws.length,'numeric labels',data.draws.reduce((a,d)=>a+d.values.length,0),'party states',data.teams.length,'guides',data.guides.length)
});
