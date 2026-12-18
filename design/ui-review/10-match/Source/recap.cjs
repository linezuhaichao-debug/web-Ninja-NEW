// Result decoration masters. The text, amounts, stage and actor sprites stay separable.
const {fs,path,png,file}=require('./lib.cjs');
module.exports=async({page,add})=>{
 function save(key,desc,category,px,data,source,extra={}){
   const id='recap.'+key,r={pack:'MoonriseArt',category,id,file:id+'.png',px,desc,source,mode:'RGBA',method:'simple',unityBorder:[],sizes:[{w:px[0],h:px[1]}],pivot:[.5,.5],...extra};
   fs.mkdirSync(path.dirname(png(r)),{recursive:true});fs.writeFileSync(png(r),Buffer.from(data,'base64'));add(r)
 }
 for(const [key,desc,category,limit] of [
  ['foxBook','白焰与云纹卷轴','Scenes',1370],
  ['victoryMark','战斗胜利','Lettering',1536],['defeatMark','战斗败北','Lettering',1536],
  ['cheerPose','庆祝合影','Scenes',1536],['restPose','败北与陪伴','Scenes',1510]
 ]){
   const source='Source/Paint/'+key+'.png';
   const r=await page.evaluate(async({url,limit})=>{
     const img=new Image();img.src=url;await img.decode();
     const W=img.width,H=img.height,c=document.createElement('canvas');c.width=W;c.height=H;
     const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0);
     const rgba=g.getImageData(0,0,W,H).data;
     let l=W,t=H,r=0,b=0,clear=0;
     for(let y=0;y<H;y++)for(let x=0;x<W;x++){
       if(rgba[(y*W+x)*4+3]<20){clear++;continue}
       l=Math.min(x,l);r=Math.max(x,r);t=Math.min(t,y);b=Math.max(b,y)
     }
     if(l>=r||clear<W*H*.06)throw Error('Missing alpha: '+url);
     l=Math.max(0,l-4);t=Math.max(0,t-4);r=Math.min(W,r+5);b=Math.min(H,b+5);
     const w=Math.min(limit,r-l),h=Math.round(w*(b-t)/(r-l));
     c.width=w+6;c.height=h+6;g.imageSmoothingQuality='high';g.drawImage(img,l,t,r-l,b-t,3,3,w,h);
     return {px:[c.width,c.height],crop:[l,t,r-l,b-t],data:c.toDataURL().split(',')[1]}
   },{url:file(source),limit});
   save(key,desc,category,r.px,r.data,source,{crop:r.crop})
 }
 const masters=[
   ['shield',196,174,'铁壁盾纹'],['emptyInk',886,170,'未习得横墨底'],['dash',94,12,'提示引线'],
   ['stage',716,112,'月牙与金云关卡牌'],['goldWash',1076,324,'胜利赤金泼墨'],['blueWash',1076,324,'败北夜蓝泼墨'],
   ['stat',428,78,'统计底刷'],['divider',860,12,'统计分界线'],['first',496,88,'首次通关底牌'],
   ['reward',216,238,'通关奖励纸格'],['track',538,50,'首领剩余生命底槽'],['life',520,34,'剩余生命进度'],
   ['floor',1120,390,'战果台面'],['confetti',1050,746,'胜利飘金']
 ];
 for(const [key,w,h,desc] of masters){
   const data=await page.evaluate(({key,w,h})=>{
     const c=document.createElement('canvas');c.width=w*2;c.height=h*2;const g=c.getContext('2d');g.scale(2,2);
     const I='#101328',D='#27151c',G='#ffcc4a',W='#fff3cf';
     g.lineCap='round';g.lineJoin='round';
     const draw=(d,f,s,n=3)=>{
       const p=typeof d==='string'?new Path2D(d):d;
       if(f){g.fillStyle=f;g.fill(p)}
       if(s){g.lineWidth=n;g.strokeStyle=s;g.stroke(p)}return p
     };
     function rect(x,y,a,b,r,...colors){const p=new Path2D();p.roundRect(x,y,a,b,r);return draw(p,...colors)}
     function mirror(fn){for(let i of [0,1]){g.save();if(i){g.translate(w,0);g.scale(-1,1)}fn(i);g.restore()}}
     let seed=3571;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
     function cloud(x,y,scale,dir=1){
       g.save();g.translate(x,y);g.scale(scale*dir,scale);
       draw('M2 61Q20 44 41 49Q19 26 49 14Q73 1 89 29Q100 24 114 35C144 61 115 93 81 76Q65 91 29 79Q73 81 77 58C73 40 50 68 39 68Z','#ffc96b','#9e4725',2.8);
       draw('M27 54Q8 71 2 61Q26 51 39 49Q53 56 66 42Q72 28 61 28C47 26 44 42 60 37Q51 51 41 39C30 24 54 11 67 19Q88 26 80 46Q97 32 108 44C122 56 103 75 87 63Q104 67 102 55Q89 47 84 62Q65 89 32 78Q68 76 71 59Q69 51 60 57Q46 70 27 54Z','#ffe299');
       draw('M42 39C22 19 72 -3 83 31Q57 4 42 39M89 40Q107 23 121 49Q105 30 89 40','#fff5cc');g.restore()
     }
     if(key==='shield'){
       draw('M98 15Q125 35 169 39Q163 126 98 161Q33 126 27 39Q71 35 98 15Z','#d69c52');
       draw('M98 28Q116 44 155 48Q148 117 98 145Q48 117 41 48Q80 44 98 28Z','#ffedcd');
       draw('M98 40Q115 51 143 56Q137 109 98 133Q59 109 53 56Q81 51 98 40Z','#d69c52');
       draw('M98 48V122Q126 99 133 63Z','#e8b976');
       draw('M4 94L34 80 39 92Z M8 111L37 100 48 111Z M157 92L162 80 192 94Z M148 111L159 100 188 111Z','#d69c52')
     }else if(key==='dash'){
       draw('M2 6Q20 3 80 3L92 8Q25 10 2 6Z',I)
     }else if(key==='stage'){
       const shell='M86 11Q352 4 633 11Q686 11 693 45Q704 82 662 100Q359 109 75 101L41 67Z';
       draw(shell,'#192240','#101123',9);draw(shell,null,'#ecac53',5);
       draw('M103 16L322 11 632 15Q668 13 679 31Q657 20 631 19L501 21 414 17 105 21Z','#fff4cf');
       draw('M82 93L337 101 622 91 665 86 638 101H103Z','#603622');
       draw('M81 14C2 -32 -22 95 48 100Q76 105 98 77L110 65Q100 50 83 61C48 104 26 27 81 14Z','#f6a643',I,7);
       draw('M81 14C2 -32 -22 95 48 100Q76 105 98 77Q72 91 52 76Q35 65 38 42Q42 15 81 14Z','#ffcb65','#713821',1.4);
       draw('M28 83Q-14 19 65 9Q-1 26 28 83Z M86 69Q99 53 106 67L98 64Z',W);
       cloud(603,34,.84)
     }else if(key==='goldWash'||key==='blueWash'||key==='stat'||key==='emptyInk'){
       const red=key==='goldWash',blue=key==='blueWash',flat=key==='stat'||key==='emptyInk';
       function dry(x,y,a,b,angle,color){
         g.save();g.translate(x,y);g.rotate(angle);g.scale(a/1000,b/200);
         for(let i=0;i<2;i++){
           g.save();if(i){g.translate(1000,200);g.rotate(Math.PI)}
           const edge=new Path2D('M80 120L80 62');
           for(let j=0;j<=120;j++){
             const u=87+j*6.7;
             const dy=7+5*Math.sin(j*.39)+7*rnd()+27*Math.pow(Math.abs(j-60)/60,4);
             edge.lineTo(u,dy)
           }
           for(let j=0;j<=20;j++)edge.lineTo(848+rnd()*72+(j%4?5:44),40+j*4);
           edge.lineTo(853,127);edge.closePath();draw(edge,color);
           for(let j=0;j<120;j++){
             const m=rnd()*800+80,v=15+rnd()*83;
             const q=18+rnd()*Math.min(132,966-m);const p=new Path2D();p.moveTo(m,v+10);p.lineTo(m+q,v-16);p.lineTo(m+q*.33,v+3+rnd()*13);p.closePath();draw(p,color)
           }
           for(let j=0;j<120;j++){
             const m=rnd()*70+874,v=60+rnd()*100;
             rect(m,v,1+rnd()*5,1+rnd()*2,1,color)
           }
           g.restore()
         }
         g.restore()
       }
       if(flat)dry(0,0,w,h,0,key==='stat'?'#f9e4b8':'#392b29');
       else{
         dry(-21,51,1107,261,-.041,red?'#841c1b':'#233056');
         dry(8,58,1054,222,-.022,red?'#321516':'#0f142c');
         dry(22,91,1024,197,-.077,red?'#230f0c':'#11142b');
         for(let i=0;i<105;i++){
           const x=55+rnd()*785,y=246+rnd()*62;
           draw('M'+x+' '+y+'l'+(26+rnd()*115)+' '+(-22-rnd()*44)+' -12 12Z',red?'#ee3321':'#162340')
         }
         if(red){
           draw('M83 306L217 248 200 268 341 248 288 275 420 262 345 289 183 305 208 291Z M452 311L500 287 481 291 672 245 646 261 812 231 782 244 952 235 866 265 894 263 668 301 715 284 569 314 603 295Z','#df2418');
           draw('M161 304L271 269 256 285 391 259 323 287 358 285 275 303 310 288Z M469 309L645 259 613 277 841 244 789 258 808 263 576 303 621 284Z','#ff4d29')
         }
         if(red){cloud(-10,137,1.45);cloud(1072,206,1.35,-1)}
       }
     }else if(key==='divider'){
       draw('M5 6L369 4 855 6 558 7Z','#82502d');
       for(let a of [5,855])rect(a-3,3,6,6,3,'#653d25')
     }else if(key==='first'){
       const d='M4 44L23 34Q33 10 51 8Q245 3 445 8Q459 12 473 34L492 44 473 54Q458 80 446 82Q244 87 50 82Q37 82 23 54Z';
       draw(d,'#85202a','#481424',5);
       g.save();g.clip(new Path2D(d));
       draw('M16 14H480L476 44 302 36 130 42 30 59Z','#ab3031');
       draw(d,null,'#ffca67',10);g.restore();draw(d,null,'#6b1521',3.5);
       mirror(()=>draw('M16 43L36 22 50 18 39 32 33 32 26 44 36 57 36 61 49 73 35 68Z','#ffdf88'))
     }else if(key==='reward'){
       const p=draw('M22 4H194Q201 4 212 19V219Q204 234 194 234H22Q12 234 4 218V19Q11 6 22 4Z','#ffeac1','#b17a40',2);
       g.save();g.clip(p);
       draw('M4 6H213V93L109 126 10 93Z','#fad7a3');
       draw('M7 131L81 109 14 52 87 91 56 4H80L108 81 166 4H188L133 93 219 63 148 118 207 139 117 129Z','#ffe6b9');
       draw('M3 131H212V231H3Z','#ffedc8');
       draw(p,null,'#fff8dc',7);g.restore();draw(p,null,'#c18748',1.8)
     }else if(key==='track'){
       rect(3,3,w-6,h-6,23,'#372733','#241626',4);
       rect(6,6,w-12,h-12,20,'#27243d','#fff1cd',3);
       draw('M15 35Q6 15 28 10H507L484 13 28 15Q15 16 15 35Z','#110f23')
     }else if(key==='life'){
       rect(1,1,w-2,32,14,'#ed3932','#e72518',2);
       rect(1,1,w-2,27,14,'#ff5445');
       rect(8,3,w-15,5,2,'#ffb179')
     }else if(key==='floor'){
       draw('M0 0H1120V390H0Z','#272842');
       for(let k=0;k<10;k++){
         const x=k*125;
         draw('M'+x+' 0l'+((x-560)*.43)+' 390h161l'+((560-x-84)*.43)+' -390Z',k%2?'#36375a':'#363457','#111127',4)
       }
       draw('M0 120L1120 88V0H0Z','#171a31');
       for(const [r,s,f] of [[535,251,'#19132b'],[519,237,'#b16c47'],[502,225,'#644446'],[465,204,'#252441'],[450,197,'#765565'],[421,179,'#2e334e']]){
         g.beginPath();g.ellipse(560,445,r,s,0,0,Math.PI*2);g.fillStyle=f;g.fill()
       }
       for(let i=-2;i<=2;i++){
         g.save();g.translate(560+i*138,309+i*i*11);g.rotate(i*.16);
         draw('M0 -57L19 -14 68 1 19 13 0 43 -16 14 -65 0 -17 -11Z',i%2?'#f0bf6a':'#d3d6ed','#1a162a',4);
         draw('M0 0V-54L19 -14 68 1 0 0V43L-16 14 -65 0Z',i%2?'#956232':'#747b9b');
         rect(-12,-10,24,20,10,'#211c33',W,2);g.restore()
       }
       rect(0,0,w,h,0,'#0b132b47')
     }else if(key==='confetti'){
       for(let [x,y,a,z] of [[17,141,-.43,1],[127,131,.27,.6],[211,172,.76,.49],[707,100,-.78,.95],[737,234,.26,.56],[948,63,.43,.35],[19,651,.27,.97],[819,165,-.7,.33],[1003,577,-.66,.6]]){
         g.save();g.translate(x,y);g.rotate(a);g.scale(z,z);
         draw('M0 1Q25 -9 62 3L59 27Q38 16 2 28Z','#ffce38','#c26717',2);draw('M4 3Q30 -4 58 4L30 5Z','#fff5b3');g.restore()
       }
     }
     return c.toDataURL().split(',')[1]
   },{key,w,h});
   save(key,desc,'Details',[2*w,2*h],data,'recap.cjs',{sizes:[{w,h}]})
 }
}
