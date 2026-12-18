function studio(art){
 const {sprites,meta}=art;
 const I='#101328',D='#211416',N='#252c4e',P='#fff2cf',G='#ffca47',W='#fff9e9',V='#981d38',green='#087323';
 let g,c,Y,H,Z,S,hits;
 function begin(w,h,top,bot){
  c=document.createElement('canvas');H=c.height=Math.round(h*1080/w);c.width=1080;g=c.getContext('2d');g.imageSmoothingQuality='high';g.lineJoin='round';g.lineCap='round';Y=Math.round(top*1080/w);Z=H-Math.round(bot*1080/w);S=Z-Y<2100;hits=[]
 }
 function hot(id,x,y,w,h){if(x<-.01||y<Y-.01||x+w>1080.01||y+h>Z+.01||w<144||h<144)throw Error(id+' bounds '+[x,y,w,h,Y,Z]);
 for(let [prev,l,t,a,b] of hits)if(x<l+a&&x+w>l&&y<t+b&&y+h>t)throw Error(id+' and '+prev);hits.push([id,x,y,w,h])}
 function put(id,x,y,w,h){const sp=sprites[id];if(!sp)throw Error(id);g.drawImage(...sp,x,y,w,h??(w*sp[4]/sp[3]))}
 const icon=(id,x,y,w)=>fit(id,x,y,w,w);
 function draw(p,fill,stroke,sw=3){if(fill){g.fillStyle=fill;g.fill(p)}if(stroke){g.strokeStyle=stroke;g.lineWidth=sw;g.stroke(p)}}
 function round(x,y,w,h,r,col,b,s){let p=new Path2D();p.roundRect(x,y,w,h,r);draw(p,col,b,s);return p}
 function circ(x,y,r,col,st,b){return round(x-r,y-r,r*2,r*2,r,col,st,b)}
 function ink(s,x,y,size,fill=W,edge=I,sw=6,font='kai',max=1024){
  drawGameText(g,s,x,y,size,fill,edge,sw,font,max,trace?letters:null,st.noText)
 }
 function shadow(fn,dy=8,col='rgba(28,11,24,.58)',blur=4){g.save();g.shadowColor=col;g.shadowBlur=blur;g.shadowOffsetY=dy;fn();g.restore()}
 function shape(d,fill,st,w){draw(new Path2D(d),fill,st,w)}

 function wallet(){drawWalletRow({g,Y,put,icon,ink,hot,circ,coins:st.coins})}
 function nav(idx){const deck=Z-(S?256:290);
 const [wood,wx,wy,ww,wh]=sprites['nav.plinth'];
 const edge=deck-29;
 const cap=1130/ww,head=Math.round(wh*.39*cap),tail=Math.round(wh*.26*cap);
 g.drawImage(wood,wx,wy,ww,wh*.39,-25,edge,1130,head);
 g.drawImage(wood,wx,wy+wh*.39,ww,wh*.35,-25,edge+head,1130,H-edge+12-head-tail);
 g.drawImage(wood,wx,wy+wh*.74,ww,wh*.26,-25,H+12-tail,1130,tail);
 
 for(let i=0;i<5;i++){
 const x=110+i*215,y=Z-(S?162:157),active=i===idx,name=['忍者','通灵兽','转盘','背包','战斗'][i],sw=i===1?192:162;
 shadow(()=>round(x-sw/2,Z-(S?99:86),sw,78,34,active?'#43231a':'#041f29d9',active?'#fff28a':null,4),0,active?'#ffdf1d':'#032535',active?27:3);
 const sym=['symbol.ninja','nav.fox','nav.summon','nav.bag','nav.battle'][i];
 let drawIcon=()=>icon(sym,x,y+(active?-8:0),active?189:168);
 if(active)shadow(drawIcon,0,'#fff931',36);
 shadow(drawIcon,active?0:6,active?'#ffea34':'#00000090',active?15:3);
 ink(name,x,Z-(S?60:47),active?62:55,active?'#fff586':W,I,7,'kai',sw-8);
 hot('nav'+i,i*216,deck,216,Z-deck);
 }
 }

 const pad=n=>String(n).padStart(2,'0'),face=n=>'face.'+pad(n),skill=n=>n===0?'detail.flamecut':n===8?'detail.spiritfire':'skill.'+pad(n),item=n=>'item.'+n;
 let st,id,used,letters,log,trace,phase,costs,spinView;
 const names=['赤影','雪樱','岩藏','夜蝶','雷牙','空山','赤鬼','炎虎','白焰','霜狼','青岚','金羽'];
 const paper=(s,x,y,px=48,w=940,col=D)=>ink(s,x,y,px,col,null,0,'sans',w);
 const black=(s,x,y,px=66,w=940,col=D)=>ink(s,x,y,px,col,col,1.6,'kai',w);
 const num=(s,x,y,px=64,w=300,col=V)=>ink(''+s,x,y,px,col,col,1,'num',w);
 function fade(fn){g.save();g.filter='grayscale(1) brightness(.75)';fn();g.restore()}
 function clip(p,fn){g.save();g.clip(p);fn();g.restore()}
 function textWidth(t,w){return Math.min(61,Math.floor(w*.84/t.length))}
 function fit(id,x,y,w,h){let sp=sprites[id],r=Math.min(w/sp[3],h/sp[4]);put(id,x-r*sp[3]/2,y-r*sp[4]/2,r*sp[3],r*sp[4])}
 function fill(id,x,y,w,h,ax=.5,ay=.5){const sp=sprites[id],r=Math.max(w/sp[3],h/sp[4]),a=w/r,b=h/r;g.drawImage(sp[0],sp[1]+(sp[3]-a)*ax,sp[2]+(sp[4]-b)*ay,a,b,x,y,w,h)}
 function nine(key,x,y,w,h){
  let [im,,,a,b]=sprites[key],[l,d,r,t]=meta[key].unityBorder;
  let u=[0,l,a-r,a],v=[0,t,b-d,b],xx=[x,x+l,x+w-r,x+w],yy=[y,y+t,y+h-d,y+h];
  for(let i=0;i<3;i++)for(let j=0;j<3;j++)
   g.drawImage(im,u[i],v[j],u[i+1]-u[i],v[j+1]-v[j],xx[i],yy[j],xx[i+1]-xx[i]+.36,yy[j+1]-yy[j]+.36)
 }
 function action(key,x,y,w,h,fn,hitw=w,hith=h){
  if(key)hot(key,x-hitw/2,y-hith/2,hitw,hith);
  g.save();if(key&&key===st.down){g.translate(x,y+6);g.scale(.94,.94);g.translate(-x,-y);g.filter='brightness(1.17)'}fn();g.restore()
 }
 // Single-sprite keys. Do not map a 700px rim directly to a 216U button.
 function legend(s,x,y,px,w,light=true){
   ink(s,x,y,px,light?W:D,light?I:null,5,'kai',w)
 }
 function plateKey(k,s,x,y,skin,w,px,light=false,disabled=false){
   let sp=sprites[skin],h=w*sp[4]/sp[3],max=w*(w<280?.76:.83);
   let face=()=>shadow(()=>put(skin,x-w/2,y-h/2,w),4,'#2113286e',2);
   let render=()=>{
     if(disabled)fade(face);else face();
     legend(s,x,y-h*.042,px,max,light||disabled)
   };
   if(disabled)render();else action(k,x,y,w,h,render,w,Math.max(144,h))
 }
 function key(k,s,x,y,col='sun',size=1){
   let disabled=col==='off';if(disabled)col='sky';
   plateKey(k,s,x,y,['mini.','mid.','art.'][size]+col,[216,312,432][size],[s.length===2?61:48,60,73][size],col==='jade'||col==='red',disabled)
 }
 function main(k,s,y,dis=false,small=false,px=small?64:90){
   let w=small?504:744,h=w*sprites['art.cta'][4]/sprites['art.cta'][3];
   const fn=()=>{shadow(()=>put('art.cta',540-w/2,y-h/2,w),6,'#502114a0',4);black(s,540,y-5,px,w*.76)};
   if(dis)fade(fn);else action(k,540,y,w,h,fn,w,Math.max(144,h))
 }
 function panel(x,y,w,h){
   nine('trim.paper',x,y,w,h)
 }
 function center(k,x,y,w){const a=sprites[k];put(k,x-w/2,y-w*a[4]/a[3]/2,w)}
 function badge(s,x,y,w=380,h=90,dark=true){
  if(dark){
   const skin=w>=466?'art.group':'trim.edge';
   fit(skin,x,y,w,h);
   const actual=Math.min(w,h*sprites[skin][3]/sprites[skin][4]);
   legend(s,x,y,Math.min(57,h*.62),actual*(skin==='art.group'?.71:.76))
  }else{
   const a=Math.min(w,h*sprites['trim.chip'][3]/sprites['trim.chip'][4]);center('trim.chip',x,y,a);
   black(s,x,y,Math.min(h*.63,a*.15),a*.73)
  }
 }
 // Preserve corners, hooks and roof tiles. Change length only on the bare rail.
 function rail(k,x,y,w,h,axis='vertical',head=.32,tail=.20){
  const [im,sx,sy,a,b]=sprites[k],v=axis==='vertical',span=v?b:a,unit=v?w/a:h/b;
  const start=Math.round(span*head),stop=Math.round(span*tail);
  let src=[0,start,span-stop,span],dst=[0,start*unit,(v?h:w)-stop*unit,v?h:w].map(Math.round);
  if(dst[1]>=dst[2])throw Error('Inverted rail '+k);
  for(let j=0;j<3;j++){
    let q=src[j],d=dst[j],l=src[j+1]-q,m=dst[j+1]-d;
    if(v)g.drawImage(im,sx,sy+q,a,l,x,y+d,w,m);else g.drawImage(im,sx+q,sy,l,b,x+d,y,m,h)
  }
 }
 function stamp(s,x,y,w,col='trim.slate'){
   center(col,x,y,w);legend(s,x,y,47,w*.735)
 }
 function rowTitle(s,x,y){
   line(x-124,y,768);stamp(s,x,y,354)
 }
 // utility.S and utility.M are shared by all portrait headers. The mount.* IDs
 // are the original Unity sprites, including their 10f GUIDs.
 function utilityHeader({labelled=false,fullscreen=false,title=''}={}){
   const y=Y+(labelled?75:90);
   if(title){
    center('trim.collection',540,y,550);
    ink(title,540,y-3,76,P,I,7,'kai',405)
   }
   const left=labelled?148:124,right=labelled?948:982;
   action('back',left,y,labelled?264:181,labelled?144:156,()=>{
    center(labelled?'detail.back':'mount.back',left,y,labelled?264:181);
    center('mount.arrow',left-(labelled?56:0),y-3,labelled?77:96);
    if(labelled)legend('返回',left+41,y-3,55,120)
   });
   action('expand',right,y,labelled?216:158,labelled?144:156,()=>{
    center(labelled?'trim.toolbar':'mount.zoom',right,y,labelled?216:128);
    if(fullscreen)icon('glyph.expand',right,y-2,72);
    else center('mount.lens',right-(labelled?63:0),y-2,labelled?62:80);
    if(labelled)legend('放大',right+34,y-4,53,122)
   })
 }
 function gearImg(n){return ({12:'v10.shuriken',14:'v10.fanleaf',18:'v10.bloomcloak'})[n]||item(n)}
 function inkTag(s,x,y,w,h,red=false,px=64){
  const a=red?'art.redpaint':'v10.blot';
  center(a,x,y,w);legend(s,x,y,px,w*.72)
 }
 function portrait(n,x,y,a){
  icon('hud.avatar',x,y,a);clip(circ(x,y-a*.017,a*.406),()=>fill(typeof n==='number'?face(n):n,x-a*.42,y-a*.44,a*.84,a*.84))
 }
 function stars(x,y,n,w=210,count=5){let d=w/count;for(let j=0;j<count;j++){let fn=()=>icon('symbol.star',x-w/2+(j+.5)*d,y,d*1.09);if(j<n)fn();else fade(fn)}}
 function slot(img,x,y,a,lit=false){
  if(lit)shadow(()=>round(x-a*.47,y-a*.47,a*.94,a*.94,a*.11,G),0,'#ffed23',30);
  clip(round(x-a*.45,y-a*.45,a*.90,a*.90,a*.11,N),()=>fill(typeof img==='number'?face(img):img,x-a*.46,y-a*.46,a*.92,a*.92));
  icon('art.slot',x,y,a)
 }
 function brush(s,x,y,w,h=114,red=false,px=66){
  put(red?'fx.warning':'fx.ink',x-w*.5,y-h*.5,w,h);ink(s,x,y,px,W,red?V:I,5,'kai',w*.78)
 }
 function title(s,count){
   const cy=Y+286;
   shadow(()=>center('v10.bagtitle',540,cy+14,652),6);
   if(!count){legend(s,557,cy-6,101,314);return}
   const px=s.length===2?107:88;
   const start=575-(px*s.length+143)/2;
   ink(s,start+px*s.length/2,cy-4,px,P,I,6,'kai',px*s.length+2);
   ink(count,start+px*s.length+79,cy,70,P,I,4,'count',122)
 }
 function base(bg){put('bg.'+bg,0,(H-2520)/2,1080,2520)}
 function dim(){round(0,0,1080,H,0,'#080e27a0')}
 function exit(x,y){closeStamp(x,y,106)}
 function popup(title,h=1440,mode=0,offset=0){
   const y=Math.round((Y+Z-h)/2)+offset;
   const pa=id.startsWith('09'),train=id==='06C'||id==='06R'||id==='17R',party=id==='07C',team=id==='07R',pet=id==='16L';
   const plate=pa?'pauseframe':train?'trainframe':party?'partyroll':team?'partyedit':pet?'petselect':'geardialog';
   let x=pa?4:party?22:pet?14:34;
   rail('v10.'+plate,x,y,1080-x*2,h,'vertical',party?.13:.248,pet?.166:.12);
   if(party){
    center('road.brush',540,y+178,560);ink(title,540,y+176,107,P,'#fff1c7',2.8,'kai',442);closeStamp(927,y+169,106)
   }else{
    const dy=pa?258:pet?292:team?111:train?119:190;
    if(pa)ink(title,540,y+dy,103,D,'#281811',3.8,'kai',562);
    else legend(title,540,y+dy,pet?97:plate==='geardialog'?107:93,pet?654:train?408:518);
    if(!pa)closeStamp(pet?903:937,y+dy-1,110)
   }return y
 }
 function spiritTabs(idx,y){
  // Paint the front lip last. The two interaction rectangles meet at centre, without overlap.
  for(const i of [1-idx,idx]){
   const on=i===idx,cx=i?736:344,key=i?'right':'left';
   action(key,i?752:328,y,424,154,()=>{
    shadow(()=>center(on?'detail.petOn':'detail.petOff',cx,y+(on?-2:1),on?448:444),on?7:3,'#3927106b',2);
    legend(i?'进阶':'详情',cx,y-(on?8:4),83,272,!on)
   })
  }
 }
 function dual(titles,idx,y,keys=['left','right']){
   let inventory=id==='02R'||id==='06L';
   titles.forEach((t,i)=>{let x=330+420*i,sel=i===idx;
     const key=sel?'trim.tabGold':inventory?'trim.tabSilver':'trim.tabPaper';
     action(keys[i],x,y,412,148,()=>{
       center(key,x,y,412);
       let offset=inventory?36:0;
       if(inventory)icon(i?'nav.bag':'symbol.blade',x-(i?142:103),y-5,76);
       legend(t,x+offset,y-4,59,inventory?254:324,false)
     })
   })
 }
 // One image for each stat throughout the UI. Logical size includes the source alpha margin.
 const statSprites={'等级':'trim.levelUp','攻击':'nav.battle','生命':'trim.heart'};
 function statIcon(stat,x,y,size=76){
  const k=statSprites[stat];if(!k)throw Error('Unknown attribute '+stat);
  icon(k,x,y,size)
 }
 function spellTile(k,x,y,w){
   const h=w*312/322;
   clip(round(x-w*.48,y-h*.48,w*.96,h*.96,w*.133),()=>fill(k,x-w/2,y-h/2,w,h));
   center('detail.skillFrame',x,y,w)
 }
 function arrowStep(x,y,w){center('detail.step',x,y,w)}
 function hud(k,s,x,y,w=158){
   action(k,x,y,Math.max(w,144),144,()=>{
    if(w>260){center('trim.collection',x,y,w);legend(s,x,y-2,55,w*.79);return}
    nine('road.pill',x-w/2,y-39,w,78);
    if(s==='@pause')center('road.pause',x,y-2,56);
    else if(s.includes('/')){
     icon('road.swords',x-47,y-2,48);
     ink(s,x+24,y-1,51,W,I,4,'count',90)
    }else if(s.includes('×'))ink(s,x,y-1,54,W,I,4,'count',97);
    else legend(s,x,y-2,51,120)
   })
 }
 function meter(type,x,y,w,h,f){
   nine('bar.'+type+'.track',x,y,w,h);
   if(f)nine('bar.'+type+'.'+({load:'progress',energy:'charge'}[type]||'hp'),x,y,w*f,h)
 }
 function tabbar(index){
  let y=Z-181;
  const [wood,nx,ny,nw,nh]=sprites['nav.plinth'];
  g.drawImage(wood,nx+nw*.21,ny+nh*.375,nw*.58,nh*.39,0,y,1080,H-y);
  round(0,y,1080,10,0,'#071927');round(0,y+10,1080,4,0,'#469b98');
  ['详情','升级','进阶','装配'].forEach((t,i)=>{
   let x=162+252*i,on=i===index;
   action('tab'+i,x,y+79,244,156,()=>{
    const a=()=>put(on?'tab.four.active':'tab.four.idle',x-122,y+7,244);
    if(on)shadow(a,0,'#ffdf35bf',14);else shadow(a,4);
    legend(t,x,y+79,70,191,!on)
   })
  })
 }

 function card(n,x,y,w,h,kind=0,locked=false,pick=false){
  const img=n<4?'v10.head'+n:n===5?'v10.ninjaside':n>=8?'v10.beast'+(n-8):face(n),cx=x+w*.5,cy=y+h*.84;
  const party=kind===2,pet=party&&n>=8,square=party&&!pet;
  let p=new Path2D();
  if(square)p.roundRect(x+12,y+12,w-24,h-24,33);
  else for(let [u,v] of [[.036,.226],[.5,.065],[.964,.226],[.964,.91],[.9,.96],[.1,.96],[.036,.91]])p.lineTo(x+w*u,y+h*v);
  p.closePath();
  if(!st.cleanDeck){
   if(pick)shadow(()=>draw(p,G,G,13),0,'#ffed27',32);
   clip(p,()=>{
     fill('bg.stage.01',x,y,w,h);if(locked)fade(()=>fill(img,x,y,w,h,.5,.39));else fill(img,x,y+(square?4:22),w,h*.91,.5,n<4?.33:n>=8?.31:.59);
     if(locked)round(x,y,w,h,0,'#080f2988')
   })
  }
  if(square)center(pick?'trim.rare':'trim.fine',cx,y+h*.5,w);
  else if(pet)center('v10.emaknot',cx,y+h*.5,w);
  else rail('art.card',x,y,w,h,'vertical',.27,.16);
  if(st.cleanDeck)return;
  if(locked)icon('trim.lock',cx,y+h*.55,111);
  if(party){
    badge(names[n],cx,cy+10,w*.9,88,false);
    if(pick)icon('trim.check',x+w-51,pet?cy-9:y+52,pet?96:106);
    if(!pet&&n<3){center('trim.tag',x+84,y+55,150);ink('出战',x+84,y+54,45,W,null,0,'kai',103)}
    return
  }
  round(x+17,cy-45,w-34,91,17,'#141424fa',G,3);
  ink(names[n],x+w*.205,cy,67,W,null,0,'kai',w*.302);
  if(!kind)ink('Lv.'+[8,8,8,6,5,1][n],x+w*.474,cy+2,44,P,null,0,'num',94);
  if(kind&&n!==7){stars(x+w*.589,cy,locked?0:[3,2,2,1][n-8],w*.35);legend([3,2,2,1][n-8]+'阶',x+w*.862,cy,42,73)}
  else stars(x+w*(kind?.69:.765),cy,locked?0:[3,4,5,4,3,1][n],w*(kind?.42:.342));
  if(n<3||n===8){g.save();g.translate(x+w-84,y+70);g.rotate(-.18);center('trim.tag',0,0,166);ink('出战',0,-1,50,W,null,0,'kai',119);g.restore()}
 }
 function collection(){
   let pets=id==='02C',end=Z-(S?256:290),a=Y+403,d=Math.floor((end-a-32)/3);
   base(pets?'profile':'collection');title(pets?'通灵兽':'忍者',pets?'4/5':'5/6');
   for(let i=0;i<(pets?5:6);i++){
    let n=pets?[8,9,10,11,7][i]:i,w=pets&&i===4?619:506,x=w===619?230:23+528*(i%2),y=a+Math.floor(i/2)*d;
    action('card'+i,x+w/2,y+d/2,w,d-6,()=>card(n,x,y,w,d-2,+pets,n===7||n===5))
   }
   nav(+pets);wallet()
 }
 function loot(n,x,y,d,lv,header){
  let color=['#9362c1','#f9bc46','#d85248','#7355b5','#3281c1','#8a59b6'][[12,14,13,15,19,18].indexOf(n)]||N;
  clip(round(x-d*.457,y-d*.45,d*.914,d*.90,d*.09,color),()=>{
    g.save();g.globalAlpha=.33;fill('fx.cast.speed',x-d*.5,y-d*.47,d,d);g.restore();
    if(n)shadow(()=>fit(gearImg(n),x,y,d*.84,d*.84),4)
  });
  center('trim.fine',x,y,d);
  if(lv)ink('+'+lv,x+d*.28,y-d*.29,d*.21,G,I,9,'num');
  if(header!=null)portrait(header,x-d*.35,y-d*.34,d*.39)
 }
 function bag(){
  const mat=id==='06L',end=Z-(S?256:290),yy=Y+457;
  base('bag');title('背包');
  if(mat)rail('art.stage',-18,Y+134,1116,end-Y-149,'vertical',.194,.1);
  if(mat)legend('背包',540,Y+289,90,336);
  dual(['忍具','养成道具'],+mat,yy);
  if(!mat){
   let dh=Math.floor((end-yy-126)/2);
   for(let j=0;j<2;j++){
    let y=yy+81+j*dh;
    rail('v10.bagrack',10,y,1060,dh-9,'vertical',.26,.12);
    legend(j?'闲置':'装备中',540,y+62,50,225);
    for(let i=0;i<3;i++){
     let k=j*3+i,x=223+i*317,cy=y+88+(dh-177)*.5;
     action('item'+k,x,cy,311,dh-133,()=>{
      let d=Math.min(305,(dh-138)*.782);
      round(x-d*.474,cy-d*.55,d*.948,d*1.225,28,'#291b2c',I,5);
      loot([12,14,13,15,19,18][k],x,cy-d*.093,d,[2,3,2,3,1,1][k],j?null:i);
      stars(x,cy+d*.198,j?4:5,207);
      legend(['风魔手里剑','翠竹扇','赤胴甲','鸣雷刀','霜华兜','青枫披风'][k],x,cy+d*.492,48,d*.82)
     })
    }
   }
  }else{
   let unit=(end-yy-136)/3;
   for(let j=0;j<3;j++){
    let y=yy+134+j*unit;
    rowTitle(['修行卷轴','忍者碎片','通灵兽碎片'][j],299,y);
    if(!j){
     icon(item(22),285,y+unit*.52,Math.min(unit*.89,321));inkTag('×18',387,y+unit*.77,220,73,false,48);
     black('修行卷轴',665,y+unit*.30,60);paper('用于提升忍者等级的修行道具，',710,y+unit*.52,43,461);paper('可获得大量经验。',670,y+unit*.706,43,379)
    }else if(j===1){
     [0,1,2,3].forEach((n,i)=>{
      let x=209+i*220;slot('v10.head'+n,x,y+unit*.37,Math.min(186,unit*.51));
      icon('art.stamp',x-59,y+unit*.37+52,60);
      black(names[n]+'碎片',x,y+unit*.704,42,205);paper('持有 '+[32,17,24,9][i],x,y+unit*.835,37,190)
     })
    }else{
     [8,9].forEach((n,i)=>{
      let x=202+i*435,a=y+unit*.477;
      slot(n,x,a,163);icon('art.stamp',x-61,a+52,61);
      black(names[n]+'碎片',x+218,a-38,44,196);paper('持有 '+[28,12][i],x+211,a+30,42,171)
     })
    }
   }
  }
  nav(3);wallet()
 }
 function up(label,a,b,y){
   const level=label==='等级';
   if(level)round(100,y-42,880,84,20,G+'66',G,3);
   else round(100,y-37,880,73,20,'#a7572726');
   statIcon(label,160,y,64);
   paper(label,257,y,49);
   num(a,420,y,level?73:62,191,D);arrowStep(593,y,level?76:68);num(b,769,y,level?80:62,190,green);
   g.save();g.translate(905,y);g.rotate(-Math.PI/2);g.filter='hue-rotate(77deg) brightness(.65)';arrowStep(0,0,54);g.restore()
 }
 function stockPreview(mode,kind,owned,required){
   if(mode==='large')return kind==='coin'?[12800000000000,3200000000]:[4500000,12500];
   if(mode==='exact')return [required,required];
   return [mode==='both'||mode===kind?required-1:owned,required]
 }
 // Cost labels and quantities share an ink edge. All amounts use the same
 // baseline and font size, including the long copper balance.
 function costLine(name,left,cy,amountX,amountY,owned,required,coin,rightAlign=false){
  [owned,required]=stockPreview(st.stock,coin?'coin':'item',owned,required);
  const enough=owned>=required;
  costs.push({name,owned,required,enough});
  g.save();g.textAlign='left';g.textBaseline='alphabetic';
  const part=(text,x,y,px,face,color)=>{
    const s=String(text);
    g.font=gameTextFont(face,px);
    const m=g.measureText(s),w=m.actualBoundingBoxLeft+m.actualBoundingBoxRight;
    const ref=face==='amount'&&s!=='/'?g.measureText('0123456789'):m;
    if(trace)letters.push([s,px,face,+(x+w/2).toFixed(1),y]);
    if(!st.noText){
      g.fillStyle=color;
      g.fillText(s,x+m.actualBoundingBoxLeft,y+Math.round((ref.actualBoundingBoxAscent-ref.actualBoundingBoxDescent)/2));
    }
    return x+w
  };
  part(name,left,cy,43,'sans',D);
  const amount=(s,x,color='#000000')=>part(s,x,amountY,48,'amount',color);
  if(rightAlign){
    g.font=gameTextFont('amount',48);
    for(const word of [resourceAmount(owned),'/',resourceAmount(required)]){
     const bounds=g.measureText(word);
     amountX-=bounds.actualBoundingBoxLeft+bounds.actualBoundingBoxRight
    }
    amountX-=6
  }
  const slashX=amount(resourceAmount(owned),amountX,enough?green:'#ba2020')+3;
  const needX=amount('/',slashX)+3;
  amount(resourceAmount(required),needX);
  g.restore()
 }
 function cost(x,y,name,ico,owned,required){
  if(id.startsWith('03')){
    const p=round(x-68,y-68,136,136,26,ico.startsWith('face')?'#8b5cb3':'#576799',I,4);
    round(x-62,y-62,124,124,21,null,W,3);
    if(ico.startsWith('face'))clip(p,()=>icon(ico,x,y,136));else icon(ico,x,y,128)
   }else icon(ico,x,y,120);
  const left=x+(id==='04C'?66:90);
  costLine(name,left,y-32,left,y+31,owned,required,ico==='money.coin')
 }
 function levelBadge(level,x,y){
   center('detail.level',x,y,260);
   const len=String(level).length, digits=len===1?48:len===2?90:105;
   const label=len>2?54:64, gap=9;
   num('Lv.',x-(digits+gap)/2,y+5,label,90,D);
   num(level,x+(label*1.31+gap)/2,y-2,84,digits,V)
 }
 function details(){
  const i=['03L','03C','03R','05L'].indexOf(id),tab=Z-181;
  if(i===3){
    const py=tab-844,hw=Math.min(1136,(py-Y+125)/1.112);
    base('summon');put('v10.equipduo',545-hw/2,py+150-hw*1.112,hw);
    g.save();g.translate(109,Y+328);g.rotate(-1.45);center('art.redpaint',0,0,374);g.restore();
    legend('赤',103,Y+271,79,95);legend('影',103,Y+356,79,95);center('art.moon',104,Y+194,81);
    utilityHeader();rail('v10.equipfloor',0,py,1080,tab-py,'vertical',.374,.077);
    legend('忍具装配',540,py+171,98,467);
    const statY=tab-556,slotY=tab-274,tagY=tab-85;
    round(547,statY-30,3,60,1,'#ba966b');
    for(const [key,ix,tx,nx,val] of [['攻击',207,310,442,82],['生命',636,743,887,316]]){
     statIcon(key,ix,statY,76);paper(key,tx,statY,53,124);num(val,nx,statY,83,158)
    }
    action('gear0',305,slotY,522,480,()=>{
      center('mount.sun',305,slotY,522);
      center('mount.blade',305,slotY-32,432);
      center('mount.nameLong',310,tagY,450);
      gearCaption('风魔手里剑',2,310,tagY-2,53,55,12)
    });
    action('gear1',806,slotY,466,480,()=>{
      center('mount.paper',806,slotY,466);
      center('mount.plus',806,slotY-24,164);
      center('mount.dot',970,slotY-171,76);
      center('mount.name',806,tagY,379);
      legend('护具',806,tagY-2,58,252)
    });
    tabbar(i);return
  }
  const py=tab-(S?793:809),hw=Math.min(1234,(py-Y+36)/.99);
  base('profile');put('art.hero',525-hw/2,py+131-hw*.99,hw);
  for(let [x,y,w,r] of [[108,Y+315,122,-.5],[909,Y+520,75,.53],[90,py-336,140,.12],[1010,py-3,162,-.6]]){
   g.save();g.translate(x,y);g.rotate(r);center('detail.maple',0,0,w);g.restore()
  }
  utilityHeader({labelled:true});
  center('detail.identity',181,py-77,378);ink('赤影',183,py-86,128,W,W,4);
  const level=8,levelY=py-40;
  center('detail.tag',450,levelY-90,252);ink('强攻',450,levelY-92,61,W,W,3);
  round(480,levelY-36,302,73,18,'#171f38ee');
  levelBadge(level,435,levelY);
  stars(669,levelY,3,193,3);
  rail('art.page',1,py,1078,tab-py+9,'vertical',.159,.097);
  const y=py+(S?168:179);
  if(!i){
    const unit=(tab-py)/801;
    for(let j=0;j<2;j++){
      const stat=j?'生命':'攻击',cy=py+(198+j*126)*unit;
      round(100,cy-53,880,106,22,'#c57b4626');
      statIcon(stat,204,cy,96);
      ink(stat,365,cy,64,D,D,2.3);num(j?'316':'82',843,cy,84,191,V)
    }
    line(98,py+410*unit,884);
    const cy=py+597*unit;
    spellTile('detail.flamecut',266,cy,S?303:322);
    center('detail.skillBrush',708,cy-97,535);
    ink('烈火斩',630,cy-94,85,W,W,2.5);
    paper('对全场造成200%',672,cy+26,54,427);paper('攻击伤害。',595,cy+96,54,286)
  }else{
    // Keep the enlarged row clear of the knot without pushing the cost tiles into the button.
    const statY=i===1?py+183:y, dividerY=i===1?py+421:y+249;
    const costY=py+(S?524:530);
    if(i===1)up('等级',level,level+1,statY-8);else{stars(319,y,3,216,3);stars(782,y,4,278,4);arrowStep(539,y,77)}
    up('攻击',82,i===1?88:95,statY+82);up('生命',316,i===1?340:366,statY+164);
    line(112,dividerY,856);stamp(i===1?'升级消耗':'进阶消耗',540,dividerY,330,'trim.strip');
    cost(178,costY,i===1?'修行卷轴':'赤影碎片',i===1?item(22):face(0),i===1?12:20,3);
    cost(615,costY,'铜钱','money.coin',12800,i===1?800:1500);
    plateKey('confirm',i===1?'确认升级':'确认进阶',540,tab-111,'art.cta',676,88)
  }
  tabbar(i)
 }
 // Each numeral uses the same transparent 88 × 108 frame and optical spacing.
 function spiritValue(value,x,y,height){
  if(st.noText)return;
  const s=String(value),scale=height/108,spacing=75*scale;
  for(let i=0;i<s.length;i++)center('spirit.digit'+s[i],x+(i-(s.length-1)*.5)*spacing,y,88*scale)
 }
 function spiritStars(n,cy){
  const span=Math.min(846,n*78);
  shadow(()=>stars(540,cy,n,span,n),4,'#101328',6)
 }
 function spirit(){
  const tiger=id==='04R',adv=id==='04C',y=Z-(S?996:1040),rank=st.rank??3;
  base('river');
  if(tiger){
    center('art.rockbase',540,y-109,1238);
    fit('art.tiger',606,(y+Y+140)/2,1074,y-Y-180)
  }else{
    center('art.rockbase',540,y-136,1430);
    fit('art.fox',584,(y+Y+70)/2,1074,y-Y-283);
    spiritStars(rank,y-39)
  }
  utilityHeader({title:'通灵兽收藏'});
  center('trim.name',122,Y+394,139);black(tiger?'炎':'白',122,Y+334,77);black(tiger?'虎':'焰',122,Y+431,77);
  rail('v10.petfloor',-4,y,1088,Z-y,'vertical',.33,.095);
  spiritTabs(+adv,y+211);
  const cy=y+391,bottom=Z-155;
  if(adv){
    const wide=rank>=9,ry=cy+9,syPower=cy+125;
    if(!st.noText)shadow(()=>center('spirit.rank',wide?340:385,ry,wide?147:168),0,P,8);
    spiritValue(rank,wide?502:527,ry,wide?91:116);
    arrowStep(629,ry,wide?88:103);
    spiritValue(rank+1,wide?756:737,ry,wide?91:116);
    line(187,cy+69,706,'#be955777');
    if(!st.noText)center('spirit.skillPower',286,syPower,284);
    spiritValue(179,548,syPower,84);arrowStep(704,syPower,82);spiritValue(215,859,syPower,84);
    const sy=cy+(S?265:280);
    panel(75,sy-89,450,178);panel(548,sy-89,457,178);
    cost(154,sy,'白焰碎片','symbol.fox',5,2);cost(627,sy,'铜钱','money.coin',12800,900)
  }else{
    const sy=y+(S?621:641),height=tiger?(S?226:244):(S?246:266);
    const lockY=y+342;
    if(tiger){
      center('trim.edge',540,lockY,372);
      icon('trim.lock',445,lockY,58);legend('未获得',573,lockY,48,163)
    }
    // Centre power in the free space between the full lock plate and the skill frame.
    const powerY=tiger?(lockY+44+sy-height/2)/2:cy+11;
    if(!st.noText)center('spirit.power',tiger?432:407,powerY,tiger?157:184);
    spiritValue(tiger?180:179,tiger?638:646,powerY,tiger?90:118);
    panel(92,sy-height/2,902,height);
    spellTile(tiger?skill(7):'detail.spiritfire',217,sy,height+10);
    ink(tiger?'焚天啸':'狐火',tiger?521:477,sy-(tiger?58:65),tiger?72:76,D,D,3);line(391,sy-9,546);
    paper(tiger?'烈焰冲击敌人，造成高额伤害。':'对敌人造成伤害。',tiger?665:584,sy+56,49,547)
  }
  plateKey('confirm',tiger?'前往转盘':adv?'确认进阶':'设为出战',540,bottom,'art.cta',676,84)
 }
 function render(name,w=390,h=844,opts={}){
   st=opts;id=name;trace=true;phase='页面';used=new Set;letters=[];log=[];
   costs=[];spinView=null;
   if(id==='06C')st={...st,coins:stockPreview(st.stock,'coin',12800,400)[0]};
   let top=w===390?47:0,bot=w===390?34:0;
   begin(w,h,top,bot);
   const pic=CanvasRenderingContext2D.prototype,draw=pic.drawImage;
   const map=new Map(Object.keys(sprites).map(n=>[sprites[n][0],n]));
   pic.drawImage=function(im,...p){
     let k=map.get(im);
     if(k){
       used.add(k);if(st.hide?.includes(k))return;
       let m=this.getTransform();
       if(st.record)log.push([phase,k,...p,...[m.a,m.b,m.c,m.d,m.e,m.f].map(v=>+v.toFixed(6))])
     }
     draw.call(this,im,...p)
   };
   function summon(){
     let sc=art.phone(w,h,top,bot,st.cleanDeck?{...st,clean:true,empty:true}:st);g.drawImage(sc.canvas,0,0);hits=sc.hits
   }
   function layer(bg,fn){phase='底页';let t=id;id=bg;let save=st;st={...st,down:'',subdued:!st.bare&&/^09|^10/.test(t)?t:''};route();id=t;st=save;hits=[];phase='浮层';if(!st.bare){if(t.startsWith('10'))round(0,0,1080,H,0,'#080e273e');else dim();fn()}}
   function route(){
    if(id==='01')summon();
    else if(['02L','02C'].includes(id))collection();
    else if(['02R','06L'].includes(id))bag();
    else if(id.startsWith('03')||id==='05L')details();
    else if(id.startsWith('04'))spirit();
    else if(['05C','05R','17C'].includes(id))layer('05L',gear);
    else if(['06C','06R','17R'].includes(id))layer('02R',train);
    else if(id==='07L')stages();
    else if(id==='07C'){
      phase='底页';base('summon');if(!st.bare){phase='浮层';team()}
    }
    else if(id==='07R'||id==='16L')layer('07C',team);
    else if(id.startsWith('08'))battle();
    else if(id.startsWith('09'))layer('08C',pause);
    else if(id.startsWith('10'))layer('08L',scrolls);
    else if(id.startsWith('11'))outcome();
    else if(id.startsWith('16')||id==='14L')full();
    else if(id==='17L'){summon();if(!st.bare){g.save();g.translate(536,(Y+Z)/2+205);g.rotate(-.09);center('art.redpaint',0,0,961);center('trim.alert',-303,0,156);legend('抽卡券不足',69,0,105,571);g.restore()}}
    else if(/^1[23]/.test(id)&&!st.bare){
      phase='底页';
      if(id.startsWith('12')){
       const origin=st,r=id==='12R'?(st.history??spinBook.history)[0]:spinRecord();
       st={...st,resultSheet:true,spinBoard:r?.board,rate:r?[1,2,5,10].indexOf(r.multiple):2};
       summon();st=origin;hits=[];phase='浮层';prize()
      }else{
       base('summon');put('scene.duo',61,Y-75,976);
       put('cabinet.clean',-74,Y+369,1228);put('nav.plinth',-31,Z-222,1142);
       center('pool.cord',168,Y+87,83);center('pool.plate',149,Y+194,147);fit('pool.icon',149,Y+205,95,89);
       dim();phase='浮层';supply()
      }
    }else layer('01',()=>{if(id.startsWith('14'))settings();else exchange()})
   }
   try{route()}catch(e){throw Error(id+' '+e.message+' '+e.stack)}finally{pic.drawImage=draw}
   if(st.guide)for(let [k,x,y,a,b] of hits)round(x+2,y+2,a-4,b-4,17,'#41fadb39','#53e0b0',5);
   if(st.gray){let c2=document.createElement('canvas');c2.width=1080;c2.height=H;let ctx=c2.getContext('2d');ctx.filter='grayscale(1)';ctx.drawImage(c,0,0);c=c2}
   return {canvas:c,hits,used:[...used],letters,log,safe:[Y,Z],...(costs.length?{costs}:{}),...(spinView?{spinView}:{})}
 }

 // Names share a left edge beside the item. Measure the text, then place a
 // separate, variable-length enhancement value on the same optical baseline.
 function gearRowName(name,level,y,armor){
   const left=357,px=52;
   g.save();g.font=gameTextFont('sans',px);
   const w=g.measureText(name).width;
   g.restore();
   paper(name,left+w/2,y,px,w+1);
   const value='+'+level,size=armor?54:65;
   g.save();g.font=gameTextFont('enhance',size);
   const width=g.measureText(value).width;
   g.restore();
   ink(value,left+w+9+width/2,y-1,size,armor?D:'#ba2020',null,0,'enhance',width+1)
 }
 function gear(){
  if(id==='05R'){
   const t=popup('转移忍具',1518);
   center('trim.rays',540,t+517,884);
   center('v10.fanleaf',540,t+497,610);
   center('trim.gearName',540,t+765,626);
   gearCaption('翠竹扇',3,540,t+764,73,74,18);
   portrait(1,321,t+965,247);portrait(0,759,t+965,247);
   center('trim.transfer',540,t+960,148);
   center('trim.wash',540,t+1160,804);
   paper('原武器将放回背包',540,t+1160,52);
   key('close2','取消',303,t+1350,'sky');key('ok','确认转移',711,t+1350,'sun',2);return
  }
  let armor=id==='17C',t=popup(armor?'选择护具':'选择武器',1640);
  center('trim.wash',647,t+373,617);
  portrait(0,235,t+373,174);statIcon(armor?'生命':'攻击',409,t+373,76);paper(armor?'当前生命':'当前攻击',590,t+373,63);
  ink(armor?'+0':'+18',825,t+371,81,armor?green:'#ba2020',null,0,'enhance',178);
  rowTitle('装备中',277,t+513);rowTitle('闲置',277,t+(armor?876:1193));
  for(let i=0;i<3;i++){
   let x=232,y=t+(armor?[699,1060,1379]:[697,994,1375])[i];
   panel(106,y-138,863,276);loot((armor?[19,18,13]:[12,14,15])[i],x,y,214);
   gearRowName((armor?['霜华兜','青枫披风','赤胴甲']:['风魔手里剑','翠竹扇','鸣雷刀'])[i],armor?1:[2,3,2][i],y-78,armor);
   if((!armor&&i<2)||(armor&&!i))portrait(armor?2:i,424,y+46,128);
   else {statIcon(armor?'生命':'攻击',376,y+45,64);num(armor?(i===1?'+60':'+45'):'+18',456,y+46,47,94,D)}
   let isRemove=!armor&&!i;
   key('up'+i,'养成',625,y+45,'jade',0);
   key('equip'+i,isRemove?'卸下':i===+(!armor)?'转移':armor?'装配':'替换',852,y+45,isRemove?'red':'sun',0)
  }
 }

 // Preserve the painted header, feet and cloud curls. Only the blank paper extends.
 function parchment(img,x,t,w,h,cap=.30,foot=.14){
   let [im,,,a,b]=sprites[img],d=w/a,T=Math.round(cap*b),B=Math.round(foot*b);
   let cs=[0,T,b-B,b],ys=[t,t+T*d,t+h-B*d,t+h].map(Math.round);
   for(let j=0;j<3;j++)g.drawImage(im,0,cs[j],a,cs[j+1]-cs[j],x,ys[j],w,ys[j+1]-ys[j])
 }
 function closeStamp(x,y,d=117){
   action('close',x,y,144,144,()=>{shadow(()=>icon('art.token',x,y,d),4);icon('mark.cross',x,y,d*.54)})
 }
 function redLabel(s,x,y,px,w){
   put('art.redpaint',x-w/2,y-w*.168,w);
   ink(s,x,y,px,W,V,3,'kai',w*.72)
 }
 function line(x,y,w,co='#91623c80'){round(x,y,w,3,1,co)}
 function chip(s,y,w=439,red=false){
    line(122,y,836,'#b98756');
    if(red){center('mark.bar',540,y,w);legend(s,540,y,48,w*.64,true)}
    else{
     g.save();g.translate(540,y);
     let a=w*.5;shape('M'+(-a)+' 0l32 -34H'+(a-32)+'L'+a+' 0l-32 34H'+(32-a)+'Z','#ffe8b8','#7f502b',3);g.restore();
     black(s,540,y,49,w-74)
    }
 }
 function token(id,x,y,d){icon('symbol.'+id,x,y,d)}
 // A result and a history entry share the exact draw() data, including wild-line categories.
 function spinRecord(){
   return st.spinRecord??spinBook.cases[st.spinCase??(id==='12C'?11:0)][1]
 }
 function spinTotals(r){
   const byKey=new Map;
   for(const {group,picks} of r.rewards)for(const {id,first} of picks){
     const kind=group===2?'gear':first?'first':'shard',key=id+'-'+kind;
     if(!byKey.has(key))byKey.set(key,{id,kind,count:0});
     byKey.get(key).count++
   }
   return [...byKey.values()]
 }
 function lineGrid(x,y,d,record){
   const {board,rewards}=record,u=d/3;
   const point=i=>[x+(i%3+.5)*u,y+(Math.floor(i/3)+.5)*u];
   const focus=rewards.flatMap(r=>spinBook.lines[r.line]);
   round(x-6,y-6,d+12,d+12,22,'#5b3524',D,4);
   round(x-3,y-3,d+6,d+6,18,G,'#fff3bd',3);
   for(let i=0;i<9;i++){
     const [cx,cy]=point(i),lit=!st.hideLines&&focus.includes(i);
     round(cx-u/2,cy-u/2,u,u,9,lit?'#ffe186':'#fff1d4','#9e6334',3);
     round(cx-u/2+3,cy-u/2+3,u-6,u-6,7,null,lit?'#ffae19':'#fffbe6',4);
     if(board[i]!=null)token(['ninja','fox','blade','star'][board[i]],cx,cy,u*.94)
   }
   const routes=rewards.map(({line})=>({line,centres:spinBook.lines[line].map(point)}));
   // Merge intersecting strokes one pass at a time so no line is visually dominant.
   const weight=u*.12;
   const strokes=[[I,weight+u*.052],['#c74b10',weight],[G,weight*.74],['#fff9c3',weight*.29]];
   if(!st.hideLines&&routes.length){
     g.save();g.lineCap='round';
     for(const [color,width] of strokes){
       g.strokeStyle=color;g.lineWidth=width;g.beginPath();
       for(const {centres:[a,,b]} of routes){g.moveTo(...a);g.lineTo(...b)}
       g.stroke()
     }
     const ends=new Set(routes.flatMap(({line})=>[spinBook.lines[line][0],spinBook.lines[line][2]]));
     for(const k of ends){
       const [cx,cy]=point(k);
       circ(cx,cy,weight*.79,'#dc4616',I,u*.026);
       circ(cx,cy,weight*.40,W)
     }
     g.restore()
   }
   return {board,routes,x,y,d,strokeWidths:strokes.map(a=>a[1])}
 }
 function spinScroll(y,end,length){
   const height=end-y,max=Math.max(0,length-height);
   const offset=Math.max(0,Math.min(st.scrollY||0,max));
   const view={x:80,y,width:920,height,end,max,offset,length};
   spinView.scroll=view;
   if(max>0||id==='12R')hot('spinList',view.x,y,view.width,height);
   return view
 }
 function scrollTrack(v){
   if(!v.max)return;
   const x=990,h=v.height-24,y=v.y+12;
   const size=Math.max(58,h*v.height/v.length),p=y+(h-size)*v.offset/v.max;
   round(x-5,y,10,h,5,'#b6783c50','#9a5c2e66',2);
   round(x-9,p,18,size,9,'#972b21','#572128',3);
   round(x-4,p+6,5,size-12,3,'#fcb24a')
 }
 function rewardCaption(reward,cx,head){
   // The diamonds occupy 78..130 and 770..822 of the 900px master.
   const width=680,room=width*.65,gap=20;
   const label=spinBook.lineNames[reward.line]+'·'+spinBook.groups[reward.group],count='×'+reward.picks.length;
   const size=49;
   g.save();g.font=gameTextFont('num',51);
   const right=g.measureText(count).width;
   g.font=gameTextFont('kai',size);
   const left=Math.min(room-gap-right,g.measureText(label).width+1);
   g.restore();
   center('recap.divider',cx,head,846);
   center('mark.bar',cx,head,width);
   legend(label,cx-(gap+right)/2,head,size,left);
   ink(count,cx+(gap+left)/2,head,51,W,I,4,'num',right+2)
 }
 function lineRewards(r,t,h,summary){
   // One continuous paper viewport. Only the illustrated title and footer stay in place.
   const start=t+333,end=t+h-190,unit=(end-start)/2;
   const d=S?322:374,rows=Math.ceil(r.multiple/5),groupHeight=rows*unit;
   const v=spinScroll(start,end,unit+groupHeight*r.rewards.length);
   const firstGroup=start+unit-v.offset,top=t+437-v.offset;
   spinView.groupHeight=groupHeight;spinView.lead=unit;spinView.costY=t+374-v.offset;
   spinView.groups=[];
   clip(round(82,start,914,v.height,16),()=>{
     if(spinView.costY+38>start)chip(summary,spinView.costY,801);
     spinView.grid=lineGrid((1080-d)/2,top,d,r);
     r.rewards.forEach((reward,i)=>{
       const y=firstGroup+groupHeight*i;
       if(y>=end||y+groupHeight<=start)return;
       const picks=reward.picks,head=y+64;
       const blockY=y+128,bottom=y+groupHeight-8;
       const lineWidth=v.max?872:898;
       const cx=v.max?529:540;
       if(head+60>start&&head-60<end)rewardCaption(reward,cx,head);
       if(blockY>=end||bottom<=start)return;
       nine('trim.inset',cx-lineWidth/2,blockY,lineWidth,bottom-blockY);
       const rowHeight=(bottom-blockY)/rows;
       const cols=Math.min(5,picks.length),stride=Math.min(248,(lineWidth-20)/cols);
       const group={index:i,line:reward.line,group:reward.group,top:y,head,bottom,items:[]};
       spinView.groups.push(group);
       for(let row=0;row<rows;row++){
         const rowY=blockY+row*rowHeight;
         const span=rowHeight;
         if(rowY>=end||rowY+span<=start)continue;
         const size=Math.min(cols===5?145:180,span*.49);
         const mid=rowY+span/2,segment=picks.slice(row*5,row*5+5);
         const sameGear=reward.group===2&&segment.length===5&&segment.every(p=>p.id===segment[0].id);
         const weights=segment.map(p=>Math.max(4,spinBook.names[p.id].length));
         const sum=weights.reduce((a,b)=>a+b,0),unit=stride*cols/sum;
         let x0=cx-stride*cols/2;
         if(row)center('recap.divider',cx,rowY,lineWidth-47);
         segment.forEach(({id,first},j)=>{
           const cell=unit*weights[j],x=x0+cell/2;x0+=cell;
           const kind=reward.group===2?'gear':first?'first':'shard';
           const iconY=mid-47,nameY=mid+size/2-19,descY=nameY+46;
           group.items.push({index:row*5+j,id,kind,x,y:iconY,size,end:descY+22});
           spinItem({id,kind},x,iconY,size,false);
           if(nameY-22>=end||descY+25<=start)return;
           if(sameGear){
             if(j===2)paper(spinBook.names[id]+'  ×5',cx,nameY,42,550)
           }else ink(spinBook.names[id],x,nameY,id>=12?37:40,D,null,0,'sans',cell-12);
           const status=kind==='gear'?'入库 +1':first?'新获得':'碎片 +1';
           if(descY-23>=end)return;
           if(first)round(x-72,descY-23,144,46,21,V);
           paper(status,x,descY,38,cell-9,first?W:kind==='gear'?green:V)
         })
       }
     })
   });
   scrollTrack(v)
 }
 function spinItem(entry,x,y,size,showBadge=true){
   const {id,kind}=entry;
   if(id>=12){
     round(x-size*.465,y-size*.465,size*.93,size*.93,size*.12,'#ffdc8d');
     icon(item(id),x,y,size*.92);icon('art.slot',x,y,size)
   }else slot(id,x,y,size,kind==='first'&&size>110);
   if(showBadge&&kind==='shard')icon('art.stamp',x+size*.34,y-size*.32,size*.46);
   if(showBadge&&kind==='first'){
     const a=Math.max(23,size*.225);
     circ(x+size*.32,y-size*.31,a,'#c0211b','#ffdf7b',4);
     ink('新',x+size*.32,y-size*.31,36,W,null,0,'sans',44)
   }
 }
 const spinName=entry=>spinBook.names[entry.id]+(entry.kind==='shard'?'碎片':'');
 function spinHistory(){
   const t=Y+(S?288:320),h=Z-t-(S?200:226),list=st.history??spinBook.history;
   parchment('art.ledger',6,t,1068,h);
   put('art.pout',327,t-142,464);
   ink('转盘记录',540,t+164,128,'#fff1b9',I,5,'kai',575);
   closeStamp(958,t+117,125);
   chip('最近 '+list.length+' 次',t+340,434,true);
   spinView={history:[],length:list.length};
   const step=Math.floor((h-479)/3),view=spinScroll(t+389,t+389+3*step,list.length*step);
   const first=Math.floor(view.offset/step);
   clip(round(82,view.y,914,view.height,21),()=>{
    list.slice(first,Math.ceil((view.offset+view.height)/step)).forEach((r,i)=>{
       const index=first+i,shownIndex='record'+index;
       const y=view.y+step*index-view.offset,cy=y+step*.5-3,n=r.rewards.length,totals=spinTotals(r);
       const shown=totals.length>4?3:4;
       nine('art.ledgerline',87,y,881,step-8);
       if(st.down===shownIndex)round(99,y+10,856,step-28,27,'#ffbf553e','#bf5518',4);
       const side=Math.min(step-65,273);
       const grid=lineGrid(255-side/2,cy-side/2,side,r);
       spinView.history.push({index,y,height:step-8,grid,totals,shown:totals.slice(0,shown),more:Math.max(0,totals.length-shown)});
       const head=y+step*.205,cx=658,mid=cy+step*.106;
       const badge=()=>center('art.redpaint',491,head,178);
       if(n)badge();else fade(badge);
       ink('×'+r.multiple,491,head,52,W,I,2,'num',140);
       paper(n?'命中'+n+'条线 · '+(n*r.multiple)+'抽':'未连线',760,head,43,345);
       center('recap.divider',655,head+step*.143,474);
       center('mark.chevron',913,cy,49);
       if(!n){
         paper('本次未获得奖励',cx,mid+9,43,422,'#785340')
       }else if(totals.length===1){
         const a=totals[0];
         spinItem(a,512,mid+6,Math.min(144,step*.46));
         black(spinName(a),744,mid-24,47,256);num('×'+a.count,744,mid+38,54,144,D)
       }else{
         const len=Math.min(4,totals.length),gap=Math.min(154,477/len),size=Math.min(100,step*.338);
         totals.slice(0,shown).forEach((a,j)=>{
           const x=cx+(j-(len-1)/2)*gap;
           spinItem(a,x,mid-14,size);
           num('×'+a.count,x,mid+size*.5+16,43,102,D)
         });
         if(totals.length>shown){
           const x=cx+gap*1.5;
           round(x-49,mid-14-size*.5,98,size,18,'#f2d6a6','#ad7846',3);
           num('+'+(totals.length-shown),x,mid-14,44,85,D);
           paper('种',x,mid+size*.5+16,38,88)
         }
       }
     })
   });
   if(!list.length)black('暂无转盘记录',540,t+h*.56,77,670);
   scrollTrack(view)
 }
 function prize(){
   if(id==='12R')return spinHistory();
   const r=spinRecord(),n=r.rewards.length,win=n>0,totals=spinTotals(r);
   const t=Y+(win?(S?283:342):(S?374:425)),h=win?Z-t-(S?218:242):(S?1176:1224);
   const count=r.rewards.reduce((sum,x)=>sum+x.picks.length,0);
   spinView={num:r.num,multiple:r.multiple,count,totals,n};
   parchment(win?'art.prizeframe':'art.ledger',6,t,1068,h);
   if(win){
     const aw=(t-Y-84)*2.38;
     put('art.winners',540-aw/2,t+69-aw*.456,aw);
     icon('art.moon',548,t+64,92);
     legend('命中',330,t+193,139,284);
     center('art.redpaint',548,t+252,218);
     ink(n,534,t+190,195,'#cf2419',W,11,'num');
     legend('条线',755,t+193,135,273)
   }else{
     put('art.pout',327,t-142,464);icon('art.moon',540,t+77,78);
     legend('未连线',540,t+182,147,549)
   }
   const summary='消耗'+r.multiple+'张抽卡券  ·  共抽取'+count+'次';
   if(win){
     lineRewards(r,t,h,summary)
   }else{
     chip(summary,t+374,801);
     const d=414,y=t+460;
     spinView.grid=lineGrid(540-d/2,y,d,r);
     paper('本次未获得奖励',540,y+d+68,50,578,'#70442a')
   }
   const caption=st.fromHistory?'返回记录':win?'收下':'返回转盘';
   const cy=t+h-88;
   action('ok',540,cy,676,166,()=>{
     shadow(()=>center('art.cta',540,cy,676));
     black(caption,540,cy-9,caption==='收下'?105:84,513)
   })
 }
 function supply(){
  const tasks=id==='13R',box=id==='13C',sh=Z-Y;
  const h=Math.round(sh*.858),t=Y+Math.round(sh*.126);
  parchment('art.chance',2,t,1076,h,.21,.16);
  legend(tasks?'任务奖励':box?'每日补给':'转盘概率说明',554,t+144,(tasks||box)?120:96,653);
  closeStamp(966,t+141,111);
  const sy=(h-341)/1412,y=n=>t+274+n*sy;
  const rewards=['money.ticket','money.ruby','money.coin'];
  if(box){
    const hh=y(738)-y(-9),ww=hh*sprites['art.welcome'][3]/sprites['art.welcome'][4];
    put('art.welcome',540-ww/2,y(-9),ww);
    black('福',540,y(525),95,122,'#ffe6a0');
    line(130,y(789),820);
    round(215,y(754),650,72,7,'#ffedcc');
    paper('每日登录即可领取丰厚补给！',540,y(790),46,614);
    rewards.forEach((v,i)=>{
     let x=241+i*299;
     round(x-139,y(839),278,351*sy,28,'#ffe4b09e','#a86331',3);round(x-134,y(844),268,341*sy,26,null,W,3);
     icon(v,x,y(950),196);black(['抽卡券','红玉','铜钱'][i],x,y(1082),52);num(['×5','×100','×2000'][i],x,y(1154),64)
    });
    action('tasks',280,y(1324),331,155,()=>{
     g.save();g.filter='sepia(.82) brightness(1.16)';put('mid.sky',124,y(1324)-68,312);g.restore();icon('mark.journal',177,y(1320),52);black('任务奖励',311,y(1321),50,201)
    });
    action(st.claim?null:'take',714,y(1325),533,166,()=>{
      let fn=()=>put('art.summoncta',448,y(1325)-81,533);
      if(st.claim)fade(fn);else fn();
      icon('mark.gift',570,y(1318),91);black(st.claim?'已领取':'领取补给',770,y(1320),73,315)
    })
  }else if(tasks){
   let list=[['初试身手','累计转动10次','10/10',5],['集结同伴','收集5名忍者','5/5',6],['初入山门','通关第三关','1/3',8],['夜行百里','累计战斗10次','4/10',10],['决战天守','通关全部关卡','1/6',20]];
   list.forEach(([name,txt,v,n],i)=>{
     let cy=y(180+247*i),a=Math.min(208,222*sy);
     round(86,cy-114*sy,908,228*sy,35,'#ffe6bc96','#794932',4);round(91,cy-114*sy+6,898,228*sy-12,31,null,W,3);
     clip(round(96,cy-a/2,a,a,30),()=>fill(['art.aka',face(8),'art.snow','art.rock','bg.stage.01'][i],96,cy-a/2,a,a));
     black(name,452,cy-62*sy,57);paper(txt,450,cy+1,42,282);
     meter('ally',316,cy+32,280,49,[1,1,.33,.4,.17][i]);ink(v,457,cy+56,43,W,I,7,'num');
     round(611,cy-84,2,168,1,'#97562b88');
     icon('money.ticket',694,cy-33,146);num('×'+n,694,cy+57,53,143,D);
     let taken=i===1||st.claim,off=i>1||taken;
     plateKey('take'+i,i>1?'未完成':taken?'已领取':'领取',871,cy,off?'mini.sky':'mini.sun',190,off?47:57,false,off)
   })
  }else{
   ['ninja','fox','blade','star'].forEach((k,i)=>{
    let x=215+i*216,d=Math.min(201,213*sy);
    round(x-d/2,y(106)-d/2,d,d,31,'#ffe5b873','#634027',3);round(x-d/2+4,y(106)-d/2+4,d-8,d-8,27,null,W,3);
    token(k,x,y(106),d);black(['忍者','通灵兽','忍具','万能星'][i],x,y(246),50);
    num(i===3?'4%':'32%',x,y(312),69)
   });
   chip('连线示例（九宫格）',y(397),567);
   ['横向 3 条','纵向 3 条','斜向 2 条'].forEach((s,i)=>{
    let x=238+i*302,d=Math.min(239,244*sy);
    const line=[1,4,7][i],board=Array(9).fill(null);
    for(const cell of spinBook.lines[line])board[cell]=[0,1,2][i];
    lineGrid(x-d/2,y(566)-d/2,d,{board,rewards:[{line}]});
    paper(s,x,y(727),43,239)
   });
   for(let j=0;j<2;j++){
    let x=j?781:340,w=j?374:478,col=j?D:V;
    round(x-w/2,y(786),w,158*sy,20,j?'#977e633c':'#ff745a43',j?'#a59578':'#ee7955',2);
    round(x-w/2+3,y(789),w-6,152*sy,18,null,W,3);
    black(j?'未中':'至少命中一线',x,y(824),49,w-15,col);
    num(((j?1-spinBook.odds:spinBook.odds)*100).toFixed(2)+'%',x,y(901),j?75:84,w-22,col)
   }
   chip('图标品质概率',y(1007),486);
   ['白','绿','蓝','紫','橙'].forEach((s,i)=>{
    let x=185+177*i,a=y(1063),w=169;
    const p=round(x-w/2,a,w,150*sy,23,'#fff6df');
    clip(p,()=>{round(x-90,a,180,150*sy,0,['#dad4cc33','#b0dc4a44','#65cfff3b','#d39aff42','#ff9c583c'][i]);
      round(x-90,a,180,68*sy,0,['#dcd3c5','#b6dc72','#8ed8ff','#d8b4ec','#ffbd6c'][i])});
    draw(p,null,'#624a38',2.7);black(s,x,y(1100),47);num(['54%','24%','12%','8%','2%'][i],x,y(1171),54,145,D)
   });
   g.save();g.globalAlpha=.2;center('art.redpaint',540,y(1274),452);g.restore();
   black('无保底',540,y(1270),76,373,V);
   let cy=y(1404);
   action('history',540,cy,585,179,()=>{
    shadow(()=>put('art.summoncta',247,cy-89,585),5);
    icon('mark.journal',365,cy-5,78);black('转盘记录',596,cy-5,79,354)
   })
  }
 }
 function full(){
   if(id==='14L'){
    base('summon');fit('v10.palm',536,Y+(Z-Y)*.396,1354,Z-Y-459);
    put('scene.logo',-7,Z-784,1094);ink('正在载入…',540,Z-198,73,W,I,8);
    meter('load',102,Z-118,876,73,.61);return
   }
   const hero=id==='16C';base(hero?'summon':'river');
   if(hero){
    fit('art.akafull',537,(Z+Y)/2+54,1224,Z-Y-145);
    put('scene.eaves',-67,Z-196,1214);center('art.moon',540,Z-141,177)
   }else{
    put('art.rockbase',-253,Z-622,1585);
    fit('v10.wispfox',568,Z-1133,1141,1433)
   }
   utilityHeader({fullscreen:true})
 }
 function settings(){
  const profile=id==='14C',t=Math.round((Y+Z-1176)/2);
  parchment('art.profilebox',9,t,1062,1176,.27,.22);
  closeStamp(936,t+216,119);
  if(!profile)icon('glyph.gear',357,t+222,70);
  legend(profile?'个人资料':'游戏设置',profile?540:585,t+225,83,389);
  if(profile){
    portrait(0,309,t+517,407);black('影无月',687,t+407,87);
    for(let j=0;j<2;j++){
     let y=t+537+133*j;
     round(512,y-48,387,96,39,'#efc5838a','#a67643',2);
     round(512,y-48,153,96,39,'#6d4123');
     legend(j?'战力':'等级',586,y,47,118);num(j?2680:2,782,y,64,208,D)
    }
    action('history',315,t+868,432,162,()=>{
      put('art.sky',99,t+795,432);icon('mark.journal',168,t+862,69);black('转盘记录',352,t+862,62,301)
    });
    action('tasks',765,t+868,432,162,()=>{
      put('art.sun',549,t+795,432);icon('mark.gift',632,t+862,81);black('任务奖励',802,t+862,62,302)
    })
  }else{
    for(let j=0;j<2;j++){
     let y=t+482+j*236;
     round(128,y-102,824,204,38,'#ffedc355','#936332',3);
     icon(j?'glyph.expand':'glyph.sound',226,y,96);
     black(j?'显示模式':'游戏音效',413,y,56);
     if(j)key('display',st.wide?'已全屏':'进入全屏',758,y,'sky',1);
     else action('switch',758,y,321,153,()=>{
      let on=!st.mute;center('btn.switch.'+(on?'on':'off'),757,y,305);icon('btn.switch.thumb',on?848:667,y,115);
      legend(on?'已开启':'已关闭',on?718:800,y,49,184)
     })
    }
    line(178,t+881,724);paper('进度自动保存在本机当前浏览器。',540,t+965,43)
  }
 }
 function exchange(){
  let i=['15L','15C','15R'].indexOf(id),n=['铜钱','红玉','抽卡券'][i],t=Math.round((Y+Z-1279)/2);
  parchment('art.walletbox',11,t,1058,1279,.235,.13);
  legend(n,540,t+158,107,426);closeStamp(966,t+140,111);
  fit(['scene.pile','art.ruby','art.voucher'][i],540,t+448,668,368);
  center('art.label',540,t+694,596);
  black('持有',417,t+696,52);num(['12,800','680','30'][i],642,t+697,72,281);
  paper(['用于升级、进阶和强化。','首次通关和每日补给可获得红玉。','每转消耗与倍率相同的抽卡券。'][i],540,t+828,47,850);
  if(!i){
    paper('通关可获得铜钱。',540,t+901,47);
    plateKey('go','前往战斗',540,t+1060,'art.goldedge',676,85)
  }else{
    plateKey('daily','每日补给',540,t+953,'trim.heal',708,78);
    plateKey('convert','100 红玉换 1 张券',540,t+1126,'trim.yellow',708,65)
  }
 }
 function paintedCombo(value,x,y,maxW){
   // Keep ink metrics proportional. Tuck adjacent slanted glyphs into the side bearings.
   const word=String(value).replace(/[^0-9]/g,'')||'0';
   const seq=Array.from(word,n=>'battle.digit'+n);
   const label='battle.combo',h=202,lh=136,lw=lh*sprites[label][3]/sprites[label][4];
   const widths=seq.map(k=>h*sprites[k][3]/sprites[k][4]);
   let pen=0;const places=widths.map((w,i)=>{let x=pen;pen+=w-(word[i]==='1'?44:33);return x});
   let offset=places.at(-1)+widths.at(-1)-37;
   const scale=Math.min(1,maxW/(offset+lw));
   g.save();g.translate(x,y);g.scale(scale,scale);
   center(label,offset+lw/2,-2,lw);
   for(let i=seq.length-1;i>=0;i--)put(seq[i],places[i],-h/2,widths[i]);
   g.restore()
 }
 function battle(){
   const start=id==='08L',wave=start?Math.max(1,Math.min(5,st.wave|0||1)):id==='08R'||st.subdued?5:2;
   const boss=id==='08R',enemyBoss=boss||start&&wave===5,fy=Z-(S?740:804),fh=fy-Y;
   const scene='v10.bridgefield',fieldH=1080*sprites[scene][4]/sprites[scene][3];
   if(st.subdued?.startsWith('10')&&start){
     const ground=Z-Y-tomeHeight(st.subdued==='10R')-60;
     // The short viewport onto the bridge leaves the space under the scroll uncovered.
     // Continue the deck under the sheet, with enough overscan for the home indicator.
     const horizon=Y+ground,span=Math.ceil(1080*(H-horizon+16)/(.34*fieldH));
     put(scene,540-span/2,horizon-.66*fieldH*span/1080,span);
     put(scene,0,horizon-fieldH*.656,1080);
     const shade=g.createLinearGradient(0,horizon-260,0,horizon+250);
     shade.addColorStop(0,'#121d3c00');shade.addColorStop(1,'#121d3caa');
     g.fillStyle=shade;g.fillRect(0,horizon-260,1080,H-horizon+260);
     hud('pause','@pause',94,Y+76,133);hud(null,st.subdued==='10R'?'本局秘卷':(st.subdued==='10C'?'第3波':'第1波')+' · 月下山道',397,Y+76,424);hud(null,'5/5',769,Y+76,178);hud('speed','1×',970,Y+76,147);
     puppet('fan',88,(ground-37)/fh,S?175:218);puppet('tank',296,(ground-32)/fh,S?218:270);
     puppet('dash',328,(ground+19)/fh,S?289:329);puppet('oni',1038,(ground+5)/fh,S?276:319);return
   }
   put(scene,0,Y+fh*.779-fieldH*.616,1080);
   if(st.subdued?.startsWith('09')){
     const deck=(Y+Z)/2+788;
     put(scene,0,deck-fieldH*.75,1080);
     center('art.tank',156,deck+8,258);
     center('art.dash',390,deck+47,410);
     center('art.oni',917,deck+44,457);
     put('art.deck',-6,deck+106,1092);
     [1,2,0].forEach((n,i)=>{
       const x=187+i*279;meter('ally',x+15,deck+179,190,40,1);portrait(n,x,deck+196,104)
     });return
   }
   hud('pause','@pause',103,Y+76,133);hud(null,'月下山道',357,Y+76,324);hud(null,wave+'/5',644,Y+76,178);
   hud('speed',st.fast?'2×':'1×',822,Y+76,133);hud('auto',st.auto?'手动':'自动',986,Y+76,147);
   const ty=Y+197;
   const strip=g.createLinearGradient(113,0,668,0);
   strip.addColorStop(0,'#0b1935eb');strip.addColorStop(.5,'#0b1935bd');strip.addColorStop(1,'#0b193500');
   round(117,ty-72,590,68,22,strip);
   ink(enemyBoss?'赤鬼':start?'山道伏兵':'夜行众',enemyBoss?271:start?322:295,ty-39,51,W,I,6);
   meter('enemy',152,ty-7,857,47,enemyBoss?.96:.95);
   portrait(enemyBoss?6:'road.mask',123,ty-3,151);
   const actorScale=Math.min(1,fh/1290);
   function puppet(k,x,py,w,ground=true,alert=false){
    const key=k.includes('.')?k:'art.'+k,r=sprites[key];
    let y=Y+py*fh,h=w*r[4]/r[3];
    if(ground){
     const oval=(a,b,co,stroke,l)=>{let p=new Path2D();p.ellipse(x,y-6,a,b,0,0,Math.PI*2);draw(p,co,stroke,l)};
     oval(w*.36,w*.045,'#28192899');
     if(alert){
       shadow(()=>oval(173,42,'#ff503d5c','#ff351b',24),0,'#ff3111',24);
       oval(173,42,null,'#fff4c3',9)
     }
    }
    put(key,x-w/2,y-h+6,w,h)
   }
   const scale=actorScale;
   if(enemyBoss){
    puppet('fan',83,.81,294*scale);
    puppet('tank',199,.911,336*scale);
    puppet('oni',917,.953,563*scale);
    const cutW=592*scale,cutY=Y+fh*.528;
    put('battle.airslash',460-cutW/2,cutY,cutW);
    center('art.boost',544,Y+fh*.699,485*scale);
    center('road.dust',848,Y+fh*.977,206)
   }else{
    puppet('fan',133,.816,345*scale);
    puppet('tank',364,.801,356*scale);
    if(start){
     puppet('rogue',904,.768,343*scale);
     puppet('road.rush',805,.949,385*scale);
     center('road.dust',916,Y+fh*.943,260)
    }else{
     puppet('road.brace',796,.791,295*scale);
     puppet('rogue',989,.765,302*scale);
     puppet('road.rush',1002,.975,339*scale);
     puppet('road.recoil',684,.967,267*scale,true,true)
    }
    const dashW=516*scale,tx=start?295:535-dashW*.46;
    puppet('dash',tx,.981,dashW);
    if(!start){
     const cy=Y+fh*.798;
     center('v10.combofire',536,cy,383*scale);
     g.save();g.translate(536,cy);g.scale(scale*.66,scale*.66);
     shape('M-23 -24L-65 -111 -8 -29 57 -207 17 -28 157 -99 36 -3 116 94 16 32 4 137 -11 26 -127 97 -34 4 -130 -24Z',W,'#ffb300',3);
     g.restore()
    }
   }
   if(start){
     if(!st.noText)center(wave===5?'battle.boss':'battle.wave'+wave,540,Y+fh*.431,S?651:731)
   }else if(!boss){
     if(!st.noText){
       paintedCombo(st.combo??8,21,Y+fh*.445,st.combo&&String(st.combo).length>1?457:398);
       center('battle.warning',768,Y+fh*.467,611)
     }
   }else{
     // Each ragged edge is a black keyline with an ivory cut edge, independent of the skill logo.
     g.save();g.translate(540,Y+fh*(S?.362:.352));g.rotate(-.089);
     const plate=new Path2D('M-593 -155 L-402 -155 -424 -144 -45 -156 -70 -143 554 -156 589 150 217 151 250 139 -84 151 -59 140 -590 154Z');
     draw(plate,I,W,23);draw(plate,null,I,12);
     clip(plate,()=>fill('art.strip',-582,-188,1164,377,.5,.51));draw(plate,null,I,7);
     g.restore();
     if(!st.noText)center('battle.awakentitle',773,Y+fh*(S?.436:.425),603)
   }

   round(0,fy+107,1080,H-fy,0,N);rail('art.deck',-6,fy,1092,Z-fy+21,'vertical',.27,.135);
   if(st.cleanDeck)return;
   const q=fy+(S?84:94);
   [1,2,0].forEach((n,i)=>{
    const x=189+i*273;
    g.save();g.filter='hue-rotate(-76deg) brightness(1.13) saturate(1.6)';
    meter('ally',x+12,q-20,196,40,[.97,.89,.96][i]);
    g.restore();portrait(n,x,q,105)
   });
   const e=fy+(S?165:184);
   center('road.charge',545,e,654);
   const available=start?4:boss?5:3;
   g.save();g.beginPath();g.rect(231,e-23,available*100+8,46);g.clip();center('road.glow',545,e,646);g.restore();
   for(let i=1;i<6;i++){
     let x=237+100*i;
     shape('M'+x+' '+(e-20)+'l-20 40',null,'#082441',5)
   }
   icon('road.energy',240,e,99);
   let cy=fy+(S?334:370),a=S?231:262;
   [1,2,0].forEach((n,i)=>{
    let x=237+i*303,spent=!boss&&!start&&!i,next=!boss&&!start&&i===1;
    let fn=()=>slot(boss?'battle.fightingface':n,x,cy,a,next);
    if(spent){fade(fn);center('road.spent',x,cy,a*.96)}else fn();
    if(next)shadow(()=>icon('road.cursor',x,cy-a*.461,75),0,G,13);
    if(i!==2)icon('detail.chain',x+151,cy,44)
   });
   [40,1040].forEach(x=>put('art.tassel',x-45,fy+149,90));
   put('v10.battleframe',32,Z-235,1016);
   const spinTop=Z-280,mid=spinTop+132;
   action('spin',540,mid,792,264,()=>{
    shadow(()=>put('art.spin',144,spinTop,792),5);
    if(st.hide?.includes('art.spin'))return;
    if(!st.noText)fit('battle.spinword',540,spinTop+76,333,110);
    center('detail.counter',540,spinTop+161,180);
    ink('×'+(st.cost??1),540,spinTop+161,46,W,null,0,'sans',140)
   })
 }
 function pauseTabs(info,t){
   for(const i of [0,1]){
     const on=i===Number(info),cx=i?748:332;
     action(i?'right':'left',i?755:325,t+452,430,148,()=>{
       g.save();
       const x=on?cx+(i?11:-11):cx;
       g.translate(x,t+(on?461:457));if(!i)g.scale(-1,1);
       center(on?'guide.tabOn':'guide.tabOff',0,0,on?454:410);
       g.restore();
       ink(i?'战斗说明':'忍者列表',x,t+(on?455:458),on?68:59,D,'#301915',on?2.8:1.6,'kai',326)
     })
   }
 }
 function instructions(t){
   const red='#ba2020',text='#17121c';
   // Typeset by ink baseline. Highlighted words and numbers stay on the same line.
   function sentence(y,parts){
     g.save();g.textAlign='left';g.textBaseline='alphabetic';let x=147;
     for(const part of parts){
       const mark=part[0]==='*',s=mark?part.slice(1):part;
       const size=mark?(/[0-9]/.test(s)?51:45):42;
       g.font=gameTextFont('sans',size);const m=g.measureText(s);
       if(mark)x+=4;
       if(s.startsWith('「'))x-=20;
       if(trace)letters.push([s,size,'sans',x+m.width/2,t+y]);
       if(!st.noText){g.fillStyle=mark?red:text;g.fillText(s,x,t+y+14)}
       x+=m.width+(mark?5:0)-(s.endsWith("」")?17:0)
     }
     g.restore()
   }
   for(const [heading,dy,h] of [['连续五波',505,350],['从左到右',855,318],['三连觉醒',1173,359]]){
     nine('trim.inset',103,t+dy,874,h);
     center('guide.section',540,t+dy+49,888);
     ink(heading,325,t+dy+49,59,P,'#fff6d9',1.5,'kai',265)
   }
   sentence(623,['本关共','*5','波敌人，前','*4','波为杂兵，']);
   sentence(672,['第','*5','波将出现强敌','*赤鬼','！']);
   const y=t+770;
   for(let i=0;i<4;i++){center('guide.mask',202+125*i,y,108);if(i<3)round(257+125*i,y-2,14,6,2,text)}
   for(let i=0;i<3;i++)circ(650+i*17,y+1,6,D);
   g.save();g.translate(699,y);shape('M-5 -22L16 0 -5 22Z',D);g.restore();
   center('guide.oni',833,t+744,210);center('guide.attention',921,t+658,77);
   sentence(974,['按队伍顺序从左到右自动释放技能。']);
   const head=(n,x,cy,a)=>{
     circ(x,cy,a/2,'#ffe182','#181420',4);
     const r=a*.441,p=circ(x,cy,r,P);
     clip(p,()=>fill(face(n),x-r*1.13,cy-r*1.03,2.22*r,2.23*r,.5,.36));
     draw(p,null,I,3)
   };
   const mid=t+1086;
   [1,2,0].forEach((n,i)=>{
     head(n,204+176*i,mid,148);
     if(i<2){g.save();g.translate(292+176*i,mid);shape('M-10 -11L10 0 -10 11Z',D);g.restore()}
   });
   center('guide.arrow',706,mid,100);
   center('guide.burst',866,mid-6,185);center('guide.attention',938,mid-84,74);
   sentence(1286,['同一名忍者连续','*3','次释放技能，']);
   sentence(1336,['可触发','*「觉醒」','，大幅强化下一次技能！']);
   const end=t+1446;
   for(let i=0;i<3;i++){
     head(0,198+191*i,end,141);
     if(i<2)center('guide.spark',294+191*i,end,59)
   }
   center('guide.arrow',699,end,79);
   center('guide.flare',853,end-13,190);
   g.save();g.translate(852,end-1);g.scale(.95,.95);
   const cut=new Path2D('M-91 46L-71 24 -87 14 -72 4 -94 -18 -78 -25 -81 -56 -52 -54Q7 -106 64 -48Q98 -22 85 11L91 18L68 22 51 52 24 65 -12 65 -57 47Z');
   clip(cut,()=>fill('battle.fightingface',-93,-81,184,157,.5,.46));
   draw(cut,null,'#322138',3);g.restore()
 }
 // Spell ids follow battle.js. One label, description, sprite and value for both lists.
 const learnedByScreen={'10L':[],'10C':['fire','guard'],'09R':['fire','guard','sun','fortune']};
 const tomes={
   fire:   {name:'余烬',icon:'art.fire',lines:['普攻点燃目标。'],wash:'flame'},
   bolt:   {name:'引雷',icon:'art.bolt',lines:['每4次普攻落雷。']},
   guard:  {name:'铁壁',icon:'art.ice',lines:['全队减伤'],value:'22%'},
   sun:    {name:'红莲天火',icon:'art.lotus',lines:['技能召唤火雨。'],wash:'rain'},
   moon:   {name:'镜花水月',icon:'art.luna',lines:['技能回复10点','公共查克拉。']},
   star:   {name:'百鬼夜行',icon:'art.demon',lines:['每7连击召唤分身。']},
   fortune:{name:'转运',icon:'tome.fortune',lines:['连续未中'],value:'2/3',wash:'wind'}
 };
 function tomeLine(s,cy,value){
   // Place punctuation after the highlighted value, retaining a common optical baseline.
   let x=440;
   g.save();g.textAlign='left';g.textBaseline='alphabetic';
   function run(word,px,color){
     g.font=gameTextFont('sans',px);
     const m=g.measureText(word);
     if(trace)letters.push([word,px,'sans',x+m.width/2,cy]);
     if(!st.noText){g.fillStyle=color;g.fillText(word,x,cy+17)}
     x+=m.width
   }
   run(s,49,D);
   if(value){x+=10;run(value,57,'#b62019');x+=3;run('。',49,D)}
   g.restore()
 }
 function tomeRow(key,y,choice=false){
   const {name,icon:img,lines,value,wash}=tomes[key],long=name.length>2;
   const height=choice?(S?258:284):236;
   nine('tome.paper',80,y-height/2,920,height);
   const side=choice?(S?268:288):246;
   fit(img,252,y,302,side);
   if(choice)icon('glyph.next',943,y,96);
   else if(key==='guard')center('recap.shield',901,y+4,146);
   else if(wash)center('tome.'+wash,883,y+5,177);
   const w=long?362:278;
   const titleY=y-(lines.length>1?65:choice?51:44);
   center(long?'tome.long':'tome.short',428+w/2,titleY,w);
   ink(name,428+w/2,titleY-1,long?65:69,D,'#261617',2.2,'kai',w-55);
   lines.forEach((line,i)=>tomeLine(line,y+(lines.length>1?23:choice?51:44)+i*55,value))
 }
 function pause(){
   const book=id==='09R',info=id==='09C',t=popup(book?'本局秘卷':'战斗暂停',book&&st.tomeOrigin?1240:1776,1,-13);
   center('guide.stagePlate',540,t+356,552);
   if(book){
     const acquired=learnedByScreen[st.tomeOrigin||'09R'];
     legend('已习得',478,t+356,55,172);
     ink(acquired.length,600,t+356,74,'#ffda37',I,4,'count',58);
     legend('卷',660,t+356,55,66);
     acquired.forEach((key,i)=>tomeRow(key,t+570+i*268));
     plateKey('resume','继续战斗',540,t+559+268*acquired.length,'art.goldedge',676,101);
     return
   }
   legend('月下山道 · 第5/5波',540,t+355,48,456);
   pauseTabs(info,t);
   if(info)instructions(t);
   else [2,0,1,8].forEach((n,i)=>{
     const y=t+651+i*244;
     panel(85,y-118,910,236);
     portrait(n,217,y,204);black(names[n],407,y-54,57);slot(skill(n),849,y-25,141);
     paper(['不动阵','烈火斩','樱吹雪','狐火'][i],850,y+69,42,194);
     if(i!==3){meter('ally',333,y-4,399,39,1);paper(['3680 / 3680','3120 / 3120','2860 / 2860'][i],530,y+58,40)}
     else paper('—',529,y+34,44)
   });
   plateKey('retreat','撤退',297,t+1635,'v10.ivorykey',399,88);
   plateKey('resume','继续战斗',750,t+1635,'art.goldedge',471,87)
 }
 function tomeHeight(empty){return S?1460:1584}
 function scrolls(){
  const rare=id==='10C',empty=id==='10R',h=tomeHeight(empty),t=Z-h-38;
  rail(rare?'v10.bloodframe':'v10.spellframe',1,t,1078,h,'vertical',.255,.175);
  if(empty){
   const bookY=t+(S?508:538),tagY=t+(S?879:953);
   center('recap.foxBook',540,bookY,S?816:906);
   center('recap.emptyInk',540,tagY,898);
   ink('尚未习得秘卷',540,tagY-2,109,'#fff6dc','#22141a',10,'kai',731);
   const noteY=tagY+(S?125:139);
   for(let x of [157,923])center('recap.dash',x,noteY,90);
   paper('击败本波敌人后可选一卷',540,noteY,56,663,'#151119');
   const keyW=S?823:878,btnY=t+h-264;
   action('resume',540,btnY,keyW,keyW*317/954,()=>{
     center('art.spin',540,btnY,keyW);
     ink('继续战斗',540,btnY-20,S?140:149,'#2c1010','#44130b',6,'kai',keyW*.72)
   });return
  }
  if(rare)ink('禁术现世',540,t+248,148,'#ffdd65',D,17,'kai',719);
  else ink('秘卷三选一',540,t+245,139,D,'#34181a',5,'kai',782);
  const options=rare?['sun','moon','star']:['fire','bolt','guard'];
  options.forEach((key,i)=>{
    const y=t+(S?489:517)+i*(S?282:305);
    action('tome'+i,540,y,920,S?258:284,()=>tomeRow(key,y,true))
  });
  const bottom=t+h-159;
  action('library',540,bottom,790,150,()=>{
    center('tome.learned',540,bottom,790);
    const names=learnedByScreen[id].map(k=>tomes[k].name).join(' · ');
    legend('已习得  '+(names||'暂无'),540,bottom-4,64,576)
  })
 }
 // All positions are in 1080 units relative to the top of the tiled roof.
 function recapStats(t,win){
   const inkBlack='#191116',red='#a41d20';
   const count=(v,x,y,px,limit)=>ink(v,x,y,px,red,null,0,'count',limit);
   const label=(s,x,y,px=45)=>paper(s,x,y,px,220,inkBlack);
   const cy=t+188;
   center('recap.stat',311,cy,425);
   center('recap.stat',752,cy,451);
   label('最高',200,cy,46);count(win?36:18,320,cy-3,91,128);label('连击',441,cy,46);
   label('累计伤害',635,cy,44);count(win?12800:9200,849,cy-2,71,224);
   center('recap.divider',540,t+250,858);
   const y=t+297;
   for(const [i,[key,n,unit]] of [['转盘',win?8:6,'次'],['觉醒',win?2:1,'次'],['秘卷',4,'卷']].entries()){
     const x=246+i*294;
     label(key,x-60,y,44);count(n,x+34,y-2,76,66);label(unit,x+94,y,44);
     if(i!==2)round(x+146,y-32,2,64,1,'#8a5434')
   }
 }
 function firstClear(t){
   nine('trim.inset',106,t+400,868,262);
   center('recap.first',540,t+391,492);ink('首次通关',540,t+389,62,W,'#661d19',3,'kai',337);
   const rewards=[['money.ticket','抽卡券',6],['skill.scroll','卷轴',3],['money.coin','铜钱',600],['money.ruby','红玉',100]];
   rewards.forEach(([img,name,n],i)=>{
     const x=222+i*212;
     center('recap.reward',x,t+539,192);
     icon(img,x,t+490,img==='money.ticket'?152:117);
     paper(name,x,t+568,42,191,'#1e1012');num('×'+n,x,t+617,49,178,'#100e15')
   })
 }
 function remainingBoss(t){
   const health=.12;
   center('recap.divider',540,t+364,852);
   const x=192,y=t+519;
   circ(x,y,89,'#ffdb70','#1a1121',4);circ(x,y,81,I,'#fff9d4',2);
   center('guide.oni',x,y-4,177);
   paper('赤鬼剩余生命',448,t+469,50,325,'#170e14');
   const cy=t+545;
   center('recap.track',559,cy,538);
   // Reveal only the live portion of the fill. Both ends of the track keep their radius.
   g.save();g.clip(round(299,cy-17,520*health,34,11));center('recap.life',559,cy,520);g.restore();
   num(Math.round(health*100)+'%',911,cy-4,67,146,'#a41d20')
 }
 function outcome(){
   const win=id==='11L',t=Z-(S?960:1018);
   const field=win?'v10.bridgefield':'v10.nightfield';
   put(field,0,win?Math.min(0,Y-95):Math.min(0,Y-130),1080);
   if(!win){
     // Keep the skyline and the distant silhouette visible. Seat the actors on the bridge.
     const railY=t-489;
     g.save();g.translate(0,railY);g.scale(1080/363,1080/363);
     const rail=new Path2D('M0 257L25 261 25 256 29 252 25 246 28 239Q40 227 54 240L54 247 49 253 53 256 53 261Q181 268 309 261L309 256 314 252 309 245 311 239Q325 227 339 240L339 247 334 253 338 256 338 261 363 257V640H0Z');
     g.translate(0,-257);
     clip(rail,()=>put(field,0,0,363));g.restore()
   }
   const deckY=t+650,span=Math.max(1120,Math.ceil((H-deckY+4)*1120/390));
   put('recap.floor',540-span*.5,deckY,span);
   center('recap.stage',540,Y+101,714);
   ink('月下山道 · 第5/5波',554,Y+101,51,W,I,4,'kai',447);
   if(win){
     const a=S?1060:1198;
     put('recap.cheerPose',540-a/2,Y+165,a);
     center('recap.confetti',540,Y+513,1060)
   }else{
     const a=S?951:1015;
     shadow(()=>put('recap.restPose',531-a/2,t-232-a*sprites['recap.restPose'][4]/sprites['recap.restPose'][3],a),12,'#11162f93',9)
   }
   const cy=t-123;
   center(win?'recap.goldWash':'recap.blueWash',540,cy+8,1076);
   if(!st.noText)center(win?'recap.victoryMark':'recap.defeatMark',win?514:544,cy-5,win?761:827);
   if(win){
     g.save();g.translate(966,cy+14);g.rotate(-.13);
     center('v10.combatseal',0,0,155);g.rotate(-.21);ink('胜',0,1,82,W,'#fff3d5',2,'kai',96);g.restore()
   }
   shadow(()=>put('art.result',3,t,1074));center('art.moon',540,t+47,109);
   for(const x of [56,1024])put('art.tassel',x-30,t+90,60);
   recapStats(t,win);
   const buttons=t+(S?831:850);
   if(win){
     firstClear(t);
     plateKey('return','返回关卡',237,buttons,'art.jade',396,71,true);
     plateKey('again','挑战下一关',744,buttons,'art.goldedge',587,86)
   }else{
     remainingBoss(t);
     key('return','返回关卡',171,buttons,'jade');
     key('level','培养忍者',492,buttons,'jade');
     plateKey('again','再战一次',863,buttons,'finish.again',422,81)
   }
 }
 // Shared dark nameplates. Each run is drawn only once, with its own colour.
 function gearCaption(name,level,x,y,namePx,levelPx,gap){
   const value='+'+level;
   g.save();g.font=gameTextFont('kai',namePx);const a=g.measureText(name).width;
   g.font=gameTextFont('enhance',levelPx);const b=g.measureText(value).width;g.restore();
   ink(name,x-(b+gap)/2,y,namePx,P,I,5,'kai',a+1);
   ink(value,x+(a+gap)/2,y-1,levelPx,'#ffe16a',I,5,'enhance',b+1)
 }
 function trainStat(y){
   center('trim.statRow',540,y,844);
   statIcon('攻击',224,y,65);paper('攻击',338,y,51);
   ink('18',566,y,62,D,null,0,'count');center('trim.gain',702,y,64);
   ink('27',835,y,66,green,null,0,'count')
 }
 function trainMaterial(i,y,selected){
   const tag='+'+(i+1);
   action('mat'+i,540,y,858,160,()=>{
    nine('trim.inset',118,y-77,844,154);
    if(selected)center('trim.choice',540,y,858);
    center('trim.material',225,y,126);center('mount.steel',221,y-4,102);
    round(217,y+11,62,42,16,'#251633ec');
    ink(tag,248,y+31,39,'#ffeb8d',I,3,'count',58);
    paper('风魔手里剑',425,y,44,228);
    ink(tag,589,y,49,I,null,0,'count',75);
    ink(i?'×1':'×2',752,y,56,I,null,0,'count',100);
    center(selected?'trim.picked':'trim.empty',888,y-6,96)
   })
 }
 function train(){
   const max=id==='17R',ask=id==='06R',t=popup(ask?'确认强化':'忍具养成',max?1440:1516,0,max?113:0);
   if(max){
    put('fx.toast.ink',117,t-326,846);icon('status.check',250,t-257,92);ink('强化成功 +12',594,t-257,84,G,I,5)
   }
   const q=ask?404:max?428:441;
   if(!max)center('v10.gearburst',540,t+q,ask?503:597);
   shadow(()=>fit(gearImg(max?18:12),540,t+q,max?801:507,max?382:ask?312:381),7);
   if(!max&&!ask)portrait(0,245,t+550,182);
   if(ask){
    center('trim.inkShort',333,t+620,411);
    center('trim.inkShort',747,t+620,411);
    ink('风魔手里剑',332,t+619,60,P,I,5,'kai',325);
    ink('+2',631,t+619,68,W,I,5,'enhance',90);
    center('trim.gain',746,t+619,64);
    ink('+3',855,t+619,70,'#aafa3c',I,5,'enhance',92)
   }else{
    center('trim.inkName',540,t+704,652);
    gearCaption(max?'青枫披风':'风魔手里剑',max?12:2,540,t+703,72,83,23)
   }
   if(max){
    statIcon('生命',349,t+821,76);black('生命',482,t+821,72);num('+720',691,t+821,80,217,green);
    paper('强化进度   12/12',540,t+930,53);
    stars(540,t+1035,6,610,6);stars(540,t+1144,6,610,6);
    main(null,'✓ 已满级',t+1300,true);center('trim.laurel',316,t+1296,82);g.save();g.translate(763,t+1296);g.scale(-1,1);center('trim.laurel',0,0,82);g.restore()
   }else if(ask){
     trainStat(t+721);
     line(175,t+810,730,'#b9875666');
     center('trim.materialBar',540,t+810,496);legend('强化材料',540,t+807,55,268);
     for(let i=0;i<2;i++)trainMaterial(i,t+942+i*168,i===(st.material??0));
     icon('money.coin',359,t+1231,72);
     paper('铜钱消耗：',539,t+1231,44,232);
     ink('400',706,t+1231,56,green,null,0,'count',126);
     plateKey('close2','取消',310,t+1354,'v10.ivorykey',360,78);
     plateKey('ok','确认强化',722,t+1354,'art.sun',432,76)
   }else{
     trainStat(t+815);
     nine('trim.inset',118,t+871,844,143);
     paper('强化进度',241,t+906,43);
     ink('2/12',404,t+906,48,D,null,0,'count',128);
     for(let i=0;i<12;i++){
       const drawStar=()=>icon('symbol.star',199+62*i,t+971,56);
       if(i<2)drawStar();else{g.save();g.globalAlpha=.55;fade(drawStar);g.restore()}
     }
     nine('trim.inset',144,t+1027,792,196);
     line(174,t+1124,732,'#956d478c');
     ['mount.steel','money.coin'].forEach((key,i)=>{
       const y=t+1077+i*96;fit(key,226,y,79,79);
       costLine(i?'铜钱':'闲置同名忍具',308,y,899,y,i?12800:3,i?400:1,!!i,true)
     });
     main('ok','强化',t+1347,false,false,114)
   }
 }
 function stages(){
   base('summon');wallet();
   const end=Z-(S?256:290),top=Y+205,step=(end-top-28)/6,h=S?222:249;
   ['月下山道','枫林古寺','迷雾渡口','赤焰山门','幽影回廊','天守之巅'].forEach((s,i)=>{
    const cy=Math.round(top+(i+.5)*step),y=cy-h/2;
    action('stage'+i,540,cy,1000,h,()=>{
     const area=new Path2D();
     for(const [x,v] of [[49,39],[79,9],[1001,9],[1031,39],[1031,h-39],[1001,h-9],[79,h-9],[49,h-39]])area.lineTo(x,y+v);
     area.closePath();
     clip(area,()=>fill('road.scene'+(i+1),48,y+8,984,h-16,.82,.5));
     nine(i===1?'road.focus':'road.frame',40,y,1000,h);
     center('road.paper',297,cy+13,485);
     ink(s,296,cy+13,89,'#160f10','#241719',2.4,'kai',384);
     if(i===0){
      g.save();g.translate(897,cy+48);g.rotate(-.16);
      center('road.clear',0,0,200);legend('已通关',-2,-1,49,166);center('road.tick',76,-52,92);g.restore()
     }else icon(i===1?'road.next':'trim.lock',938,cy,i===1?110:91)
    })
   });nav(4)
 }
 function team(){
  const pet=id==='16L',adjust=id==='07R',extra=S?0:84;
  let y=popup(pet?'选择通灵兽':adjust?'调整阵容':'月下山道',pet||adjust?1660:1876+extra,1,pet||adjust||S?0:61);
  if(!adjust&&!pet){
   const shift=extra/2;
   clip(round(114,y+261,852,426+shift,27,N),()=>fill('road.ogre',114,y+261,852,426+shift,.54,.4));
   center('road.seal',216,y+410,140);
   ink('赤',217,y+370,80,W,'#ffeecf',2.2,'kai',97);ink('鬼',209,y+448,80,W,'#ffeecf',2.2,'kai',97);
   const row=(s,cy)=>{center('road.clouds',540,cy,847);ink(s,540,cy,73,D,'#391e13',2.6,'kai',298)};
   row('出战小队',y+737+shift);
   const score=y+831+shift;
   center('road.power',540,score,571);center('road.swords',376,score,71);
   legend('战力',484,score,59,127);ink('2680',648,score,71,'#ffec5d',I,5,'enhance',183);
   [2,0,1,8].forEach((n,i)=>{
    const x=204+i*224,cy=y+994+shift;
    action('team'+i,x,cy+30,219,274,()=>{
     slot(n,x,cy,209);ink(['前排','中排','后排','通灵兽'][i],x,cy+133,55,D,'#331915',2,'kai',200);
     line(x-63,cy+166,126,'#963223b3')
    })
   });
   row('通关奖励',y+1214+shift);
   ['money.ticket',item(22),'money.coin'].forEach((n,i)=>{
     const x=254+i*286,cy=y+1363+extra*.78;
     nine('trim.inset',x-112,cy-103,224,206);
     if(i!==2)icon(n,x,cy-13,161);
     else for(const [dx,dy] of [[-38,4],[35,4],[1,-41]])icon(n,x+dx,cy+dy,105);
     ink(['×1','×3','×600'][i],x+(i===2?23:52),cy+66,51,I,W,8,'count',162);
     paper(['抽卡券','卷轴','金币'][i],x,cy+134,45)
   });
   main('go','开始战斗',y+1644+extra,false,false,119)
  }else{
   let d=pet?521:379;
   for(let i=0;i<(pet?4:6);i++){
    let x=pet?120+i%2*431:125+i%2*429,cy=y+(pet?396:217)+Math.floor(i/2)*d,w=pet?386:371;
    action('pick'+i,x+w/2,cy+d/2,w,d-5,()=>{
     card((pet?8:0)+i,x,cy,w,pet?400:360,2,false,i===(st.pick||0));
     if(pet)stars(x+w/2,cy+441,4,310)
    })
   }
   if(!pet){
     const cy=y+1427;
     center('trim.formation',540,cy,820);
     ink('当前出战：',303,cy,46,D,null,0,'sans',237);
     ink(names[st.pick??0],477,cy,47,'#ba2020',null,0,'sans',108);
     ink('位置：',690,cy,46,D,null,0,'sans',147);
     center('trim.position',834,cy,146);
     ink(st.position||'中排',834,cy-1,45,W,null,0,'sans',124)
   }
   main('go',pet?'确认出战':'出战',y+(pet?1529:1559),false,!pet,pet?90:88)
  }
 }
 return render
}
