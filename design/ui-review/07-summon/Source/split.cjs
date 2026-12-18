// Sprite atlas build. The paths are in cab.png's 1254 px artboard. No runtime dependency on the old cabinet.
const fs=require('node:fs'),path=require('node:path'),hash=require('node:crypto'),url=require('node:url');
process.chdir(path.join(__dirname,'..'));
const {chromium}=require(require.resolve('playwright-core',{paths:[path.resolve('../../../.test')]}));
const base='Unity/Assets/MoonriseSummon/', src='Source/', kit='../../ui-kit/Unity/Assets/MoonriseUI/';
const file=p=>url.pathToFileURL(path.resolve(p)).href;
const rows=[];
function write(id,category,b,rect,anchor,group,layer,desc,source,mode='RGBA'){
 const folder=base+category+'/';fs.mkdirSync(folder,{recursive:true});fs.writeFileSync(folder+id+'.png',b);
 const w=b.readUInt32BE(16),h=b.readUInt32BE(20);
 if(!rect)rect=[0,0,w,h];const [x,y]=rect;
 const pivot=anchor?[(anchor[0]-x)/w,1-(anchor[1]-y)/h]:[.5,.5];
 if(pivot.some(n=>n<0||n>1))throw Error(id+' pivot '+pivot);
 rows.push({id,category,file:id+'.png',px:[w,h],mode,group,layer,desc,rect,anchor:anchor||[x+w/2,y+h/2],pivot,source,sizes:[{w,h}],sha256:hash.createHash('sha256').update(b).digest('hex')})
}
(async()=>{
const browser=await chromium.launch({channel:'chrome',args:['--allow-file-access-from-files']});
try{
const p=await browser.newPage();
const names=['cab','restore','blank','rail','keys','nav','tile'];
const urls=Object.fromEntries(names.map(n=>[n,file('Source/'+n+'.png')]));
await p.goto(urls.cab);
const data=await p.evaluate(async urls=>{
 const images={};await Promise.all(Object.entries(urls).map(async ([n,u])=>{const im=new Image();im.src=u;await im.decode();images[n]=im}));
 const cuts={};let c,g;
 function run(id,box,pivot,group,z,desc,source,render,category='Cabinet'){
   let [x,y,w,h]=box;c=document.createElement('canvas');c.width=w;c.height=h;g=c.getContext('2d',{willReadFrequently:true});g.translate(-x,-y);
   g.lineJoin='round';g.lineCap='round';g.imageSmoothingQuality='high';render();
   const raw=g.getImageData(0,0,w,h),px=raw.data;
   if(id.endsWith('.cord')||id==='pool.icon'){
     // Restrict the perimeter of the atlas masks to the outside ink stroke.
     const alpha=px.slice();const n=id.endsWith('.cord')?2:4;
     for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
       let length=dx?w:h;
       for(let j=0;j<(dx?h:w);j++){
        let hit=0,dark=false;
        for(let i=0;i<length;i++){
         let x=dx?(dx>0?i:w-1-i):j, y=dy?(dy>0?i:h-1-i):j,k=(y*w+x)*4;
         if(!alpha[k+3]){hit=0;dark=false;continue}
         if(alpha[k]<96&&alpha[k+1]<85&&alpha[k+2]<75)dark=true;
         if(hit++<n&&!dark)px[k+3]=0
        }
       }
     }
     g.putImageData(raw,0,0)
   }
   let lo=255,hi=0,edge=0;
   for(let k=3;k<px.length;k+=4){let a=px[k];lo=Math.min(lo,a);hi=Math.max(hi,a);if((k<4*w||k>px.length-4*w||((k>>2)%w===0)||((k>>2)%w===w-1))&&a>15)edge++}
   if(lo!=0||hi<50)throw Error(id+' lost transparency');cuts[id]={box,pivot,group,z,desc,source,category,edge,b:c.toDataURL().split(',')[1]}
 }
 const clip=(d,fn)=>{g.save();g.clip(new Path2D(d));fn();g.restore()};
 const original=(d)=>clip(d,()=>g.drawImage(images.cab,0,0));
 const line=(d,col,w)=>{g.strokeStyle=col;g.lineWidth=w;g.stroke(new Path2D(d))};
 const fill=(d,col)=>{g.fillStyle=col;g.fill(new Path2D(d))};
 const disk=(x,y,r,col)=>{g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()};
 // Keep the original artwork throughout the open well, blue roof, crossbeam and key shelf.
 run('cabinet.clean',[0,0,1254,1254],[627,1228],'body',0,'净柜体','cab + restore',()=>{
   g.drawImage(images.restore,0,0,1254,1254);
   original('M0 0H1254V168H976V1077H1254V1254H0V1077H276V168H0Z');
 });
 // Hanging wood plates. Use the clean enamel from blank.png inside the existing asymmetric red bevel.
 const left='M78 433L86 341Q85 334 93 330L114 319L117 303Q117 298 125 296L178 278L232 302Q238 305 238 311L238 319L259 331Q265 334 264 343L263 442Q263 445 257 448L236 461L229 481L224 484H119L111 475L107 457L84 445Z';
 const right='M990 342Q990 336 996 332L1016 320L1017 308L1020 303L1077 278L1133 298L1138 303L1140 318L1162 330L1168 336L1178 436L1170 447L1147 459L1143 473L1136 484H1028L1023 481L1016 460L994 447L990 441Z';
 const leftInner='M100 425L106 348L137 330L139 316L178 302L212 317L214 331L239 347L239 423L211 440L206 453L130 453L125 441Z';
 const rightInner='M1016 424L1016 347L1040 330L1042 317L1076 302L1114 316L1116 330L1146 348L1154 425L1130 441L1125 454L1049 454L1042 441Z';
 const cords=[
 'M182 196Q187 182 206 181Q227 182 222 203Q237 199 241 211Q245 233 217 238L205 279L190 314Q187 326 173 323Q160 320 165 305L184 254L193 229Q175 221 182 196Z',
 'M1032 202Q1028 184 1047 181Q1074 182 1074 207Q1075 221 1062 230L1071 260L1089 305Q1093 320 1081 323Q1068 327 1064 313L1047 270L1036 237Q1014 233 1014 216Q1014 200 1032 202Z'
 ];
 const emblems=['M118 364Q117 359 124 359L162 359L198 335Q205 331 207 339L202 378L227 410Q230 419 221 418L182 415L139 442Q131 444 132 435L141 395Z',
 'M1059 377Q1039 362 1048 352Q1056 343 1069 347Q1080 334 1094 348Q1111 343 1123 355Q1132 367 1110 378Q1132 389 1133 411Q1131 442 1083 443Q1033 443 1034 411Q1034 387 1059 377Z'];
 for(let i=0;i<2;i++){
   const id=i?'daily':'pool',tag=i?right:left, hole=i?[1077,316]:[177,316],body=i?[982,270,204,222]:[70,270,202,222],iconBox=i?[1026,333,116,118]:[109,325,128,126];
   run(id+'.plate',body,hole,id,32,i?'补给吊牌空底':'概率吊牌空底','cab + blank',()=>{
    original(tag);
    clip(tag,()=>{
      g.translate(hole[0],0);
      fill('M-27 277H27V318H-27Z','#190e14');
      fill('M-27 295L0 284L27 295V313L0 300L-27 313Z','#ae1718');
      fill('M-27 294L0 284L27 296V308L0 295L-27 308Z','#ff4225');
      line('M-27 294L0 284L26 296','#ffb275',1.9);
      fill('M-30 301L-4 289L-12 296L-26 303Z','#ff8351');
      fill('M-40 474H40V493H-40Z','#32090e');
      fill('M-40 474H40V480H-40Z','#5a0a10');
      line('M-40 481H40','#120a11',4);
    });
    clip(i?rightInner:leftInner,()=>g.drawImage(images.blank,260,420,770,520,body[0]+12,298,181,164));
    disk(...hole,15,'#ad6732');disk(...hole,13.3,'#1d0d11');disk(...hole,10,'#08070c')
   },'Pendants');
   run(id+'.cord',i?[1006,173,92,158]:[156,173,94,158],i?[1046,201]:[206,201],id,34,i?'右挂绳及红扣':'左挂绳及红扣','cab',()=>original(cords[i]),'Pendants');
   run(id+'.icon',iconBox,null,id,33,i?'钱袋':'手里剑','cab',()=>{if(i){original('M1056.5 375C1032.25 358 1054 341.5 1070 349C1077.75 338.5 1096 338.75 1101.5 350.5C1122.75 343.75 1136.5 367.5 1112.25 378.75C1139.25 395.75 1139.25 424.75 1105.5 438C1080.75 447.25 1034.25 437 1033.75 408.5Q1032.75 387.25 1056.5 375Z')}else{original(emblems[0]);g.globalCompositeOperation='destination-out';disk(171.5,387,6.6,'#000')}},'Pendants');
   run(id+'.shine',body,hole,id,35,'吊牌按压亮边','plate contour',()=>{clip(tag,()=>{
    line(tag,'#fff984',13);fill(tag,'rgba(255,209,51,.24)');
    const x=body[0];g.translate(x,270);fill('M-10 136L126 0H163L-10 170ZM40 206L201 45V58L59 207Z','#fff9c780')
   })},'Pendants');
 }
 const lamp='M144 500V483Q148 474 167 474Q193 474 193 488V503L192 528Q213 531 212 546V562Q242 571 247 603L241 615L240 695Q238 716 212 725V739Q212 745 190 749V762L183 769Q196 804 202 859Q199 872 154 870Q115 870 110 859Q116 806 140 767L136 762V747L117 741L117 723Q93 717 93 697L96 616Q85 610 89 599Q94 577 115 566Q95 552 101 528Q106 501 144 500Z';
 run('lantern',[80,466,176,414],[168,481],'lantern',20,'左灯笼及穗子','cab',()=>original(lamp));
 // The socket stays still. The two lips sit above the axle, below the ball.
 const slot='M996 773Q996 718 1018 714H1103Q1129 716 1133 763L1169 1033L1151 1062L1041 1062L1023 1044L1007 890L998 830Z';
 run('lever.socket',[988,706,190,364],[1071,802],'mount',10,'固定金框与补全的深槽','cab + rail',()=>{
   original(slot);
   clip('M1024 748Q1026 729 1032 729H1097L1107 737L1114 782L1114 861L1104 900H1055L1047 882L1041 862L1033 854Z',()=>g.drawImage(images.rail,294,109,238,875,1020,726,100,180));
   clip('M1014 714H1107L1119 730H1014Z',()=>g.drawImage(images.rail,290,22,242,68,1014,713,106,17));
   clip(slot,()=>{
    g.drawImage(images.rail,94,352,137,490,994,826,33,75);
    fill('M1007 887L1027 890L1046 1024L1023 1044Z','#211113');
    fill('M1011 887L1028 890L1045 1025L1028 1042Z','#f9b511');
    line('M1016 892L1031 1037','#fff094',3);
    fill('M1002 860L1026 877L1026 890L1007 893Z','#ed9b0b');
   });
   line('M1032 730L1095 730L1100 734','#48211d',3);
   line(slot,'#1d1117',4)
 },'Lever');
 run('lever.stop',[949,821,92,92],[995,867],'mount',15,'金铆钉前遮片','cab',()=>original('M958 864L990 831Q995 826 1001 831L1031 862Q1035 867 1031 872L1000 903Q996 907 992 904L959 873Q955 869 958 864Z'),'Lever');
 const hub='M1037 752L1089 753Q1107 751 1108 786V808L1096 848L1041 849Z';
 run('lever.axle',[1028,742,88,116],[1071,802],'mount',11,'枢轴滚筒','cab',()=>{
   original(hub);
   clip(hub,()=>{fill('M1030 749H1105V777H1030Z','#452110');fill('M1033 756H1097V771L1040 768Z','#ffcf3b');line('M1043 758H1092','#ffec80',4)})
 },'Lever');
 run('lever.guard',[1024,742,96,130],[1071,802],'mount',13,'轴套前挡片','cab',()=>{
  original('M1031 754Q1034 747 1049 750L1055 768Q1064 833 1054 862L1034 864Q1040 809 1031 754ZM1091 750H1102Q1119 777 1107 827L1097 838Q1104 785 1091 750Z')
 },'Lever');
 run('lever.arm',[1036,627,92,164],[1071,766],'lever',12,'金杆，根部转轴','cab',()=>{
   clip('M1052 644L1110 650L1087 765Q1086 774 1068 774Q1051 773 1047 762Z',()=>{
     g.drawImage(images.cab,0,0);
     for(let i=0;i<14;i++)g.drawImage(images.cab,1050,658,58,1,1050+i*.10,658-i,58+i*.10,1.25)
   });
 },'Lever');
 run('lever.ball',[993,479,190,182],[1087,570],'lever',14,'红球头','cab',()=>{
   g.save();g.beginPath();g.ellipse(1087,569.5,86.3,82.6,0,0,Math.PI*2);g.clip();g.drawImage(images.cab,0,0);g.restore()
 },'Lever');
 for(const [id,raw,rect,desc] of [
  ['rate.ivory','keys',[160,43,1177,452],'普通倍率键'],['rate.gold','keys',[159,568,1178,451],'选中倍率键'],
  ['cell','tile',[108,81,1086,1052],'象牙格底'],['nav.plinth','nav',[7,111,2158,506],'导航底台']]){
  const [x,y,w,h]=rect,[tw,th]=id==='cell'?[240,216]:id==='nav.plinth'?[1080,288]:[168,120];
  run(id,[0,0,tw,th],null,'screen',40,desc,raw,()=>g.drawImage(images[raw],x,y,w,h,2,2,tw-4,th-4),'Screen')
 }
 const I='#101328',D='#211416',N='#252c4e',P='#fff2cf',G='#ffca47',W='#fff9e9',V='#981d38',green='#087323';
 function draw(p,fill,stroke,sw=3){if(fill){g.fillStyle=fill;g.fill(p)}if(stroke){g.strokeStyle=stroke;g.lineWidth=sw;g.stroke(p)}}
 function round(x,y,w,h,r,col,b,s){let p=new Path2D();p.roundRect(x,y,w,h,r);draw(p,col,b,s);return p}
 function circ(x,y,r,col,st,b){return round(x-r,y-r,r*2,r*2,r,col,st,b)}
 function shadow(fn,dy=8,col='rgba(28,11,24,.58)',blur=4){g.save();g.shadowColor=col;g.shadowBlur=blur;g.shadowOffsetY=dy;fn();g.restore()}
 function shape(d,fill,st,w){draw(new Path2D(d),fill,st,w)}
 function plaque(x,y,w,h){
 shadow(()=>round(x,y,w,h,h/2,G,I,6),5);
 round(x+4,y+3,w-8,h-9,h/2-5,'#ffec90');
 round(x+8,y+7,w-16,h-16,h/2-8,I);
 round(x+11,y+11,w-22,h-25,h/2-12,'#20304a');
 shape('M'+(x+35)+' '+(y+15)+'h'+(w-70)+'l-16 5h-'+(w-68)+'Z','#40506a')
 }

 run('hud.wallet',[0,0,880,112],null,'hud',50,'三资源共用底框','06 layout',()=>plaque(10,9,860,86),'Screen');
 for(const [id,r] of [['avatar',82],['settings',60]]){
   const x=r+6,y=x;run('hud.'+id,[0,0,2*x,2*x],null,'hud',51,'顶栏外圈','06 layout',()=>{
    circ(x,y,r,'#a95e1a',I,7);circ(x,y-3,r-4,G,P,3);circ(x,y-3,r-10,I)
   },'Screen')
 }
 run('hud.plus',[0,0,72,72],null,'hud',52,'资源加号','06 layout',()=>{
  circ(36,36,31,'#c46c16',I,4);circ(36,33,28,G,W,3);round(18,30,36,10,3,N);round(31,17,10,36,3,N)
 },'Screen');
 run('rate.check',[0,0,48,48],null,'screen',41,'倍率选中钩','06 layout',()=>shape('M9 26L19 37L40 12',null,D,11),'Screen');
 return cuts;
},urls);
for(const [id,r] of Object.entries(data)){
 if(r.edge)console.log('edge',id,r.edge);
 write(id,r.category,Buffer.from(r.b,'base64'),r.box,r.pivot,r.group,r.z,r.desc,r.source)
}
for(const id of ['bg.summon','scene.duo','nav.fox','nav.bag','nav.summon','nav.battle','symbol.ninja','symbol.star','symbol.fox','symbol.blade','face.00','money.ticket','money.ruby','money.coin','glyph.gear']){
 const source=(/^(bg|scene)\./.test(id)?'Scenes/':'Icons/')+id+'.png';
 write(id,'Shared',fs.readFileSync(fs.existsSync(kit+source)?kit+source:base+'Shared/'+id+'.png'),null,null,'shared',40,'沿用公共资源',source,id==='bg.summon'?'RGB':'RGBA')
}
fs.writeFileSync('sprites.json',JSON.stringify({sprites:rows},null,2));
console.log('Exported',rows.length)
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
