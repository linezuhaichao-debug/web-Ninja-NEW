const {fs,path,base,png,sha,file,run}=require('./lib.cjs');
const entries=[],add=e=>{e.sha256=sha(png(e));entries.push(e)};
for(let r of require('./Base/summon.json').sprites)add({...r,pack:'MoonriseSummon'});
for(let r of require('./Base/sprites.json').sprites){
 if(entries.some(x=>x.id===r.id)||!(/^(?:bg\.|scene\.|skill\.|item\.|face\.|glyph\.|status\.|bar\.|fx\.|btn\.(switch|round))/.test(r.id)))continue;
 let v={...r,pack:'MoonriseUI'};delete v.refs;
 let dst=png(v),src='../../ui-kit/'+dst;
 fs.mkdirSync(path.dirname(dst),{recursive:true});
 for(let f of [dst,dst+'.meta',base+v.pack+'.meta',path.dirname(dst)+'.meta']){
  if(fs.existsSync('../../ui-kit/'+f))fs.copyFileSync('../../ui-kit/'+f,f)
 }
 add(v)
}
let jobs=[];
const one=(key,id,category,w,desc,opt={})=>jobs.push({key,id,category,w,desc,...opt});
for(let [k,w,d] of [['deck',1190,'战斗空台'],['spin',950,'转动键'],['card',560,'绘马空框'],['slot',440,'战斗槽空框'],['modal',1024,'净纸弹窗'],['result',1080,'结算卷板'],['page',1320,'摊开书页'],['stage',1080,'背包木框'],['sign',960,'曲匾'],['label',780,'纸签'],['group',960,'云纹匾'],['inset',960,'纸质行底'],['plate',1080,'关卡空框'],['moon',258,'月牙'],['crown',1080,'檐绳'],['tassel',142,'吊穗'],['cta',991,'云纹主键']]){
 one(k,'art.'+k,['spin','cta'].includes(k)?'Keys':'Frames',w,d,{pivot:k==='tassel'?[.5,.94]:[.5,.5]})
}
for(let [k,w] of [['pouch',790],['token',240],['rockbase',1370],['seal',261],['ring',437]])one(k,'art.'+k,['token','ring'].includes(k)?'Keys':'Frames',w,k)
for(const k of ['hero','fox','tiger','akafull','oni','boost','strip'])one(k,'art.'+k,'Actors',{oni:804,boost:900,fox:1260,strip:1280}[k]||1560,k,{pivot:['boost','strip'].includes(k)?[.5,.5]:[.5,.025]});
for(const [key,cols,rows,ids,c,w] of [
 ['buttons',2,2,['sun','jade','sky','red'],'Keys',710],['tabs',1,2,['idle','active'],'Keys',638],
 ['scrolls',2,3,['fire','bolt','ice','lotus','luna','demon'],'Tomes',500],
 ['squad',2,2,['dash','fan','tank','rogue'],'Actors',740],['roster',2,2,['aka','snow','rock','yomi'],'Faces',560]
])ids.forEach((id,i)=>one(key,'art.'+id,c,w,id,{cols,rows,i,pivot:key==='squad'?[.5,.025]:[.5,.5]}));
for(let [k,w,d] of [
 ['profilebox',1340,'资料与设置净框'],['walletbox',1430,'资源说明净框'],['ruby',680,'红玉原石'],['voucher',696,'抽卡券束'],['ledger',1470,'记录与未连线净框'],['prizeframe',1450,'命中净框'],['chance',1510,'概率、补给与任务净框'],
 ['pout',678,'趴伏白焰'],['winners',1170,'召集命中双人插画'],['welcome',1170,'补给白焰与福袋'],
 ['ledgerline',1080,'记录纸行'],['stamp',182,'碎片角标'],['redpaint',624,'倍率笔刷'],
 ['goldedge',1032,'挑战云纹金键'],['summoncta',891,'召集黄铜圆头键']])
 one(k,'art.'+k,['winners','welcome','pout'].includes(k)?'Actors':['goldedge','summoncta'].includes(k)?'Keys':'Frames',w,d)
;['jade','red','sun'].forEach((name,i)=>one('stripkeys','mini.'+name,'Keys',496,'行内键 '+name,{cols:1,rows:3,i}));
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
 const extra=j.key==='squad'&&row===1;
 if(extra){x1=col?549:0;x2=col?W:650}
 let l=W,t=H,r=0,b=0;
 for(let y=y1;y<y2;y++)for(let x=x1;x<x2;x++)if(a[4*(y*W+x)+3]>=50&&(!extra||col===Number(x>=(y>926?552:644)))){l=Math.min(x,l);t=Math.min(y,t);b=Math.max(y,b);r=Math.max(x,r)}
 l=Math.max(x1,l-4);t=Math.max(y1,t-4);r=Math.min(x2,r+5);b=Math.min(y2,b+5);
 let w=Math.min(j.w,r-l),h=Math.round(w*(b-t)/(r-l));
 c.width=w+4;c.height=h+4;g.imageSmoothingQuality='high';
 if(extra){g.beginPath();let edge=col?W:0;
  for(let [x,y] of [[edge,t],[644,t],[644,926],[552,926],[552,b],[edge,b]])g.lineTo((x-l)*w/(r-l)+2,(y-t)*h/(b-t)+2);g.closePath();g.clip()}
 if(j.key==='stripkeys'){
   // Resample the flat interior once. Keep both beveled ends isotropic.
   c.width=432;c.height=232;g.imageSmoothingQuality='high';
   const end=(b-t)*.375;
   const x=[l,l+end,r-end,r],z=[0,87,345,432];
   for(let n=0;n<3;n++)g.drawImage(im,x[n],t,x[n+1]-x[n],b-t,z[n],0,z[n+1]-z[n],232)
 }else g.drawImage(im,l,t,r-l,b-t,2,2,w,h);
 return {px:[c.width,c.height],crop:[l,t,r-l,b-t],data:c.toDataURL().split(',')[1]}
 },{url:file(src),j});
 const {px,crop,data}=result;
 let [w,h]=px,sz={cta:[[504,144],[744,180]],spin:[[864,288]],active:[[244,181],[404,172]],idle:[[244,156],[404,150]],slot:[[280,272],[350,350]],deck:[[1080,712],[1080,790]],modal:[[1000,1200],[1000,1510],[1000,1700]]}[j.key]||{active:[[244,181],[404,172]],idle:[[244,156],[404,150]],...Object.fromEntries(['sun','sky','jade','red'].map(k=>[k,[[216,132],[312,144],[432,144]]]))}[j.id.slice(4)]||[[w,h]];
 let border={modal:[72,90,72,88],inset:[72,39,72,39],stage:[112,90,112,301],ledgerline:[60,62,60,62],plate:[92,66,92,66]}[j.key];
 let r={pack:'MoonriseArt',category:j.category,id:j.id,file:j.id+'.png',crop,source:src,px,desc:j.desc,mode:'RGBA',pivot:j.pivot||[.5,.5],method:border?'nine':'simple',unityBorder:border||[],sizes:sz.map(([w,h])=>({w,h}))};
 fs.mkdirSync(path.dirname(png(r)),{recursive:true});fs.writeFileSync(png(r),Buffer.from(data,'base64'));add(r)
 }
 console.log(entries.length,'sprites. Missing:',[...new Set(missing)]);
 await require('./keycaps.cjs')({entries,add,page,png,file});
 fs.writeFileSync('sprites.json',JSON.stringify({sprites:entries},null,1));
})
