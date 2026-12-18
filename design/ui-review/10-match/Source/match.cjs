const {fs,path,base,png,sha,file,run}=require('./lib.cjs');
const entries=require('./Base/refit.json').sprites;
const add=r=>{r.sha256=sha(png(r));entries.push(r)};
for(let r of entries)if(sha(png(r))!==r.sha256)throw Error('Missing or changed base sprite '+r.id);
const jobs=[];
for(let [category,keys] of Object.entries({
 Portraits:'equipduo wispfox ninjaside palm',Backdrop:'bridgefield nightfield',
 Facades:'equipfloor geardialog petfloor bagrack bagtitle trainframe partyroll partyedit pauseframe spellframe bloodframe stripstage petselect emaknot battleframe',
 Props:'combatseal gearburst blot bloomcloak fanleaf shuriken combofire',Buttons:'mintkey ivorykey'
}))for(let key of keys.split(' '))jobs.push({key,id:'v10.'+key,w:category==='Props'?902:category==='Buttons'?963:1512,category,desc:key});
for(let i=0;i<4;i++)jobs.push({key:'cardset',i,cols:2,rows:2,category:'Portraits',id:'v10.head'+i,w:680,desc:'图鉴头像'});
for(let i=0;i<4;i++)jobs.push({key:'beastcards',i,cols:2,rows:2,category:'Portraits',id:'v10.beast'+i,w:680,desc:'通灵兽图鉴'});
run(async page=>{
 let missing=[];
 for(let j of jobs){
 let src='Source/Paint/'+j.key+'.png';
 if(!fs.existsSync(src)){missing.push(src);continue}
 let result=await page.evaluate(async ({url,j})=>{
 const im=new Image;im.src=url;await im.decode();
 let W=im.width,H=im.height,c=document.createElement('canvas');c.width=W;c.height=H;
 let g=c.getContext('2d');g.drawImage(im,0,0);let a=g.getImageData(0,0,W,H).data;
 let {cols=1,rows=1,i=0}=j;
 function split(n,len,isX) {
  if(!n||n===len)return Math.round(n/len*(isX?W:H));
  let L=isX?W:H,R=isX?H:W,mid=L*n/len,best=Infinity,res=0;
  for(let k=Math.floor(mid-L/len*.16);k<=mid+L/len*.16;k++){
   let sc=.01*Math.abs(mid-k);for(let q=0;q<R;q++)if(a[4*(isX?q*W+k:k*W+q)+3]>75)sc++;
   if(sc<best){best=sc;res=k}
  }return res
 }
 let col=i%cols,row=Math.floor(i/cols);
 let x1=split(col,cols,true),x2=split(col+1,cols,true),y1=split(row,rows,false),y2=split(row+1,rows,false);
 let extra=false;let l=W,t=H,r=0,b=0;
 for(let y=y1;y<y2;y++)for(let x=x1;x<x2;x++)if(a[4*(y*W+x)+3]>=50&&(!extra||col===Number(x>=(y>926?552:644)))){l=Math.min(x,l);t=Math.min(y,t);b=Math.max(y,b);r=Math.max(x,r)}
 l=Math.max(x1,l-4);t=Math.max(y1,t-4);r=Math.min(x2,r+5);b=Math.min(y2,b+5);
 let w=Math.min(j.w,r-l),h=Math.round(w*(b-t)/(r-l));
 c.width=w+4;c.height=h+4;g.imageSmoothingQuality='high';
 g.drawImage(im,l,t,r-l,b-t,2,2,w,h);
 return {px:[c.width,c.height],crop:[l,t,r-l,b-t],data:c.toDataURL().split(',')[1]}
 },{url:file(src),j});
 const {px,crop,data}=result;
let [w,h]=px;
 let r={pack:'MoonriseArt',category:j.category,id:j.id,file:j.id+'.png',crop,source:src,px,desc:j.desc,mode:'RGBA',pivot:[.5,.5],method:'simple',unityBorder:[],sizes:[{w,h}]};
 fs.mkdirSync(path.dirname(png(r)),{recursive:true});fs.writeFileSync(png(r),Buffer.from(data,'base64'));add(r)
 }
 console.log('Missing',Array.from(new Set(missing)));
 await require('./trims.cjs')({page,entries,png,add,file});
 await require('./character.cjs')({page,add});
 await require('./lettering.cjs')({page,add});
 await require('./spirit-type.cjs')({page,add});
 await require('./equipment.cjs')({page,add});
 await require('./journey.cjs')({page,add});
 await require('./guide.cjs')({page,add});
 await require('./tomes.cjs')({page,add});
 await require('./recap.cjs')({page,add});
 console.log('Total',entries.length);
 fs.writeFileSync('sprites.json',JSON.stringify({sprites:entries},null,1));
})
