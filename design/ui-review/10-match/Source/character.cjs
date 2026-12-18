// Dedicated 2x sprites for the character and spirit windows, exported without text.
const {fs,path,run,png,sha,file}=require('./lib.cjs');
const shapes=[
 ['counter',180,54,'转动 · 数量底牌'],['chain',52,42,'战斗 · 技能顺序'],['petOn',448,152,'通灵兽 · 选中'],['petOff',444,132,'通灵兽 · 常态'],
 ['step',104,78,'进阶箭头'],['skillBrush',548,120,'技能名 · 朱砂刷痕'],
 ['tag',252,100,'职业短签'],['level',204,72,'等级签'],['identity',368,191,'立绘姓名墨迹'],
 ['topInk',388,126,'标题墨迹'],['back',264,96,'返回底板'],['skillFrame',322,312,'技能金边'],
 ['maple',140,128,'枫叶'],['flamecut',320,320,'烈火斩'],['spiritfire',320,320,'狐火']
];
async function make({page,add}){
 for(let [key,w,h,desc] of shapes){
  const paint=['flamecut','spiritfire'].includes(key),src='Source/Paint/'+key+'.png';
  const data=await page.evaluate(async({key,w,h,url})=>{
   const c=document.createElement('canvas');c.width=2*w;c.height=2*h;
   let g=c.getContext('2d');g.scale(2,2);g.lineJoin='round';g.lineCap='round';
   const ink='#101328',ivory='#fff2cf',dark='#082024',mint='#53e0b0',sun='#ffca47',wine='#981d38';
   function draw(path,fill,edge,sw=2){if(typeof path==='string')path=new Path2D(path);
    if(fill){g.fillStyle=fill;g.fill(path)}if(edge){g.strokeStyle=edge;g.lineWidth=sw;g.stroke(path)}return path}
   function cut(i,j,r,col,edge,sw,dy=0){
     let a=i,b=w-i,t=i+dy,v=h-j;
     return draw('M'+(a+r)+' '+t+' H'+(b-r)+'L'+b+' '+(t+r*.82)+' V'+(v-r*.82)+' L'+(b-r)+' '+v+' H'+(a+r)+' L'+a+' '+(v-r*.82)+' V'+(t+r*.82)+'Z',col,edge,sw)
   }
   function rr(n,r,f,s,b){let p=new Path2D;p.roundRect(n,n,w-2*n,h-2*n,r);return draw(p,f,s,b)}
   if(url){
     let im=new Image;im.src=url;await im.decode();g.imageSmoothingQuality='high';
     const z=Math.min(im.width,im.height);rr(0,39,ink);g.clip(rr(0,39));g.drawImage(im,(im.width-z)/2,(im.height-z)/2,z,z,0,0,w,h)
   }else if(key==='petOn'||key==='petOff'){
     const on=key==='petOn';
     cut(5,4,42,'#072329','#0c1218',6);
     cut(7,13,40,'#0f564c','#0b242b',3);
     cut(9,17,39,on?'#238273':'#164841','#87c7ad',4);
     draw('M9 44 L49 11 H328 L50 17Z','#b4f6cd');
     draw('M11 88L51 123H118L54 130Z','#0a3634');
     if(on){
       cut(21,25,32,'#de9a35','#38231b',4,-1);
       cut(23,29,30,'#ffe7a9','#fffbcc',4,-1);
       cut(32,36,23,'#ffedc2','#ca8a3a',2);
       cut(34,38,22,null,'#fffbd9',2);
       draw('M37 55L56 37H184L104 112H55L37 97Z','#fffbdf52');
       draw('M72 23L172 23 158 27 65 29Z','#fffcea')
     }else{
       cut(14,22,36,'#113837','#568880',2);
       draw('M18 46L51 18H390L414 33L378 23H55Z','#24564e');
       draw('M17 86L51 110H394L426 84 393 104H54Z','#0d2b2c')
     }
   }else if(key==='counter'){
     rr(2,24,'#682216','#ffdc89',3);rr(6,20,'#792818','#8a3c1b',2);
   }else if(key==='chain'){
     for(let i=0;i<2;i++){
      g.save();g.translate(i*21,0);draw('M3 4H14L27 21L14 38H3L15 21Z',sun,'#33241e',3);draw('M5 5H14L25 21H20Z','#fff2a2');g.restore()
     }
   }else if(key==='step'){
     draw('M5 24H53V5L99 39 53 73V54H5Z',sun,'#71370e',6);
     draw('M8 28H58V12L91 38H8Z','#fff3a3');
     draw('M57 53L91 39L57 65Z','#ee9833')
   }else if(key==='skillBrush'){
     // Short square heel under the first character. A broken dry edge trails on the right.
     draw('M7 80L17 64 6 69 29 37 23 39 41 17 92 14 80 11 217 14 312 8 301 12 401 6 382 13 449 11 420 17 523 19 481 24 540 27 470 34 505 38 458 43 470 47 431 54 462 56 428 62 439 66 399 71 408 75 385 79 416 83 365 88 369 91 319 93 342 96 200 100 196 97 126 106 146 101 47 114 23 106 32 97 13 100 20 85Z','#b52226');
     draw('M12 70L44 20 230 16 357 12 323 18 482 21 388 30 298 28 309 32 75 38Z','#ce3935');
     draw('M26 104L99 88 260 91 329 85 412 83 357 91 52 108Z',wine);
     let v=512;const rand=()=>((v=Math.imul(v,1664525)+1013904223>>>0)/4294967296);
     for(let i=0;i<60;i++){
      let yy=10+rand()*81,xx=470-yy*1.45+rand()*70;
      draw('M'+(xx-60)+' '+yy+'l'+(20+rand()*57)+' '+(-rand()*5),null,i%4?'#b42127c2':'#f5744b72',rand()*2+.5)
     }
   }else if(key==='tag'){
     draw('M4 79L27 53 8 57 38 24 34 19 90 11 144 9 136 14 244 6 226 28 247 25 220 55 229 55 204 82 151 80 161 84 32 94 37 80Z','#c32523','#fff6df',5);
     draw('M28 68L60 42 46 62 214 58 197 75 41 87Z','#981d3866')
   }else if(key==='level'){
     draw('M5 67L22 19Q29 6 47 6L189 3Q204 3 198 19L187 58Q185 67 171 66Z','#f8d99f','#47282a',4);
     draw('M11 60L31 13 190 8 175 54Z','#ffecc3')
   }else if(key==='identity'){
     draw('M4 91L55 51 49 46 123 17 118 11 179 20 225 5 222 11 308 6 298 15 353 18 327 37 358 39 313 70 345 67 309 92 360 87 299 125 323 121 278 150 230 153 222 162 120 168 139 156 35 184 52 162 13 178 35 137 6 148 19 124 6 127 16 100Z','#172438','#fff2cf',5);
     draw('M17 79L102 35 75 61 181 19 136 48 246 19 111 80 126 62 16 97Z','#253751');
     draw('M32 153L179 113 145 139 278 122 165 153 171 143 44 164Z','#0f192e')
   }else if(key==='topInk'){
     draw('M21 90L96 77 345 42 331 48 380 44 328 67 346 66 287 88 73 115 92 102 20 122 33 103Z','#be2d28');
     draw('M6 88L38 64 18 67 81 35 43 43 105 20 180 9 159 18 295 5 271 16 323 13 281 31 345 26 309 41 328 41 216 79 223 71 143 94 172 77 48 107 58 92 15 102Z','#101328f7')
   }else if(key==='back'){
     const a='M6 48L52 6H216Q258 6 258 48Q258 90 216 90H52Z';
     draw(a,ink,ink,10);draw(a,'#20283b','#f8d996',4);
   }else if(key==='skillFrame'){
     rr(6,46,null,'#2f181b',9);rr(10,41,null,'#ffe29a',7);rr(15,37,null,'#48231a',4);
     draw('M16 32Q23 8 48 7H171L47 12Q29 13 16 32Z','#fffbe1');
   }else if(key==='maple'){
     draw('M8 71L32 47 23 42 48 40 24 11 52 17 73 40 77 8 85 16 92 5 102 43 109 36 131 34 112 57 132 63 101 71 88 96 76 69 62 94 52 78Z','#d43328','#7d1a28',2);
     draw('M9 71L45 47 24 13 72 49 91 9 90 55 126 37 87 66 53 77Z','#ff503d');
     draw('M84 59Q87 108 29 122',null,'#901f16',4)
   }
   return c.toDataURL().split(',')[1]
  },{key,w,h,url:paint?file(src):null});
  const id='detail.'+key;
  let r={pack:'MoonriseArt',category:paint?'Props':'Details',id,file:id+'.png',px:[w*2,h*2],pivot:[.5,.5],mode:'RGBA',desc,method:'simple',unityBorder:[],sizes:[{w,h}],source:paint?src:'character.cjs'};
  fs.mkdirSync(path.dirname(png(r)),{recursive:true});fs.writeFileSync(png(r),Buffer.from(data,'base64'));add(r)
 }
}
module.exports=make;
if(require.main===module)run(async page=>{
 let sprites=require('./Base/detail10.json').sprites;
 await make({page,add(r){r.sha256=sha(png(r));sprites.push(r)}});
 fs.writeFileSync('sprites.json',JSON.stringify({sprites},null,1))
});
