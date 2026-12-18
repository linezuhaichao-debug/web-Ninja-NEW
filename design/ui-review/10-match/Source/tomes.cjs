// Shared spell list art. Body, titles, copy, item icons and action chevrons stay independent.
const {fs,path,png}=require('./lib.cjs');
module.exports=async({page,add})=>{
 const pieces=[
  ['paper',920,236,'秘卷条目底纸'],['short',278,90,'二字卷名签'],['long',362,90,'四字卷名签'],
  ['fortune',298,268,'转运'],['flame',196,174,'余烬底纹'],['rain',196,174,'天火底纹'],
  ['wind',196,174,'转运底纹'],['learned',790,148,'已习得按钮']
 ];
 for(const [key,w,h,desc] of pieces){
  const scale=key==='paper'?1:2;
  const data=await page.evaluate(({key,w,h,scale})=>{
   const c=document.createElement('canvas');c.width=w*scale;c.height=h*scale;
   const g=c.getContext('2d');g.scale(scale,scale);g.lineJoin='round';g.lineCap='round';
   const ink='#241421',black='#181426',gold='#ffca37',ivory='#fff3cd',red='#dd221e',white='#fff9e5';
   function path(d,f,s,t=3){
    const a=typeof d==='string'?new Path2D(d):d;
    if(f){g.fillStyle=f;g.fill(a)}
    if(s){g.strokeStyle=s;g.lineWidth=t;g.stroke(a)}
    return a
   }
   function ellipse(x,y,rx,ry,...args){
    const a=new Path2D();a.ellipse(x,y,rx,ry,0,0,Math.PI*2);path(a,...args)
   }
   function mirror(fn){for(const i of [0,1]){g.save();if(i){g.translate(w,0);g.scale(-1,1)}fn();g.restore()}}
   if(key==='paper'){
     const rim='M75 6H845Q865 6 880 30Q884 36 900 42Q915 46 915 63V175Q915 187 904 190Q893 194 884 207Q868 230 850 230H70Q51 230 36 207Q27 194 15 190Q5 187 5 175V63Q5 46 20 42Q36 36 40 29Q55 6 75 6Z';
     path(rim,'#ffe3ac69','#86603f',3.2);
     g.save();g.clip(new Path2D(rim));
     path('M0 0H920V236H0Z','#fff5e182');
     path('M6 83L55 15H866L914 82V69L872 7H42Z','#edc48d69');
     path('M3 207L48 226H874L916 202V235H4Z','#edc48d69');
     g.restore();
     path('M73 12H847Q864 12 878 35Q881 42 898 47Q909 50 909 67V171Q909 181 898 185Q885 190 878 202Q864 224 847 224H73Q57 224 42 202Q35 190 22 185Q11 181 11 171V67Q11 50 23 47Q39 42 42 35Q56 12 73 12Z',null,'#fffcf3',4);
     mirror(()=>{
       path('M18 94V69Q18 54 32 51Q48 47 49 32Q59 15 77 18Q60 21 62 30Q75 42 54 48Q54 69 36 70Q21 72 18 94Z','#dcad70');
       path('M21 70Q25 54 36 56Q44 57 42 62Q40 66 36 62Q31 59 21 70Z','#fff6dc');
       path('M839 18H134L82 17Q67 17 66 26Q81 20 118 20H838Z','#daaf7f');
       path('M18 172Q19 182 31 183L51 205 65 217Q54 217 46 207Q34 190 25 190Q16 185 18 172Z','#d0a16b')
     })
   }else if(key==='short'||key==='long'){
     const r=w-47;
     const face=new Path2D('M47 5H'+r+'C'+(r+12)+' 5 '+(r+8)+' 14 '+(r+19)+' 19L'+(w-11)+' 27Q'+(w-5)+' 30 '+(w-5)+' 36V54Q'+(w-5)+' 60 '+(w-11)+' 63L'+(r+20)+' 71Q'+(r+10)+' 75 '+(r+8)+' 81Q'+(r+7)+' 85 '+r+' 85H47Q40 85 39 81Q37 75 27 71L11 63Q5 60 5 54V36Q5 30 11 27L28 19C39 14 35 5 47 5Z');
     path(face,'#ffe8ae','#442114',4.7);
     g.save();g.clip(face);
     path('M8 51L36 21 50 8H'+(w-45)+'L'+(w-10)+' 36  '+(w-23)+' 67 41 78Z','#ffefcb');
     path('M17 26L32 19 44 9H'+(w-47)+'L'+(w-36)+' 17 52 14 37 22Z',white);
     path('M28 68L48 79H'+(w-48)+'L'+(w-15)+' 57  '+(w-21)+' 78  '+(w-46)+' 88 45 89Z','#edb257');
     path(face,null,'#f9c361',8);
     g.restore();path(face,null,'#341b12',3.5)
   }else if(key==='flame'){
     path('M30 141C-3 109 7 77 31 57L27 75Q38 44 81 36Q51 66 73 71C105 61 83 30 120 8C99 42 150 52 110 95Q101 115 129 101C107 132 76 132 79 106L83 81Q13 108 30 141Z M126 81C152 58 132 48 155 33C142 57 172 67 143 81L126 102Z M147 126Q150 94 184 78Q187 89 193 88Q183 110 147 126Z M45 171C72 126 101 163 130 118C116 161 75 146 45 171Z','#d9944c')
   }else if(key==='rain'){
     for(const [x,y,r] of [[47,113,1],[96,67,.68],[74,148,1.12],[146,116,.84],[109,93,.53]]){
      g.save();g.translate(x,y);g.scale(r,r);
      path('M-9 -7L55 -90L11 6C5 21 -19 10 -9 -7Z','#ed7245');
      path('M-7 -4L24 -35 7 4C1 16 -15 6 -7 -4Z','#ffbe50');ellipse(-2,3,5,5,ivory);g.restore()
     }
   }else if(key==='wind'){
     path('M0 137Q18 115 23 109C39 85 77 104 82 81Q86 70 73 73Q68 78 77 80C55 101 31 77 51 60Q62 50 93 49C139 11 168 57 158 81Q188 73 192 113Q188 139 157 137Q136 133 149 120Q158 115 162 120Q140 104 126 137Q106 168 35 148Q65 151 83 133C100 119 115 112 144 112Q114 100 95 116C71 134 60 112 0 137Z','#ce9c5a');
     path('M60 95Q90 90 83 76C106 100 120 76 112 70C98 61 93 82 106 79Q94 88 89 75Q88 62 109 61Q136 68 114 94Q98 88 94 96Z','#ffeece')
   }else if(key==='learned'){
     const frame='M9 82L31 52Q43 38 72 42L110 13Q117 8 139 8H651Q670 8 681 14L719 42Q749 37 761 54L781 82 748 118Q736 133 688 126L663 140H128L102 126Q61 132 46 120Z';
     path(frame,'#c37c16',black,8);
     g.save();g.clip(new Path2D(frame));path(frame,'#1a665e','#ffe793',22);
     path('M60 53Q179 10 278 27L569 25 359 34H611L527 42H697L397 54 271 49 320 44 130 49 212 55Z','#348679');
     path('M87 129L156 108 289 108 251 114 628 96 466 112 722 111 644 128Z','#13534e');
     path('M137 129H653L632 139H157Z','#8e4a0a');g.restore();
     path(frame,null,black,4);
     mirror(()=>{
      path('M13 79L37 53Q52 39 77 51Q95 66 79 84Q64 96 55 80Q51 70 61 71Q59 81 67 77C82 70 58 53 42 81Q31 103 86 109Q103 110 113 127Q64 127 47 115Z','#ffc430','#39211a',3);
      path('M21 77Q51 37 79 58Q52 48 33 84Z M51 113L92 117 98 121 60 118Z','#fff3aa')
     })
   }else if(key==='fortune'){
     // Braided loop behind the cylinder.
     path('M128 102Q54 86 19 136L37 146L32 163Q52 164 60 143Q66 134 98 136Z','#951d22',black,6);
     path('M30 132Q56 98 103 106L70 122 56 117Z M28 171Q52 132 93 135L89 151Q48 152 42 181Z',red,ink,4);
     path('M30 154L42 156 50 170 40 181 24 173Z',gold,ink,4);
     path('M29 173Q15 178 6 211L48 226L53 185Z','#be2624',black,5);
     path('M37 177Q23 184 17 209L27 213Z','#ff6040');
     path('M46 184L39 219M37 198L34 217',null,ink,2);
     g.save();g.translate(176,130);g.rotate(.60);
     ellipse(0,-115,44,14,'#e78721',black,6);
     path('M-46 -115Q-2 -143 46 -115V114H-46Z',gold,black,5);
     path('M-25 -123L-12 -125V115H-28Z','#fffdcf');path('M25 -122L43 -116V113H22Z','#8e4a16');
     const body=path('M-60 -90Q-55 -121 0 -120Q53 -120 60 -90V96Q-7 126 -60 96Z','#108665',black,6);
     g.save();g.clip(body);
     path('M-59 -88L-20 -102 7 -105 10 98H-58Z','#1ab27f');
     path('M34 -101L58 -89V100L29 105Z','#06473f');
     path('M-48 -86L-32 -97V89L-47 90Z','#75d69d');
     path('M-59 -87Q-15 -101 60 -74V-130H-64Z','#06473f');
     for(const [x,y,s] of [[0,-54,1.13],[-20,50,.93],[36,48,.8]]){
       g.save();g.translate(x,y);g.scale(s,s);
       for(let j=0;j<4;j++){
         path('M0 -2C-5 -6 -31 -24 -14 -32Q-4 -36 0 -29Q15 -39 20 -25Q17 -12 0 -2Z','#fff29e');
         g.rotate(Math.PI/2)
       }
       ellipse(0,0,6,6,'#ffae24');g.restore()
     }
     path('M-65 -125H65V-88Q54 -119 1 -112Q-59 -111 -63 -80Z','#622b14');
     path('M-66 -74Q-47 -118 2 -112Q53 -116 65 -74L58 -70Q-1 -110 -60 -72Z','#db9124',black,4);
     path('M-57 -83Q-36 -108 3 -107L-22 -100Z','#fff6bc');
     path('M-62 94Q-30 59 15 70L62 94V116H-63Z','#c37a24');
     g.restore();
     ellipse(0,96,60,30,'#582d1f',black,6);ellipse(0,97,37,20,'#fbb337',black,4);
     path('M-31 98Q-3 77 32 98V119Q-2 144 -31 118Z','#d68822',black,4);
     path('M-21 95L-6 91V116H-21Z','#ffe681');ellipse(0,119,31,13,'#713e28',black,4);
     path('M-65 10Q-18 -32 56 -1L62 25Q-9 -4 -61 39Z','#8b2025',black,5);
     for(let i=0;i<6;i++){
       g.save();g.translate(-56+i*22,17+Math.pow(i-3,2)*1.55-20);g.rotate(-.42+i*.13);
       path('M-7 16Q-17 -3 -10 -11Q6 -15 18 10Q18 18 10 19Z','#dc2b21',ink,3);
       path('M-9 -7Q1 -9 9 8L-7 3Z','#ff7155');g.restore()
     }
     path('M13 -29A34 34 0 1 0 28 26A28 28 0 0 1 13 -29Z',gold,black,4);
     path('M-32 -15Q-38 -29 8 -34Q-30 -24 -18 12Z',white);
     g.restore()
   }
   return c.toDataURL().split(',')[1]
  },{key,w,h,scale});
  const id='tome.'+key,r={pack:'MoonriseArt',category:'Tomes',id,file:id+'.png',px:[w*scale,h*scale],desc,source:'tomes.cjs',mode:'RGBA',method:'simple',unityBorder:[],sizes:[{w,h}],pivot:[.5,.5]};
  if(key==='paper')Object.assign(r,{method:'sliced',unityBorder:[92,80,92,80],sizes:[{w:920,h:236},{w:920,h:258},{w:920,h:284}]});
  fs.mkdirSync(path.dirname(png(r)),{recursive:true});
  fs.writeFileSync(png(r),Buffer.from(data,'base64'));add(r)
 }
}
