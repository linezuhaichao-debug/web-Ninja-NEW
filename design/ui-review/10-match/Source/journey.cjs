// Split clean illustrations and export reusable natively sized stage and HUD parts.
const {fs,path,run,png,file,sha}=require('./lib.cjs');
async function make({page,add}){
 const sheets=['landscapes','ogre','reinforcements'].map(n=>'Source/Paint/'+n+'.png');
 const out=await page.evaluate(async urls=>{
  const images=await Promise.all(urls.map(async url=>{const im=new Image;im.src=url;await im.decode();return im}));
  let list=[],g,w,h;
  const N='#101328',B='#20263a',G='#ffca47',P='#fff2cf',W='#fff9e9';
  function sprite(key,desc,a,b,paint,opt={}){
   const c=document.createElement('canvas'),scale=opt.crop||opt.border?1:2;
   w=a;h=b;c.width=w*scale;c.height=h*scale;
   g=c.getContext('2d',{alpha:!opt.solid});g.scale(scale,scale);g.lineJoin='round';g.lineCap='round';
   paint();list.push({key,desc,px:[c.width,c.height],data:c.toDataURL().split(',')[1],sizes:[{w:a,h:b}],...opt})
  }
  function cut(key,desc,index,crop,category,solid=false){
   const [x,y,a,b]=crop;
   sprite(key,desc,a,b,()=>g.drawImage(images[index],x,y,a,b,0,0,a,b),{index,crop,category,solid})
  }
  const edges=[0,233,466,700,934,1167,1402];
  ['月下山道','枫林古寺','迷雾渡口','赤焰山门','幽影回廊','天守之巅'].forEach((s,i)=>cut('scene'+(i+1),s,0,[0,edges[i]+3,1122,edges[i+1]-edges[i]-6],'Backdrop',true));
  cut('ogre','赤鬼 · 蓝天特写',1,[0,0,1774,887],'Backdrop',true);
  cut('recoil','伏兵 · 受击',2,[84,105,488,481],'Actors');
  cut('brace','伏兵 · 架刀',2,[630,85,600,506],'Actors');
  cut('rush','伏兵 · 突进',2,[13,735,605,480],'Actors');
  cut('mask','伏兵 · 正面',2,[686,688,554,532],'Portraits');
  const draw=(d,c,s,b=1)=>{
   const p=typeof d==='string'?new Path2D(d):d;
   if(c){g.fillStyle=c;g.fill(p)}
   if(s){g.strokeStyle=s;g.lineWidth=b;g.stroke(p)}
   return p
  };
  const rect=(x,y,a,b,r,...colors)=>{const p=new Path2D();p.roundRect(x,y,a,b,r);return draw(p,...colors)};
  const dot=(x,y,r,...colors)=>rect(x-r,y-r,2*r,2*r,r,...colors);
  function cutRect(i,d,f,s,b){
   let r=w-i,k=h-i,a=i+d;
   return draw('M'+i+' '+a+'L'+a+' '+i+'H'+(r-d)+'L'+r+' '+a+'V'+(k-d)+'L'+(r-d)+' '+k+'H'+a+'L'+i+' '+(k-d)+'Z',f,s,b)
  }
  for(const selected of [false,true])sprite(selected?'focus':'frame',selected?'关卡 · 当前金框':'关卡 · 象牙框',180,127,()=>{
    cutRect(6,29,null,N,11);cutRect(12,25,null,N,10);
    cutRect(9,27,null,selected?G:'#ffe5ae',10);
    cutRect(6,29,null,selected?'#fff7ad':W,3);
    draw('M4 43V34L34 4H104L34 8 8 36Z',W)
  },{border:[42,42,42,42],sizes:[{w:1000,h:222},{w:1000,h:249}]});
  sprite('paper','关卡名 · 米白笔刷',495,127,()=>{
    draw('M3 79L22 65 8 69 40 44 25 46 51 35 36 35 79 21 65 20 132 13 119 10 240 8 225 5 338 7 330 3 416 11 402 15 455 22 445 27 491 40 471 43 488 50 463 60 478 61 449 73 457 74 429 86 440 88 396 102 414 104 349 115 363 118 240 116 211 120 192 116 115 121 121 116 43 119 59 109 19 112 43 94 13 99 28 87 7 91 22 78Z','#ffedcc');
    draw('M17 72L64 35 165 13 303 13 173 23 225 24 58 48ZM465 54L434 82 345 110 270 107 366 93Z','#fff9e6');
    draw('M5 90L33 72 22 85ZM39 114L100 106 81 114ZM457 34L494 40 476 43ZM314 120L383 117 342 121Z',P)
  });
  sprite('brush','卷首 · 靛蓝墨底',570,147,()=>{
   draw('M4 90L47 52 18 62 61 38 47 37 105 19 92 16 219 11 212 6 360 6 338 3 484 4 457 10 553 16 539 22 564 29 537 40 565 43 539 58 557 61 516 87 542 78 520 94 543 92 501 107 513 109 465 124 481 129 402 135 230 132 268 137 99 139 113 133 41 141 59 129 21 132 39 108 13 114 40 88Z','#1b2238');
   draw('M41 76L98 28 215 14 117 30ZM407 15L542 17 463 28ZM32 121L108 103 69 120Z','#2b3953');
   draw('M6 75L64 42 35 63ZM47 139L122 132 65 144ZM475 129L557 97 516 119ZM181 8L271 3 235 9Z',N)
  });
  sprite('seal','首领 · 朱印底',157,279,()=>{
   draw('M14 130L42 43 39 69 57 20 61 38 87 8 94 25 116 5 112 27 146 13 135 46 154 33 139 91 154 75 126 157 138 146 107 231 107 211 70 260 76 239 33 275 40 255 9 264 23 230 3 243 18 187 5 200 26 121Z','#941e25',P,3);
   draw('M22 198L49 79 76 31 64 83 109 18 58 146ZM32 252L69 214 54 243 121 165 91 218Z','#bf3025')
  });
  sprite('clouds','卷轴 · 双侧卷云',850,67,()=>{
   for(let flip=0;flip<2;flip++){
    g.save();if(flip){g.translate(w,0);g.scale(-1,1)}
    draw('M3 39L113 33Q154 1 187 31C204 54 235 58 245 38C252 22 228 15 222 28Q218 41 238 35C225 57 192 43 204 21C217 -4 276 4 265 39C257 68 200 67 179 44Q151 19 117 45ZM18 46L124 45Q160 18 177 42Q185 55 169 55Q156 54 162 43Q149 41 129 52Z','#83a4b7','#fff9e6',2);
    draw('M187 30Q203 53 224 48M211 17Q231 1 251 18',null,'#c3dddf',4);g.restore()
   }
  });
  sprite('power','战力 · 暗红墨底',587,91,()=>{
   draw('M4 52L36 33 11 34 66 12 57 9 174 6 157 3 431 5 416 2 558 9 538 17 581 19 553 33 584 35 548 47 562 51 522 71 538 73 462 82 471 85 213 84 233 87 88 85 111 81 23 83 44 74 9 74 35 58Z','#841d31');
   draw('M9 44L132 11 49 19ZM88 78L505 65 457 77 227 83Z','#651529')
  });
  sprite('swords','交叉金剑',85,83,()=>{
   for(let i=0;i<2;i++){
    g.save();if(i){g.translate(85,0);g.scale(-1,1)}
    draw('M5 6L22 8 61 47 70 40 77 47 67 57 81 71 71 80 57 66 47 75 40 68 48 59 7 20Z','#ffdb72',N,4);
    draw('M7 8L22 10 57 46 51 52Z',W);draw('M43 68L70 42 74 48 49 72Z',G);g.restore()
   }
  });
  sprite('clear','通关印章底',203,80,()=>{rect(3,3,197,74,12,'#112b17',N,6);rect(7,7,189,66,9,null,'#88ee42',5)});
  sprite('tick','通关对勾',101,89,()=>{draw('M4 39L20 24 41 44 81 5 97 20 41 84Z','#94f13e',N,8);draw('M12 40L20 32 42 54 81 13 85 19 42 65Z','#d2ff5c')});
  sprite('next','当前关卡双箭头',111,93,()=>{
    for(let i of [0,40]){g.save();g.translate(i,0);draw('M5 6H36L66 46 36 87H5L36 46Z',G,N,8);draw('M12 10H33L58 45H43Z','#fff299');g.restore()}
  });
  sprite('pill','战斗 · 短键底',137,78,()=>{
    rect(3,5,131,70,35,N,N,5);rect(5,4,127,67,33,'#20293c','#fdcf74',4);
    rect(11,9,115,56,28,null,'#101728',3);
    draw('M12 25Q22 4 44 4H72',null,W,2.5);
  },{border:[39,22,39,22],sizes:[{w:133,h:78},{w:147,h:78},{w:178,h:78}]});
  sprite('pause','战斗 · 暂停',60,48,()=>{for(let x of [7,36])rect(x,3,16,41,4,'#ffd770',P,2)});
  sprite('energy','战斗 · 查克拉',98,98,()=>{
   dot(49,49,46,'#0b1b37',N,5);dot(49,49,40,'#0d3147','#4ae5ff',5);
   for(let i=0;i<3;i++){
    g.save();g.translate(49,49);g.rotate(i*Math.PI*2/3);
    draw('M8 -5C-10 -35 -30 1 -12 17C-47 3 -25 -42 1 -29Q23 -21 8 -5Z','#53f6ff');
    draw('M-23 -15Q-6 -40 10 -17Q-6 -24 -23 -15Z',W);g.restore()
   }
  });
  sprite('charge','战斗 · 能量槽',654,56,()=>{
    draw('M32 4H622Q654 4 647 25L641 42Q638 52 618 52H6Z','#09203a',N,8);
    draw('M32 4H622Q654 4 647 25L641 42Q638 52 618 52H6Z',null,'#5cf3ff',5)
  });
  sprite('glow','战斗 · 能量填充',646,42,()=>{
   draw('M20 1H643L621 41H2Z','#0edbfa');draw('M21 3H641L629 23H10Z','#74fbff');draw('M20 2H641L638 7H17Z',W)
  });
  sprite('cursor','下一槽指针',78,71,()=>{draw('M5 6H73L39 65Z','#ffbf15','#6c2e11',7);draw('M12 11H66L39 54Z',W,'#fff289',3)});
  sprite('spent','已用槽斜线',250,204,()=>{draw('M4 184L235 4 246 21 16 201Z','#ed3521','#7a171c',3);draw('M7 184L235 6 240 14Z','#ff9e60')});
  sprite('dust','战斗 · 脚下尘烟',280,90,()=>{
    draw('M1 72Q28 71 52 53Q65 43 86 53Q122 19 141 44Q165 38 183 51Q199 7 230 20Q256 -11 277 8L266 36Q242 33 222 56Q206 51 175 74L98 70 110 77Z','#e9c7a2');
    draw('M53 69Q81 48 99 60Q119 30 140 52Q126 50 123 62L159 70ZM155 61Q178 41 187 56Q197 24 222 32Q235 6 254 14Q244 19 238 38Q207 34 201 54Q180 54 185 64Z','#fff4d7')
  });
  return list
 },sheets.map(file));
 for(const {key,desc,px,data,sizes,category='Details',border=[],crop,index} of out){
  const id='road.'+key,buf=Buffer.from(data,'base64');
  const r={id,file:id+'.png',pack:'MoonriseArt',category,desc,px,method:border.length?'sliced':'simple',unityBorder:border,sizes,
   pivot:[.5,.5],mode:buf[25]===2?'RGB':'RGBA',source:crop?sheets[index]:'journey.cjs',...(crop?{crop}:{})};
  fs.mkdirSync(path.dirname(png(r)),{recursive:true});fs.writeFileSync(png(r),buf);add(r)
 }
}
module.exports=make;
if(require.main===module)run(async page=>{
 const sprites=require('../sprites.json').sprites.filter(r=>!r.id.startsWith('road.'));
 await make({page,add(r){r.sha256=sha(png(r));sprites.push(r)}});
 fs.writeFileSync('sprites.json',JSON.stringify({sprites},null,1));console.log('Total',sprites.length)
});
