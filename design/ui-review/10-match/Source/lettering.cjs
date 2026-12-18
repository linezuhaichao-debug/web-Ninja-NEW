// Export tight sprites from clean sheets. Split in the transparent gutters, never through a glyph.
const {fs,path,file,run,png,sha}=require('./lib.cjs');
const jobs=[
 ['waves',1,5,['wave1','wave2','wave3','wave4','boss'],['第一波','第二波','第三波','第四波','首领战']],
 ['digits',5,2,Array.from({length:10},(_,i)=>'digit'+i),Array.from({length:10},(_,i)=>'连击数字 '+i)],
 ['combomarks',1,2,['combo','warning'],['连击字标','前排遇袭']],
 ...Object.entries({awakentitle:'觉醒 · 烈火斩',spinword:'转动',airslash:'赤影 · 腾空突刺',fightingface:'战斗头像 · 赤影',rogueface:'战斗头像 · 山道伏兵'}).map(([k,v])=>[k,1,1,[k],[v]])
];
async function cut({page,add}){
 for(let [key,nx,ny,ids,titles] of jobs){
  const src='Source/Paint/'+key+'.png';
  if(!fs.existsSync(src))throw Error(src);
  const results=await page.evaluate(async({key,nx,ny,url})=>{
   let im=new Image();im.src=url;await im.decode();let W=im.width,H=im.height;
   let src=document.createElement('canvas');src.width=W;src.height=H;
   let g=src.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);
   const a=g.getImageData(0,0,W,H).data,alpha=(x,y)=>a[4*(y*W+x)+3];
   const lines=(n,len,fn)=>Array.from({length:n+1},(_,i)=>{
    if(!i||i===n)return i?len:0;
    const mid=i*len/n,m=Math.round(len/n*.26);
    let val=Infinity,pos;
    for(let r=Math.floor(mid)-m;r<=mid+m;r++){
     let z=fn(r)+Math.abs(r-mid)*.0001;
     if(z<val){val=z;pos=r}
    }
    if(val>3)throw Error(key+' connected shapes at '+pos+' / '+val);
    return pos
   });
   let ys=lines(ny,H,y=>{let v=0;for(let x=0;x<W;x++)v+=alpha(x,y)>64;return v}),out=[];
   for(let j=0;j<ny;j++){
    let ya=ys[j],yb=ys[j+1],xs=lines(nx,W,x=>{let v=0;for(let y=ya;y<yb;y++)v+=alpha(x,y)>64;return v});
    for(let i=0;i<nx;i++){
     let xa=xs[i],xb=xs[i+1],l=xb,t=yb,r=xa,b=ya;
     for(let y=ya;y<yb;y++)for(let x=xa;x<xb;x++)if(alpha(x,y)>56){l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x);b=Math.max(b,y)}
     if(r<=l||b<=t)throw Error(key+' empty');
     let face=key.endsWith('face');
     l=Math.max(l-3,xa);t=Math.max(t-3,ya);r=Math.min(r+4,xb);b=Math.min(b+4,yb);
     let sw=r-l,sh=b-t,scale=Math.min(1,(face?540:key==='spinword'?822:key==='awakentitle'?1240:1390)/sw);
     let w=Math.round(sw*scale),h=Math.round(sh*scale);
     let c=document.createElement('canvas');c.width=w+6;c.height=h+6;
     let p=c.getContext('2d');p.imageSmoothingQuality='high';p.drawImage(src,l,t,sw,sh,3,3,w,h);
     out.push({crop:[l,t,sw,sh],px:[c.width,c.height],data:c.toDataURL().split(',')[1]})
    }
   }return out
  },{key,nx,ny,url:file(src)});
  for(let [i,{crop,px,data}] of results.entries()){
    let id='battle.'+ids[i],r={pack:'MoonriseArt',category:key==='airslash'?'Actors':key.endsWith('face')?'Portraits':'Lettering',id,file:id+'.png',px,desc:titles[i],source:src,crop,method:'simple',mode:'RGBA',unityBorder:[],pivot:[.5,.5],sizes:[{w:px[0],h:px[1]}]};
    fs.mkdirSync(path.dirname(png(r)),{recursive:true});fs.writeFileSync(png(r),Buffer.from(data,'base64'));add(r)
  }
 }
}
module.exports=cut;
if(require.main===module)run(async page=>{
 let sprites=require('../sprites.json').sprites.filter(r=>!r.id.startsWith('battle.'));
 await cut({page,add(r){r.sha256=sha(png(r));sprites.push(r)}});
 fs.writeFileSync('sprites.json',JSON.stringify({sprites},null,1));console.log(sprites.length)
});
