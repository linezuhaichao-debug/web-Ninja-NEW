// Shared utility faces/icons and equipment components. Keep the approved
// mount.* IDs stable across all screens using utilityHeader.
const {fs,path,run,png,sha}=require('./lib.cjs');
async function make({page,add}){
 const out=await page.evaluate(()=>{
  const list=[],ink='#101328',cream='#fff2cf',gold='#ffca47',edge='#382518',paper='#fff9e9';
  let g,w,h;
  const path=(s,f,b,k=1)=>{
   const p=typeof s==='string'?new Path2D(s):s;
   if(f){g.fillStyle=f;g.fill(p)}
   if(b){g.strokeStyle=b;g.lineWidth=k;g.stroke(p)}
   return p
  };
  const ellipse=(x,y,rx,ry,...colors)=>{let p=new Path2D;p.ellipse(x,y,rx,ry,0,0,Math.PI*2);return path(p,...colors)};
  function sprite(key,desc,a,b,paint){
   w=a;h=b;const c=document.createElement('canvas');c.width=4*w;c.height=4*h;
   g=c.getContext('2d');g.scale(4,4);g.lineJoin='round';g.lineCap='round';paint();
   list.push({key,desc,px:[c.width,c.height],data:c.toDataURL().split(',')[1]})
  }
  const rr=(x,y,a,b,r,...colors)=>{const p=new Path2D;p.roundRect(x,y,a,b,r);return path(p,...colors)};
  const nav=()=>{
   rr(1,2,w-2,h-3,h/2,ink,ink,1.8);
   rr(2,1,w-4,h-5,h/2,gold,edge,1.5);
   rr(4,3,w-8,h-9,h/2,'#25263a',cream,1.2);
   rr(6,5,w-12,h-13,h/2,null,'#101328',1.1);
   path('M8 16Q13 4 25 4H'+(w-22)+'L25 6Q14 6 8 16Z',paper)
  };
  sprite('back','返回 · 胶囊底',86,52,nav);
  sprite('zoom','放大 · 圆底',60,62,nav);
  sprite('arrow','返回 · 左箭头',46,34,()=>{
   const d='M2 17L21 2Q23 1 23 4V10H42Q45 10 45 13V21Q45 24 42 24H23V30Q23 33 20 31Z';
   path(d,'#f9df95',ink,2);
   path('M4 17L21 4V12H43V18H22V26Z',cream);
   path('M6 16L20 5L18 9Z',paper)
  });
  sprite('lens','放大 · 镜片',40,41,()=>{
   path('M24 25L35 36',null,ink,10);path('M24 24L35 35',null,'#ffe394',7);
   ellipse(16,16,14,14,'#ffdf87',ink,2);ellipse(16,16,9,9,ink);
   path('M11 16H21M16 11V21',null,cream,3.5);
   path('M5 14Q8 4 17 4',null,paper,1.7)
  });
  // The empty and occupied recesses have different widths in the art board.
  for(const active of [true,false])sprite(active?'sun':'paper',active?'武器槽 · 日轮':'护具槽 · 云纹',active?248:222,222,()=>{
   function bevel(i,b,r,...colors){
     const p=new Path2D(),right=w-i;
     p.moveTo(i+r,i);
     // Short flats on the corners with a curved lead-in.
     const corner=(x,y,a,b,c,d)=>{
       p.lineTo(x-a*r,y-b*r);
       p.quadraticCurveTo(x-a*r*.75,y-b*r*.75,x-a*r*.6+c*r*.4,y-b*r*.6+d*r*.4);
       p.lineTo(x-a*r*.4+c*r*.6,y-b*r*.4+d*r*.6);
       p.quadraticCurveTo(x+c*r*.75,y+d*r*.75,x+c*r,y+d*r)
     };
     corner(right,i,1,0,0,1);corner(right,b,0,1,-1,0);
     corner(i,b,-1,0,0,-1);corner(i,i,0,-1,1,0);p.closePath();
     return path(p,...colors)
   }
   bevel(2,220,24,'#fce9c2','#d6b58d',3);
   bevel(5,218,22,null,'#fff9de',2);
   bevel(10,211,20,null,'#e7c998',1);
   const p=bevel(13,190,18,active?'#ffc568':'#e6cba7',active?'#66391d':'#b9946f',2.5);
   g.save();g.clip(p);
   if(active){
    g.save();g.translate(w/2,105);
    for(let j=0;j<16;j++){
     g.rotate(Math.PI/8);
     path('M0 0L-22 -159 12 -162Z',j%2?'#fff1a8':'#ffe086');
     path('M0 0L-7 -100 13 -120Z','#fff6ba')
    }
    g.restore();ellipse(w/2,105,56,53,'#fff8bf');
    path('M10 9H116L11 45ZM188 8H240V57Z','#ff9c585f')
   }else{
    path('M14 17H209V64L198 31 149 26H26L14 43Z','#d9b992');
    path('M11 165Q28 146 40 154C58 127 96 142 92 157Q103 149 111 157C121 148 140 153 147 144C174 124 211 140 196 162L219 151V195H12Z','#fff0c9');
    path('M8 174Q29 150 52 161C49 139 89 138 86 158C83 170 61 170 64 157Q68 151 76 158C68 144 52 157 68 168H127Q135 154 153 159C137 133 195 131 190 150Q190 167 161 157Q158 150 175 152Q171 142 157 150Q150 164 185 165Q202 156 218 161V196H8Z','#dab992');
    path('M10 174Q30 155 52 170L97 171Q114 162 137 170C159 163 168 181 195 165L217 162V193H11Z','#fff3ce')
   }
   g.restore();path(p,null,active?'#603212':'#bd9971',2.25);bevel(16,187,16,null,active?'#fffbd8':'#fff1d39c',2);
   path('M5 23L23 4H'+(w-24)+'L31 8Z',paper)
  });
  sprite('blade','风魔手里剑 · 装配大图',212,178,()=>{
    const red='#e93325',ruby='#9d1b20',glint='#ff8062';
    // Silk cord and knot behind the steel. The centre aperture stays transparent.
    for(const [x,y,rot] of [[70,91,-.5],[54,97,-.5],[41,105,-.57],[124,119,.35],[137,129,.56],[151,137,.58],[164,145,.63]]){
      g.save();g.translate(x,y);g.rotate(rot);
      ellipse(0,0,13,10,ruby,ink,2.6);ellipse(-2,-3,10,6,red);
      path('M-10 -4 Q-6 -11 6 -7L-1 -5Z',glint);g.restore()
    }
    path('M164 150Q188 145 201 169L166 175Q166 166 164 150Z',ruby,ink,2);
    path('M170 156L180 152 196 169 181 170Z',red);
    path('M34 110Q15 121 4 156Q23 171 49 168Q40 141 44 117Z',ruby,ink,2.6);
    path('M32 114Q16 133 8 155L18 161 27 138 22 161 34 164 37 136 44 164 39 114Z',red);
    path('M28 124L10 153 17 150ZM25 149L31 130 29 146Z',glint);
    ellipse(39,109,13,12,ruby,ink,2.4);ellipse(37,106,10,7,red);
    path('M29 107Q33 98 41 102L35 103Z',cream);
    steel()
  });
  sprite('steel','风魔手里剑 · 材料',178,178,()=>{g.translate(-33,0);steel()});
  function steel(){
    const outline='M39 38L104 46 193 6 168 81 205 137 128 117 55 168 76 94Z';
    path(outline,'#485c86',ink,4);
    path('M39 38L111 78 76 94Z M193 6L168 81 111 78Z M111 78L205 137 128 117Z M55 168L76 94 111 78Z','#253452');
    path('M42 40L106 49 112 77Z M113 78L109 47 190 9Z M59 162L111 83 128 114Z M119 80L166 83 199 132Z','#87a5e1');
    path('M44 42L74 49 99 73Z M118 65L189 9 135 57Z M69 151L123 100 117 118Z M152 105L180 106 196 129Z','#b4ccff');
    path('M43 40L103 47 112 64 101 51 58 44 88 64Z M109 47L191 8 143 49 159 30 115 49 113 65Z M122 77L167 79 202 134 167 87 153 85 175 107 147 86Z M59 162L77 93 100 83 82 98 74 125 89 111Z','#f9fcff');
    path('M167 81L191 10 176 63Z M57 165L129 114 127 117Z M201 134L145 116 130 117Z','#101328');
    path('M73 92L58 67 73 80Z M149 57L176 30 157 55ZM93 119L78 139 101 119Z','#6c8dbc');
    ellipse(113,81,25,23,'#e9f2ff',ink,2.5);
    ellipse(113,82,21,20,'#485c86','#aabfdc',1);
    ellipse(114,84,18,16,'#101328');ellipse(114,87,15,12,ink);
    g.globalCompositeOperation='destination-out';ellipse(114,87,14.5,11.5,ink);
    g.globalCompositeOperation='source-over';
    path('M95 70Q106 54 125 63Q106 59 95 77Z',paper)
  }
  sprite('plus','护具 · 空槽加号',78,78,()=>{
    const d='M33 4H45Q49 4 49 8V28H70Q74 28 74 32V46Q74 50 70 50H49V70Q49 74 45 74H33Q29 74 29 70V50H8Q4 50 4 46V32Q4 28 8 28H29V8Q29 4 33 4Z';
    path(d,cream,paper,5);path(d,'#ffedba','#704324',2.7);
    path('M31 8H47V12H31ZM6 31H29V34H6Z',paper)
  });
  sprite('dot','可装配提示',36,37,()=>{
    ellipse(18,20,16,16,ink);ellipse(18,17,15.6,15.6,cream,edge,1.5);
    ellipse(18,17,13,13,'#ad1420');ellipse(17,15,11.8,10.9,'#ff4034');
    ellipse(13,10,3.4,2.4,paper);path('M7 21Q14 29 29 20Q21 33 7 21Z','#e71b1c')
  });
  for(const large of [true,false])sprite(large?'nameLong':'name',large?'武器名牌':'护具名牌',large?214:180,46,()=>{
    const plate=(n,col,line,k)=>path('M'+n+' 23L'+(16+n)+' '+n+' H'+(w-16-n)+' L'+(w-n)+' 23 '+(w-16-n)+' '+(46-n)+' H'+(16+n)+'Z',col,line,k);
    plate(1.3,'#1d2030',edge,2.5);plate(3.1,null,'#ffe69d',2.2);plate(5.4,null,ink,1);
    path('M7 23L20 6H'+(w-20)+'L'+(w-47)+' 10H31L18 22Z','#485c8655')
  });
  return list
 });
 for(const {key,px,desc,data} of out){
  const id='mount.'+key,r={pack:'MoonriseArt',category:'Details',id,file:id+'.png',px,desc,mode:'RGBA',method:'simple',pivot:[.5,.5],unityBorder:[],source:'equipment.cjs',sizes:[{w:Math.round(px[0]*.525),h:Math.round(px[1]*.525)}]};
  fs.mkdirSync(path.dirname(png(r)),{recursive:true});fs.writeFileSync(png(r),Buffer.from(data,'base64'));add(r)
 }
}
module.exports=make;
if(require.main===module)run(async page=>{
 const sprites=require('../sprites.json').sprites.filter(r=>!r.id.startsWith('mount.'));
 await make({page,add(r){r.sha256=sha(png(r));sprites.push(r)}});
 fs.writeFileSync('sprites.json',JSON.stringify({sprites},null,1))
});
