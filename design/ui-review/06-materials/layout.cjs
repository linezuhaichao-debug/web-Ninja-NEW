// Offline art layout: no runtime game dependencies.
const fs=require('fs'),path=require('path'),url=require('url');
process.chdir(__dirname);
const {chromium}=require(require.resolve('playwright-core',{paths:[path.resolve('../../../.test')]}));
const dir='../../ui-kit/Unity/Assets/MoonriseUI/';
const files={},file=p=>url.pathToFileURL(path.resolve(p)).href;
for(let n of fs.readdirSync('layers'))if(n.endsWith('.png'))files[n.slice(0,-4)]=file('layers/'+n);
for(const key of ['bg.summon','bg.profile','scene.duo','nav.fox','nav.bag','nav.summon','nav.battle','symbol.ninja','symbol.star','symbol.fox','symbol.blade','face.00','money.ticket','money.ruby','money.coin','item.22','glyph.gear']){
 files[key]=file(dir+(/^(bg|scene)\./.test(key)?'Scenes/':'Icons/')+key+'.png')
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--allow-file-access-from-files']});
 try{
 let p=await browser.newPage({reducedMotion:'reduce'});await p.goto(files['symbol.fox']);
 p.on('console',m=>console.log(m.text()));
 const result=await p.evaluate(async({files,font})=>{
 const ff=await new FontFace('InkBrush','url('+font+')').load();document.fonts.add(ff);
 const sprites={},coords={},pics={},screens={},audit=[];
 await Promise.all(Object.entries(files).map(async([id,url])=>{
  let im=new Image;im.src=url;await im.decode();let w=im.width,h=im.height;
  const split=['keys','tabs'].includes(id);
  if(id.includes('.')&&id!=='scene.duo'){sprites[id]=[im,0,0,w,h];return}
  let can=document.createElement('canvas');can.width=w;can.height=h;let a=can.getContext('2d');a.drawImage(im,0,0);
  const px=a.getImageData(0,0,w,h).data;
  let cut=h;
  if(split){let best=Infinity;
   for(let j=Math.floor(h*.36);j<h*.64;j++){
    let sum=0;for(let i=0;i<w;i++)if(px[(j*w+i)*4+3]>36)sum++;
    let score=sum+Math.abs(j-h*.5)/h;if(score<best){best=score;cut=j}
   }
  }
  for(let k=0;k<=(split?1:0);k++){
   let l=w,t=h,b=0,r=0;for(let j=k?cut:0;j<(k?h:cut);j++)for(let i=0;i<w;i++)if(px[(j*w+i)*4+3]>45){l=Math.min(i,l);r=Math.max(i,r);t=Math.min(j,t);b=Math.max(j,b)}
   let name=split?id+k:id;coords[name]=[l,t,r-l+1,b-t+1];sprites[name]=[im,...coords[name]]
  }
 }));
 const I='#101328',D='#211416',N='#252c4e',P='#fff2cf',G='#ffca47',W='#fff9e9',V='#981d38',green='#087323';
 let g,c,Y,H,Z,S,hits;
 function begin(w,h,top,bot){
  c=document.createElement('canvas');H=c.height=Math.round(h*1080/w);c.width=1080;g=c.getContext('2d');g.imageSmoothingQuality='high';g.lineJoin='round';g.lineCap='round';Y=Math.round(top*1080/w);Z=H-Math.round(bot*1080/w);S=Z-Y<2100;hits=[]
 }
 function hot(id,x,y,w,h){if(x<0||y<Y||x+w>1080||y+h>Z||w<144||h<144)throw Error(id+' bounds '+[x,y,w,h,Y,Z]);
 for(let [prev,l,t,a,b] of hits)if(x<l+a&&x+w>l&&y<t+b&&y+h>t)throw Error(id+' and '+prev);hits.push([id,x,y,w,h])}
 function put(id,x,y,w,h){const sp=sprites[id];if(!sp)throw Error(id);g.drawImage(...sp,x,y,w,h??(w*sp[4]/sp[3]))}
 const icon=(id,x,y,w)=>put(id,x-w/2,y-w/2,w,w);
 function draw(p,fill,stroke,sw=3){if(fill){g.fillStyle=fill;g.fill(p)}if(stroke){g.strokeStyle=stroke;g.lineWidth=sw;g.stroke(p)}}
 function round(x,y,w,h,r,col,b,s){let p=new Path2D();p.roundRect(x,y,w,h,r);draw(p,col,b,s);return p}
 function circ(x,y,r,col,st,b){return round(x-r,y-r,r*2,r*2,r,col,st,b)}
 function ink(s,x,y,size,fill=W,edge=I,sw=6,font='brush',max=1024){
  g.save();g.translate(x,y);g.textAlign='center';g.textBaseline='middle';
  g.font=(font==='brush'?size+'px InkBrush':font==='num'?'italic 900 '+size+'px Cambria, serif':'900 '+size+'px "Microsoft YaHei"');
  let length=g.measureText(s).width;if(length>max)g.scale(max/length,1);
  if(edge){g.lineWidth=sw;g.strokeStyle=edge;g.strokeText(s,0,0)}
  g.fillStyle=fill;g.fillText(s,0,0);g.restore()
 }
 function shadow(fn,dy=8,col='rgba(28,11,24,.58)',blur=4){g.save();g.shadowColor=col;g.shadowBlur=blur;g.shadowOffsetY=dy;fn();g.restore()}
 function shape(d,fill,st,w){draw(new Path2D(d),fill,st,w)}
 function plaque(x,y,w,h){
 shadow(()=>round(x,y,w,h,h/2,G,I,6),5);
 round(x+4,y+3,w-8,h-9,h/2-5,'#ffec90');
 round(x+8,y+7,w-16,h-16,h/2-8,I);
 round(x+11,y+11,w-22,h-25,h/2-12,'#20304a');
 shape('M'+(x+35)+' '+(y+15)+'h'+(w-70)+'l-16 5h-'+(w-68)+'Z','#40506a')
 }
 function wallet(){
 let cy=Y+89;
 plaque(80,cy-43,860,86);
 for(let i=0;i<3;i++){
 const x=175+i*252;icon(['money.coin','money.ruby','money.ticket'][i],x+32,cy,87);
 ink(['12800','680','30'][i],x+128,cy,44,W,I,3,'num',111);
 let a=x+219;circ(a,cy,31,'#c46c16',I,4);circ(a,cy-3,28,G,W,3);round(a-18,cy-6,36,10,3,N);round(a-5,cy-19,10,36,3,N);
 hot('wallet'+i,x,Y+16,252,144)
 }
 for(let [x,r] of [[91,82],[1002,60]]){circ(x,cy,r,'#a95e1a',I,7);circ(x,cy-3,r-4,G,P,3);circ(x,cy-3,r-10,I)}
 g.save();g.clip(circ(91,cy-3,67));icon('face.00',91,cy,150);g.restore();icon('glyph.gear',1002,cy-3,87);
 hot('face',4,Y+16,165,144);hot('settings',932,Y+16,144,144)
 }
 function brush(x,y,w,h,col,edge){
 g.save();g.translate(x,y);g.scale(w/320,h/120);
 shape('M4 86L37 57L11 65L50 29L91 12L73 23L263 7L235 19L320 8L285 34L314 26L264 71L303 60L260 87L171 101L201 96L51 115L65 106L5 119L28 94Z',col,edge,3);
 shape('M199 100L292 81L267 91ZM45 21L85 5L60 18ZM214 10L250 3L227 10Z',col);g.restore()
 }
 function controls(){
 let y=Y+27;plaque(20,y,241,94);plaque(839,y,221,94);
 g.save();g.translate(39,y+44);
 shape('M1 0L34 -29V-12H74V12H34V29Z',P,I,4);g.restore();
 ink('返回',177,y+45,58,W,I,6);
 circ(891,y+40,22,null,P,7);round(879,y+37,24,6,2,P);round(888,y+28,6,24,2,P);
 shape('M908 '+(y+57)+'l15 16',null,P,8);
 ink('放大',985,y+45,55,W,I,6);
 hot('back',20,Y,241,144);hot('zoom',839,Y,221,144);
 brush(365,Y+26,357,123,V);brush(347,Y,383,132,I);ink('赤影',535,Y+66,92,W,I,7)
 }
 function summon(){
 put('bg.summon',0,(H-2520)/2,1080,2520);
 const deck=Z-(S?256:290),top=deck-(S?1095:1192),t=top+(S?221:252),end=t+(S?555:598),base=deck-14;
 const heroW=Math.min(1210,(top-Y-94)/.495);
 put('scene.duo',540-heroW/2,top+85-heroW*.522,heroW);
 function star(x,y,s){g.save();g.translate(x,y);g.scale(s,s);shape('M-27 0Q-3 -5 0 -42Q6 -3 27 0Q4 5 0 42Q-6 4 -27 0Z','#ffea33','#c6790a',3);g.restore()}
 star(692,top-heroW*.304,.75);star(746,top-heroW*.351,.42);
 const im=sprites.cab[0],scale=im.width/780;
 // Keep the roof silhouette, resize only the open well and lower shelf.
 function band(from,to,y,z){g.drawImage(im,34*scale,from*scale,712*scale,(to-from)*scale,3,y,1074,z-y+.4)}
 shadow(()=>round(57,base-36,966,31,10,'#462529'),10,'#2d1728a8',13);
 band(9,204,top,t);const center=t+(end-t)*.464;
 band(204,302,t,center-78);band(302,405,center-78,center+78);band(405,524,center+78,end);band(524,765,end,base);
 const cells=['fox','blade','ninja','ninja','star','fox','blade','ninja','blade'];
 const x0=212,w=216,h=(end-t-2)/3;
 round(x0,t,648,end-t,25,'#9f591e');
 cells.forEach((name,i)=>{
 let x=x0+i%3*w,y=t+Math.floor(i/3)*h;
 put('tile',x-2,y-2,w+4,h+5);
 const size=Math.min(219,h*1.1);
 shadow(()=>icon('symbol.'+name,x+w/2,y+h/2,size),3,'#91420c80',1);
 });
 const keyY=end+(base-end)*.155,kh=(base-end)*.318;
 for(let i=0;i<4;i++){
 const x=188+i*175,active=i===2;
 shadow(()=>put('keys'+Number(active),x,keyY,172,kh),4,'#240f24b8',3);
 ink('×'+[1,2,5,10][i],x+(active?56:86),keyY+kh*.45,active?55:62,D,D,1.7,'sans',131);
 if(active){g.save();g.translate(x+131,keyY+kh*.45);shape('M-14 0L-4 11L17 -14',null,D,11);g.restore()}
 hot('rate'+i,x-1,Math.round(keyY+kh/2)-72,174,144)
 }
 const ky=end+(base-end)*.729;
 icon('money.ticket',467,ky,135);ink('×5',607,ky,67,D,D,1.9,'sans');
 hot('lever',897,Math.round(t+.27*(end-t)),174,Math.round(.78*(end-t)));
 const [wood,wx,wy,ww,wh]=sprites.nav;
 const edge=deck-29;
 g.drawImage(wood,wx,wy,ww,wh*.39,-25,edge,1130,100);
 g.drawImage(wood,wx,wy+wh*.39,ww,wh*.61,-25,edge+99,1130,H-edge-81);
 
 for(let i=0;i<5;i++){
 const x=110+i*215,y=Z-(S?162:157),active=i===2,name=['忍者','通灵兽','转盘','背包','战斗'][i],sw=i===1?192:162;
 shadow(()=>round(x-sw/2,Z-(S?99:86),sw,78,34,active?'#43231a':'#041f29d9',active?'#fff28a':null,4),0,active?'#ffdf1d':'#032535',active?27:3);
 const sym=['symbol.ninja','nav.fox','nav.summon','nav.bag','nav.battle'][i];
 let drawIcon=()=>icon(sym,x,y+(active?-8:0),active?189:168);
 if(active)shadow(drawIcon,0,'#fff931',36);
 shadow(drawIcon,active?0:6,active?'#ffea34':'#00000090',active?15:3);
 ink(name,x,Z-(S?60:47),active?62:55,active?'#fff586':W,I,7,'brush',sw-8);
 hot('nav'+i,i*216,deck,216,Z-deck);
 }
 wallet()
 }
 function grow(){
 put('bg.profile',0,(H-2520)/2,1080,2520);
 const tabsY=Z-181,py=tabsY-(S?817:875),bottom=tabsY+5;
 let hw=Math.min(1284,(py-Y+45)*1.017);
 put('hero',542-hw/2,py+124-hw*.99,hw);
 controls();
 let nm=py-97;
 brush(0,nm-75,391,192,I,W);brush(309,nm-64,284,99,'#b12525',W);
 ink('赤影',169,nm+7,120,W,I,7);
 ink('强攻',446,nm-15,54,W,V,3);
 g.save();g.translate(327,nm+45);g.rotate(-.045);round(0,-18,192,68,15,P,I,4);ink('Lv.8',94,16,56,D,D,1,'num');g.restore();
 shadow(()=>round(530,nm+21,211,68,18,'#172437dd'),3);
 for(let j=0;j<3;j++)icon('symbol.star',565+j*69,nm+53,76);
 shadow(()=>put('page',1,py,1078,bottom-py),6);
 const rowH=S?76:83,first=py+(S?165:179);
 [['等级',8,9],['攻击',82,88],['生命',316,340]].forEach(([name,v,n],i)=>{
 let y=first+i*rowH;
 round(107,y-rowH*.445,866,rowH*.89,18,'#bd783b33');
 ink(name,229,y,51,'#23150f',null,0,'sans');
 ink(''+v,426,y,60,D,D,1,'num');
 ink(''+n,801,y,61,green,'#fff9ce',4,'num');
 g.save();g.translate(592,y);shape('M-36 -10H3V-28L34 0L3 28V10H-36Z','#ab5c17',W,3);g.translate(317,0);shape('M-12 24V-1H-25L0 -28L25 -1H12V24Z',green,W,3);g.restore()
 });
 let lineY=first+rowH*3;
 round(100,lineY-2,880,4,2,'#a7734d9f');
 g.save();g.translate(540,lineY);shape('M-159 0L-130 -29H130L159 0L130 29H-130Z','#af653c','#81442e',4);shape('M-153 0L-128 -25H128L153 0L128 25H-128Z',null,W,3);g.restore();
 ink('升级消耗',540,lineY+1,47,W,'#77381b',2);
 let cy=lineY+(S?113:125);
 for(let i=0;i<2;i++){
 let x=i?636:199;
 round(x-74,cy-74,148,148,24,N,I,5);round(x-70,cy-70,140,140,21,'#637da2',W,5);
 shadow(()=>icon(i?'money.coin':'item.22',x,cy,151),5);
 let tx=x+95;
 g.save();g.textBaseline='middle';g.textAlign='left';g.font='900 43px "Microsoft YaHei"';g.fillStyle=D;g.fillText(i?'铜钱':'修行卷轴',tx,cy-29);
 g.font='italic 900 48px Cambria';let val=i?'12800':'12';g.fillStyle=green;g.fillText(val,tx,cy+31);
 g.fillStyle=D;g.fillText(i?'/800':'/3',tx+g.measureText(val).width+4,cy+31);g.restore()
 }
 let by=bottom-(S?202:217);
 shadow(()=>put('cta',168,by,744,180),5,'#78391175',5);
 ink('确认升级',540,by+83,92,'#321509','#321509',3);
 hot('confirm',168,by,744,180);
 const [wood,nx,ny,nw,nh]=sprites.nav;
 g.drawImage(wood,nx+nw*.21,ny+nh*.375,nw*.58,nh*.39,0,tabsY,1080,H-tabsY);
 round(0,tabsY,1080,10,0,'#071927');
 round(0,tabsY+10,1080,4,0,'#469b98');
 for(let i=0;i<4;i++){
 let x=36+252*i,active=i===1;
 let drawTab=()=>put('tabs'+Number(active),x+4,tabsY+(active?0:6),244,active?181:156);
 if(active)shadow(drawTab,0,G,18);shadow(drawTab,5);
 ink(['详情','升级','进阶','装配'][i],x+126,tabsY+78,73,active?D:W,active?D:I,active?2:8);
 hot('tab'+i,x+6,tabsY,240,156)
 }
 }
 const save=(name,can)=>{pics[name]=can.toDataURL().split(',')[1]};
 for(let [w,h,top,bot] of [[360,640,0,0],[390,844,47,34],[540,1080,0,0]]){
  let pair=document.createElement('canvas');pair.width=w*2+12;pair.height=h;let m=pair.getContext('2d');m.imageSmoothingQuality='high';m.fillStyle=I;m.fillRect(0,0,pair.width,h);
  for(let [i,fn] of [summon,grow].entries()){
   begin(w,h,top,bot);fn();
   audit.push({screen:fn.name,w,h,Y,Z,hits});
   let small=document.createElement('canvas');small.width=w;small.height=h;let sc=small.getContext('2d');sc.imageSmoothingQuality='high';sc.drawImage(c,0,0,w,h);m.drawImage(small,i*(w+12),0);
   if(w!==540)save(fn.name+'-'+w,small);
   if(w===390)save(fn.name+'-HD',c)
  }
  save('review-'+w,pair)
 }
 return {coords,pics,audit}
 },{files,font:file('../../../assets/brush.woff2')});
 const {coords,pics,audit}=result;
 for(const [name,data] of Object.entries(pics))fs.writeFileSync(name+'.png',Buffer.from(data,'base64'));
 fs.writeFileSync('checks.json',JSON.stringify({coords,audit},null,2));
 console.log(coords,audit.map(({w,h,screen,hits})=>[w,h,screen,hits.length]))
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
