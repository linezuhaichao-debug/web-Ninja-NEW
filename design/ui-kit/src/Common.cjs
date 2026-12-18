module.exports=kit=>{
const {I,N,S,M,W,V,R,G,J,B,U,A,d,circle,rect,group,flip,repeat,add,F}=kit;
const themes={
 gold:['#8b3817','#c36818','#ffad18',G,'#ffe545',W,'#fffce3'],
 teal:['#10253b','#073e50','#065361','#0e6872','#10616b','#63dad1','#c4fff0'],
 ink:[I,N,'#172442',N,'#35456b',S,M],
 paper:['#673929','#b08363','#e4c098','#f7dfb9',W,'#fff9df','#fffef0'],
 red:['#54162b',V,'#bc2432','#dd372f',R,'#ff9860',W],
 muted:[I,N,'#33435e',S,'#566e94','#94afbf','#d8e6ed']
};
function cutpath(w,h,a,b,k){
 let L=a,T=a,D=h-b,X=w-a;
 return 'M'+(L+k)+' '+T+'H'+(X-k)+'L'+X+' '+(T+k)+'V'+(D-k)+'L'+(X-k)+' '+D+'H'+(L+k)+'L'+L+' '+(D-k)+'V'+(T+k)+'Z'
}
function bevel(w,h,theme,k,style='key'){
 const [dark,low,middle,base,top,light,hi]=themes[theme],edge=style==='tab'?5:4,depth=style==='tab'?9:style==='key'?9:5;
 const face=(a,b,c,col,stroke,t)=>d(cutpath(w,h,a,b,Math.max(2,c)),col,stroke,t);
 const rim=style==='plaque'?G:light;
 let r=face(4,4,k,dark,I,6)+face(6,depth+3,k-2,low,I,3)
  +face(7,depth+5,k-3,light)+face(10,depth+8,k-5,middle)
  +face(13,depth+11,k-7,base,dark,2)
  +face(15,depth+14,k-9,top);
 r+=d('M7 '+(k+6)+'L'+(k+5)+' 6H'+(w-k-7)+'L'+(w-k-17)+' 10H'+(k+9)+'L11 '+(k+10)+'V'+(h-k-depth-12)+'L7 '+(h-k-depth-6)+'Z',rim);
 r+=d('M'+(k+8)+' 7H'+(k+28)+'L'+(k+18)+' 10H'+(k+5)+'L7 '+(k+9)+'V'+(k+17)+'L5 '+(k+14)+'V'+(k+4)+'Z',hi);
 r+=d('M'+(w-12)+' '+(k+14)+'V'+(h-depth-k-8)+'l-'+(k-4)+' '+(k-4)+'H'+(k+8)+'l6 -4H'+(w-k-13)+'L'+(w-16)+' '+(h-depth-k-12)+'Z',middle);
 if(theme==='teal'||theme==='gold'){
  r+=group('',d('M17 '+(k+9)+'L'+(k+9)+' 17H'+(w*.5)+'L'+(w*.15)+' 24H'+(k+12)+'L18 '+(k+18)+'Z',light)+d('M'+(w-19)+' '+(h-depth-k-9)+'l-'+(k-8)+' '+(k-8)+'H'+(w*.31)+'L'+(w*.63)+' '+(h-depth-23)+'H'+(w-k-15)+'Z',low),.48)
 }
 if(style==='plaque')r+=face(8,10,k-3,'none',G,3)+face(12,14,k-5,'none',I,2);
 if(style==='tab')r+=d('M16 '+(k+9)+'l'+(k-8)+' -'+(k-8)+'H'+(w-k-11)+'l-5 3H'+(k+10)+'Z',light);
 return r;
}
function cloud(){
 return d('M4 46 Q6 35 15 34 C7 23 9 12 22 8 C35 3 48 12 45 25 C43 35 31 36 28 30 Q26 25 31 22 Q29 28 35 27 Q42 21 34 16 Q21 10 19 23 C17 35 34 43 52 33 L54 47 L6 48Z','#e48517','#c76712',1.7)+
 d('M3 43Q8 30 16 33C5 13 25 1 39 11C25 6 18 15 18 21Q16 33 34 35Q42 36 53 30L54 39Q32 46 18 37L15 42Z','#ffcb32')+
 d('M13 23Q12 8 27 8Q40 7 45 18Q35 7 23 12Q16 15 13 23M18 30Q28 44 51 31Q44 39 29 38Z',W)
}
function goldKey(w,h,dim=false){
 const [dark,low,mid,base,top,lit,hi]=themes[dim?'muted':'gold'],r=36;
 let q=rect(5,5,w-10,h-11,r+15,dark,I,6)+rect(7,7,w-14,h-19,r+12,mid,low,4)
 +rect(9,6,w-18,h-25,r+9,lit,dark,3)+rect(14,10,w-28,h-34,r+7,base,hi,4)
 +rect(19,16,w-38,h-45,r+1,mid,dark,2.6)+rect(21,17,w-42,h-52,r,top);
 q+=d('M25 47Q27 17 58 17H'+(w-60)+'Q'+(w-29)+' 17 '+(w-24)+' 48L'+(w-35)+' 37Q'+(w-43)+' 26 '+(w-61)+' 26H61Q35 25 25 47Z',lit);
 q+=d('M12 40Q19 8 58 7L52 13Q21 14 12 40M21 51L28 33L37 29L29 45Z',hi);
 if(!dim)q+=d('M37 43L72 26H'+(w*.68)+'L'+(w*.36)+' 40L104 36Z','#fff283')+d('M24 69L42 41L82 36L56 46Z',W)+d('M28 '+(h-66)+'Q55 '+(h-39)+' 107 '+(h-46)+'L'+(w-90)+' '+(h-47)+'L'+(w-28)+' '+(h-60)+'Q'+(w-38)+' '+(h-33)+' '+(w-62)+' '+(h-35)+'H62Q35 '+(h-36)+' 28 '+(h-66),'#ffcc23');
 if(!dim)q+=flip(w,group('translate(16 '+(h-79)+') scale(.80 .85)',cloud()));
 return q
}
function round(w,theme){
 const [dark,lo,mid,base,top,light,hi]=themes[theme],r=w/2;
 return circle(r,r,r-4,dark,I,6)+circle(r,r-3,r-7,G)+circle(r,r-4,r-12,lo,I,4)+circle(r,r-6,r-16,top)
 +d('M13 61Q22 13 71 9Q30 17 13 61',W)+d('M33 41Q43 23 62 23L47 31Z',light)
}
function surface(w,h,navy=false){
 let c=navy?[I,N,S,G,I,N]:[I,N,S,G,'#a06139',W];
 let p='';
 [4,9,13,19,23,28].forEach((a,i)=>p+=d(cutpath(w,h,a,a,39-i*4),c[i],i===0?I:null,6));
 p+=d(cutpath(w,h,33,33,17),'none',navy?S:'#f0ce98',4)+d(cutpath(w,h,39,39,13),'none',navy?M:'#fff9e9',2);
 let pin=d('M10 42L42 10L35 30L28 28L30 36Z',G,I,2)+d('M21 31L40 12L30 26Z',W);
 p+=flip(w,pin)+group('translate(0 '+h+') scale(1 -1)',flip(w,pin));
 return p;
}
function helper(f,id,theme,k,opt={}){
 let [w,h]=F[f].master;
 add(id,f,opt.refs||'03C 05R',bevel(w,h,theme,k,opt.style),{state:opt.state||'normal',text:opt.text||[31,20,31,25]})
}
add('btn.cta.gold','cta','03C 04C 07C 12L',goldKey(744,180),{text:[72,36,72,48]});
add('btn.cta.locked','cta','17R',goldKey(744,180,true),{state:'disabled',text:[72,36,72,48]});
for(let [name,pal,state] of [['primary','gold'],['jade','teal'],['cancel','paper'],['danger','red'],['locked','muted','disabled']])
 helper('action','btn.action.'+name,pal,22,{refs:'05C 05R 09L 11R 13R',state});
helper('tab','btn.tab.idle','teal',18,{style:'tab',refs:'03L 03C 03R 05L 04L 04C',text:[36,24,36,36]});
helper('tab','btn.tab.active','gold',18,{style:'tab',refs:'03L 03C 03R 05L 04L 04C',state:'selected',text:[36,24,36,36]});
add('btn.tab.point','status','03C 05L',d('M7 28H89L48 70Z',G,I,5)+d('M11 29H85L48 62Z',W)+d('M19 28H77L48 54Z','#ffe545'),{state:'selected'});
helper('utility','btn.utility.ink','ink',20,{style:'plaque',refs:'03L 16R'});
helper('hud','btn.hud.ink','ink',17,{style:'plaque',refs:'08L',text:[27,15,27,18]});
for(let c of ['ink','red','gold'])add('btn.round.'+c,'round','05R 06C 14R',round(144,c));
for(let on of [false,true])add('btn.switch.'+(on?'on':'off'),'switch','14R',rect(4,5,256,97,43,on?'#08644f':S,I,6)+rect(10,10,244,85,38,'none',on?J:M,4),{state:on?'selected':'normal'});
add('btn.switch.thumb','status','14R',circle(48,49,40,G,I,4)+circle(48,45,37,W));
add('panel.dialog.paper','panel.dialog','05R 06C 06R 09L 09C 12C 13R 15L',surface(984,1920));
add('panel.dialog.night','panel.dialog','10C',surface(984,1920,true));
helper('plate.title','plate.title.night','ink',29,{refs:'05R 14C',style:'plaque',text:[84,30,84,36]});
helper('plate.title','plate.title.red','red',29,{refs:'10C',style:'plaque',text:[84,30,84,36]});
add('deco.moon','knob','01 05L 09L',d('M117 11 C191 34 198 129 135 166 C72 203 3 154 12 85Q19 34 63 22Q25 96 96 105Q161 104 117 11Z','#b45221',I,7)+d('M120 16C195 43 182 145 111 159C41 176 -16 79 59 27Q32 96 96 109Q166 104 120 16Z',G,'#ffed91',4)+d('M15 89Q20 46 58 28L37 54L31 83ZM128 24Q161 41 167 68L155 55Z',W)+d('M28 113Q86 185 162 97Q155 145 106 155Q53 164 28 113',A));
add('deco.tassel','charm','05R 09L',d('M87 9L91 58',G,I,14)+d('M87 7L91 58',G,G,7)+d('M69 65Q50 92 47 163L66 159L76 173L100 163L133 170Q130 112 108 69Z',R,I,6)+d('M54 159L78 81L68 150L91 116L78 165L110 153L101 96L129 165L95 160L77 170L66 155Z',V)+circle(89,50,23,R,I,6)+rect(65,65,49,17,5,G,I,5)+d('M72 46Q78 28 97 35L79 42Z',W),{pivot:[.5,1]});
Object.assign(kit,{cutpath,bevel,cloud,surface,goldKey,themes,helper})
}
