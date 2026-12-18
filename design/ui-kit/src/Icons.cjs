module.exports=k=>{
const {I,N,S,M,W,V,R,G,J,B,U,A,d,circle,rect,group,flip,repeat,add,F,kit,root,fs,path}=k;
const cell=(file,i,n,s,pad=0)=>({file:path.join(root,'assets',file+'.png'),crop:[Math.ceil(i%n*s)+pad,Math.ceil(Math.floor(i/n)*s)+pad,Math.floor(s)-2*pad,Math.floor(s)-2*pad]});
const names=['symbol.ninja','symbol.fox','symbol.blade','symbol.star','nav.fox','nav.summon','nav.bag','nav.battle','money.coin','money.ruby','money.ticket','glyph.gear','skill.note','skill.scroll','skill.gift','skill.chest'];
names.forEach((id,i)=>add(id,id.split('.')[0],['01 12L 12C 12R 13L','01 02L 07L','01 15L 15C 15R','14R 09R 13C 13R'][i>>2],{...cell('badges',i,4,313.5),trim:true,fit:.88},{source:'assets/badges.png#'+i}));
for(let i=0;i<12;i++){
 add('face.'+String(i).padStart(2,'0'),'face',i===6?'08L':i>6?'02C 16L':'02L 07C 08L',{...cell('faces',i,4,362,4),mask:18,exact:true},{source:'assets/faces.png#'+i});
 const j=[0,1,2,3,4,5,8,9,10,11,7,'arcane'][i];
 add('skill.'+String(j).padStart(2,'0'),'skill','03L 04L 09R 10L',{...cell('skills',i,4,362,4),mask:38,exact:true},{source:'assets/skills.png#'+i})
}
if(!process.env.QUICK)for(const [index,ids] of [[1,[12,13,22,'jade']],[2,[14,15,16,17]],[3,[18,19,20,21]]]){
 const file=path.join(kit,'Illustration','items'+index+'.png'),b=fs.readFileSync(file),w=b.readUInt32BE(16)/2,h=b.readUInt32BE(20)/2;
 ids.forEach((id,i)=>add('item.'+id,'item','02R 05L 05C 06C 17C',{file,crop:[i%2*w+4,(i>>1)*h+4,w-8,h-8],trim:true,fit:.89},{source:'Illustration/items'+index+'.png#'+i}))
}
const glyph=(id,p,col=W,refs='01 09L 14R')=>add('glyph.'+id,'glyph',refs,id==='sound'?group('translate(4 5) scale(.88)',d(p,col,I,5)):group('translate(3 3) scale(.9375)',d(p,col,I,5)));
glyph('close','M9 23L23 9L48 34L73 9L87 23L62 48L87 73L73 87L48 62L23 87L9 73L34 48Z');
glyph('plus','M37 9H59V37H87V59H59V87H37V59H9V37H37Z',G);
glyph('back','M7 47L42 10V30Q86 29 87 80Q70 51 42 59V81Z');
glyph('next','M21 15L38 7L78 46L38 88L21 79L49 46Z',G);
glyph('expand','M8 42V8H43V23H26V42ZM88 54V88H53V73H70V54ZM88 42V8H53V23H70V42ZM8 54V88H43V73H26V54Z');
glyph('minus','M9 39H87V57H9Z');
glyph('pause','M18 12H39V84H18ZM57 12H78V84H57Z',G,'08L');
glyph('play','M21 10L86 48L21 86Z',G,'09L');
glyph('speed','M7 17L45 42V17L90 48L45 79V54L7 79Z',W,'08L');
glyph('sound','M9 34H26L51 11V85L26 63H9ZM60 32Q76 49 60 65L68 70Q89 49 68 25ZM73 18Q101 48 73 78L79 83Q105 48 79 12Z');
glyph('warn','M33 10H63L54 60H40ZM37 68H57V86H37Z',W,'08C');
glyph('info','M37 11H58V29H37ZM31 38H58V71H66V85H31V71H38V50H31Z');
const mark=(id,s)=>add('status.'+id,'status','01 02L 04R 07L 08L 13R',group('translate(4 4) scale(.91666)',s));
mark('lock',d('M25 47V34Q25 11 48 11Q71 11 71 34V47','none',I,18)+d('M25 47V34Q25 11 48 11Q71 11 71 34V47','none',M,8)+rect(12,38,72,48,9,G,I,6)+rect(18,42,60,7,3,W)+circle(48,59,9,I)+rect(44,59,8,16,2,I));
mark('dot',circle(48,48,31,V,I,5)+circle(48,44,26,R,G,4)+circle(37,34,6,W));
mark('check',d('M6 51L20 35L37 51L76 11L91 23L39 85Z',J,I,5)+d('M12 50L20 40L35 54L20 48Z',W));
mark('star',d('M48 5L61 32L91 37L69 58L74 88L48 74L22 88L27 58L5 37L35 32Z',G,I,5)+d('M48 10V50L11 39L37 35Z',W)+d('M48 50L84 39L66 57L71 83L48 69Z',A));
mark('cursor',d('M6 16L48 28L90 16L48 80Z',R,I,5)+d('M15 23L48 37L80 24L48 57Z',W));
mark('spent',d('M9 75L78 6L89 20L20 90Z',R,W,4));
mark('energy',circle(48,48,42,N,I,6)+d('M48 12C91 9 96 70 56 77C27 82 13 43 37 29C53 19 73 39 60 53C63 40 49 34 42 45C36 56 48 71 63 61Q83 43 60 26Q23 11 18 62Q4 23 48 12Z',B));
}
