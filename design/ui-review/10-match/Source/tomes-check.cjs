// Validate the shared entry renderer and both routes from the learned-scroll button.
const {fs,run,file}=require('./lib.cjs');
run(async p=>{
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.goto(file('index.html')+'#09R');
 await p.waitForFunction(()=>document.querySelectorAll('#layers input').length>4);
 const report=await p.evaluate(async root=>{
  const photos={},test=[],routes=[];
  const ok=(v,msg)=>{if(!v)throw Error(id+' '+w+' '+msg)};
  const proto=CanvasRenderingContext2D.prototype,f=proto.fillText;
  const labels=[];
  proto.fillText=function(s,x,y){
    const a=this.getTransform(),m=this.measureText(s);
    labels.push({s:String(s),color:this.fillStyle,l:a.e+x-m.actualBoundingBoxLeft,r:a.e+x+m.actualBoundingBoxRight,
      top:a.f+y-m.actualBoundingBoxAscent,bottom:a.f+y+m.actualBoundingBoxDescent});
    return f.apply(this,arguments)
  };
  const book=['余烬','铁壁','红莲天火','转运'];
  const specs={'09R':book,'10C':['红莲天火','镜花水月','百鬼夜行'],'10L':['余烬','引雷','铁壁']};
  const glyph={'余烬':'art.fire','铁壁':'art.ice','红莲天火':'art.lotus','转运':'tome.fortune','引雷':'art.bolt','镜花水月':'art.luna','百鬼夜行':'art.demon'};
  for(w of [390,360]){
   for(const [screen,items] of Object.entries(specs)){
    await openPage(screen);
    labels.length=0;
    const {log,hits}=compose(id,w,w===390?844:640,{record:true});
    const part=k=>log.filter(r=>r[0]==='浮层'&&r[1]===k);
    const names=log.filter(r=>/^tome\.(short|long)$/.test(r[1]));
    ok(names.length===items.length&&part('tome.paper').length===items.length*9,'entry parts');
    ok(part('glyph.next').length===(id==='09R'?0:3),'arrows');
    if(id==='09R')ok(part('guide.stagePlate').length===1&&labels.some(r=>r.s==='4'&&r.color==='#ffda37'),'count');
    else ok(hits.filter(r=>/^tome/.test(r[0])).length===3,'targets');
    const gaps=[];
    items.forEach((name,i)=>{
     const [, , , , , ,x,y,b,h]=names[i],s=labels.find(e=>e.s===name),row=part(glyph[name])[0];
     ok(x===428&&s&&s.l>=x+10&&s.r<=x+b-10&&s.top>y+1&&s.bottom<y+h-1,'name '+name);
     ok(row&&row[6]+row[8]<x,'icon '+name);
     const next=names[i+1]?.[7]??hits.at(-1)[2];
     const words=labels.filter(z=>z.top>y+h&&z.bottom<next&&z.l>411);
     ok(words.length&&words.every(z=>z.r<885),name+' copy bounds');
     if(name==='铁壁'||name==='转运')ok(words.some(z=>z.color==='#b62019'&&z.s===(name==='铁壁'?'22%':'2/3')),name+' value');
     gaps.push(Math.round(words[0].top-(y+h)));
     ok(gaps.at(-1)>2,'label gap')
    });
    test.push({id,w,items,gaps})
   }
   for(const key of ['10L','10C']){
    await openPage(key);await activate('library');
    const learned=current.letters.map(v=>v[0]);
    ok(key==='10L'?id==='10R'&&learned.includes('尚未习得秘卷'):id==='09R'&&learned.includes('2')&&book.slice(0,2).every(v=>learned.includes(v))&&!learned.includes('转运'),'learned count');
    if(key==='10C'&&w===360)photos.partial=current.canvas.toDataURL().split(',')[1];
    routes.push({w,from:key,to:id,learned:key==='10L'?0:2});
    await activate('resume');ok(id===key,'return')
   }
  }
  proto.fillText=f;
  const board=document.createElement('canvas');board.width=1368;board.height=942;
  const ctx=board.getContext('2d');ctx.imageSmoothingQuality='high';ctx.fillStyle='#101928';ctx.fillRect(0,0,1368,942);
  for(const [i,[key,label]] of [['10L','秘卷三选一'],['10C','禁术现世'],['09R','本局秘卷']].entries()){
   const x=16+i*450,img=new Image;img.src=root+'/390/'+key+'.png';await img.decode();
   ctx.font='700 26px Microsoft YaHei';ctx.fillStyle='#ffdf97';ctx.fillText(key,x,41);
   ctx.fillStyle='#ecf3ff';ctx.fillText(label,x+70,41);
   ctx.drawImage(img,0,94,780,1526,x,62,436,853)
  }
  photos.tomes=board.toDataURL().split(',')[1];
  return {test,routes,photos}
 },file('Proof'));
 if(errors.length)throw Error(errors.join('\n'));
 const {photos,...checks}=report;
 for(const [k,data] of Object.entries(photos))fs.writeFileSync('Proof/'+(k==='partial'?'tomes-two':k)+'.png',Buffer.from(data,'base64'));
 fs.writeFileSync('Proof/tomes-check.json',JSON.stringify(checks,null,1));
 console.log('Spell layouts',checks.test.length,'routes',checks.routes.length)
});
