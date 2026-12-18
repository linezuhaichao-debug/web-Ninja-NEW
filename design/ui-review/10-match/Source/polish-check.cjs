const {fs,file,run}=require('./lib.cjs');
const assert=require('node:assert/strict');
run(async p=>{
 await p.goto(file('index.html')+'#04C');
 await p.waitForFunction(()=>document.querySelector('#rankControls').offsetWidth>0);
 const data=await p.evaluate(async root=>{
  const results={rank:[],locked:[],buttons:[]};
  const images={};
  const board=(key,width,height)=>{
    const c=document.createElement('canvas');c.width=width;c.height=height;
    const ctx=c.getContext('2d');ctx.fillStyle='#101929';ctx.fillRect(0,0,width,height);
    ctx.imageSmoothingQuality='high';ctx.font='bold 24px Microsoft YaHei';
    images[key]=c;return ctx
  };
  const picture=async rel=>{let im=new Image;im.src=root+'/'+rel+'.png';await im.decode();return im};
  const label=(ctx,text,x,y,color='#bcd0e7')=>{ctx.fillStyle=color;ctx.fillText(text,x,y)};
  const crop=(ctx,im,top,end,x,y,width)=>ctx.drawImage(im,0,top,im.width,end-top,x,y,width,width*(end-top)/im.width);
  const mount=board('equipment',1458,532),pet=board('spirit',1458,888),long=board('star-length',1230,628);
  for(const [i,dir] of ['Original','Before10e','390'].entries()){
    const get=k=>picture(dir+'/'+k+(i===1?'-390':''));
    const x=18+480*i,caption=['原设计稿','调整前   ·   10e','切图拼装   ·   10h'][i],color=i===2?'#82dfc8':'#ffe5b1';
    const a=await get('05L'),b=await get('04C'),d=await get('04L'),t=await get('04R');
    for(const ctx of [mount,pet])label(ctx,caption,x,38,color);
    crop(mount,a,i?94:0,i?236:94,x,56,462);
    crop(mount,a,i?873:532,i?1492:938,x,150,462);
    crop(pet,b,i?666:367,i?1273:765,x,56,462);
    label(pet,'详情   ·   威力',x,452);
    crop(pet,d,i?1077:644,i?1236:748,x,467,462);
    label(pet,'未获得   ·   锁定与技能',x,606);
    crop(pet,t,i?1035:612,i?1428:870,x,626,462)
  }
  for(const width of [360,390]){
    $(width===360?'#short':'#tall').click();
    for(const key of ['04L','04C']){
     await openPage(key);
     st.record=true;
     for(const rank of [1,2,3,4,5,6,7,8,9,12]){
      if(key==='04C'&&rank===8)continue;
      const mode=$('#rankMode');
      if([...mode.options].some(o=>+o.value===rank)){
        mode.value=rank;mode.dispatchEvent(new Event('change'))
      }else{st.rank=rank;paint(true)}
      const {log,canvas}=current,all=k=>log.filter(e=>e[1]===k),row=all('symbol.star');
      const fox=all('art.fox')[0],rope=all('v10.petfloor')[0][7];
      if(row.length!==rank||row.some(e=>e[6]<0||e[6]+e[8]>1080||e[7]<fox[7]+fox[9]||e[7]+e[9]>rope+6||e[7]!==row[0][7]))throw Error('Star row '+rank);
      if(Math.abs(row[0][6]+row.at(-1)[6]+row.at(-1)[8]-1080)>1)throw Error('Centre');
      const values=log.filter(e=>e[1].startsWith('spirit.digit'));
      if(values.map(e=>e[1].at(-1)).join('')!==(key==='04L'?'179':String(rank)+(rank+1)+'179215'))throw Error('Rank digits');
      if(key==='04C'){
       const a=all('detail.step')[0],n=String(rank).length;
       const end=values[n-1],first=values[n],title=all('spirit.rank')[0];
       if(title[6]+title[8]>values[0][6]||end[6]+end[8]>a[6]||first[6]<a[6]+a[8])throw Error('Rank gaps '+rank);
      }
      results.rank.push([key,width,rank]);
      if((key==='04L'&&rank===8)||(key==='04C'&&[7,12].includes(rank))){
        const col=width===360?0:1,x=15+605*col,y=rank===8?0:rank===7?144:380;
        label(long,width+' 宽   ·   '+(rank===8?'满阶详情':rank===7?'7 阶 → 8 阶':'12 阶 → 13 阶   ·   排版测试'),x,y+32);
        crop(long,canvas,rope-150,rope+18,x,y+47,594);
        if(key==='04C')crop(long,canvas,rope+302,rope+472,x,y+139,594)
      }
     }
    }
    await openPage('04R');
    st.record=true;paint();
    if(current.used.includes('symbol.star'))throw Error('Locked stars');
    const block=k=>current.log.filter(e=>k.includes(e[1]));
    const seq=[['detail.petOn','detail.petOff'],['trim.edge','trim.lock'],['spirit.power','spirit.digit1','spirit.digit8','spirit.digit0'],['trim.paper','detail.skillFrame'],['art.cta']].map(names=>{
      const q=block(names);if(!q.length)throw Error('Missing '+names);
      return [Math.min(...q.map(e=>e[7])),Math.max(...q.map(e=>e[7]+e[9]))]
    });
    const gaps=seq.slice(1).map(([start],i)=>+((start-seq[i][1])*width/1080).toFixed(2));
    if(Math.min(...gaps)<4)throw Error('Locked spacing '+gaps);
    results.locked.push({width,gaps});
    await openPage('05L');
    for(const [button,ids] of Object.entries({back:['back','arrow'],expand:['zoom','lens'],gear0:['sun','blade','nameLong'],gear1:['paper','dot','name','plus']})){
      for(const down of ['',button]){
       const art=compose('05L',width,width===360?640:844,{down,record:true});
       const [,x,y,w,h]=art.hits.find(r=>r[0]===button);
       for(const k of ids){
        const e=art.log.find(r=>r[1]==='mount.'+k);
        const [l,t,a,b,s,,,sy,dx,dy]=e.slice(6);
        if(Math.abs(s-(down?.94:1))>.001||s!==sy||l*s+dx<x-1||t*s+dy<y-1||(l+a)*s+dx>x+w+1||(t+b)*s+dy>y+h+1)throw Error(button+' '+k+' bounds');
       }
       results.buttons.push([width,button,!!down])
      }
    }
  }
  return {results,files:Object.fromEntries(Object.entries(images).map(([k,c])=>[k,c.toDataURL().split(',')[1]]))}
 },file('Proof'));
 assert.equal(data.results.rank.length,38);assert.equal(data.results.buttons.length,16);
 fs.writeFileSync('Proof/polish-check.json',JSON.stringify(data.results,null,1));
 for(const [k,v] of Object.entries(data.files))fs.writeFileSync('Proof/'+k+'.png',Buffer.from(v,'base64'));
 console.log('Checked rank layouts and equipment buttons. Locked gaps in CSS px',data.results.locked)
})
