// 09L / 09C. Reusable 2x cutouts. All text and portraits are separate.
const {fs,path,png}=require('./lib.cjs');
module.exports=async({page,add})=>{
 const pieces=[
   ['stagePlate',552,90,'关卡与波次底牌'],['tabOn',454,122,'暂停页签选中'],['tabOff',410,98,'暂停页签普通'],
   ['section',888,98,'月牙墨条与金云分隔线'],['mask',112,108,'杂兵面具'],['oni',218,204,'赤鬼头像'],
   ['attention',84,78,'警示光芒'],['arrow',100,100,'技能顺序箭头'],['spark',68,119,'三连闪电'],
   ['burst',210,194,'技能释放火花'],['flare',238,234,'觉醒头像焰边']
 ];
 for(const [key,w,h,desc] of pieces){
  const data=await page.evaluate(({key,w,h})=>{
   const c=document.createElement('canvas');c.width=2*w;c.height=2*h;
   const g=c.getContext('2d');g.scale(2,2);g.lineJoin='round';g.lineCap='round';
   const deep='#171224',black='#19131b',gold='#ffca29',cream='#fff2cf',white='#fffaf1',red='#df2519',shade='#93202a';
   function p(d,f,s,t=3){
    const a=new Path2D(d);
    if(f){g.fillStyle=f;g.fill(a)}
    if(s){g.strokeStyle=s;g.lineWidth=t;g.stroke(a)}
   }
   function mirror(fn){for(const side of [1,-1]){g.save();if(side<0){g.translate(w,0);g.scale(-1,1)}fn();g.restore()}}
   function disk(x,y,r,f,s,t=3){
    g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=f;g.fill();if(s){g.strokeStyle=s;g.lineWidth=t;g.stroke()}
   }
   if(key==='stagePlate'){
    p('M32 4H520Q525 4 529 11L549 45 529 79Q525 86 520 86H32Q25 86 21 79L3 45 21 11Q25 4 32 4Z','#192540',deep,5);
    p('M34 9H518Q523 9 525 14L543 45 524 77 518 81H34L28 77 9 45 28 14Z',null,'#ffdc81',3);
    p('M31 12H517L522 17H34L19 36Z','#fff7d9');
    p('M20 54L34 76H518L533 54 532 66 519 81H32Z','#090f254f')
   }else if(key==='tabOn'){
    p('M9 34L52 5H403L434 34V81Q457 96 447 109Q436 123 415 102H17Q5 102 5 90V45Q5 39 9 34Z','#d2890a',black,6);
    p('M12 36L54 10H400L429 36V85L442 103L417 94H17Q10 94 10 86Z','#ffca30','#fff8c6',4);
    p('M16 38L56 13H397L422 34H59L24 72H15Z','#ffde70');
    p('M18 38L57 13H217L169 19H60L25 38Z',white);
    p('M34 90L415 87 420 36 426 39V92Z','#eb930e')
   }else if(key==='tabOff'){
    p('M4 95V29L39 4H373L406 29V95Z','#f4dec3','#603b25',3);
    p('M10 92V32L41 10H369L400 32V92',null,'#fff9ea',5);
    p('M15 35L44 14H183L59 19 22 46V82H15Z','#ffeed9')
   }else if(key==='section'){
    // Dry outer ink, solid area under the four-character heading.
    p('M4 49L51 31 32 29 95 18 57 15 261 18 302 11 280 19 365 16 349 22 405 23 383 30 429 32 393 41 414 43 376 52 413 53 382 60 390 65 340 67 363 72 322 74 329 78 262 74 188 82 206 75 81 84 87 79 38 79 53 71 17 69 28 63 6 58 20 55Z','#18203b');
    p('M16 68L73 73 48 75M94 12L189 15 167 12M341 81L399 70 379 77M345 13L377 10 361 15M371 29L436 24 424 28M221 80L273 80 220 84','#222c45');
    p('M60 12C91 0 101 47 70 50Q51 52 43 35C28 69 74 94 99 61C118 28 91 -1 60 12Z',gold,deep,4);
    p('M45 46Q53 61 74 54Q100 48 89 20Q108 52 78 66Q56 73 45 46Z','#ffe87c');
    p('M440 43L806 41 774 46Z','#ce9152');
    p('M735 63Q747 48 766 45C792 11 854 13 854 47Q892 46 880 85Q868 96 841 88Q865 85 859 69Q854 57 839 61Q850 72 833 79Q819 82 814 71Q808 57 837 51C833 25 786 30 800 51Q807 61 820 46Q819 64 803 66Q791 68 780 55Z','#ecc48c');
    p('M765 43Q800 13 834 27Q798 18 765 46Z','#fff1cf')
   }else if(key==='mask'){
    p('M5 58L14 55Q6 31 15 5Q35 12 46 29Q57 23 67 29Q80 11 99 4Q106 30 99 53L108 55 103 66 108 69Q100 91 75 94L56 104 36 95Q9 90 4 68L11 67Z',white,black,5);
    mirror(()=>{
     p('M12 73Q24 82 40 82L56 98 39 91Q20 88 12 73Z','#eadcc8');
     p('M19 16Q31 24 37 35L21 43Z M20 62L38 68 42 74 26 70Z M29 49Q31 30 45 47L46 55 40 50Q35 43 29 49Z',red);
     p('M20 49Q35 49 46 64Q27 62 20 49Z',deep)
    });
    p('M56 30L63 43 56 61 49 44Z',red);p('M48 77L56 74 64 77 56 84Z',black)
   }else if(key==='oni'){
    p('M12 74L33 77 22 38 52 53Q55 28 90 29L82 16 115 23 122 11 147 34 165 23 178 53 205 43 191 88 213 78Q212 118 182 136L198 135Q188 167 155 174L145 194 70 193 63 177Q29 169 24 144L34 145 8 109 26 116Z','#24203c',black,6);
    mirror(()=>{
     p('M13 89L39 102 51 127 30 112Z M36 60L67 80 43 74Z M25 130L60 150 40 151Z','#52466c');
    });
    p('M46 91L72 55 96 50 109 64 124 49 151 57 177 94 166 118 167 146 153 173 147 193 137 196 111 187 80 197 67 188 61 168 48 155 51 125Z',red,black,6);
    p('M57 145L72 157 109 169 150 151 162 131 153 163 143 189 110 179 77 190Z',shade);
    mirror(()=>{
      p('M78 83C49 75 37 49 61 9Q59 43 88 68Z','#f4a40b',black,6);
      p('M57 30Q57 60 81 72Q55 66 57 30Z','#ffea53');
      p('M54 84L63 89 63 78 98 106 91 114Q65 119 54 84Z',black,black);
      p('M63 94L92 108Q70 116 63 94Z','#fff3c6');disk(77,103,5,black);
      p('M56 117L85 124 68 130Z M94 85L82 78 93 95Z','#ff7253');
      p('M50 129L60 139 54 147Z','#ffe9bd')
    });
    p('M91 125L103 112 109 118 115 112 127 125 117 122 109 129 100 123Z M66 134L93 143 109 138 124 143 152 134 142 163 117 160 109 164 100 160 76 164Z',black,black);
    mirror(()=>p('M69 132Q75 142 91 145L83 162Q69 155 69 132Z M90 144L108 142 107 151 93 151Z M88 161L96 154 107 161Z',white,black,2.3));
    p('M96 170L110 168 124 170 110 175Z','#ff8150')
   }else if(key==='attention'){
    p('M5 56L12 5 32 11 14 58Z M21 61L55 13 71 30 29 66Z M39 67L79 50 80 72 38 74Z','#ffb800','#fff6da',2)
   }else if(key==='arrow'){
    p('M5 32H52V6L95 50 52 94V67H5Z',gold,black,5);
    p('M9 35H55V15L88 49 59 32V41H9Z','#ffed8a')
   }else if(key==='spark'){
    p('M35 7H62L40 44H63L6 113 26 61H6Z',gold,black,5);p('M37 10H53L27 56H12Z','#ffe97c')
   }else if(key==='burst'){
    p('M6 110L34 80 15 84Q36 22 90 11L124 16 142 3 140 52Q166 37 198 64L184 68Q229 148 137 183L153 168Q80 207 20 165L33 161Q7 145 6 110Z','#ffb92c','#fffaf2',5);
    p('M14 100L65 47 31 70Q57 15 109 23L120 17 112 52 135 24 128 70Q163 54 190 76L165 76Q217 122 155 165L177 125Q145 164 104 169L116 149Q87 174 57 172L98 141 36 155Q25 146 21 122L47 110Z','#dd391d','#ffe57a',3);
    p('M51 54Q82 17 113 25L76 77 126 42 102 95 141 63 135 80Q171 77 181 108L151 141 156 113 111 147 120 118 54 152 91 109 27 129 81 67Z','#98212b');
    p('M3 116L93 36 67 83 141 10 99 90 131 74 76 129 101 123 32 172 72 117 35 135 47 107Z M84 175L177 91 139 140 164 135Z',white)
   }else if(key==='flare'){
    p('M8 220L40 186 10 187 45 142 8 156 37 113 17 99 52 87 51 37 83 70 108 25 106 54 157 5 142 45 185 22 178 54 224 46 207 81 232 75 217 130 229 111 217 181 234 174 197 218 147 229 72 227 91 215Z','#ffbc16',cream,4);
    p('M25 211L65 154 30 173 64 127 43 128 68 104 58 66 77 88 99 50 117 73 176 36 157 70 205 59 192 95 219 94 190 150 215 138 204 192 175 216 119 215Z','#fff074');
    p('M42 210L74 172 59 169 88 133 64 129 115 97 120 72 166 94 203 76 176 133 213 118 192 185 210 178 170 218 118 221 144 213Z','#ff771b')
   }
   return c.toDataURL().split(',')[1]
  },{key,w,h});
  const id='guide.'+key,r={pack:'MoonriseArt',category:'Details',id,file:id+'.png',px:[w*2,h*2],desc,source:'guide.cjs',mode:'RGBA',method:'simple',unityBorder:[],sizes:[{w,h}],pivot:[.5,.5]};
  fs.mkdirSync(path.dirname(png(r)),{recursive:true});
  fs.writeFileSync(png(r),Buffer.from(data,'base64'));add(r)
 }
}
