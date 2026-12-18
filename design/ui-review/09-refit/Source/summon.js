// Review renderer. All bitmaps come from exported Unity sprites, never the design board or the unsplit cabinet.
async function makeArt(rows,font){
 const ff=await new FontFace('InkBrush','url('+font+')').load();document.fonts.add(ff);
 const sprites={},meta={};
 await Promise.all(rows.map(async r=>{
  let im=new Image();im.src=r.url;await im.decode();meta[r.id]=r;
  let crop=[0,0,...r.px];
  if(['rate.ivory','rate.gold','cell','nav.plinth'].includes(r.id))crop=[2,2,im.width-4,im.height-4];
  if(r.id==='scene.duo')crop=[9,95,1152,602];
  sprites[r.id]=[im,...crop];
 }));
 const I='#101328',D='#211416',N='#252c4e',P='#fff2cf',G='#ffca47',W='#fff9e9',V='#981d38',green='#087323';
 let noText,g,c,Y,H,Z,S,hits;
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
  if(noText)return;g.save();g.translate(x,y);g.textAlign='center';g.textBaseline='middle';
  g.font=(font==='brush'?size+'px InkBrush':font==='num'?'italic 900 '+size+'px Cambria, serif':'900 '+size+'px "Microsoft YaHei"');
  let length=g.measureText(s).width;if(length>max)g.scale(max/length,1);
  if(edge){g.lineWidth=sw;g.strokeStyle=edge;g.strokeText(s,0,0)}
  g.fillStyle=fill;g.fillText(s,0,0);g.restore()
 }
 function shadow(fn,dy=8,col='rgba(28,11,24,.58)',blur=4){g.save();g.shadowColor=col;g.shadowBlur=blur;g.shadowOffsetY=dy;fn();g.restore()}
 function shape(d,fill,st,w){draw(new Path2D(d),fill,st,w)}

 function wallet(){
 const cy=Y+89;
 put('hud.wallet',70,cy-52,880,112);
 for(let i=0;i<3;i++){
 const x=175+i*252;icon(['money.coin','money.ruby','money.ticket'][i],x+32,cy,87);
 ink(['12800','680','30'][i],x+128,cy,44,W,I,3,'num',111);
 icon('hud.plus',x+219,cy,72);
 hot('wallet'+i,x,Y+16,252,144)
 }
 icon('hud.avatar',91,cy,176);icon('hud.settings',1002,cy,132);
 g.save();g.clip(circ(91,cy-3,67));icon('face.00',91,cy,150);g.restore();icon('glyph.gear',1002,cy-3,87);
 hot('face',4,Y+16,165,144);hot('settings',932,Y+16,144,144)
 }
 function hardware(map,st){
 const {x:X,y:F,unit:u}=map;
 function piece(id){
  const [x,y,w,h]=meta[id].rect;
  put(id,X(x),F(y),u*w,F(y+h)-F(y))
 }
 const mountX=X(1071),mountY=F(802);
 const startY=F(570),stopY=F(954),travel=stopY-startY;
 if(!st.clean){
 if(!st.hideLamp)shadow(()=>piece('lantern'),7,'#24091aae',3);
 for(let i=0;i<2;i++){
   const id=i?'daily':'pool';
   if(st[id+'Hide'])continue;
   const pin=X(i?1046:206),py=F(201),hx=X(i?1077:177),hy=F(316);
   const press=st[id]||0;
   g.save();
   g.translate(pin,py);g.rotate((i?-1:1)*press*.075);g.translate(-pin,-py);
   g.save();g.translate(hx,hy+press*6);g.scale(1-.083*press,1-.083*press);g.translate(-hx,-hy);
   shadow(()=>piece(id+'.plate'),8-press*6,'#1d0817b0',3);
   if(!st.hideIcons)piece(id+'.icon');
   if(press){g.globalAlpha=.85*press;piece(id+'.shine')}
   g.restore();
   g.translate(0,py);g.scale(1,1+6*press/(hy-py));g.translate(0,-py);piece(id+'.cord');
   g.restore();
 }
 if(!st.hideLever){
  shadow(()=>piece('lever.socket'),7,'#25082499',4);
  if(!st.socketOnly){
   piece('lever.axle');
   const p=st.pull||0,knobY=startY+travel*p;
   const dir=mountY-knobY, projection=dir/(mountY-startY);
   const scale=1+.088*Math.sin(Math.PI*p),ballX=X(1087+10*p);
   if(Math.abs(dir)>58*u){
    g.save();g.translate(mountX,mountY);
    g.transform(u,0,(mountX+16*u-ballX)/232,dir/232,0,0);
    put('lever.arm',1036-1071,627-802,92,164);
    g.restore()
   }
   piece('lever.guard');
   shadow(()=>put('lever.ball',ballX-94*u*scale,knobY-91*u*scale,190*u*scale,182*u*scale),6,'#200916a8',3)
  }
  piece('lever.stop')
 }
 }
 return {travel,ballCenter:[X(1087),startY],axle:[mountX,mountY],end:[X(1097),stopY]}
 }
 function cabinetOnly(st={}){
  c=document.createElement('canvas');c.width=c.height=1254;g=c.getContext('2d');
  put('cabinet.clean',0,0,1254,1254);hardware({x:x=>x,y:y=>y,unit:1},st);return c
 }
 function phone(width,hp,sysTop,sysBot,st={}){
 begin(width,hp,sysTop,sysBot);noText=!!st.noText;
 put('bg.summon',0,(H-2520)/2,1080,2520);
 const deck=Z-(st.resultSheet?236:S?256:290),top=deck-(S?1095:1192),t=top+(S?221:252),end=st.resultSheet?Y+(Z-Y)*.782:t+(S?555:598),base=deck-14;
 const heroW=Math.min(1210,(top-Y-94)/.495);
 if(!st.resultSheet)put('scene.duo',540-heroW/2,top+85-heroW*.522,heroW);
 function star(x,y,s){g.save();g.translate(x,y);g.scale(s,s);shape('M-27 0Q-3 -5 0 -42Q6 -3 27 0Q4 5 0 42Q-6 4 -27 0Z','#ffea33','#c6790a',3);g.restore()}
 if(!st.resultSheet){star(692,top-heroW*.304,.75);star(746,top-heroW*.351,.42);}
 const im=sprites['cabinet.clean'][0],scale=im.width/780;
 // Keep the roof silhouette, resize only the open well and lower shelf.
 function band(from,to,y,z){g.drawImage(im,34*scale,from*scale,712*scale,(to-from)*scale,3,y,1074,z-y+.4)}
 shadow(()=>round(57,base-36,966,31,10,'#462529'),10,'#2d1728a8',13);
 band(9,204,top,t);const center=t+(end-t)*.464;
 band(204,302,t,center-78);band(302,405,center-78,center+78);band(405,524,center+78,end);band(524,765,end,base);
 const xs=[9,204,302,405,524,765],ys=[top,t,center-78,center+78,end,base];
 const unit=1074/(712*scale),X=x=>3+(x-34*scale)*unit;
 function F(y){
   y/=scale;
   let k=1;while(y>xs[k]&&k<5)k++;
   return ys[k-1]+(ys[k]-ys[k-1])*(y-xs[k-1])/(xs[k]-xs[k-1])
 }
 const geometry=hardware({x:X,y:F,unit},st);
 if(!st.empty){
 const cells=['fox','blade','ninja','ninja','star','fox','blade','ninja','blade'];
 const x0=212,w=216,h=(end-t-2)/3;
 round(x0,t,648,end-t,25,'#9f591e');
 cells.forEach((name,i)=>{
 let x=x0+i%3*w,y=t+Math.floor(i/3)*h;
 put('cell',x-2,y-2,w+4,h+5);
 const size=Math.min(219,h*1.1);
 shadow(()=>icon('symbol.'+name,x+w/2,y+h/2,size),3,'#91420c80',1);
 });
 const keyY=st.resultSheet?Y+(Z-Y)*.802:end+(base-end)*.155,kh=st.resultSheet?82:(base-end)*.318;
 for(let i=0;i<4;i++){
 const x=188+i*175,active=i===(st.rate??2);
 shadow(()=>put(active?'rate.gold':'rate.ivory',x,keyY,172,kh),4,'#240f24b8',3);
 ink('×'+[1,2,5,10][i],x+(active?56:86),keyY+kh*.45,active?55:62,D,D,1.7,'sans',131);
 if(active)icon('rate.check',x+131,keyY+kh*.45,48);
 hot('rate'+i,x-1,Math.round(keyY+kh/2)-72,174,144)
 }
 const ky=end+(base-end)*.729;
 if(st.resultSheet){icon('money.ticket',497,ky,69);ink('×5',589,ky,42,D,D,1,'sans')}else{icon('money.ticket',467,ky,135);ink('×'+[1,2,5,10][st.rate??2],607,ky,67,D,D,1.9,'sans');}
 }
 const leverY=Math.round(F(484));
 hot('pool',30,Math.round(F(283)),176,leverY-Math.round(F(283)));
 hot('daily',874,Math.round(F(283)),176,leverY-Math.round(F(283)));
 hot('lever',897,leverY,183,Math.round(F(1044))-leverY);
 if(st.resultSheet){round(0,0,1080,deck,0,"#0d163235");round(0,end,1080,deck-end,0,"#16193050")}
 const [wood,wx,wy,ww,wh]=sprites['nav.plinth'];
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
 wallet();return {canvas:c,hits,geometry,top,base,safe:[Y,Z]}
 }
return {phone,cabinetOnly,sprites,meta}
}
