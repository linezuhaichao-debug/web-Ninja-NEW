'use strict';
// Run from repo root. Authors keep editable SVG and native illustration sources outside Assets.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),zlib=require('node:zlib');
const kit=path.resolve(__dirname,'..'), root=path.resolve(kit,'../..'), dest=path.join(kit,'Unity/Assets/MoonriseUI');
const {chromium}=require(require.resolve('playwright-core',{paths:[root,path.join(root,'.test')]}));
const spec=require('../../ui-spec/tokens.json'), F=Object.fromEntries(spec.families.map(f=>[f.id,f]));
const {pigment:P}=require('../../../art.js');
const {ink:I,night:N,slate:S,mist:M,paper:W,wine:V,red:R,gold:G,jade:J,sky:B,violet:U,amber:A}=P;
function save(file,b){fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,b)}
const attr=(c,o,t)=>' fill="'+c+'"'+(o?' stroke="'+o+'" stroke-width="'+t+'" stroke-linejoin="round" stroke-linecap="round"':'');
const d=(p,c='none',o,t=4)=>'<path d="'+p+'"'+attr(c,o,t)+'/>';
const circle=(x,y,r,c,o,t=4)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'"'+attr(c,o,t)+'/>';
const rect=(x,y,w,h,r,c,o,t=4)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'"'+attr(c,o,t)+'/>';
const group=(transform,s,op=1)=>'<g transform="'+transform+'" opacity="'+op+'">'+s+'</g>';
const flip=(w,s)=>s+group('translate('+w+' 0) scale(-1 1)',s);
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const svg=(w,h,v,body)=>'<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+v+'">'+body+'</svg>';
const list=[],known=new Set();
function add(id,family,refs,body,opt={}){
 const f=F[family],wh=opt.px||f.master,[w,h]=wh;
 if(known.has(id))throw Error(id);known.add(id);
 const cat=opt.cat||global.category,mode=opt.rgb?'RGB':'RGBA';
 const row={id,family,tiers:opt.tiers||Object.keys(f.slots),refs:refs.split(' '),file:id+'.png',px:wh,mode,pivot:opt.pivot||[.5,.5],slicePx:f.cut||null,unityBorder:f.unityBorder||null,state:opt.state||'normal',textLayer:opt.art?'art':opt.text?'runtime':'none',safeTextPx:opt.text||null,category:cat,method:f.method,source:opt.source||'SVG',sizes:Object.values(f.slots).map(z=>({w:z.w,h:z.h}))};
 let source;
 if(typeof body==='string'){
  source=svg(w,h,opt.view||w+' '+h,body);save(path.join(kit,'Vector',cat,id+'.svg'),source)
 }else source=body;
 list.push({row,source});
}
const parts={};
function part(id,parent,master,method='fit',cut=null,slots=null){
 const f={id,parent,method,master:master||F[parent].master,slots:slots||F[parent]?.slots||{L:{w:master[0],h:master[1]}},cut};
 if(cut)f.unityBorder=[cut[0],cut[3],cut[2],cut[1]];
 F[id]=parts[id]=f;
}
const api={part,P,I,N,S,M,W,V,R,G,J,B,U,A,d,circle,rect,group,flip,repeat,add,F,kit,root,fs,path};
const groups=['Common','Icons','Special','Scenes'];
for(let cat of groups.slice(0,process.argv[2]==='common'?1:process.argv[2]==='ui'?3:4)){
 global.category=cat;require('./'+cat+'.cjs')(api)
}
function crc(buf){
 let n=-1;for(let b of buf){n^=b;for(let i=0;i<8;i++)n=(n>>>1)^((n&1)?0xedb88320:0)}return (n^-1)>>>0;
}
function chunk(k,b){const v=Buffer.alloc(b.length+12);v.writeUInt32BE(b.length);v.write(k,4);b.copy(v,8);v.writeUInt32BE(crc(v.subarray(4,8+b.length)),b.length+8);return v}
// RGB-only opaque backgrounds. The compositing canvas otherwise exports RGBA8.
function rgbPNG(b,w,h){
 const hdr=Buffer.alloc(13);hdr.writeUInt32BE(w);hdr.writeUInt32BE(h,4);hdr[8]=8;hdr[9]=2;
 const rows=Buffer.alloc((w*3+1)*h);
 for(let y=0;y<h;y++){let i=y*(w*3+1);rows[i++]=1;for(let x=0;x<w;x++){let j=(y*w+x)*4;for(let c=0;c<3;c++)rows[i++]=b[j+c]-(x?b[j+c-4]:0)}}
 return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',hdr),chunk('sRGB',Buffer.from([0])),chunk('IDAT',zlib.deflateSync(rows)),chunk('IEND',Buffer.alloc(0))])
}
async function run(){
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
 const page=await browser.newPage();
 await page.evaluate(()=>{window.images=new Map()});
 for(let {row,source} of list){
 const [w,h]=row.px;
 if(typeof source==='string')source={url:'data:image/svg+xml;base64,'+Buffer.from(source).toString('base64')};
 if(source.file){
   const file=source.file;
   if(!await page.evaluate(f=>images.has(f),file))await page.evaluate(async ([f,url])=>{let im=new Image;im.src=url;await im.decode();images.set(f,im)},[file,'data:image/png;base64,'+fs.readFileSync(file).toString('base64')]);
 }
 const out=await page.evaluate(async ([src,w,h,rgb])=>{
  let im=images.get(src.file);if(!im){im=new Image;im.src=src.url;await im.decode()}
  const can=document.createElement('canvas');can.width=w;can.height=h;let ctx=can.getContext('2d',{willReadFrequently:true});
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  let [x,y,sw,sh]=src.crop||[0,0,im.width,im.height];
  if(src.trim){let aux=document.createElement('canvas');aux.width=Math.ceil(sw);aux.height=Math.ceil(sh);let a=aux.getContext('2d');a.drawImage(im,x,y,sw,sh,0,0,sw,sh);let buf=a.getImageData(0,0,aux.width,aux.height).data;
    let l=sw,t=sh,r=0,b=0;for(let j=0;j<aux.height;j++)for(let i=0;i<aux.width;i++)if(buf[(j*aux.width+i)*4+3]>16){l=Math.min(i,l);r=Math.max(i,r);t=Math.min(j,t);b=Math.max(j,b)}
    x+=l;y+=t;sw=r-l+1;sh=b-t+1}
  const scale=(src.cover?Math.max:Math.min)(w/sw,h/sh)*(src.fit||1);
  let dw=scale*sw,dh=scale*sh;
  if(src.exact){dw=w;dh=h}
  if(src.mask){ctx.beginPath();ctx.roundRect(2,2,w-4,h-4,src.mask);ctx.clip()}
  ctx.drawImage(im,x,y,sw,sh,(w-dw)/2,(h-dh)/2,dw,dh);
  const px=ctx.getImageData(0,0,w,h).data;
  let solid=0,transparent=0,edge=0;
  for(let j=3;j<px.length;j+=4){if(!px[j])transparent++;else if(px[j]===255)solid++;
   if(px[j]&&((j>>2)%w===0||((j>>2)+1)%w===0||j<w*4||j>px.length-w*4))edge++}
  let data;
  if(rgb){let s='';for(let i=0;i<px.length;i+=32768)s+=String.fromCharCode(...px.subarray(i,i+32768));data=btoa(s)}
  else data=can.toDataURL().split(',')[1];
  return {data,solid,transparent,edge};
 },[source,w,h,row.mode==='RGB']);
 let bytes=Buffer.from(out.data,'base64');
 if(row.mode==='RGB')bytes=rgbPNG(bytes,w,h);
 if(out.transparent===w*h||(row.mode==='RGBA'&&!out.transparent)||(row.mode==='RGB'&&out.solid!==w*h))throw Error(row.id+' alpha '+[out.solid,out.transparent,out.edge]);
 row.edge=out.edge;row.sha256=crypto.createHash('sha256').update(bytes).digest('hex');
 save(path.join(dest,row.category,row.file),bytes);
 }
 save(path.join(kit,'Manifest','parts.json'),JSON.stringify(parts,null,2));
 const rows=list.map(o=>o.row);
 for(let cat of new Set(rows.map(r=>r.category)))save(path.join(kit,'Manifest',cat+'.json'),JSON.stringify(rows.filter(r=>r.category===cat),null,2));
 save(path.join(kit,'Manifest','sprites.json'),JSON.stringify({sprites:rows},null,2));
 console.log(rows.length+' sprites. Edge pixels: '+rows.filter(r=>r.edge).map(r=>r.id+'='+r.edge).join(', '));
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
