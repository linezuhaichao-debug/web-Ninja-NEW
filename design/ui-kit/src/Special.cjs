module.exports=k=>{
const {I,N,S,M,W,V,R,G,J,B,U,A,d,circle,rect,group,flip,repeat,add,F,kit,root,fs,path,part,cutpath,bevel,cloud,surface,goldKey,themes,helper}=k;
const amber='#b3531d',cream='#ffed87',oak='#65332a';
for(let [id,parent] of [['deck.base','panel.deck'],['roof.tiles','panel.roof'],['spirit.top','card.spirit'],['cast.ink','fx.cast'],['cast.speed','fx.cast']])part(id,parent,null,'alpha');
for(let [id,sz] of [['cabinet',[1080,1080]],['handle',[108,456]],['rail',[144,504]],['chain',[72,240]],['line',[720,72]],['divisions',[744,72]]])part('piece.'+id,null,sz,'alpha');
helper('rate','btn.rate.idle','paper',16,{refs:'01',text:[22,18,22,24]});
helper('rate','btn.rate.active','gold',16,{refs:'01',text:[22,18,22,24],state:'selected'});
for(let [name,pal,r,ref] of [['plate.cost','paper',22,'01 17L'],['plate.wallet','ink',23,'01 02L 15L'],['mark.flag','red',13,'02L 07C'],['panel.nav','teal',27,'01 02L 02R 07L']]){
 const [w,h]=F[name].master;add(name+'.base',name,ref,bevel(w,h,pal,r,'plaque'),{pivot:name==='panel.nav'?[.5,0]:[.5,.5],text:name==='panel.nav'?null:[34,17,34,20]})
}
function sheet(w,h,c,p,t=16){
 let a=d(cutpath(w,h,4,4,t),I,I,6)+d(cutpath(w,h,7,8,t-3),p)+d(cutpath(w,h,11,13,t-6),c,I,3);
 a+=d('M10 '+(t+6)+'L'+(t+6)+' 9H'+(w-t-5)+'L'+(w-t-8)+' 12H'+(t+9)+'L13 '+(t+7)+'V'+(h-t-8)+'L9 '+(h-t-4)+'Z',W);
 return a
}
for(let [id,ref,pal,corner] of [['hero','02L 02C',N,28],['item','02R',W,17],['slot','05L',N,30],['candidate','07R 16L',N,24],['row','06L 13R',W,10],['scroll','09R 10L',W,18],['stage','07L',N,24]]){
 const f='card.'+id,[w,h]=F[f].master;
 let q=sheet(w,h,pal,pal===W?'#ca8943':G,corner);
 if(corner>=24)q+=d(cutpath(w,h,17,17,corner-9),'none',S,4)+flip(w,d('M11 32L33 11L25 24L20 22Z',G));
 add(f+'.base',f,ref,q)
}
add('card.spirit.eave','spirit.top','02C',d('M10 135L14 90L203 17Q222 8 241 17L430 90L434 135L222 62Z',V,I,7)+d('M9 111L11 83L220 9L433 83L435 111L222 40Z',G,I,6)+d('M14 96L222 22L426 94L220 34Z',W)+circle(222,53,26,amber,I,6)+circle(222,53,13,N,G,4),{pivot:[.5,1]});
add('slot.cell.paper','slot.cell','01',rect(3,3,234,210,24,'#ae6839',oak,4)+rect(6,6,228,200,22,'#e8b97b')+rect(10,8,220,187,19,W)+d('M11 61V26Q11 10 33 10H206L224 18H35Q19 18 11 61','#fffef2'));
add('slot.battle.frame','slot.battle','08L 08R',sheet(288,288,I,G,24)+d(cutpath(288,288,17,17,14),'none',A,6)+d(cutpath(288,288,22,22,10),'none',W,3));
for(let [type,colors,refs] of [['enemy',{hp:R,guard:G},'08L 08C'],['ally',{hp:J},'08L'],['energy',{charge:B},'08L 08R'],['load',{progress:G},'14L']]){
 const f='bar.'+type,[w,h]=F[f].master,r=h*.5-5;
 add(f+'.track',f,refs,rect(3,3,w-6,h-6,r,I,G,3)+rect(7,7,w-14,h-14,r-4,N));
 for(let [id,col] of Object.entries(colors))add(f+'.'+id,f,refs,rect(7,7,w-14,h-14,r-5,col)+group('',rect(11,9,w-22,Math.max(3,h*.13),3,W),.75)+group('',rect(12,h-13,w-24,5,2,N),.3))
}
add('bar.energy.ticks','piece.divisions','08L',repeat(4,i=>d('M'+(150+i*148)+' 9l-14 54','none',N,5)));
let spin=d('M120 15H744Q793 14 812 61L855 190Q871 234 816 266Q793 280 753 280H111Q61 280 32 254Q-3 225 10 187L52 60Q68 15 120 15Z',amber,I,8)
+d('M114 20H750Q796 18 814 75L853 187Q866 253 748 260H108Q7 257 11 185L50 72Q69 20 114 20Z',G,oak,5)
+d('M117 11H747Q798 11 809 60L838 162Q851 221 757 230H112Q11 221 26 161L57 59Q68 11 117 11Z',cream,W,6)
+d('M132 23H732Q785 23 794 63L821 156Q835 210 752 213H112Q35 209 44 161L70 64Q82 23 132 23Z',G,amber,6)
+d('M135 26H730Q769 26 779 59L790 107L84 146L91 65Q101 26 135 26Z','#ffe445')
+d('M75 89L90 53L132 29H320L126 39L108 60L127 49Z',W)
+flip(864,group('translate(59 84) scale(2.15)',cloud())+d('M39 216L88 239L139 241L120 256L76 251Z',W)+d('M129 260L158 237H206L176 260Z',A));
add('btn.spin.gold','spin','08L 08R',spin,{text:[183,27,183,69]});
add('slot.knob','knob','01',circle(96,96,91,I)+circle(96,93,85,G)+circle(96,94,79,V,I,5)+circle(90,83,69,R)+d('M20 94Q56 124 89 109L132 65Q167 75 164 110Q130 165 78 149Z','#de2630')+d('M32 82Q43 24 104 29L77 43L73 59Z',W)+circle(114,42,11,W));
add('slot.rail','piece.rail','01',bevel(144,504,'gold',24)+rect(42,32,60,372,26,I,oak,6)+repeat(2,i=>d('M44 '+(411+i*30)+'l28 21 28 -21','none',V,10)));
add('slot.handle','piece.handle','01',rect(32,9,44,430,19,amber,I,8)+rect(40,9,22,412,10,G)+rect(43,13,7,377,3,W)+rect(9,353,90,97,20,G,I,7)+rect(14,397,80,37,7,amber,I,5),{pivot:[.5,.09]});
add('slot.line','piece.line','12L',d('M9 36H711','none',V,14)+d('M9 36H711','none',G,8)+d('M9 36H711','none',W,3));
add('deco.charm','charm','01',circle(90,95,78,G,I,7)+circle(90,95,69,W,oak,4)+circle(90,16,11,V,I,4),{pivot:[.5,1]});
add('deco.chain','piece.chain','01',repeat(6,i=>rect(22,i*35+9,28,44,13,'none',I,14)+rect(22,i*35+9,28,44,13,'none',G,6)),{pivot:[.5,1]});
let cabinet=bevel(1080,1080,'red',60,'plaque')+rect(184,72,712,704,38,oak,I,13)+rect(191,79,698,690,31,N,G,6)+rect(164,789,752,163,25,V,G,7)+flip(1080,d('M20 75L75 20H189L140 55H56L55 186L22 211Z',G,I,7)+d('M25 74L75 26H160L90 35Z',W)+circle(41,89,9,amber,I,4)+rect(10,971,95,97,12,G,I,6)+rect(17,984,80,44,7,A));
// The side ribs flank the board. The low shelf remains empty for runtime currency.
cabinet+=flip(1080,
 d('M23 75L47 51H173L185 94V625L164 672V911L137 953L109 1026H20L55 821V710L31 646Z',V,I,7)
 +d('M31 87L57 62H149L169 95V623L147 673V886L113 919L74 1010H31L67 815V700L43 635Z','#da352c',G,5)
 +d('M44 103L69 73H145L157 93L60 191L60 262L157 164V236L59 334V484L155 388V455L62 553L61 625L84 703L79 774L133 727V819L59 892L34 1004L70 819L72 710L48 650Z',R)
 +d('M159 108V610L138 678V849L117 870L129 656L151 614Z',V)
 +d('M43 112L56 81L105 73L67 88L54 142L53 509Z',W)
 +d('M7 1006L38 956L142 969L163 1027L135 1060H11Z',amber,I,8)
 +d('M9 1004L32 960H138L159 1010L133 1041H11Z',G,oak,4)
 +d('M14 1003L35 966H112L71 977L31 1017Z',W)
 +d('M125 714L162 678L197 714L160 750Z',G,I,6)+circle(161,713,12,amber,oak,4))
 +rect(160,760,760,216,36,'#c02a25',oak,6)
 +rect(167,768,746,201,30,'none',G,5)
 +rect(150,967,780,96,31,oak,I,7)
 +flip(1080,group('translate(174 961) scale(2.15 1.96)',cloud()));
add('slot.cabinet','piece.cabinet','01',cabinet);
let base=d('M9 856V163Q9 14 540 12Q1071 14 1071 163V856Z',V,I,9)+d('M16 853V166Q16 23 540 20Q1064 23 1064 166V853Z','#cb302e',G,6)+d('M55 207V153Q55 43 540 40Q1025 43 1025 153V207Z',N,I,7)+rect(53,218,974,596,51,V,I,9)+rect(60,224,960,584,48,'none',A,6)+flip(1080,d('M12 238L53 196L80 210L53 255V658L21 716Z',G,I,6)+d('M21 241L52 206L29 263V554Z',W)+circle(38,243,10,amber,I,5)+group('translate(68 38) scale(1.8 1.6)',cloud()));
base+=flip(1080,
 d('M16 730L44 636L120 572L182 555L157 628L70 709L47 839H12Z',N,I,8)
 +d('M21 702Q3 618 125 567Q210 550 197 627Q194 661 152 662C100 653 134 600 158 628Q167 604 121 622Q61 656 69 713Z',G,oak,6)
 +d('M23 667Q40 584 154 573Q63 593 23 667Z',W)
 +d('M10 858L43 757L127 684H232L266 858Z',S,I,8)
 +d('M14 853L56 785L78 805L110 734L154 851Z',N))
 +rect(107,704,866,146,49,oak,I,9)+rect(117,712,846,109,45,G,amber,6);
add('battle.deck','deck.base','08L',base,{pivot:[.5,0]});
let roof=d('M13 83Q585 54 1157 83L1095 258Q585 214 75 258Z',V,I,8)+d('M44 140H1126L1100 201Q585 170 70 201Z',R,oak,7);
roof+=repeat(17,i=>{
 const dx=i-8,dy=10+dx*dx*1.08;
 return group('translate('+(585+dx*61)+' '+dy+') skewX('+(dx*2.1)+')',d('M-31 5H31L38 113Q0 157 -38 113Z',N,I,6)+d('M-29 7H29L34 98Q0 80 -34 98Z',S,I,3)+d('M-28 8H-9L-17 89L-32 96Z',B)+d('M-25 10L-16 10L-29 68Z',W)+d('M-34 102Q0 85 34 102L24 110Q2 100 -34 110Z',M))
});
add('slot.roof','roof.tiles','01',roof);
add('deco.curls','knob','01 08L',group('translate(5 12) scale(3.35)',cloud()));
part('piece.crest',null,[540,180],'alpha');
add('deco.crest','piece.crest','01',flip(540,group('translate(25 20) scale(3.8 2.9)',cloud())));
part('piece.burst',null,[216,216],'alpha');
add('fx.burst','piece.burst','08R 12L',repeat(12,i=>group('rotate('+(i*30)+' 108 108)',d('M97 111L108 '+(i%2?48:5)+'L119 111Z',G)))+circle(108,108,23,W));
part('piece.slash',null,[864,144],'alpha');
add('fx.ink','piece.slash','08L 11L',d('M10 89L89 45L25 46L122 19L384 21L327 15L839 9L761 43L859 24L807 80L854 76L741 116L778 119L335 131L348 125L29 139L104 94L6 113Z',I)+d('M41 38L189 8L79 36ZM674 131L802 104L762 129Z',I));
add('fx.warning','fx.warn','08C',d('M10 86L109 18L80 52L522 15L493 40L613 8L562 96L604 82L517 187L528 162L98 194L113 167L9 208L56 133L16 146L64 82Z',V,W,8)+d('M50 108L135 65L528 42L481 59L590 29L531 136L151 167L172 147L48 184Z',R));
add('fx.toast.ink','fx.toast','06C 13R',d('M6 55L79 13H864L845 20L926 9L893 42L932 36L885 121L916 118L862 152H67L20 163L48 129L7 136L44 51Z',I,G,4)+d('M21 94L75 28H862L900 22L866 85L881 84L851 134H64L41 144L68 82Z',N),{text:[87,39,87,42]});
add('fx.cast.base','cast.ink','08R',d('M6 128L144 40L111 79L1158 7L1110 76L1164 57L1092 367L1155 354L951 409L79 457L104 405L6 453L65 195L12 209L80 109Z',N,I,7));
add('fx.cast.speed','cast.speed','08R',flip(1170,repeat(16,i=>d('M6 '+(105+i*20)+'l'+(135+(i*131)%423)+' -43l-'+(125+(i*131)%423)+' 52Z',[B,M,W,S][i%4]))));
}
