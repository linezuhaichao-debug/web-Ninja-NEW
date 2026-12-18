const floorY=small?366:492;
function hud(){
 let y=small?23:27,high=small?94:108;
 rect(0,0,W,high,A?I:P);
 if(A){line(0,high-1,W,0,G+'97');line(0,y*2,W,0,S+'88')}
 else{line(0,high-2,W,0,I,2);swipe(X,y*2,W*1.07,2,I,-.3)}
 motif(26,y,26,'pause',txtcol,4.7);
 label(104,y,'月下山道',small?22:24,txtcol,brush,'letter-spacing:.8px');
 line(49,y-9,0,18,hi+'ac');
 words(195,y+1,'第 5 / 5 波',13,hi);
 if(A){line(W-87,y-8,0,16,S);motif(W-67,y,22,'auto',M,2)}
 else{swipe(W-46,y,82,30,I,-3);motif(W-66,y,22,'auto',P,2.4)}
 words(W-112,y+1,'1×',17,txtcol,num,700);
 words(W-34,y,'自动转',14,P,hei,600);
 const c=small?70:80,d=small?37:42;
 if(A){dia(33,c,d*.83,G);dia(33,c,d*.83-2,N)}
 else{circle(33,c,d+4,I);swipe(33,c,d+21,d*.9,V,-16)}
 art(33-d*.5,c-d*.5,d,d,'items',6,4,4,'filter:url(#print);clip-path:circle(49%)');
 if(A)circle(33,c,d,'transparent','border:1px solid '+G);
 label(88,c-9,'赤鬼',21,txtcol);
 words(W-73,c-8,'7,280 / 11,340',15,txtcol,num,600);
 const w=W-81;
 plate(65,c+3,w,8,A?S:I,3);
 plate(66,c+4,w*.642,6,R,2.5);
 for(let j=1;j<10;j++)line(66+(w-2)*j*.1,c+3,-2,7,I+'80');
 plate(65,c+14,w,3,A?N:M,1.5);
 plate(65,c+14,w*.46,3,A?G:V,1.5)
}
function threat(mx,my){
 if(A){
 rim(mx-59,my-16,118,32,R,V,6,1);
 dia(mx,my+16,7,R);dia(mx,my+14,7,V)
 }else{
 swipe(mx+2,my+2,130,34,I,-5);
 swipe(mx,my,126,32,V,-5);
 dia(mx,my+15,9,V)
 }
 ctr(mx-36,my+(A?0:2),19,18,svg(20,18,poly("M10 0L20 18H0Z",G)+poly("M10 6V10",I,I,2)+dot(10,14,1.2,I)));
 words(mx+12,my,'全体重击',16,P,hei,800,`transform:rotate(${A?0:-5}deg);letter-spacing:1.5px`)
}
function fight(){
 const y=small?94:108,h=floorY-y;
 view(y,h,true);
 const p=put(0,y,W,h,`<canvas width="${W*3}" height="${h*3}"></canvas>`);
 const g=p.firstChild.getContext('2d');g.scale(3,3);
 function ground(x,y,w,h,c){g.beginPath();g.ellipse(x,y,w,h,0,0,6.3);g.fillStyle=c;g.fill()}
 const m=small?.746:.958;
 const ally=[W*.203,W*.389,W*.294];
 const end=W*.744, Y=h*.81;
 for(let i=0;i<3;i++){
 const yy=h*(.654+i*.139);
 ground(ally[i],yy+3,44*m,6*m,I+'d8')
 }
 ground(end,Y-4,81*m,15*m,V+'b0');
 ground(end,Y-3,72*m,11*m,I);
 g.beginPath();g.ellipse(end,Y-3,81*m,15*m,0,0,6.3);g.strokeStyle=R;g.lineWidth=2.4;g.stroke();
 for(let t of [-1,1])for(let j=0;j<3;j++){
 let xx=end+t*(73-j*7)*m,yy=Y+(1+j*1.96)*m;
 g.beginPath();g.moveTo(xx,yy);g.lineTo(xx+t*(j%2?4:10),yy-24+j*6);g.lineTo(xx-5*t,yy-1);g.fillStyle=j%2?G:R;g.fill()
 }
 const pose=(id,x,y,s,ani='idle',q=.23)=>{
 g.save();g.translate(x,y);g.scale(s,Math.abs(s));
 createPuppet(id,asset)(g,ani,q);g.restore()
 };
 pose(1,ally[0],h*.654,m*.96);
 pose(6,end,Y,-1.52*m,'attack',.15);
 pose(2,ally[1],h*.793,1.08*m,'idle',.14);
 pose(0,ally[2],h*.932,1.04*m,'idle',.12);
 const bx=small?46:54,by=y+(small?36:48);
 const angle='transform:skew(-14deg) rotate(-6deg);paint-order:stroke fill;-webkit-text-stroke:5px '+I+';text-shadow:2px 3px '+I;
 if(!A)swipe(bx+3,by+8,93,47,I,-9);
 words(bx-9,by,'12',small?40:49,G,num,800,angle);
 label(bx+16,by+18,'连击',20,P,brush,angle);
 threat(end,y+h*(small?.20:.245));
}
function status(){
 const y=floorY+(small?24:30);
 rect(0,floorY,W,H-floorY,A?I:P);
 if(A)line(0,floorY,W,0,G+'ae');else swipe(X,floorY,W*1.15,8,I,-1);
 for(let [i,name] of ['岩藏','赤影','雪樱'].entries()){
 const x=10+(W-91)/3*i,p=small?32:36;
 if(A){circle(x+p/2,y,p+2,[G,R,J][i]);circle(x+p/2,y,p,N)}
 else{dia(x+p/2,y,p*.83,I);circle(x+p/2,y,p+2,I)}
 art(x,y-p/2,p,p,'items',[2,0,1][i],4,4,`filter:url(#print);clip-path:circle(48%)`);
 words(x+p+23,y-6,name,14,txtcol,hei,700,'letter-spacing:1px');
 const w=(W-91)/3-p-15;
 plate(x+p+6,y+5,w,6,A?S:I,2);plate(x+p+6,y+5,w*[.65,.86,.95][i],A?5:4,J,2)
 }
 let x=W-43;
 if(A)rim(x-35,y-19,70,38,S,N,6);else swipe(x,y,76,37,I,-2);
 words(x-7,y,'秘卷',14,P);words(x+16,y+1,'4',16,G,num);motif(x+27,y,11,'next',P,3);
 let k=floorY+(small?62:80);
 words(36,k,'查克拉',14,A?C:N,hei,700,'letter-spacing:1px');
 words(W-48,k,'75 / 100',15,A?P:I,num,600);
 const b=W-157;
 plate(68,k-5,b,10,A?N:I,5);
 plate(70,k-4,(b-4)*.75,8,C,4);
 for(let i=1;i<8;i++)line(69+b*i/8,k-5,-5,10,I,1.7)
}
function reel(){
 const y=floorY+(small?84:109),x=16,w=W-32,h=small?86:113,cw=(w-16)/3;
 const colors=[G,R,J];
 if(A){
 rim(x,y,w,h,G+'bc',N,13);
 for(const v of [x+1,x+w-1]){dia(v,y+h*.5,11,G);dia(v,y+h*.5,7,I);flare(v,y+h*.5,7,G)}
 }else{
 swipe(X,y+h*.48,w*1.10,h+7,I,-1);rect(x,y,w,h,I)
 }
 for(let i=0;i<3;i++){
 const v=x+8+cw*(i+.5),d=[2,0,1][i],q=y+h/2;
 const ww=cw-5,hh=h-13;
 let bg=colors[i];
 let clip=A?'polygon(0 8px,8px 0,100% 0,100% calc(100% - 8px),calc(100% - 8px) 100%,0 100%)':'polygon(7% 0,100% 0,93% 100%,0 100%)';
 const u=ctr(v,q,ww+(A?0:5),hh,'',`overflow:hidden;background:${bg};clip-path:${clip}`);
 const els=[];
 els.push(rect(0,0,ww+8,hh,A?I:P,'clip-path:polygon(0 0,100% 0,0 91%)'));
 els.push(spot(0,0,ww,hh,I+'5c',4,'clip-path:polygon(0 17%,100% 0,100% 35%,0 93%)'));
 let dh=ww*1.11;
 els.push(art((ww-dh)*.5,-dh*(small?.208:.114),dh,dh,'items',d,4,4,`filter:url(#print);`));
 for(let item of els)u.append(item);
 if(A){
 plate(v-ww/2,q+hh/2-23,ww,24,I,0);
 line(v-ww/2,q+hh/2-24,ww,0,bg,2);
 }else{
 swipe(v,q+hh*.5-10,ww+6,24,I,-3)
 }
 words(v,q+hh/2-10,['岩藏','赤影','雪樱'][i],14,P,hei,700,'letter-spacing:3px');
 }
 for(let i=0;i<2;i++){
 const k=x+8+(i+1)*cw,q=y+h/2;
 dia(k,q,12,A?G:I);motif(k,q,11,'next',A?I:P,4)
 }
}
function spin(){
 const y=H-(small?37:51),h=small?49:60,w=small?267:294;
 const m=y-(small?46:57);
 words(X,m,'三个相同头像触发觉醒',14,A?M:I,hei,500,'letter-spacing:1px');
 for(let j of [-1,1]){line(X+j*94,m,j*42,0,hi+'8d');dia(X+j*90,m,4,hi)}
 if(A){
 rim(X-w/2-4,y-h/2-4,w+8,h+8,G+'8f',I,15);
 cut(X-w/2,y-h/2,w,h,G,10);
 for(let d of [-1,1]){
 let u=X+d*(w*.5-22);dia(u,y,9,N);dia(u,y,6,G);flare(u,y,6,N);line(u-d*10,y,-d*13,0,V+'98')
 }
 motif(X-69,y,28,'moon',I,1.2,I)
 }else{
 swipe(X,y+4,w+36,h+2,I,-2);swipe(X,y,w+34,h+1,V,-2);
 for(let i=0;i<15;i++)circle(X+(i%2?-1:1)*(w*.5+random()*27),y+random()*h-h/2,random()*4,pick([I,V]));
 motif(X-72,y,28,'moon',G,1.2,G)
 }
 label(X-19,y-1,'转动',small?29:33,A?I:P,brush,'letter-spacing:4px');
 line(X+29,y-10,0,20,A?N+'ac':P+'aa');
 words(X+68,y,'次数 ×1',14,A?I:P,hei,700)
}
function battle(){fight();hud();status();reel();spin()}
