const {fs,path,file,run}=require('./lib.cjs');
const names=require('../screens.json'),notes=require('./notes.json'),logs=require('../Proof/layout.json');
const base='../05-moonrise',entries=Object.entries(names).map(([id,title])=>{
 const group=id.slice(0,2),source=fs.readdirSync(base).find(f=>f.startsWith(group+'-')&&f.endsWith('.png'));
 const cols=group==='01'?1:group==='11'?2:3,index=cols===1?0:cols===2?+'R'.includes(id[2]):'LCR'.indexOf(id[2]);
 if(!notes[id]||!source||index<0)throw Error(id);
 return {id,title,source,index,cols,note:notes[id],count:logs['390-'+id].used.length}
});
for(let d of ['Original','Pairs'])fs.mkdirSync('Proof/'+d,{recursive:true});
fs.writeFileSync('Proof/checklist.csv','\uFEFF编号,页面,原板,分栏,长屏引用切图数,核对与调整,对照文件\r\n'+entries.map(e=>[e.id,e.title,e.source,e.index+1,e.count,e.note,'Pairs/'+e.id+'.jpg'].join(',')).join('\r\n'));
fs.writeFileSync('compare.html',fs.readFileSync('Source/gallery.html','utf8').replace('/*DATA*/',()=>JSON.stringify(entries)));
run(async p=>{
 await p.evaluate(()=>{
   let memo={};async function get(url){if(memo[url])return memo[url];let im=new Image;im.src=url;await im.decode();return memo[url]=im}
   const c=document.createElement('canvas');let g=c.getContext('2d');
   const ink='#111b2b',muted='#b3c6d6',light='#fff4dc',gold='#ffd380',jade='#84e8ce';
   function area(w,h){c.width=w;c.height=h;g.imageSmoothingQuality='high';g.fillStyle=ink;g.fillRect(0,0,w,h)}
   function text(s,x,y,z,col=light,right=false){g.fillStyle=col;g.font='bold '+z+'px Microsoft YaHei';g.textAlign=right?'right':'left';g.textBaseline='middle';g.fillText(s,x,y)}
   function save(typ='png'){return c.toDataURL('image/'+typ,.965).split(',')[1]}
   function rim(x,y,w,h){g.strokeStyle='#50677a';g.lineWidth=2;g.strokeRect(x-1,y-1,w+2,h+2)}
   window.pair=async({url,proof,index,cols,id,title,count,note})=>{
     let im=await get(url),w=im.width/cols,h=im.height;if(!Number.isInteger(w)||h!==w*2)throw Error('board '+id);
     area(w,h);g.drawImage(im,index*w,0,w,h,0,0,w,h);
     const original=save(),ph=await get(proof);
     area(1120,1212);text(id+'   '+title,34,43,33,gold);text('忍战 · 月下召集     /     10k.1',1084,44,22,muted,true);
     text('原设计稿',34,105,23,light);text('05   /   '+(cols===1?'单幅':['左','中','右'][cols===2?index*2:index]),546,105,19,muted,true);
     text('实际切图拼装',574,105,23,jade);text('390 × 844    ·    安全区内',1086,105,19,muted,true);
     const f=512*763/390;rim(34,136,512,1024);g.drawImage(im,index*w,0,w,h,34,136,512,1024);
     rim(574,136+(1024-f)/2,512,f);g.drawImage(ph,0,94,780,1526,574,136+(1024-f)/2,512,f);
     text('原稿与拼装等宽显示，完整手机截图见逐屏对比册。',34,1186,18,muted);
     text(count+' 种独立切图',1086,1186,18,jade,true);
     return [original,save('jpeg')]
   };
   window.focus=async rows=>{
    area(1520,1654);
    text('忍战 · 月下召集',36,50,35,gold);text('原稿与切图拼装对照',353,51,30,light);text('10k.1     /     390 × 844 安全区',1480,50,24,muted,true);
    for(let [i,{a,b,title,id}]of rows.entries()){
     const x=36+i%2*737,y=137+Math.floor(i/2)*765;
     text(id+'  '+title,x,y,26,light);text('原稿',x+344,y,21,muted,true);text('切图拼装',x+362,y,21,jade);
     let l=await get(a),r=await get(b);rim(x,y+32,344,688);g.drawImage(l,x,y+32,344,688);
     let t=344*763/390,dy=y+32+(688-t)/2;rim(x+362,dy,344,t);g.drawImage(r,0,94,780,1526,x+362,dy,344,t);
    }
    return save()
   }
 });
 for(let e of entries){
  const [src,pair]=await p.evaluate(e=>window.pair(e),{...e,url:file(base+'/'+e.source),proof:file('Proof/390/'+e.id+'.png')});
  fs.writeFileSync('Proof/Original/'+e.id+'.png',Buffer.from(src,'base64'));fs.writeFileSync('Proof/Pairs/'+e.id+'.jpg',Buffer.from(pair,'base64'));
 }
 for(let [out,ids] of Object.entries({characters:['03L','05L','04L','04C'],focus:['02R','05L','07C','10C'],battle:['07L','08R','09L','11L'],detail:['04L','05C','06C','16L'],extras:['12R','13L','15R','17R']})){
  const png=await p.evaluate(rows=>window.focus(rows),ids.map(id=>({id,title:names[id],a:file('Proof/Original/'+id+'.png'),b:file('Proof/390/'+id+'.png')})));
  fs.writeFileSync('Proof/'+out+'.png',Buffer.from(png,'base64'))
 }
 console.log('Paired',entries.length,'original panels')
})
