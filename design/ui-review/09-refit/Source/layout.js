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
 const icon=(id,x,y,w)=>put(id,x-w/2,y-w/2,w,w);
 function draw(p,fill,stroke,sw=3){if(fill){g.fillStyle=fill;g.fill(p)}if(stroke){g.strokeStyle=stroke;g.lineWidth=sw;g.stroke(p)}}
 function round(x,y,w,h,r,col,b,s){let p=new Path2D();p.roundRect(x,y,w,h,r);draw(p,col,b,s);return p}
 function circ(x,y,r,col,st,b){return round(x-r,y-r,r*2,r*2,r,col,st,b)}
 function ink(s,x,y,size,fill=W,edge=I,sw=6,font='brush',max=1024){
  g.save();g.translate(x,y);g.textAlign='center';g.textBaseline='middle';
  g.font=(font==='brush'?size+'px InkBrush':font==='num'?'italic 900 '+size+'px Cambria, serif':'900 '+size+'px "Microsoft YaHei"');
  let length=g.measureText(s).width;if(length>max)g.scale(max/length,1);
  if(trace){letters.push([s,size,font,+(g.getTransform().e).toFixed(1),+(g.getTransform().f).toFixed(1)]);if(st.noText){g.restore();return}}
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
 function nav(idx){const deck=Z-(S?256:290);
 const [wood,wx,wy,ww,wh]=sprites['nav.plinth'];
 const edge=deck-29;
 g.drawImage(wood,wx,wy,ww,wh*.39,-25,edge,1130,100);
 g.drawImage(wood,wx,wy+wh*.39,ww,wh*.61,-25,edge+99,1130,H-edge-81);
 
 for(let i=0;i<5;i++){
 const x=110+i*215,y=Z-(S?162:157),active=i===idx,name=['忍者','通灵兽','转盘','背包','战斗'][i],sw=i===1?192:162;
 shadow(()=>round(x-sw/2,Z-(S?99:86),sw,78,34,active?'#43231a':'#041f29d9',active?'#fff28a':null,4),0,active?'#ffdf1d':'#032535',active?27:3);
 const sym=['symbol.ninja','nav.fox','nav.summon','nav.bag','nav.battle'][i];
 let drawIcon=()=>icon(sym,x,y+(active?-8:0),active?189:168);
 if(active)shadow(drawIcon,0,'#fff931',36);
 shadow(drawIcon,active?0:6,active?'#ffea34':'#00000090',active?15:3);
 ink(name,x,Z-(S?60:47),active?62:55,active?'#fff586':W,I,7,'brush',sw-8);
 hot('nav'+i,i*216,deck,216,Z-deck);
 }
 }

 const pad=n=>String(n).padStart(2,'0'),face=n=>'face.'+pad(n),skill=n=>'skill.'+pad(n),item=n=>'item.'+n;
 let st,id,used,letters,log,trace,phase;
 const names=['赤影','雪樱','岩藏','夜蝶','雷牙','空山','赤鬼','炎虎','白焰','霜狼','青岚','金羽'];
 const paper=(s,x,y,px=48,w=940,col=D)=>ink(s,x,y,px,col,null,0,'sans',w);
 const black=(s,x,y,px=66,w=940,col=D)=>ink(s,x,y,px,col,col,1.6,'brush',w);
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
   const col=light?W:D;
   if(light)ink(s,x,y+1,px,col,I,8,'brush',w);
   ink(s,x,y,px,col,col,Math.max(2,px*.044),'brush',w)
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
 function main(k,s,y,dis=false,small=false){
   let w=small?504:744,h=w*sprites['art.cta'][4]/sprites['art.cta'][3];
   const fn=()=>{shadow(()=>put('art.cta',540-w/2,y-h/2,w),6,'#502114a0',4);black(s,540,y-5,small?64:90,w*.76)};
   if(dis)fade(fn);else action(k,540,y,w,h,fn,w,Math.max(144,h))
 }
 function panel(x,y,w,h){nine('art.inset',x,y,w,h)}
 function badge(s,x,y,w=380,h=90,dark=true){
  put(dark?'art.group':'art.label',x-w/2,y-h/2,w,h);
  if(dark)ink(s,x,y,Math.min(56,h*.65),P,I,5,'brush',w*.7);else black(s,x,y,h*.63,w*.7)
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
  put(red?'fx.warning':'fx.ink',x-w*.5,y-h*.5,w,h);ink(s,x,y,px,W,red?V:I,5,'brush',w*.78)
 }
 function hdr(title,y=Y+86,back='back',right='expand'){
  if(title)badge(title,540,y,544,145);
  for(let [x,k] of [[105,back],[975,right]])if(k)action(k,x,y,164,144,()=>{put('art.ring',x-91,y-59,182,118);icon('glyph.'+k,x,y,76)})
 }
 function title(t){
  let y=Y+286;
  for(let x of [282,798])put('art.tassel',x-35,y,70,205);
  shadow(()=>put('art.sign',215,y-99,650,207));
  icon('art.moon',332,y-62,115);ink(t,563,y+1,91,P,I,6,'brush',410)
 }
 function base(bg){put('bg.'+bg,0,(H-2520)/2,1080,2520)}
 function dim(){round(0,0,1080,H,0,'#080e27a0')}
 function exit(x,y){action('close',x,y,144,144,()=>{icon('art.token',x,y,112);icon('glyph.close',x,y,69)})}
 function popup(t,h=1310,mode=0,offset=0){
  let y=Math.round((Y+Z-h)/2)+offset;
  shadow(()=>nine('art.modal',40,y,1000,h),18,'#000616ba',19);
  if(mode===1)put('scene.eaves',-5,y-95,1090,235);
  else put('art.crown',1,y-41,1078,197);
  for(let x of [64,1016])put('art.tassel',x-41,y+85,82,261);
  shadow(()=>put(mode===1?'art.label':'art.group',128,y-47,824,208));
  if(mode===1)black(t,540,y+53,89,572);else ink(t,540,y+56,84,P,I,6,'brush',607);
  icon('art.moon',540,y-54,147);exit(935,y+54);
  return y
 }
 function dual(titles,idx,y,keys=['left','right']){
   titles.forEach((t,i)=>{let x=333+414*i,sel=i===idx; action(keys[i],x,y,404,156,()=>{
    shadow(()=>put(sel?'art.active':'art.idle',x-202,y-82,404),4);
    legend(t,x,y-2,66,344,!sel)
   })})
 }
 function hud(k,s,x,y,w=158){action(k,x,y,w,144,()=>{
   put('art.ring',x-w/2,y-50,w,100);
   if(s.startsWith('@'))icon('glyph.'+s.slice(1),x,y,67);else ink(s,x,y,52,P,I,4,'brush',w-20)
  })}
 function meter(type,x,y,w,h,f){
   put('bar.'+type+'.track',x,y,w,h);
   if(f)put('bar.'+type+'.'+({load:'progress',energy:'charge'}[type]||'hp'),x,y,w*f,h)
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
  let img=n<4?['art.aka','art.snow','art.rock','art.yomi'][n]:face(n);
  if(st.cleanDeck){put('art.card',x,y,w,h);return}
  let p=new Path2D();
  for(let [u,v] of [[.04,.22],[.5,.066],[.96,.22],[.96,.91],[.9,.96],[.1,.96],[.04,.91]])p.lineTo(x+w*u,y+h*v);
  p.closePath();
  if(pick)shadow(()=>draw(p,G,G,18),0,'#ffeb1b',39);
  clip(p,()=>{put(img,x+6,y+h*.073,w-12,h*.837);if(locked)round(x,y,w,h,0,'#080f29ba')});
  shadow(()=>put('art.card',x,y,w,h),5);
  if(locked)icon('status.lock',x+w*.5,y+h*.52,110);
  let cy=y+h*.845;
  if(kind===2){
   badge(names[n],x+w/2,cy,w*.86,87,false);
   if(pick)icon('rate.check',x+w-61,cy-31,101);return
  }
  round(x+17,cy-45,w-34,92,18,'#171325ed',G,4);
  ink(names[n],x+w*.221,cy,62,W,I,4,'brush',w*.32);
  if(!kind)ink('Lv.'+[8,8,8,6,5,1][n],x+w*.50,cy+1,46,P,I,3,'num',88);
  stars(x+w*(kind?.69:.777),cy,locked?0:kind?[3,2,2,1][n-8]:[3,4,5,4,3,1][n],w*(kind?.47:.374));
  if(n<3||n===8){g.save();g.translate(x+w-79,y+71);g.rotate(-.17);put('art.seal',-87,-43,173,88);ink('出战',0,0,47,W,V,3);g.restore()}
 }
 function collection(){
   let pets=id==='02C',end=Z-(S?256:290),a=Y+392,d=(end-a-24)/3;
   base('collection');title(pets?'通灵兽 4/5':'忍者 5/6');
   for(let i=0;i<(pets?5:6);i++){
    let n=pets?[8,9,10,11,7][i]:i,w=pets&&i===4?671:505,x=w===671?204:24+527*(i%2),y=a+Math.floor(i/2)*d;
    action('card'+i,x+w/2,y+d/2,w,d-6,()=>card(n,x,y,w,d-1,+pets,n===7||n===5))
   }
   nav(+pets);wallet()
 }
 function loot(n,x,y,d,lv,header){
  let color=['#9260b3','#e7a044','#d85248','#525eb5','#3281c1','#8a59b6'][[12,14,13,15,19,18].indexOf(n)]||N;
  round(x-d*.46,y-d*.46,d*.92,d*.92,d*.114,color,I,5);
  clip(round(x-d*.45,y-d*.45,d*.9,d*.9,d*.10),()=>{g.save();g.globalAlpha=.32;put('fx.cast.speed',x-d*.5,y-d*.47,d,d);g.restore()});
  if(n)shadow(()=>icon(item(n),x,y,d*.86),6);
  else icon('glyph.plus',x,y,d*.44);
  icon('art.slot',x,y,d);
  if(lv)ink('+'+lv,x+d*.26,y-d*.26,d*.2,G,I,7,'num');
  if(header!=null)portrait(header,x-d*.315,y-d*.307,d*.39)
 }
 function bag(){
  base('bag');let mat=id==='06L',end=Z-(S?256:290),top=Y+165,d=end-top-2;
  shadow(()=>put('art.stage',-8,top,1096,d));
  ink('背包',540,top+d*.091,88,P,I,8);
  let yy=top+d*.22;dual(['忍具','养成道具'],+mat,yy);
  let row=(end-yy-127)/3;
  if(!mat){
   for(let j=0;j<2;j++){
    let y=yy+148+j*row*1.48;
    badge(j?'闲置':'装备中',540,y,397,85);
    for(let i=0;i<3;i++){
     let k=j*3+i,x=244+i*296,cy=y+202;
     action('item'+k,x,cy+27,285,369,()=>{
      loot([12,14,13,15,19,18][k],x,cy,281,[2,3,2,3,1,1][k],j?null:i);stars(x,cy+79,5,202);
      badge(['风魔手里剑','翠竹扇','赤胴甲','鸣雷刀','霜华兜','青枫披风'][k],x,cy+163,293,81)
     })
    }
   }
  }else{
   for(let j=0;j<3;j++){
    let y=yy+143+j*(row-30);
    badge(['修行卷轴','忍者碎片','通灵兽碎片'][j],300,y,391,87);
    if(!j){
     icon(item(22),301,y+146,263);brush('×18',371,y+213,204,81,false,52);
     black('修行卷轴',681,y+81);paper('用于忍者升级的修行道具，',710,y+149,42,462);paper('可提升忍者等级。',669,y+204,42,395)
    }else{
     let list=j===1?[0,1,2,3]:[8,9,10,11];
     list.forEach((n,i)=>{
      let x=209+i*220;slot(n,x,y+135,187);
      icon('status.star',x-62,y+195,57);paper(names[n]+' ×'+[32,17,24,9,28,12,7,5][(j-1)*4+i],x,y+250,42,208)
     })
    }
   }
  }
  nav(3);wallet()
 }
 function up(label,a,b,y){
  round(100,y-37,880,73,20,'#a7572726');
  paper(label,211,y,48);num(a,414,y,58,191,D);black('→',584,y,68,104,'#9a5519');num(b,762,y,58,190,green);black('↑',892,y,56,60,green)
 }
 function cost(x,y,name,ico,counts){
  if(ico.startsWith('face'))slot(ico,x,y,150);else icon(ico,x,y,158);
  paper(name,x+194,y-32,43,215);num(counts,x+194,y+31,52,214,green)
 }
 function details(){
  const i=['03L','03C','03R','05L'].indexOf(id),tab=Z-181,py=tab-(S?817:875),hw=Math.min(1284,(py-Y+45)*1.017);
  base('profile');put('art.hero',542-hw/2,py+124-hw*.99,hw);
  hdr('');brush('赤影',540,Y+87,437,147,true,87);
  brush('赤影',176,py-90,401,188,false,119);brush('强攻',456,py-116,281,99,true,57);
  put('art.label',326,py-70,212,74);num('Lv.8',431,py-32,48,127,D);round(540,py-69,219,67,19,'#172437dd');stars(649,py-38,3,205,3);
  shadow(()=>put('art.page',1,py,1078,tab-py+9),6);
  let y=py+(S?164:188);
  if(!i){
    for(let j=0;j<2;j++){
      let a=y+55+j*133;panel(95,a-63,890,126);icon(j?'skill.01':'nav.battle',186,a,88);
      black(j?'生命':'攻击',357,a,63);num(j?'316':'82',786,a,77,240,D)
    }
    let cy=tab-249;slot(skill(0),262,cy,312);brush('烈火斩',686,cy-103,535,112,true,71);
    paper('对全场造成 200%',685,cy+15,54);paper('攻击伤害。',615,cy+92,54)
  }else if(i===3){
    badge('忍具装配',540,y+12,621,132);
    black('攻击   82',314,y+104,57);black('生命   316',780,y+104,57);
    for(let j=0;j<2;j++){
     let x=j?765:315,cy=tab-302;
     action('gear'+j,x,cy+30,420,469,()=>{
      loot(j?0:12,x,cy,350);if(j)icon('status.dot',x+126,cy-126,67);
      badge(j?'护具':'风魔手里剑 +2',x,tab-123,406,94)
     })
    }
  }else{
   let r=i===1?[['等级',8,9],['攻击',82,88],['生命',316,340]]:[['星级',3,4],['攻击',82,95],['生命',316,366]];
   r.forEach((a,j)=>up(...a,y+j*82));
   badge(i===1?'升级消耗':'进阶消耗',540,y+249,368,81);
   cost(206,y+371,i===1?'修行卷轴':'赤影碎片',i===1?item(22):face(0),i===1?'12 / 3':'20 / 3');
   cost(642,y+371,'铜钱','money.coin',i===1?'12800 / 800':'12800 / 1500');
   main('confirm',i===1?'确认升级':'确认进阶',tab-117)
  }
  tabbar(i)
 }
 function spirit(){
  const wolf=id==='04R',adv=id==='04C',y=Z-(S?978:1030);
  base('river');
  put('art.rockbase',-79,y-286,1238,447);
  fit(wolf?'art.tiger':'art.fox',615,(y+Y+102)/2,1038,y-Y-173);
  hdr('通灵兽收藏');
  badge(wolf?'炎虎':'白焰',157,Y+271,250,115,false);
  if(!wolf)brush('3 阶',143,Y+380,240,105,true,62);
  put('nav.plinth',-29,y,1138,H-y+12);put('art.crown',-99,y-69,1278,172);
  for(let i of [45,1035])put('art.tassel',i-37,y+27,74,209);
  icon('art.moon',540,y+14,104);
  shadow(()=>nine('art.modal',24,y+221,1032,Z-y-223));
  dual(['详情','进阶'],+adv,y+145);
  let cy=y+373;
  if(adv){
    black('阶级',314,cy,77);num('3  →  4',667,cy,96,430);
    up('威力',179,215,cy+128);
    cost(204,cy+271,'白焰碎片',face(8),'5 / 2');cost(642,cy+271,'铜钱','money.coin','12800 / 900')
  }else{
    if(wolf){badge('未获得',540,cy-40,403,90);icon('status.lock',424,cy-40,57)}
    black('威力',411,cy+(wolf?60:0),70);num(wolf?180:179,639,cy+(wolf?60:0),93);
    panel(95,cy+123,890,242);slot(skill(wolf?7:8),236,cy+241,230);
    black(wolf?'焚天啸':'狐火',562,cy+200,73);paper(wolf?'烈焰冲击敌人，造成高额伤害。':'对敌人造成伤害。',644,cy+290,46,578)
  }
  main('confirm',wolf?'前往转盘':adv?'确认进阶':'设为出战',Z-141)
 }

 function render(name,w=390,h=844,opts={}){
   st=opts;id=name;trace=true;phase='页面';used=new Set;letters=[];log=[];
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
   function layer(bg,fn){phase='底页';let t=id;id=bg;let save=st;st={...st,down:''};route();id=t;st=save;hits=[];phase='浮层';if(!st.bare){dim();fn()}}
   function route(){
    if(id==='01')summon();
    else if(['02L','02C'].includes(id))collection();
    else if(['02R','06L'].includes(id))bag();
    else if(id.startsWith('03')||id==='05L')details();
    else if(id.startsWith('04'))spirit();
    else if(['05C','05R','17C'].includes(id))layer('05L',gear);
    else if(['06C','06R','17R'].includes(id))layer('02R',train);
    else if(id==='07L')stages();
    else if(id.startsWith('07')||id==='16L')layer('07L',team);
    else if(id.startsWith('08'))battle();
    else if(id.startsWith('09'))layer('08C',pause);
    else if(id.startsWith('10'))layer('08R',scrolls);
    else if(id.startsWith('11'))outcome();
    else if(id.startsWith('16')||id==='14L')full();
    else if(id==='17L'){summon();if(!st.bare){g.save();g.translate(536,(Y+Z)/2+205);g.rotate(-.09);put('fx.warning',-474,-125,948,250);icon('glyph.warn',-300,0,119);ink('抽卡券不足',45,0,103,W,V,9);g.restore()}}
    else if(/^1[23]/.test(id)&&!st.bare){
      phase='底页';
      if(id.startsWith('12')){
       st.resultSheet=true;summon();delete st.resultSheet;hits=[];phase='浮层';prize()
      }else{
       base('summon');put('scene.duo',61,Y-75,976);
       let [pic]=sprites['cabinet.clean'];g.drawImage(pic,40,16,1170,1219,-63,Y+435,1206,Z-Y-355);
       put('pool.cord',130,Y-12,54,147);put('pool.plate',75,Y+123,147,149);fit('pool.icon',149,Y+205,95,89);
       dim();phase='浮层';supply()
      }
    }else layer('01',()=>{if(id.startsWith('14'))settings();else exchange()})
   }
   try{route()}catch(e){throw Error(id+' '+e.message+' '+e.stack)}finally{pic.drawImage=draw}
   if(st.guide)for(let [k,x,y,a,b] of hits)round(x+2,y+2,a-4,b-4,17,'#41fadb39','#53e0b0',5);
   if(st.gray){let c2=document.createElement('canvas');c2.width=1080;c2.height=H;let ctx=c2.getContext('2d');ctx.filter='grayscale(1)';ctx.drawImage(c,0,0);c=c2}
   return {canvas:c,hits,used:[...used],letters,log,safe:[Y,Z]}
 }

 function gear(){
  if(id==='05R'){
   let t=popup('转移忍具',1385);
   icon(item(14),540,t+386,488);badge('翠竹扇 +3',540,t+629,578,112);
   portrait(1,303,t+842,274);portrait(0,777,t+842,274);
   black('→',540,t+842,144,155,V);paper('原武器将放回背包',540,t+1057,53);
   key('close2','取消',303,t+1230,'sky');key('ok','确认转移',711,t+1230,'sun',2);return
  }
  let armor=id==='17C',t=popup(armor?'选择护具':'选择武器',1640);
  portrait(0,285,t+301,254);black(armor?'当前生命':'当前攻击',572,t+296,57);num(armor?'+0':'+18',823,t+293,71);
  badge('装备中',302,t+475,404,92);badge('闲置',302,t+(armor?858:1187),404,92);
  for(let i=0;i<3;i++){
   let x=222,y=t+(armor?[655,1041,1362]:[657,966,1375])[i];
   nine('art.ledgerline',95,y-141,890,282);loot((armor?[19,18,13]:[12,14,15])[i],x,y,234);
   black((armor?['霜华兜 +1','青枫披风 +1','赤胴甲 +1']:['风魔手里剑 +2','翠竹扇 +3','鸣雷刀 +2'])[i],603,y-78,54,441);
   if((!armor&&i<2)||(armor&&!i))portrait(armor?2:i,424,y+46,128);
   else paper((armor?['','生命 +60','生命 +45']:['','','攻击 +18'])[i],425,y+46,42,155);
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
   ink(s,x,y,px,W,V,3,'brush',w*.72)
 }
 function line(x,y,w,co='#91623c80'){round(x,y,w,3,1,co)}
 function chip(s,y,w=439,red=false){
    line(122,y,836,'#b98756');
    if(red){put('mark.bar',540-w/2,y-39,w,78);legend(s,540,y,48,w*.72,true)}
    else{
     g.save();g.translate(540,y);
     let a=w*.5;shape('M'+(-a)+' 0l32 -34H'+(a-32)+'L'+a+' 0l-32 34H'+(32-a)+'Z','#ffe8b8','#7f502b',3);g.restore();
     black(s,540,y,49,w-74)
    }
 }
 function token(id,x,y,d){icon('symbol.'+id,x,y,d)}
 function nineSymbols(x,y,w,h,which,example=false){
   let list=[[0,3,0,0,0,0,1,1,2],[2,0,3,1,2,0,0,1,2],[1,3,2,0,0,0,1,2,1]][which];
   let dx=w/3,dy=h/3,hi=!example&&which!==1;
   round(x,y,w,h,17,'#6c4730','#623519',5);
   for(let i=0;i<9;i++){
    let a=x+i%3*dx,b=y+(i/3|0)*dy;
    round(a+1,b+1,dx-2,dy-2,example?13:5,'#fff1cf','#673814',1.5);
    if(!example)token(['ninja','fox','blade','star'][list[i]],a+dx*.5,b+dy*.5,Math.min(dx,dy)*1.02);
   }
   if(hi)shadow(()=>put('mark.hit',x-18,y+dy*.87,w+36,dy*1.26),0,'#ffdd06',11);
   if(example){
    g.save();g.translate(x+w/2,y+h/2);g.rotate([0,Math.PI/2,-Math.PI/4][which]);
    let len=which===2?w*.96:w*.68;
    put('mark.starline',-len*.5,-8,len,16);g.restore();
    for(let j=-1;j<=1;j++)token('star',x+w/2+(which===1?0:j*dx),y+h/2+(which===0?0:which===2?-j*dy:j*dy),dx*1.02)
   }
 }
 function prize(){
  const record=id==='12R',win=id==='12L',sh=Z-Y,h=Math.round(sh*(win?.563:.594)),t=Y+Math.round(sh*(win?.213:.191));
  let frame=win?'art.prizeframe':'art.ledger';
  parchment(frame,6,t,1068,h);
  if(win){
    let aw=Math.min(946,(t-Y-82)*2.36);
    put('art.winners',540-aw/2,t+72-aw*.456,aw);
    icon('art.moon',568,t+63,95);
    legend('命中',348,t+200,140,288);
    put('art.redpaint',475,t+238,244,56);ink('1',575,t+203,208,'#cf2419',W,11,'num');
    legend('条线',786,t+201,134,289)
  }else{
    put('art.pout',327,t-142,464);if(!record)icon('art.moon',540,t+77,78);
    if(record){ink('转盘记录',540,t+164,128,'#fff1b9','#fff1b9',4,'brush',575);closeStamp(958,t+117,125)}
    else legend('未连线',540,t+182,147,549)
  }
  if(record){
    chip('最近 60 次',t+336,440,true);
    const r=(h-442)/3;
    for(let j=0;j<3;j++){
      let y=t+377+j*r,cy=y+r/2,win=j!==1;
      nine('art.ledgerline',88,y,904,r-5);
      nineSymbols(117,y+23,286,r-52,j);
      if(win)put('art.redpaint',435,y+14,209,81);
      else fade(()=>put('art.redpaint',435,y+14,209,81));
      ink('×'+[5,1,2][j],542,y+53,58,W,win?V:D,3,'num');
      black(win?'命中1条线':'未连线',800,y+55,51,282);
      line(659,y+94,279);
      put('mark.chevron',438,cy+9,57);
      if(win){
        let a=Math.min(157,r*.53);slot(j?'art.rock':'art.snow',620,cy+36,a);
        if(j)icon('art.stamp',620+a*.34,cy+36-a*.34,78);
        black(j?'岩藏碎片':'雪樱',834,cy+6,46,222);num(j?'×2':'×1',834,cy+65,52,172,D)
      }else black('—',759,cy+29,78,132,'#816b60')
    }return
  }
  if(win){
   const lineY=t+398,sy=t+Math.round(h*.515);
   chip('消耗5张抽卡券 · 共抽取5次',lineY,771);
   shadow(()=>round(208,sy-13,665,26,12,'#fffbed','#ffc117',7),0,'#ffce00',27);
   for(let x of [266,540,814]){
     put('mark.burst',x-149,sy-132,298);
     shadow(()=>token('ninja',x,sy,246),0,G,24)
   }
   const top=sy+133,rh=t+h-134-top;
   nine('art.ledgerline',91,top,898,rh);
   ['art.snow','art.aka','art.rock'].forEach((n,i)=>{
     let x=279+267*i,a=Math.min(rh*(i?.49:.60),i?193:254),cy=top+rh*.397;
     slot(n,x,cy,a,!i);
     if(!i){redLabel('新获得',208,top+15,49,256);black('雪樱',x,top+rh*.849,50)}
     else{icon('art.stamp',x+a*.39,cy-a*.39,71);black(i===1?'赤影碎片':'岩藏碎片',x,top+rh*.739,44);num('×2',x,top+rh*.889,42,138,D)}
   })
  }else{
   ['fox','blade','ninja'].forEach((k,i)=>{
     let x=265+275*i,y=t+h*.485;
     put('cell',x-133,y-151,266,302);token(k,x,y,254)
   });
   let y=t+h*.752;round(169,y-51,742,104,47,'#dfa25664');
   icon('money.ticket',315,y,164);black('消耗1张抽卡券',619,y,61)
  }
  action('ok',540,t+h-50,677,167,()=>{shadow(()=>put('art.cta',202,t+h-133,676));black(win?'收下':'返回转盘',540,t+h-59,win?112:89,503)})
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
    token(k,x,y(106),d);black(['忍者','狐面','手里剑','金星'][i],x,y(246),50);
    num(i===3?'4%':'32%',x,y(312),69)
   });
   chip('连线示例（九宫格）',y(397),567);
   ['横向连线','纵向连线','斜向连线'].forEach((s,i)=>{
    let x=238+i*302,d=Math.min(239,244*sy);
    nineSymbols(x-d/2,y(566)-d/2,d,d,i,true);
    paper(s,x,y(727),43,239)
   });
   for(let j=0;j<2;j++){
    let x=j?781:340,w=j?374:478,col=j?D:V;
    round(x-w/2,y(786),w,158*sy,20,j?'#977e633c':'#ff745a43',j?'#a59578':'#ee7955',2);
    round(x-w/2+3,y(789),w-6,152*sy,18,null,W,3);
    black(j?'未中':'至少命中一线',x,y(824),49,w-15,col);
    num(j?'30.20%':'69.80%',x,y(901),j?75:84,w-22,col)
   }
   chip('图标品质概率',y(1007),486);
   ['白','绿','蓝','紫','橙'].forEach((s,i)=>{
    let x=185+177*i,a=y(1063),w=169;
    const p=round(x-w/2,a,w,150*sy,23,'#fff6df');
    clip(p,()=>{round(x-90,a,180,150*sy,0,['#dad4cc33','#b0dc4a44','#65cfff3b','#d39aff42','#ff9c583c'][i]);
      round(x-90,a,180,68*sy,0,['#dcd3c5','#b6dc72','#8ed8ff','#d8b4ec','#ffbd6c'][i])});
    draw(p,null,'#624a38',2.7);black(s,x,y(1100),47);num(['54%','24%','12%','8%','2%'][i],x,y(1171),54,145,D)
   });
   g.save();g.globalAlpha=.2;put('art.redpaint',219,y(1274)-53,642,106);g.restore();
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
    base('summon');put('scene.leap',-137,Y+30,1354,Z-Y-378);
    put('scene.logo',-7,Z-784,1094,534);ink('正在载入…',540,Z-198,73,W,I,8);
    meter('load',102,Z-118,876,73,.61);return
   }
   const hero=id==='16C';base(hero?'profile':'river');
   if(hero){
    fit('art.akafull',537,(Z+Y)/2+54,1224,Z-Y-145);
    put('scene.eaves',-67,Z-135,1214,300);icon('art.moon',540,Z-57,177)
   }else{
    put('art.rockbase',-253,Z-692,1585,753);
    fit('art.fox',547,Z-992,1179,1228)
   }
   hdr('')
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
      let on=!st.mute;put('btn.switch.'+(on?'on':'off'),605,y-58,305,116);icon('btn.switch.thumb',on?848:667,y,115);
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
  put('art.label',242,t+638,596,123);
  black('持有',417,t+696,52);num(['12,800','680','30'][i],642,t+697,72,281);
  paper(['用于升级、进阶和强化。','首次通关和每日补给可获得红玉。','每转消耗与倍率相同的抽卡券。'][i],540,t+828,47,850);
  if(!i){
    paper('通关可获得铜钱。',540,t+901,47);
    plateKey('go','前往战斗',540,t+1060,'art.goldedge',676,85)
  }else{
    plateKey('daily','每日补给',540,t+961,'art.jade',432,75,true);
    plateKey('convert','100 红玉换 1 张券',540,t+1130,'art.goldedge',587,56)
  }
 }
 function battle(){
   let start=id==='08L',boss=id==='08R',fy=Z-(S?732:810),fh=fy-Y;
   base('river');let bw=Math.max(1200,(fh*.474+145)/(.666666-.18));
   put('scene.bridge',(1080-bw)/2,Y+fh*.526-bw*.18,bw);
   hud('pause','@pause',94,Y+76,144);hud(null,'月下山道',348,Y+76,312);hud(null,(boss?5:start?1:2)+'/5',604,Y+76,144);
   hud('speed',st.fast?'2×':'1×',767,Y+76,144);hud('auto',st.auto?'手动':'自动',964,Y+76,193);
   let ty=Y+249;round(101,ty-84,918,117,43,'#101328ca');ink(boss?'赤鬼':start?'山道伏兵':'夜行众',321,ty-48,54);
   meter('enemy',136,ty-16,893,54,boss?.73:.96);put('bar.enemy.guard',144,ty+34,boss?294:503,27);
   if(!boss){icon('hud.avatar',112,ty-7,184);clip(circ(112,ty-9,71,N),()=>put('art.rogue',-12,ty-88,355,291))}
   else portrait(6,112,ty,189);
   function puppet(k,x,py,w,ground=true,alert=false){
    let y=Y+py*fh,r=sprites['art.'+k],h=w*r[4]/r[3];
    if(ground){
     const oval=(a,b,co,stroke,l)=>{let p=new Path2D();p.ellipse(x,y-6,a,b,0,0,Math.PI*2);draw(p,co,stroke,l)};
     oval(w*.36,w*.052,'#28192899');
     if(alert){oval(w*.47,w*.09,'#ff503d66',W,18);oval(w*.47,w*.09,null,'#ff503d',10)}
    }
    put('art.'+k,x-w/2,y-h+6,w,h)
   }
   puppet('fan',132,.747,335);
   if(boss){
    puppet('tank',203,.899,430);puppet('oni',825,.957,573);puppet('dash',447,.797,414,false);
    put('art.boost',301,fy-639,577,555)
   }else{
    puppet('tank',364,.818,386);puppet('rogue',918,.764,329);
    puppet('rogue',821,.952,396,true,!start);puppet('dash',259,.963,480);
    if(!start)icon('fx.burst',515,fy-255,289)
   }
   g.save();g.translate(540,Y+fh*(boss?.422:.374));g.rotate(-.086);
   if(start){put('fx.ink',-490,-124,980,254);ink('第一波',0,-2,205,W,I,12)}
   else if(!boss){
    put('fx.ink',-570,-139,478,285);ink('8',-425,0,225,G,I,16,'num');ink('连击',-251,0,89);
    put('fx.warning',-97,-52,645,203);icon('glyph.warn',28,48,97);ink('前排遇袭',265,43,87,W,V,8)
   }else{
    let p=new Path2D('M-600 -144 L606 -170 L574 153 L-573 166Z');
    draw(p,I,G,20);clip(p,()=>fill('art.strip',-615,-171,1231,348));
    put('fx.ink',-76,9,646,166);ink('觉醒 · 烈火斩',223,82,89,G,I,9,'brush',573)
   }g.restore();
   round(0,fy+107,1080,H-fy,0,N);put('art.deck',-6,fy,1092,Z-fy+41);
   if(st.cleanDeck)return;
   let q=fy+95;[1,2,0].forEach((n,i)=>{
    let x=125+i*315;meter('ally',x+17,q-21,213,46,[.94,.79,.9][i]);portrait(n,x,q,112)
   });
   let e=fy+150;meter('energy',212,e,659,62,start?.51:boss?1:.73);
   put('bar.energy.ticks',212,e,659,62);icon('status.energy',215,e+31,94);
   let cy=fy+(S?346:373),a=S?228:270;
   [1,2,0].forEach((n,i)=>{
    let x=237+i*303,spent=!boss&&!start&&!i,next=!boss&&!start&&i===1;
    let fn=()=>slot(boss?0:n,x,cy,a,next);
    if(spent){fade(fn);icon('status.spent',x,cy,a*.87)}else fn();
    if(next)icon('status.cursor',x,cy-a*.45,79);
    if(i!==2)icon('glyph.next',x+151,cy,56)
   });
   [40,1040].forEach(x=>put('art.tassel',x-45,fy+149,90,291));
   action('spin',540,Z-145,864,288,()=>{
    shadow(()=>put('art.spin',108,Z-289,864,288));
    if(st.hide?.includes('art.spin'))return;
    black('转动',540,Z-190,117);round(425,Z-135,230,74,40,'#771d20',G,4);ink('× 1',540,Z-102,53,P,V,2,'num')
   })
 }
 function pause(){
  let book=id==='09R',info=id==='09C',t=popup(book?'本局秘卷':'战斗暂停',1638,1);
  badge(book?'已习得 4 卷':'月下山道 · 第 2/5 波',540,t+210,706,102);
  if(!book)dual(['忍者列表','战斗说明'],+info,t+370);
  if(info){
   [['连续五波','共五波敌人，击败赤鬼即可通关。'],['从左到右','按头像顺序，依次释放技能。'],['三连觉醒','同一忍者连续释放三次即可觉醒。']].forEach(([name,txt],i)=>{
    let y=t+492+i*313;
    panel(84,y,912,301);black(name,302,y+57,61);paper(txt,527,y+128,46,798);
    for(let j=0;j<4;j++){
     let x=273+j*179;
     if(j===3)slot([6,skill(0),'art.aka'][i],x,y+221,141);
     else{portrait([7,[1,2,0][j],0][i],x,y+220,124);icon('glyph.next',x+90,y+221,59)}
    }
   })
  }else{
   [2,0,1,8].forEach((n,i)=>{
    let y=t+(book?421:588)+i*(book?276:238);
    panel(89,y-(book?131:112),902,book?262:224);
    if(book){
     fit(['art.fire','art.ice','art.lotus','art.bolt'][i],252,y,249,238);
     black(['余烬','铁壁','红莲天火','引雷'][i],603,y-47,65);paper(['普攻点燃目标。','全队减伤 22%。','技能召唤火雨。','每四次普攻落雷。'][i],644,y+47,46,550)
    }else{
     portrait(n,219,y,210);black(names[n],410,y-42,58);slot(skill(n),852,y-21,146);
     paper(['不动阵','烈火斩','樱吹雪','狐火'][i],850,y+76,40,194);
     if(i!==3){meter('ally',338,y,397,39,1);paper(['3680 / 3680','3120 / 3120','2860 / 2860'][i],523,y+66,38)}
     else paper('通灵兽',448,y+40,46)
    }
   })
  }
  if(book)main('resume','继续战斗',t+1503);
  else{key('retreat','撤退',302,t+1500,'sky');key('resume','继续战斗',715,t+1500,'sun',2)}
 }
 function scrolls(){
  let rare=id==='10C',empty=id==='10R',t=Z-1390;
  shadow(()=>nine('art.modal',21,t,1038,1365));
  put('art.crown',0,t-121,1080,184);icon('art.moon',540,t-54,161);
  for(let x of [42,1038])put('art.tassel',x-39,t,78,273);
  if(empty){
   fit('scene.empty',540,t+438,911,832);brush('尚未习得秘卷',540,t+831,871,164,false,93);
   paper('击败本波敌人后可选一卷',540,t+986,53);main('resume','继续战斗',t+1187);return
  }
  if(rare)brush('禁术现世',540,t+155,934,208,true,122);
  else black('秘卷三选一',540,t+154,112);
  const a=['余烬','引雷','铁壁','红莲天火','镜花水月','百鬼夜行'],b=['普攻点燃目标','每 4 次普攻落雷','全队减伤 22%','技能召唤火雨','技能回复 10 点查克拉','每 7 连击召唤分身'];
  for(let i=0;i<3;i++){
    let y=t+415+i*298,n=i+(rare?3:0);
    action('tome'+i,540,y,894,279,()=>{
     panel(81,y-139,918,278);
     fit('art.'+['fire','bolt','ice','lotus','luna','demon'][n],254,y,322,301);
     brush(a[n],617,y-56,435,109,i===0,62);paper(b[n],646,y+56,47,469);icon('glyph.next',912,y,67)
    })
  }
  action('library',540,t+1241,750,146,()=>badge(rare?'已习得  余烬 · 铁壁':'已习得  暂无',540,t+1241,759,139))
 }
 function outcome(){
   let win=id==='11L',t=Z-978;
   base(win?'field':'dusk');
   put(win?'scene.victory':'scene.defeat',-51,t-805,1182,795);badge('月下山道 · 第 5/5 波',540,Y+111,832,165);
   g.save();g.translate(540,t-134);g.rotate(-.074);
   put('fx.ink',-528,-141,1056,304);ink(win?'战斗胜利':'战斗败北',0,4,185,win?G:W,I,14);g.restore();
   shadow(()=>put('art.result',3,t,1074,724));icon('art.moon',540,t+49,116);
   for(let x of [50,1030])put('art.tassel',x-34,t+90,68,212);
   black('最高连击',236,t+222,53);num(win?36:18,418,t+217,83);
   black('累计伤害',619,t+222,53);num(win?12800:9200,862,t+217,73);
   paper(win?'转盘 8 次    ｜    觉醒 2 次    ｜    秘卷 4 卷':'转盘 6 次    ｜    觉醒 1 次    ｜    秘卷 4 卷',540,t+327,46,852);
   if(win){
    badge('首次通关',540,t+415,476,89);
    ['money.ticket',item(22),'money.coin','money.ruby'].forEach((s,i)=>{
      let x=219+i*214;icon(s,x,t+538,179);num(['×6','×3','×600','×100'][i],x,t+644,52)
    })
   }else{
    portrait(6,236,t+519,246);black('赤鬼剩余生命',583,t+462,55);meter('enemy',384,t+531,451,57,.12);num('12%',911,t+559,64)
   }
   if(win){
    plateKey('return','返回关卡',237,t+843,'art.jade',396,68,true);
    plateKey('again','挑战下一关',744,t+843,'art.goldedge',587,81)
   }else{
    key('return','返回关卡',171,t+844,'jade');
    key('level','培养忍者',492,t+844,'jade');
    plateKey('again','再战一次',863,t+844,'finish.again',422,74)
   }
 }
 function train(){
   let max=id==='17R',ask=id==='06R',t=popup(ask?'确认强化':'忍具养成',1440,0,max?113:0);
   if(max){
    put('fx.toast.ink',132,t-326,816,146);icon('status.check',272,t-257,89);ink('强化成功 +12',588,t-257,74,P,I,5)
   }
   let q=ask?391:427;
   shadow(()=>icon(item(max?18:12),540,t+q,max?590:527),10);
   if(!max)portrait(0,255,t+564,185);
   badge(max?'青枫披风 +12':ask?'风魔手里剑 +2 → +3':'风魔手里剑 +2',540,t+677,779,124);
   if(max){
    black('生命   +720',540,t+821,73,582,green);
    paper('强化进度   12/12',540,t+930,53);
    stars(540,t+1035,6,610,6);stars(540,t+1144,6,610,6);
    main(null,'✓ 已满级',t+1300,true)
   }else{
    up('攻击',18,27,t+800);
    if(ask){
     [0,1].forEach(i=>{
      let y=t+945+145*i,sel=i===(st.material??0);
      action('mat'+i,540,y,812,145,()=>{panel(126,y-72,828,144);loot(12,207,y,126);
       paper('风魔手里剑 +'+(i+1),480,y,46,380);num(i?'×1':'×2',744,y,51);
       round(827,y-39,78,78,14,sel?G:'#f8ddb9',D,4);if(sel)icon('rate.check',866,y,94)
      })
     });
     paper('铜钱消耗   400',540,t+1202,44);
     key('close2','取消',299,t+1315,'sky',1);key('ok','确认强化',709,t+1315,'sun',2)
    }else{
     paper('强化进度   2/12',303,t+901,43);
     stars(540,t+984,2,823,12);
     cost(197,t+1134,'闲置同名忍具',item(12),'3 / 1');cost(633,t+1134,'铜钱','money.coin','12800 / 400');
     main('ok','强化',t+1313)
    }
   }
 }
 function stages(){
   base('summon');wallet();title('月隐之境');
   let end=Z-(S?256:290),y=Y+405,d=(end-y-35)/6;
   ['月下山道','枫林古寺','迷雾渡口','赤焰山门','幽影回廊','天守之巅'].forEach((s,i)=>{
    let cy=y+(i+.5)*d;
    action('stage'+i,540,cy,984,d-5,()=>{
     clip(round(66,cy-d/2+14,948,d-28,45),()=>{
      fill('bg.stage.0'+(i+1),49,cy-d/2,978,d);round(49,cy-d/2,978,d,0,i>=2?'#11152d68':'#10132819')
     });
     shadow(()=>nine('art.plate',37,cy-d/2,1006,d),4);
     ink(s,331,cy,74,W,I,10);
     if(i===0)badge('已通关',841,cy+19,296,89);else icon(i===1?'glyph.next':'status.lock',878,cy,105)
    })
   });nav(4)
 }
 function team(){
  const pet=id==='16L',adjust=id==='07R';
  let y=popup(pet?'选择通灵兽':adjust?'调整阵容':'月下山道',1660,1);
  if(!adjust&&!pet){
   clip(round(86,y+169,908,445,39,N),()=>{
     fill('bg.stage.01',86,y+169,908,445);put('scene.boss',93,y+140,911,481)
   });
   brush('赤鬼',245,y+264,301,125,true,65);
   badge('出战小队  2680',540,y+691,652,119);
   [2,0,1,8].forEach((n,i)=>{
    let x=211+i*219;
    action('team'+i,x,y+920,216,298,()=>{slot(n,x,y+871,209);paper(['前排','中排','后排','通灵兽'][i],x,y+1018,48)})
   });
   badge('通关奖励',540,y+1122,514,99);
   ['money.ticket',item(22),'money.coin'].forEach((n,i)=>{
     let x=267+i*273;panel(x-122,y+1185,244,221);icon(n,x,y+1282,184);ink(['×1','×3','×600'][i],x+38,y+1353,54,W,I,7,'num')
   });
   main('go','开始战斗',y+1522)
  }else{
   let d=pet?575:404;
   for(let i=0;i<(pet?4:6);i++){
    let x=pet?118+i%2*430:132+i%2*415,cy=y+181+Math.floor(i/2)*d,w=pet?407:390;
    action('pick'+i,x+w/2,cy+d/2,w,d-5,()=>{
     card((pet?8:0)+i,x,cy,w,pet?445:392,2,false,i===(st.pick||0));
     if(pet)stars(x+w/2,cy+488,4,319)
    })
   }
   if(!pet)paper('当前出战   '+names[st.pick||0]+'      位置   中排',540,y+1433,46);
   main('go',pet?'确认出战':'出战',y+1543,false,!pet)
  }
 }
 return render
}
