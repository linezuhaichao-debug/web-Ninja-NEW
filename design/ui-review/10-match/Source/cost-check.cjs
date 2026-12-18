const {fs,file,run}=require('./lib.cjs');
const assert=require('node:assert/strict');
run(async p=>{
 await p.goto(file('index.html')+'#03C');
 await p.waitForFunction(()=>document.querySelector('#stockControls').offsetWidth>0);
 const report=await p.evaluate(async folder=>{
   const cases=[[0,'0'],[999,'999'],[1000,'1K'],[1499,'1.4K'],[1500,'1.5K'],[12800,'12.8K'],
     [999999,'999K'],[1e6,'1M'],[999999999,'999M'],[1e9,'1B'],[999999999999,'999B'],[1e12,'1T'],[12.8e12,'12.8T']];
   for(const [n,s] of cases)if(resourceAmount(n)!==s)throw Error('Amount '+n);
   const rows=[['03C','忍者升级',1177,169],['03R','忍者进阶',1177,169],
     ['04C','通灵兽进阶',1273,158],['06C','忍具强化',1074,153]];
   const modes={default:'数量充足',exact:'刚好够用',item:'材料不足',coin:'铜钱不足',both:'两者都不足',large:'大数示例'};
   function board(height){
     const c=document.createElement('canvas');c.width=1620;c.height=height;
     const g=c.getContext('2d');g.fillStyle='#101929';g.fillRect(0,0,c.width,c.height);
     g.font='bold 26px "Microsoft YaHei"';return g
   }
   const compare=board(996),states=board(752);
   function tile(g,im,col,row,top,h,title){
     const x=20+col*800,y=248*row;
     g.fillStyle=g===compare&&!col?'#bed1e8':'#8fefcf';g.fillText(title,x,y+42);
     g.drawImage(im,0,top,780,h,x,y+60,780,h)
   }
   const result=[],proto=CanvasRenderingContext2D.prototype,fill=proto.fillText;
   let ink=[];
   proto.fillText=function(t,x,y){
     const m=this.measureText(t),a=this.getTransform();
     ink.push({t,x0:a.e+(x-m.actualBoundingBoxLeft)*a.a,x1:a.e+(x+m.actualBoundingBoxRight)*a.a,
       y:y+a.f,font:this.font,fill:this.fillStyle,scale:a.a});
     return fill.apply(this,arguments)
   };
   for(const [r,[key,title,top,h]] of rows.entries()){
     await openPage(key);
     for(const [col,dir] of ['Before10d','390'].entries()){
       const im=new Image;im.src=folder+'/'+dir+'/'+key+'.png';await im.decode();
       tile(compare,im,col,r,key==='06C'&&col?1046:top,h,title+'　·　'+(col?'10h':'10d'))
     }
     for(const width of [360,390]){
       $(width===360?'#short':'#tall').click();
       for(const [i,mode] of Object.keys(modes).entries()){
         ink=[];const sel=$('#stockMode');sel.value=mode;sel.dispatchEvent(new Event('change'));
         if(current.costs?.length!==2||sel.value!==mode)throw Error(key+' missing mode '+mode);
         const ratio=ink.filter(t=>t.t==='/');
         if(ratio.length!==2)throw Error(key+' count');
         const starts=[],ends=[];
         for(const [j,slash] of ratio.entries()){
           const {owned,required,name}=current.costs[j],n=ink.indexOf(slash);
           const [label,a,sep,b]=ink.slice(n-2,n+2);
           const bad=mode==='both'||mode===(j?'coin':'item');
           if(label.t!==name||a.t!==resourceAmount(owned)||b.t!==resourceAmount(required)||
             bad!==(owned<required)||(mode==='exact'&&owned!==required))throw Error(key+' '+mode+' values');
           if(a.fill!==(bad?'#ba2020':'#087323')||b.fill!=='#000000'||sep.fill!=='#000000')throw Error(key+' color');
           if([a,sep,b].some(v=>!v.font.includes('48px')||v.scale!==1||a.font!==v.font)||a.y!==b.y)throw Error(key+' size');
           if(key!=='06C'&&Math.abs(a.x0-label.x0)>.01)throw Error(key+' left edge');
           if(sep.x0-a.x1<3||b.x0-sep.x1<3||b.x1>(key==='06C'?915:key==='04C'?(j?973:490):(j?990:540)))throw Error(key+' bounds '+mode);
           if(key==='06C'&&(b.x1!==899||a.x0-label.x1<24))throw Error('06C right edge '+mode);
           starts.push([label.x0,a.x0]);ends.push(b.x1);
         }
         if(key==='06C'&&(starts[0][0]!==starts[1][0]||ends[0]!==ends[1]))throw Error('Cost columns');
         result.push({key,width,mode,starts,ends,costs:current.costs});
         if(key==='03C'&&width===390){
           const c=document.createElement('canvas');c.width=780;c.height=1688;
           const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(current.canvas,0,0,780,1688);
           tile(states,c,i%2,Math.floor(i/2),top,h,modes[mode])
         }
       }
     }
   }
   await openPage('03L');if(!$('#stockControls').hidden)throw Error('Unexpected controls');
   proto.fillText=fill;
   return {result,cases,images:[compare,states].map(g=>g.canvas.toDataURL().split(',')[1])}
 },file('Proof'));
 assert.equal(report.result.length,48);
 const {images,...checks}=report;
 fs.writeFileSync('Proof/cost-check.json',JSON.stringify(checks,null,1));
 images.forEach((s,i)=>fs.writeFileSync('Proof/'+(i?'cost-states':'costs')+'.png',Buffer.from(s,'base64')));
 console.log('Cost displays checked',checks.result.length,'unit cases',checks.cases.length)
});
