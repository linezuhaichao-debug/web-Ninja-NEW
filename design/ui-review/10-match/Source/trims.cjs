// Native HUD badges and button faces. Output twice their design dimensions.
const fs=require('fs'),path=require('path');
module.exports=async({page,entries,png,add,file})=>{
 const items=[
 ['chip',495,98],['slate',380,87],['edge',390,91],['name',116,364],['strip',500,85],['mark',185,97],
 ['toolbar',224,114],['round',148,107],['switch',206,109],['crest',421,119],['menu',232,113],
 ['tabGold',413,139],['tabPaper',413,139],['tabJade',413,139],['tabSilver',413,139],
 ['fine',320,314],['rare',320,314],['medal',162,158],['check',108,108],['alert',174,159],['tag',162,78],
 ['heart',96,96],['levelUp',96,96],['glass',92,92],['pluszoom',92,92],['lock',98,98],['laurel',100,163],
 ['meter',424,90],['yellow',702,160],['heal',702,160],['paper',246,136],['ticket',168,116],['ticketOn',168,116],['down',87,92],
 ['collection',550,116],['gearName',626,104],['transfer',152,116],['wash',804,100],['rays',884,458],
 ['inkName',652,103],['inset',160,78],['statRow',844,86],['gain',64,49],
 ['inkShort',434,92],['materialBar',496,78],['choice',858,158],['material',140,134],['picked',96,86],['empty',96,86],['formation',820,108],['position',146,64]
 ];
 for(const [key,w,h] of items){
  const data=await page.evaluate(({key,w,h})=>{
   const c=document.createElement('canvas'),g=c.getContext('2d');c.width=w*2;c.height=h*2;g.scale(2,2);
   const I='#101328',ink='#301c1a',gold='#ffca47',cream='#fff2cf',W='#fffaf1';
   g.lineJoin='round';g.lineCap='round';
   function draw(p,color,stroke,b=3){
    if(typeof p==='string')p=new Path2D(p);
    if(color){g.fillStyle=color;g.fill(p)}
    if(stroke){g.strokeStyle=stroke;g.lineWidth=b;g.stroke(p)}
    return p
   }
   function poly(a,...args){let p=new Path2D();for(let [x,y] of a)p.lineTo(x,y);p.closePath();return draw(p,...args)}
   const rect=(x,y,w,h,r,...args)=>{let p=new Path2D();p.roundRect(x,y,w,h,r);return draw(p,...args)};
   const disk=(x,y,r,...args)=>rect(x-r,y-r,2*r,2*r,r,...args);
   const facet=(inset,bottom,cut,...args)=>{
    let a=inset,b=w-a,t=a,v=h-bottom;
    return poly([[a+cut,t],[b-cut,t],[b,t+cut],[b,v-cut],[b-cut,v],[a+cut,v],[a,v-cut],[a,t+cut]],...args)
   };
   if(key==='paper'){
    facet(3,3,16,'#f4d9a4','#603921',2);
    facet(6,6,14,'#ffefcc','#b2824c',1.3);
    facet(9,9,12,null,'#fff9df',1.7);
    for(let i=0;i<4;i++){
     g.save();g.translate(i&1?w:0,i&2?h:0);g.scale(i&1?-1:1,i&2?-1:1);
     draw('M6 20L20 6H32L22 9L9 22L6 32Z','#fff2c7');
     draw('M11 24L24 11L20 20Z','#b88443');
     g.restore()
    }
   }else if(['tabGold','tabPaper','tabJade','tabSilver','yellow','heal','ticket','ticketOn'].includes(key)){
    const palette={
     tabGold:['#ffdb57','#c07221','#fff89a'],tabPaper:['#ffeecb','#a57a50','#fffbea'],
     tabSilver:['#f0dfcb','#8e6658','#fff2df'],tabJade:['#095353','#06292f','#78d2aa'],
     yellow:['#ffcf35','#ac5417','#fff9b9'],heal:['#70cf9a','#166057','#c2fbab'],
     ticket:['#fff1db','#995732','#fffafa'],ticketOn:['#ffd534','#c3550c','#fff98a']
    }[key];const [face,side,edge]=palette;
    let r=key.startsWith('ticket')?14:21;
    facet(4,5,r+3,side,ink,6);let p=facet(6,17,r,face,edge,4);
    g.save();g.clip(p);
    poly([[2,2],[w*.55,2],[w*.32,h],[0,h]],'#fff9ee24');
    poly([[w*.28,0],[w*.37,0],[w*.06,h],[0,h]],'#ffffff24');
    poly([[w*.74,h],[w,h*.57],[w,h]],'#1a0c1412');g.restore();
    facet(12,23,r-3,null,side,2);draw('M23 10H103L54 15Z',W);
    if(key==='heal'||key==='yellow')for(let j=0;j<2;j++){g.save();if(j){g.translate(w,0);g.scale(-1,1)}
     draw('M20 80 Q38 55 62 76 C102 38 131 107 74 94 Q57 80 88 83 Q110 88 94 73 C75 60 71 85 49 90 Q32 101 60 109 H22Z','#fffaafad');g.restore()}
   }else if(['toolbar','round','switch','menu'].includes(key)){
    rect(4,5,w-8,h-9,h*.45,'#0b1024',ink,6);rect(6,4,w-12,h-14,h*.44,'#20253d','#fed989',5);
   }else if(key==='inkName'){
    // The body stays horizontal. Only the ends break into bristle tips.
    const body='M7 60L27 46 13 47 43 25 36 25 81 9 103 8 85 5 232 4 267 6 311 3 423 5 469 3 581 5 569 8 622 9 610 15 640 23 629 24 648 35 639 36 646 41 625 56 637 54 614 70 623 69 592 83 607 82 570 96 543 96 552 99 410 97 346 99 308 97 167 98 132 96 92 99 49 97 57 93 25 95 40 86 18 89 31 78 11 80 25 67Z';
    draw(body,'#191b26');
    g.save();g.clip(new Path2D(body));
    draw('M8 66L52 13Q153 2 378 7L244 13 453 10 232 18 99 17Z','#34384a');
    draw('M35 92L183 81 127 89 326 85 252 91 615 80 575 106H31Z','#0e1220');
    draw('M652 28L578 46 593 32 561 37 608 13Z','#323644');g.restore();
    draw('M17 38L56 14 42 17 61 8 82 7 38 26ZM5 70L27 61 22 65ZM564 100L611 85 603 91ZM636 51L651 41 638 46Z','#1d1f29');
   }else if(key==='inkShort'){
    draw('M3 60L17 45 7 45 37 24 25 26 62 9 139 6 120 3 350 5 338 2 402 8 396 12 428 17 412 21 433 27 413 40 420 40 392 58 416 51 370 79 387 77 353 88 280 86 118 89 127 85 18 87 25 82 6 81 20 69 3 71 23 57Z','#191c27');
    draw('M20 50L60 13 233 6 125 15 185 13 54 22ZM275 83L389 75 335 89Z','#30354a');
    draw('M1 53L22 37 14 46ZM24 85L69 79 45 86ZM380 73L421 47 393 69Z','#171a22');
   }else if(key==='materialBar'){
    draw('M43 22L76 4H421L454 28 428 40 405 71H86L62 42Z','#243553',I,3);
    draw('M60 20L80 6H415L437 21 416 15 82 11Z','#385175');
    for(let i=0;i<2;i++){
     g.save();if(i){g.translate(w,0);g.scale(-1,1)}
     draw('M3 37Q39 28 62 49Q78 69 102 67L115 71Q62 84 45 61Q40 50 3 37Z','#8fcae5','#18283e',3);
     draw('M15 37Q47 33 61 52Q38 40 15 37Z',W);g.restore()
    }
   }else if(key==='choice'){
    rect(3,3,w-6,h-6,33,'#ffefa9','#da8211',5);
    rect(8,8,w-16,h-16,28,'#ffce23','#fff9bf',2);
    rect(13,13,w-26,h-26,24,'#ffefc8','#fffce4',4);
    rect(16,16,w-32,h-32,22,null,'#edac33',2);
    draw('M6 28Q9 6 35 5H380L167 10H38Q19 10 6 28ZM661 147H831L807 153H605Z',W)
   }else if(key==='material'){
    rect(3,3,134,128,18,'#8655ac','#311737',5);
    rect(6,6,128,122,16,'#ca95ed','#fff4d4',3);
    rect(11,11,118,112,13,'#9459bf','#462967',3);
    g.save();const area=rect(12,12,116,110,11,'#9b6cc4');g.clip(area);
    draw('M0 5L60 57 45 4 74 45 92 0 88 53 139 10 107 60 150 49 78 82 0 124 33 79 0 95Z','#dcb0ffab');
    g.restore()
   }else if(key==='picked'){
    rect(6,17,64,64,11,'#69400c','#422528',3);
    draw('M4 45L16 33 35 49 77 4Q79 1 83 5L92 16 35 80Z','#ffca22','#542810',4);
    draw('M9 45L16 37 35 54 78 8 83 13 35 65Z','#fff6a0')
   }else if(key==='empty'){
    rect(6,17,64,64,11,'#cdb38f','#402821',3);
    rect(11,22,54,54,8,'#dac4a4');
   }else if(key==='inset'){
    // A single, shallow 9-slice frame for progress and cost blocks.
    rect(2,2,w-4,h-4,16,'#fff7df90','#8d6949',1.6);
    rect(4,4,w-8,h-8,14,null,'#fff8df',1);
    draw('M5 18Q5 5 18 5H142Q154 5 155 18Q151 9 141 9H18Q9 9 5 18Z','#bf854425')
   }else if(key==='statRow'){
    rect(2,2,840,82,34,'#ffedc9','#ad7943',2.5);
    rect(5,5,834,76,31,null,'#fff9e6',3);
    draw('M37 5H314L343 42 314 81H37Q5 81 5 43Q5 5 37 5Z','#e1b37252');
    draw('M311 6L339 43 311 80',null,'#fff2cf',3)
   }else if(key==='gain'){
    draw('M2 12H32V2L62 24 32 47V36H2Z','#53ac2d',W,3);
    draw('M5 15H34V7L54 22H5Z','#89cf34');
    draw('M6 32H35V40L57 25',null,'#42882a',2)
   }else if(key==='collection'){
    // Recessed end caps, brass rivets and a thin warm bevel. The text is live.
    const d='M7 56Q7 51 23 38Q33 32 36 20Q39 9 55 9H495Q511 9 514 20Q517 32 527 38Q543 51 543 56Q543 61 527 74Q517 80 514 92Q511 103 495 103H55Q39 103 36 92Q33 80 23 74Q7 61 7 56Z';
    g.save();g.translate(0,4);draw(d,I,I,13);g.restore();
    draw(d,'#1c2438',I,13);draw(d,null,'#955928',7);draw(d,null,'#ffdc7d',4.5);
    g.save();g.clip(new Path2D(d));
    draw('M6 57L29 54L53 17 390 13 493 11 284 9H26Z','#486089');
    draw('M22 68L66 91 196 88 366 96 486 90 527 69 516 105H20Z','#101728');
    draw('M35 49Q140 12 256 19L167 32 94 34Z','#31456677');
    draw('M546 52L520 48 503 17 514 16Z','#45608c');g.restore();
    draw('M15 46Q34 33 37 18Q41 9 56 9H206',null,W,2.6);
    draw('M397 9H474M47 103H87M477 103H492',null,cream,2);
    for(let x of [29,521]){
      disk(x,56,12,I,'#140f18',2);disk(x,56,10,'#6e3f1e',gold,2);
      disk(x,55,6.5,'#1e2438','#fff1aa',2.4);disk(x-6,50,1.9,W);
    }
   }else if(key==='gearName'){
    const rim=(i,f,s,b)=>poly([[i,52],[i+42,i],[w-42-i,i],[w-i,52],[w-42-i,h-i],[i+42,h-i]],f,s,b);
    rim(3,'#19233b',I,5);rim(7,null,'#ffda73',6);rim(12,null,'#0b1323',3);
    draw('M31 46L58 16H531L386 21 167 22 54 24Z','#3f5573');
    draw('M36 64L61 83 288 87H565L591 64 568 90H56Z','#12192e');
    draw('M45 7H201L139 10H45Z',W);
    for(const x of [22,w-22]){
      poly([[x-13,52],[x,38],[x+13,52],[x,66]],gold);
      disk(x,52,4,'#443525',cream,1.2)
    }
   }else if(key==='transfer'){
    const d='M6 47Q46 36 91 37L82 8Q81 3 86 6L146 53Q149 56 145 59L88 109Q81 114 83 107L91 77Q54 72 6 82Z';
    draw(d,'#e03624',W,5);
    g.save();g.clip(new Path2D(d));
    draw('M0 41Q54 27 92 33L77 0 144 53 98 48 9 61Z','#f45030');
    draw('M3 80L87 63 117 68 145 59 80 119 90 76Z','#bb291f');
    for(let j=0;j<11;j++){
     const y=45+j*3.7;
     draw('M2 '+y+'l'+[41,66,53,45][j%4]+' -8L2 '+(y+7)+'Z','#ffda9380')
    }
    draw('M3 41L32 38 6 72 22 59 6 82Z','#ffe6c76e');
    g.restore()
   }else if(key==='wash'){
    // Dry edges, with the reading area kept clear.
    draw('M8 63L49 48 29 48 62 37 33 39 75 25 59 24 131 15 80 16 111 10 271 7 256 5 487 5 665 9 641 5 734 12 707 16 763 21 735 27 789 36 751 37 801 45 778 51 789 55 751 61 772 61 696 76 730 77 671 85 694 88 620 90 649 93 371 94 134 91 155 87 74 86 98 80 38 78 66 72 23 70 41 63Z','#bd732c38');
    draw('M53 50L156 23 322 15 188 26 133 29ZM685 82L571 83 741 67 710 74ZM19 55L31 53 8 60ZM755 31L789 32 767 34Z','#c08a4236')
   }else if(key==='rays'){
    // Mirrored cloud curls and cut paper rays behind a single item.
    for(let flip=0;flip<2;flip++){
     g.save();if(flip){g.translate(w,0);g.scale(-1,1)}
     draw('M430 240L135 10 231 60 215 23 318 86 284 21 349 74 312 4 441 164ZM368 255L87 82 164 103 127 57 280 154 254 107ZM392 248L7 170 61 194 11 190 58 219 116 215 77 234ZM367 244L16 270 65 278 28 302 139 286 64 321ZM389 251L87 409 205 361 162 411 255 359 240 391ZM341 333L215 448 282 409 263 436 303 417 290 455 407 348Z','#f0ad344d');
     draw('M4 137Q58 124 96 159C56 84 148 85 182 129Q146 109 125 123C93 145 155 177 181 148Q180 187 104 173Q50 134 4 137ZM12 371Q98 311 133 316C172 255 235 300 209 321Q188 337 168 310Q183 332 198 311C154 292 150 335 192 334Q142 354 135 332Q98 329 12 371Z','#e29e2844');
     g.restore()
    }
   }else if(key==='crest'||key==='slate'||key==='edge'||key==='chip'||key==='strip'||key==='meter'){
    const bright=key==='chip',d=key==='strip'?27:key==='crest'?32:Math.floor(h*.45);
    let dark=key==='meter'?'#153f3c':key==='strip'?'#9d673a':key==='slate'?'#364d78':'#171e34';
    facet(4,4,d,bright?'#ffebbd':dark,bright?'#875323':ink,4);
    facet(9,9,d-4,null,bright?W:'#ffe4a4',3);
    for(let x of [d+8,w-d-8]){let y=h*.5;poly([[x-8,y],[x,y-8],[x+8,y],[x,y+8]],bright?'#ae682e':cream)}
   }else if(key==='name'){
    facet(4,4,43,'#efc46d',ink,6);facet(10,10,38,cream,'#fff9e4',4);facet(16,16,37,null,'#ab6c36',2)
   }else if(key==='fine'||key==='rare'){
    rect(4,5,w-8,h-10,32,null,key==='rare'?'#c78033':ink,7);rect(11,12,w-22,h-24,26,null,key==='rare'?gold:cream,8);rect(16,17,w-32,h-34,21,null,ink,2);
    draw('M11 42Q10 10 39 11H104',null,W,5)
   }else if(key==='medal'){
    facet(5,4,35,'#b02527','#761219',5);facet(11,11,31,null,'#ffcb69',4)
   }else if(key==='check'){
    disk(54,54,50,'#f3af29','#301c1a',4);
    disk(54,53,46,'#493021','#ffef64',4);disk(54,53,41,null,'#251827',2.5);
    draw('M20 56L31 45L46 60L77 29L88 39L46 83Z','#ffe92d','#351b13',2);
    draw('M24 55L31 48L46 63L77 32L83 37L77 35L46 68L31 52Z','#fff99b')
   }else if(key==='formation'){
    draw('M23 4H797Q801 15 815 19V89Q801 91 797 104H23Q18 92 5 89V19Q18 16 23 4Z','#ffefd3','#ba9675',3);
    draw('M10 85V23Q22 19 26 9H794Q800 19 810 23V85',null,'#fffcf1',3)
   }else if(key==='position'){
    rect(3,3,140,58,21,'#ba2020','#94201b',2);
    draw('M9 27Q9 7 26 7H119Q134 7 136 19Q131 13 118 13H26Q13 13 9 27Z','#ff78604d')
   }else if(key==='alert'){
    draw('M85 6 Q94 4 98 15 L166 134 Q171 150 150 150H24 Q3 150 9 131 L72 15 Q77 5 85 6Z','#dd201a',ink,7);
    draw('M85 18L155 139H21Z',null,W,6);rect(78,49,20,52,9,W);disk(88,119,11,W)
   }else if(key==='tag'){
    draw('M4 12L157 4L147 21L158 64L2 74L15 42Z','#cf2523','#741513',3);draw('M8 16L143 10M13 67L146 60',null,'#ffbf75',3)
   }else if(key==='heart'){
    draw('M48 88C-45 26 33 -12 48 26C72 -16 136 29 48 88Z','#e83023',ink,5);draw('M15 34Q15 15 31 20',null,'#ffded6',6)
   }else if(key==='levelUp'){
    // Two rising chevrons. Keep a dark seam at the smallest attribute size.
    for(const y of [4,42]){
     g.save();g.translate(0,y);
     const edge='M6 27L48 1 90 27V48L48 24 6 48Z';
     draw(edge,gold);
     draw('M48 1L90 27V48L48 24Z','#ff9c58');
     draw('M6 27L48 1 90 27 48 11 6 37Z',cream);
     draw('M6 48L48 18 90 48 48 24Z','#981d38');
     draw(edge,null,I,6);
     g.restore()
    }
   }else if(key==='glass'||key==='pluszoom'){
    draw('M55 55L81 81',null,cream,13);disk(37,37,29,null,cream,9);
    if(key==='pluszoom')draw('M23 37H51M37 23V51',null,cream,7)
   }else if(key==='lock'){
    rect(23,9,51,61,24,null,I,19);rect(23,9,51,61,24,null,cream,12);rect(7,36,84,57,12,cream,I,6);disk(49,60,9,I);rect(44,60,10,18,4,I)
   }else if(key==='laurel'){
    draw('M82 154Q20 111 37 32',null,'#573212',7);
    for(let j=0;j<6;j++){let y=42+18*j,x=34+j*j*1.45;
     for(let dir of [-1,1]){g.save();g.translate(x,y);g.scale(dir,1);draw('M1 0Q4 -24 27 -33 Q29 -7 1 0',gold,ink,3);g.restore()}}
   }else if(key==='down'){
    for(let y of [6,43]){g.save();g.translate(0,y);draw('M8 4 L44 24 79 4 V20L44 44 8 20Z',gold,ink,4);g.restore()}
   }
   return c.toDataURL().split(',')[1]
  },{key,w,h});
  const id='trim.'+key,r={pack:'MoonriseArt',category:'Details',id,file:id+'.png',px:[2*w,2*h],desc:key,source:'trims.cjs',mode:'RGBA',method:'simple',unityBorder:[],sizes:[{w,h}],pivot:[.5,.5]};
  if(key==='inset')Object.assign(r,{method:'sliced',unityBorder:[44,44,44,44],sizes:[{w:844,h:143},{w:792,h:196},{w:844,h:154}]});
  if(key==='paper')Object.assign(r,{method:'sliced',unityBorder:[52,52,52,52],sizes:[{w:198,h:136},{w:437,h:190},{w:952,h:294}]});
  fs.mkdirSync(path.dirname(png(r)),{recursive:true});fs.writeFileSync(png(r),Buffer.from(data,'base64'));add(r)
 }
}
