const ytop=small?52:58, txtcol=A?P:I, sub=A?M:S, hi=A?G:V;
function profile(){
 const y=ytop*.5;
 rect(0,0,W,ytop,A?I:P);
 line(0,ytop-1,W,0,A?G+'66':I,A?1:2);
 if(A){circle(28,y,41,G);circle(28,y,39,N)}
 else{circle(28,y,41,I);circle(28,y,38,R)}
 art(10,y-18,36,36,'items',0,4,4,'filter:url(#print);border-radius:50%');
 plate(16,y+10,28,13,A?G:I,3);words(30,y+17,'Lv.1',12,A?I:P,num);
 words(83,y-8,'影无月',15,txtcol,hei,800,'letter-spacing:2px');
 words(84,y+10,'战力 1,389',12,hi);
 const x=small?131:142;
 for(let [v,k,z,ty] of [[x,0,42,'12,800'],[x+(small?75:83),1,28,'680'],[x+(small?132:148),2,19,'30']]){
 if(k===0){
 circle(v,y,16,V);circle(v,y-1,16,G);circle(v,y-1,12,'transparent','border:1.1px solid '+V);dia(v,y-1,4.5,V)
 }else if(k===1){
 ctr(v,y,19,18,svg(20,18,poly("M0 6L5 1H15L20 6 10 18Z",R)+poly("M0 6L10 18 6 6 10 2 14 6Z",P)+poly("M19 6L10 18 14 6Z",V)))
 }else{
 motif(v,y,22,'ticket',A?G:V,1.6,A?G:V);motif(v+1,y,12,'star',A?V:P,.3,A?V:P)
 }
 words(v+13+z*.5,y+1,ty,14,txtcol,num,600)
 }
 motif(W-23,y,24,'gear',txtcol,2.3)
}
const actions=[['odds','概率说明'],['log','转盘记录'],['gift','每日补给'],['task','任务奖励']];
function mast(){
 const top=ytop,end=small?150:231,h=end-top;
 view(top,h,false);
 const ww=h*1.47;
 let pos=A?W*.28:W*.733;
 art(pos-ww*.638,top+2,ww,ww*2,'legends',0,3,1,`filter:url(#print);clip-path:inset(0 0 ${ww*2-h+2}px 0);${A?'':'transform:scaleX(-1);transform-origin:63.8% center'}`);
 let tx=A?W*.684:W*.296,ty=top+h*.49,sz=small?39:47;
 if(A){
 swipe(tx,ty+4,sz*4.48,sz*1.35,I+'ed',-6)
 }else{
 swipe(tx,ty+5,sz*4.7,sz*1.37,P,-6);
 for(let i=0;i<34;i++)circle(random()*W*.47,top+random()*h*.37,random()**3*3.4,I)
 }
 const t='月下召集';
 [...t].forEach((k,i)=>{let z=i-1.5;label(tx+z*sz*.95,ty-z*sz*.108+(i%2?3:0),k,sz*(i===0?1.22:1.06),txtcol,brush,`transform:rotate(${-7+i}deg);text-shadow:1px 2px ${A?I:P}`)});
 let dx=tx+sz*2.05;
 stamp(dx,ty-sz*.41,'忍',15,A?R:V,P,6);
 if(A){
 line(tx-53,ty+sz*.79,41,0,G);line(tx+12,ty+sz*.79,41,0,G);flare(tx,ty+sz*.79,16,G);dia(tx-57,ty+sz*.79,3,G);dia(tx+57,ty+sz*.79,3,G);
 }else{swipe(tx,ty+sz*.73,sz*3.65,4,V,-5);swipe(tx-23,ty+sz*.83,sz*2.2,2,I,-6)}
 let ah=small?51:60;
 if(A){rect(0,end,W,ah,I);line(0,end,W,0,G+'83');line(0,end+ah,W,0,G+'50')}
 else{swipe(X,end+ah/2,W*1.13,ah+7,I,-1)}
 actions.forEach(([k,t],i)=>{
 const x=W*(i+.5)/4;
 if(i){let l=i*W/4;line(l,end+ah/2-10,A?0:-6,20,M+'64')}
 motif(x,end+ah*.33,small?23:26,k,A?G:P,2.05);
 if(i===2)circle(x+13,end+ah*.21,8,R,`outline:1.5px solid ${I}`);
 words(x,end+ah*.76,t,small?12:13,P,hei,600,'letter-spacing:.6px')
 })
}
function rimArt(x,y,w,h){
 rim(x-4,y-4,w+8,h+8,G+'80',I,18);
 rim(x,y,w,h,G,N,14,1.5);
 let k=poly('M1 37L1 14 14 1 38 1 31 5 17 5 5 17 5 31Z',G)+poly('M10 30L10 18 18 10 30 10','none',G,1)+poly('M8 8L13 10 9 13Z',P)+dot(17,17,2,G);
 for(let i=0;i<4;i++)put(x+(i%2?w-40:0),y+(i>1?h-40:0),40,40,svg(40,40,k),`transform:scale(${i%2?-1:1},${i>1?-1:1})`)
 for(let a of [x,x+w]){dia(a,y+h/2,9,G);dia(a,y+h/2,5,I)}
 for(let a of [y,y+h]){dia(x+w/2,a,10,G);dia(x+w/2,a,7,N);flare(x+w/2,a,9,G)}
}
function handle(x,y,h){
 let z=y+h*.29;
 if(A){
 line(x-16,y+h*.16,32,0,G);
 tails(x,y+h*.16+.5,h*.125,true)
 circle(x,z,39,I,`border:2px solid ${G}`);
 circle(x,z,30,V,`outline:2px solid ${R}`);
 circle(x,z,20,I,`border:1px solid ${G}`);
 tails(x,z+19,13,true);
 dia(x,z+31,10,G);dia(x,z+31,6,R);
 const t=small?47:69;
 ctr(x,z+35+t/2,31,t,svg(32,83,poly('M9 0H23L30 75 26 71 22 82 18 76 15 83 12 74 7 80 5 73 1 77Z',V)+poly('M9 0L4 71 10 55 12 24 15 69 15 7 21 62 20 19 26 65 22 0Z',R)+poly("M8 2H24V7H8Z M8 9H24V10H8Z",G)));
 }else{
 plate(x-13,y+h*.12,28,h*.64,I,6);
 plate(x-9,y+h*.14,20,h*.6,N,6);
 rect(x-6,z,13,h*.45,I);
 rect(x-4,z,7,h*.45,M);rect(x-4,z,3,h*.45,P);
 circle(x,z,46,I);circle(x,z,39,V);circle(x-2,z-4,31,R);ctr(x-7,z-8,14,7,'',`background:${P};transform:rotate(-32deg);border-radius:100%`);
 }
 const l=y+h*.805;
 if(A){words(x,l-6,'下拉',13,P);motif(x,l+12,23,'arrow',G,3);motif(x,l+19,23,'arrow',G,3)}
 else{swipe(x,l,46,23,V,-6);words(x,l,'下拉',13,P);motif(x,l+23,28,'arrow',I,4)}
}
function machine(){
 let x=small?17:16,y=small?213:309,w=W-80,h=small?224:282;
 const cx=x+w/2,cy=y+h/2;
 if(A){
 rect(0,y-11,W,h+25,N);
 for(let j=0;j<(small?10:13);j++)for(let k=0;k<12;k++){
 const x0=k*37+(j%2)*18-30,y0=y-8+j*23;
 let st='';for(let r of [7,11,15,19])st+=poly(`M${21-r} 20A${r} ${r} 0 0 1 ${21+r} 20`,'none',M+'2d',.7);
 put(x0,y0,42,20,svg(42,20,st))
 }
 rimArt(x,y,w,h);
 }else{
 spot(0,y-6,W,h+34,I+'4d',4,'clip-path:polygon(0 0,100% 67%,100% 100%,0 100%)');
 let dash=[];for(let i=0;i<42;i++){
 let angle=random()*6.28,d=130+random()*48;
 dash.push(ctr(X+Math.cos(angle)*d,cy+Math.sin(angle)*d,random()*84+32,random()*4+.7,'',`transform:rotate(${angle}rad);background:${pick([I,V,R])};clip-path:polygon(0 50%,100% 0,100% 100%)`))
 }
 const el=put(0,y-10,W,h+28,"","overflow:hidden");for(let e of dash){e.style.top=(parseFloat(e.style.top)-y+10)+"px";el.append(e)}
 swipe(cx,cy+4,w*1.115,h+6,I,-1);
 rect(x-1,y-1,w+3,h+4,I);rect(x+2,y+2,w-4,h-4,P)
 }
 const pad=A?10:4;
 const cw=(w-2*pad)/3,ch=(h-2*pad)/3;
 const tiles=[1,2,0,0,3,1,2,0,2];
 for(let i=0;i<9;i++){
 const ix=i%3,iy=Math.floor(i/3),id=tiles[i],v=x+pad+cw*(.5+ix),q=y+pad+ch*(.5+iy);
 if(A){
 cut(v-cw/2+2,q-ch/2+2,cw-4,ch-4,id===3?V:I+'da',7);
 if(id===3){rosette(v,q,ch*.92,G+'80');flare(v-27,q-17,10,P);flare(v+30,q+1,13,G)}
 symbol(v,q-(small?7:8),ch*(id===3?.69:.74),id);
 }else{
 if(ix>0)line(v-cw/2,q-ch/2+1,0,ch-2,I,1.6);
 if(iy>0)line(v-cw/2+1,q-ch/2,cw-2,0,I,1.8)
 if(id===3){
 rect(v-cw/2+1,q-ch/2+1,cw-2,ch-2,V);spot(v-cw/2+2,q-ch/2+2,cw-4,ch-4,R+'cf',4);
 symbol(v,q-7,ch*.8,id);flare(v-26,q-11,9,P);flare(v+27,q+1,13,P)
 }else{
 const d=ch*(small?.76:.785);
 sumi(v,q-(small?8:9),d*.949,id)
 }
 }
 words(v,q+ch/2-(small?10:12),['忍者','通灵兽','忍具','万能星'][id],small?12:13,id===3?P:A?P:I,hei,700,`letter-spacing:${small?1:2}px`)
 }
 handle(W-31,y,h)
}
function rate(){
 let y=small?463:630;
 if(!A)rect(0,y-17,W,H-y+17,P)
 label(61,y,'转盘倍率',22,txtcol);
 let x=W-67;
 words(x-29,y,'本次消耗',13,txtcol,hei,500);
 motif(x+17,y,23,'ticket',hi,1.7,hi);
 motif(x+18,y,11,'star',A?I:P,1,A?I:P);
 words(x+43,y+1,'×5',18,hi,num,700);
 y+=small?41:51;
 let w=(W-34)/4;
 for(let i=0;i<4;i++){
 const b=i===2, c=16+w*(i+.5);
 if(A){
 rim(c-w/2+3,y-22,w-6,44,b?G:S,b?G:N,7);
 if(b){dia(c,y+22,6,G);dia(c,y-22,6,G)}
 }else{
 if(b)swipe(c,y,w+5,44,V,-4);
 else{plate(c-w/2+2,y-21,w-4,43,I,6);plate(c-w/2+4,y-19,w-8,39,P,6)}
 }
 words(c+(b?4:0),y+1,'×'+[1,2,5,10][i],b?23:19,b?(A?I:P):txtcol,num,700,`transform:skew(-8deg)`);
 if(b)motif(c-w*.31,y,15,'check',A?I:P,4)
 }
 let h=small?41:50;
 words(X,y+h,'下拉摇杆， 每条连线抽 5 次',14,A?M:I,hei,500);
 for(let j of [-1,1]){line(X+j*105,y+h,j*39,0,hi+'8d');dia(X+j*103,y+h,4,hi)}
 const a=small?65:78,Y=H-a;
 if(A){rect(0,Y,W,a,N);line(0,Y,W,0,G+'8a')}
 else{swipe(X,Y+17,W*1.18,40,I,-1);rect(0,Y+5,W,a,I)}
 ;['忍者','通灵兽','转盘','背包','战斗'].forEach((t,i)=>{
 const c=W*(i+.5)/5,b=i===2,py=Y+a*.32;
 if(b){
 if(A){circle(c,py-4,56,N,`border:1px solid ${G}`);circle(c,py-4,47,G);motif(c,py-4,34,'moon',I,1.5,I)}
 else{swipe(c,Y+a*.5-4,W*.20,a+10,V,-5);motif(c,py-4,34,'moon',P,1.5,P)}
 }else motif(c,py,small?26:29,['ninja','fox','moon','bag','fight'][i],A?M:P,2.1);
 if(i===0)circle(c+14,py-13,7,R,'outline:1px solid '+I);
 if(b)label(c,Y+a*.776,t,22,A?G:P);else words(c,Y+a*.75,t,14,A?P:P,hei,600)
 })
}
function home(){mast();profile();machine();rate()}
