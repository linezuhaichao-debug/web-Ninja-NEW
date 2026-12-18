// Only crop actual reference and browser proof captures. Never redraw UI in this board.
const {run,fs,file}=require('./lib.cjs');
run(async p=>{
 const boards=await p.evaluate(async root=>{
  const out={};
  function board(key,w,h){
   const c=document.createElement('canvas');c.width=w;c.height=h;out[key]=c;
   const g=c.getContext('2d');g.fillStyle='#101929';g.fillRect(0,0,w,h);
   g.imageSmoothingQuality='high';g.font='bold 23px "Microsoft YaHei"';return g
  }
  async function tile(g,path,x,y,width,top,height,caption,color='#ffe2a4'){
   const img=new Image;img.src=root+'/'+path+'.png';await img.decode();
   g.fillStyle=color;g.fillText(caption,x,y+30);
   g.drawImage(img,0,top,img.width,height,x,y+47,width,Math.round(width*height/img.width))
  }
  const mint='#81e4ca',gray='#bac9dd';
  const header=board('utility',828,764);
  await tile(header,'Original/04L',24,8,780,0,84,'04L   通灵兽收藏　·　原设计稿');
  await tile(header,'Before10f/04L',24,191,780,94,137,'04L   调整前　·　10f',gray);
  await tile(header,'390/04L',24,381,780,94,129,'04L   通灵兽收藏　·　10h',mint);
  await tile(header,'390/05L',24,563,780,94,129,'05L   忍具装配　·　同一套按钮',mint);
  for(const [key,title,top,h,old,oldH,now,nowH] of [
    ['05C','选择武器',177,768,254,1212,254,1212],
    ['05R','转移忍具',184,749,347,1024,297,1122],
    ['06C','忍具养成',168,724,326,1065,298,1119],
    ['06R','确认强化',168,724,326,1065,298,1119]
  ]){
   const g=board('compare-'+key,1076,Math.round(Math.max(h,512*nowH/780))+78);
   await tile(g,'Original/'+key,18,7,512,top,h,key+'   '+title+'　·　原设计稿');
   await tile(g,'390/'+key,546,7,512,now,nowH,'实际切图拼装　·　10h',mint);
   const history=board('change-'+key,1076,Math.round(512*Math.max(oldH,nowH)/780)+78);
   await tile(history,'Before10f/'+key,18,7,512,old,oldH,key+'   '+title+'　·　调整前 10f',gray);
   await tile(history,'390/'+key,546,7,512,now,nowH,'调整后　·　10h',mint)
  }
  return Object.entries(out).map(([name,c])=>[name,c.toDataURL().split(',')[1]])
 },file('Proof'));
 for(const [name,data] of boards)fs.writeFileSync('Proof/'+name+'.png',Buffer.from(data,'base64'));
 console.log(boards.length,'detail boards')
});
