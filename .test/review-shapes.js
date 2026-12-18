const {ink:I,night:N,slate:S,mist:M,paper:P,wine:V,red:R,gold:G,jade:J,sky:C,violet:U,amber:O}=pigment;
const brush='毛笔',hei="'Microsoft YaHei'",num="Bahnschrift",ser="Georgia";
const args=new URL(location.href).searchParams;
const A=args.get('a')==='1',small=innerHeight<730, W=innerWidth,H=innerHeight,X=W/2;
let seed=4121;
function random(){seed=(seed*16807)%2147483647;return seed/2147483647}
const pick=a=>a[Math.floor(random()*a.length)];
const app=document.createElement('main');document.body.appendChild(app);app.style=`width:${W}px;height:${H}px;background:${A?I:P}`;
const put=(x,y,w,h,content='',css='')=>{let e=document.createElement('div');e.style=`left:${x}px;top:${y}px;width:${w}px;height:${h}px;${css}`;e.innerHTML=content;app.append(e);return e};
const ctr=(x,y,w,h,content='',css='')=>put(x-w/2,y-h/2,w,h,content,css);
const rect=(x,y,w,h,c,css='')=>put(x,y,w,h,'',`background:${c};${css}`);
const words=(x,y,t,z,c=A?P:I,f=hei,b=700,css='')=>ctr(x,y,0,0,t,`display:flex;justify-content:center;align-items:center;font:${b} ${z}px/1 ${f};color:${c};${css}`);
const label=(x,y,t,z,c,f=brush,css='')=>words(x,y,t,z,c,f,400,css);
const line=(x,y,dx,dy,c,w=1)=>rect(x,y,Math.hypot(dx,dy),w,c,`transform:rotate(${Math.atan2(dy,dx)}rad);transform-origin:left center`);
const circle=(x,y,w,c,css='')=>ctr(x,y,w,w,'',`background:${c};border-radius:100%;${css}`);
const svg=(w,h,s)=>`<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none">${s}</svg>`;
const poly=(p,f='none',s='none',w=1)=>`<path d="${p}" fill="${f}" stroke="${s}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
const dot=(x,y,r,f='none',s='none',w=1)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${s}" stroke-width="${w}"/>`;
const duo=(a,ac=50)=>a+`<g transform="translate(${ac*2} 0) scale(-1 1)">${a}</g>`;
const art=(x,y,w,h,src,id=0,cols=4,rows=4,css='')=>put(x,y,w,h,'',`background:url(../assets/${src}.png) no-repeat ${cols===1?0:(id%cols)*100/(cols-1)}% ${rows===1?0:Math.floor(id/cols)*100/(rows-1)}%/${cols*100}% ${rows*100}%;${css}`);
const dia=(x,y,d,c,css='')=>ctr(x,y,d,d,'',`background:${c};transform:rotate(45deg);${css}`);
const plate=(x,y,w,h,c,d=9,css='')=>rect(x,y,w,h,c,`clip-path:polygon(${d}px 0,100% 0,calc(100% - ${d}px) 100%,0 100%);${css}`);
function cut(x,y,w,h,c,k=8,css=''){
  rect(x,y,w,h,c,`clip-path:polygon(${k}px 0,calc(100% - ${k}px) 0,100% ${k}px,100% calc(100% - ${k}px),calc(100% - ${k}px) 100%,${k}px 100%,0 calc(100% - ${k}px),0 ${k}px);${css}`)}
function rim(x,y,w,h,c,fc,k=8,b=1){cut(x,y,w,h,c,k);cut(x+b,y+b,w-b*2,h-b*2,fc,k-b)}
function spot(x,y,w,h,c,r,css=''){return put(x,y,w,h,'',`background:radial-gradient(circle,${c} ${r*.28}px, transparent ${r*.30}px) 0 0/${r}px ${r}px;${css}`)}
function swipe(x,y,w,h,c,rot=0){
 let a=`M4 ${h*.15}L${w*.15} ${h*.04} L${w*.81} 0 L${w*.76} ${h*.04} L${w-3} ${h*.05} L${w*.97} ${h*.26} L${w} ${h*.25} L${w*.93} ${h*.81} L${w*.97} ${h*.78} L${w*.92} ${h*.94} L${w*.38} ${h} L${w*.46} ${h*.95} L2 ${h} L${w*.054} ${h*.88} L0 ${h*.89} L${w*.06} ${h*.21}Z`;
 let parts=poly(a,c);
 for(let i=0;i<29;i++){let f=random();let lx=w*.08-f*w*.05-random()*w*.065;let rx=w*(1.015-random()*.07-f*.05);let ly=h*f;let d=random()*h*.08;parts+=poly(`M${lx} ${ly} l${w*.12} ${-d} v${d*1.2}Z M${rx} ${ly} l-${w*.16} ${d*1.26} v-${d*1.2}Z`,c)}
 ctr(x,y,w,h,svg(w,h,parts),`transform:rotate(${rot}deg)`)
}
function motif(x,y,z,id,c,t=1.9,f='none',css=''){
 const m={
  gear:'M16 8.5a7.5 7.5 0 1 1 0 15a7.5 7.5 0 1 1 0-15 M16 3v4 M16 25v4 M3 16h4 M25 16h4 M7 7l3 3 M22 22l3 3 M7 25l3-3 M22 10l3-3 M16 14a2 2 0 1 1 0 4a2 2 0 1 1 0-4',
  odds:'M9 5h15c-3 0-3 4 0 5h5c0-3-1-5-4-5M7 8v15h15V9 M4 23h20v3c0 1-1 2-3 2H7q-3 0-3-3Z M11 14h7 M11 18h4 M7 10V8q0-2 3-3',
  log:'M4 16a12 12 0 1 0 3-8l-3 4 M3 5v8h7 M16 10v7l5 3',
  gift:'M3 11h26v6H3Z M6 17v11h20V17 M16 11v17 M16 11C1 12 6-2 13 6L16 11C31 12 26-2 19 6Z',
  task:'M25 9v18H7V5h12 M12 19l3 3 13-15 M12 10h6 M12 14h3',
  ninja:'M5 22L3 12 6 6l12-3 8 4 2 7-4 9-8 6-8-6Z M4 12l15-3 8 1M6 15l11 1 10-4M8 18l7 2 9-3M4 13l-3 7 4-2',
  fox:'M5 12L3 3l9 6h8l9-6-2 9 1 8-12 10L4 20Z M8 15l5 3-3 1Z M24 15l-5 3 3 1Z M16 11v3 M14 23h4',
  bag:'M9 4h14l-4 6q10 4 9 13c-1 7-23 7-24 0Q3 15 13 10Z M10 10h12M12 19l4-4 4 4-4 4Z',
  fight:'M3 3l7 3 15 16-3 3L6 10Z M19 26l8-8 M24 24l5 5 M21 14l6-5 2-6-6 2-5 6 M12 19l-5 6 3 1 6-6 M5 18l8 9 M8 24l-5 5',
  pause:'M11 8v16 M21 8v16',
  scroll:'M4 11c0-5 5-8 10-6L27 18q-4-2-8 2c-3 3-2 7 0 8L5 15Z M27 18c7 6-6 15-8 9q-1-5 4-6 3 0 1 3 M10 19q-1-6 7-10 M13 23l-2 6 5-4 2 4',
  auto:'M7 9a11 11 0 0 1 18 2l2 5 1-7 M27 16l-6-2 M25 23a11 11 0 0 1-18-2l-2-5-1 7 M5 16l6 2',
  ticket:'M2 10l24-6 4 18-24 6Z M13 15l4-4 3 4-3 5Z',arrow:'M6 10l10 10 10-10',next:'M12 8l8 8-8 8',
  star:'M16 1l4 10 11 4-11 4-4 12-4-12-11-4 11-4Z',
  coin:'M16 3a13 13 0 1 0 0 26a13 13 0 1 0 0-26M12 12h8v8h-8Z',
  ruby:'M2 11l6-7h16l6 7-14 17Z M3 11h25 M11 11l5 17 5-17-5-7Z',
  moon:'M21 2C9-1 0 11 5 21c6 13 22 8 24-3C19 25 10 10 21 2Z M24 5l1.6 4.4L30 11l-4.4 1.6L24 17l-1.6-4.4L18 11l4.4-1.6Z',
  logo:'M17 1l2 8 11 1-8 7 4 11-10-6-10 6 4-11-8-7 11-1Z',
  check:'M5 17l7 6 15-15'
 };
 ctr(x,y,z,z,svg(32,32,poly(m[id],f,c,t)),css)
}
function stamp(x,y,t,z=17,c=V,q=P,r=4){
 ctr(x,y,z,z*t.length-2,'',`transform:rotate(${r}deg);background:${c};border-radius:2px;outline:1px solid ${c};outline-offset:1px`);
 [...t].forEach((k,i)=>label(x-(i-(t.length-1)*.5)*1.5,y+(i-(t.length-1)*.5)*(z-2),k,z-2,q,brush,`transform:rotate(${r}deg)`))
}
function flare(x,y,z,c){ctr(x,y,z,z,svg(20,20,poly("M10 0L11.6 8.5 20 10 11.6 11.5 10 20 8.4 11.5 0 10 8.4 8.5Z",c)))}
function symbol(x,y,z,id,cs=''){
 let k;
 if(id==0){
 k=poly("M27 56L17 35 23 17 49 5 43 11 75 9 68 14 84 21 93 43 88 41 86 60 73 81 41 80Z",I,G,1.7)+
 poly("M21 38L28 20 45 10 42 16 61 12 41 24 58 22 31 34 80 17 63 25 75 23 50 32Z",S)+
 poly("M20 34Q62 15 85 23L90 36Q72 29 23 46Z",R)+poly("M18 41L5 31 19 29 12 23 38 34Z M19 42L4 57 24 51 14 62 39 45Z",R,I,2.6)+
 poly("M45 41L68 33 82 34 79 45 81 54 66 57 56 54 51 58Z",P)+poly("M51 42L68 48 78 42 69 52 64 51Z",I)+poly("M68 48L73 47 69 50Z",R)+
 poly("M35 44L17 54 27 54 9 77 29 72 20 87 52 83 74 92 69 84 92 80 80 73 89 71 72 60 52 55Z",R,I,2.6)+
 poly("M13 75L32 61 45 63 30 57 66 70 52 68 81 80 62 75 70 85 42 75 27 83 38 68Z",V)+poly("M18 70L34 54 65 65 38 60Z M55 66L72 64 82 70Z",O)+poly("M63 23l-7 8 6-2 4-6Z",P)
 }else if(id==1){
 k=duo(poly("M16 43L12 14 20 4 40 24 50 21 50 91 26 71 16 53Z",P,G,1.4)+poly("M17 16L20 10 36 29 28 26 22 38Z",V)+poly("M16 14L21 22 23 34Z",R)+poly("M18 54L34 62 30 56 46 70 51 87 30 71Z",M)+poly("M24 33L33 38 41 45 31 40Z M21 48L35 55 27 54 36 61 25 54Z M34 63L45 68 39 67 45 75Z",R)+poly("M25 44L42 50 46 57 34 54Z",I)+poly("M16 53Q2 59 10 70L5 85 14 80 18 72 13 74 17 60Z",R,I,1.5)+dot(13,57,4,G,I,1.5))+
 poly("M50 20L40 31 50 50 60 31Z",R)+poly("M50 24L45 32 50 41 55 32Z M46 72L54 72 50 77Z",V)+poly("M50 24L51 32 50 41 47 32Z",P)+poly("M45 72L55 72 50 77Z",I)
 }else if(id==2){
 k='';
 for(let i=0;i<4;i++)k+=`<g transform="rotate(${i*90+12} 50 50)">`+poly("M30 47L48 2 62 34 69 45 48 53Z",M,I,3)+poly("M32 46L48 3 46 29Z",P)+poly("M48 5L62 36 53 29 40 41Z",S)+poly("M45 26L48 9 53 28 49 23Z",N)+poly("M38 42L51 26 68 43 48 38Z",G)+`</g>`;
 k+=dot(50,50,17,N,G,2.5)+dot(50,50,11,G)+dot(50,50,6,I)+poly("M32 57Q28 76 10 78L19 80 6 91 29 84 37 65Z",R,I,1.5)
 }else{
 k=poly("M50 3L62 33 96 36 70 58 78 92 50 74 21 92 29 58 3 36 38 33Z",G,I,4)+poly("M50 6L50 48 37 33Z M7 38L50 48 31 57Z M22 89L50 48 50 71Z M50 48L92 38 70 57Z",P)+poly("M50 48L62 34 91 38Z M50 48L77 88 50 72Z M50 48L30 57 23 86Z",O)
 }
 ctr(x,y,z,z,svg(100,100,k),cs)
}
