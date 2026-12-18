function view(y,h,battle){
 const t=battle?(small?.56:.555):.89,b=h*t;
 const p=put(0,y,W,h,`<canvas width="${W*3}" height="${h*3}"></canvas>`,'overflow:hidden');
 const a=p.firstChild.getContext('2d');a.scale(3,3);
 function path(c,pts){a.beginPath();for(let i=0;i<pts.length;i+=2)a.lineTo(pts[i],pts[i+1]);a.closePath();a.fillStyle=c;a.fill()}
 function stroke(c,x,y,x2,y2,w){a.beginPath();a.moveTo(x,y);a.lineTo(x2,y2);a.strokeStyle=c;a.lineWidth=w;a.stroke()}
 function ell(c,x,y,w,h=w){a.beginPath();a.ellipse(x,y,w,h,0,0,6.29);a.fillStyle=c;a.fill()}
 function oval(c,x,y,w,l){a.beginPath();a.ellipse(x,y,w,w,0,0,6.29);a.strokeStyle=c;a.lineWidth=l;a.stroke()}
 function pine(x,y,s,c){
 path(c,[x-s*.06,y,x,y-s,x+s*.05,y]);
 for(let j=0;j<8;j++){
 const m=(j+1)/10,d=m*s*.26,Y=y-s+m*s*.86;
 path(c,[x,Y-s*.13,x-d*.6,Y,x-d*(.55+random()*.5),Y+s*.045,x-d*.31,Y+s*.02,x-d*.52,Y+s*.06,x,Y+s*.04,x+d*.9,Y+s*.065,x+d*.7,Y+s*.02,x+d*1.15,Y+s*.04,x+d*.5,Y-s*.02])
 }}
 function ridge(pts,c,hc,trees){
 const edge=[];
 for(let i=0;i<pts.length-2;i+=2){
 let x1=pts[i]*W,y1=b*pts[i+1], x2=pts[i+2]*W,y2=b*pts[i+3],n=Math.ceil((x2-x1)/3);
 for(let j=0;j<n;j++){let k=j/n,px=x1+k*(x2-x1),py=y1+k*(y2-y1)+random()*4;edge.push(px,py);if(trees)pine(px,py+3,(5+random()*trees),c)}
 }
 path(c,[0,b+2,...edge,W,edge[edge.length-1],W,b+2]);
 if(hc)for(let i=2;i<pts.length-2;i+=4){let x=pts[i]*W,y=pts[i+1]*b+4;let l=pts[i-2]*W;path(hc,[l,pts[i-1]*b+6,x,y,x-8,y+19,x-10,y+12,x-23,y+26,x-20,y+19,l+22,pts[i-1]*b+5])}
 }
 function temple(x,y,s,c){
 a.save();a.translate(x,y);a.scale(s,s);
 stroke(c,0,-124,0,0,1.4);for(let j=0;j<6;j++)ell(c,0,-114+j*2.6,j*.35+1,.9);
 for(let i=0;i<5;i++){
 let u=13+i*2,h=-83+i*17;
 path(c,[-u,h,u,h,u,h+20,-u,h+20]);path(c,[-u*1.6,h-3,-u*1.22,h-1,-u*.91,h-3,0,h-17,u*.91,h-3,u*1.22,h-1,u*1.6,h-3,u*1.32,h+1,u*.96,h+3,-u*.96,h+3,-u*1.32,h+1])
 for(let j=-1;j<=1;j++)stroke(A?G:V,j*6,h+5,j*6,h+8,2);
 }a.restore()
 }
 function leaves(x,y,s,q,c){
 a.save();a.translate(x,y);a.rotate(q);a.scale(s,s);
 path(c,[-8,4,-4,0,-10,-4,-4,-3,-6,-8,-1,-5,1,-14,3,-4,8,-9,6,-2,13,-4,7,1,10,3,2,2,0,8,-1,2]);a.restore()
 }
 function limb(x,y,l,angle,d){
 let dx=l*Math.cos(angle),dy=l*Math.sin(angle),ux=x+dx,uy=y+dy,w=d*.85;
 path(I,[x,y-w,x+dx*.55,y+dy*.6-w*.6,ux,uy-w*.3,ux,uy+w*.3,x+dx*.55,y+dy*.6+w*.6,x,y+w]);
 if(d>1)for(let j=0;j<3;j++){limb(ux-j*dx*.24,uy-j*dy*.24,l*(.44+random()*.36),angle+(.6-random()*1.35),d-1)}
 if(d<3)for(let j=0;j<6;j++){leaves(ux+random()*26-13,uy+random()*14-7,random()*.51+.1,random()*5,pick(A?[I,I,N,S]:[I,I,I,V,R]))}
 }
 a.fillStyle=A?N:P;a.fillRect(0,0,W,h);
 const mx=battle?W*.34:A?W*.32:W*.70,my=battle?b*.48:h*.52,mr=battle?Math.min(b*.417,87):h*.441;
 if(A){
 for(let i=0;i<80;i++)ell(pick([G,P,M]),W*random(),b*.86*random(),random()*.8);
 oval(G+'70',mx,my,mr+6,.6);oval(G+'70',mx,my,mr+10,.4)
 }else{
 for(let i=0;i<W;i+=4)for(let j=0;j<b;j+=4){let r=Math.max(0,(i/W-.65)*1.9+(j/b)*.48);if(r>.12)ell(I+'62',i,j,r)}
 }
 ell(A?P:R,mx,my,mr);
 if(!A){
 for(let i=0;i<38;i++){let v=random()*6.3,d=mr*(.94+random()*.28);ell(R,mx+Math.cos(v)*d,my+Math.sin(v)*d,(random()**3)*4)}
 }else{
 for(let i=0;i<24;i++){let y0=(random()-.5)*mr*1.7;let dx=Math.sqrt(mr*mr-y0*y0)*.87*(random()>.5?1:-1);path(G+'55',[mx+dx*.87,my+y0,mx+dx*.78,my+y0+5,mx+dx*.46,my+y0+6,mx+dx*.72,my+y0+3])}
 }
 for(let i=0;i<17;i++){
 let x=W*(random()*1.2-.1),y=b*(.17+random()*.65),d=random()*61+28;
 path(A?pick([M+'80',S,N+'ca']):P,[x-d,y,x-d*.48,y-2,x-d*.41,y-4,x+d*.45,y-4,x+d*.31,y-2,x+d,y-1,x+d*.45,y+1,x+d*.4,y+3,x-d*.8,y+2,x-d*.5,y+1])
 }
 ridge([0,.8,.16,.50,.26,.71,.38,.41,.49,.72,.60,.54,.71,.77,.89,.48,1,.78],A?S:M,A?M:P);
 ridge([0,.9,.05,.72,.18,.87,.35,.66,.52,.79,.62,.66,.74,.72,.95,.45,1,.67],A?N:S,null,6);
 for(let i=0;i<13;i++){
 const y=b*(.74+random()*.22),x=random()*W;
 path(A?S:M,[x-110,y,x-10,y-3,x+85,y-2,x+16,y+1])
 }
 temple(battle?W*.55:A?W*.86:W*.11,b*.86,Math.min(1,b/222)*.95,I);
 ridge([0,.76,.1,.85,.26,.98,.41,.937,.58,.81,.66,.86,.81,.69,.94,.73,1,.57],I,null,11);
 for(let i=0;i<16;i++){let x=random()*W;pine(x,b,random()*22+9,I)}
 if(battle){
 function gate(x,y,s){
 a.save();a.translate(x,y);a.scale(s,s);
 const c=A?S:V;
 for(let z of [-1,1]){
 let ex=z*61;
 path(I,[ex-7,0,ex+7,0,ex+z*7+8,150,ex+z*7-8,150]);
 path(c,[ex-6,0,ex+1,0,ex+z*7+2,140,ex+z*7-6,140]);
 stroke(A?M:R,ex-6,12,ex+z*7-6,130,1.5)
 }
 path(I,[-107,-14,-63,-5,0,-2,63,-5,107,-14,94,1,74,6,0,10,-74,6,-94,1]);
 path(c,[-97,-6,-61,0,19,3,95,-6,89,0,4,8,-80,2]);
 path(I,[-84,23,84,23,81,32,-81,32]);stroke(c,-81,26,81,26,3);
 path(I,[-9,4,9,4,9,29,-9,29]);stroke(G,-4,11,3,18,2);
 stroke(I,-60,31,-32,46,1.7);stroke(I,-32,46,0,32,1.7);stroke(I,0,32,32,46,1.7);stroke(I,32,46,60,31,1.7);
 for(let i of [-44,-22,22,44])path(P,[i,41,i+3,41,i+1,48,i+4,48,i-1,56,i-3,53,i,49,i-3,49]);
 a.restore()}
 gate(W*.86,b*.27,b*.73/150);
 a.fillStyle=A?N:M;a.fillRect(0,b,W,h-b);
 path(A?S:P,[0,b,W,b,W,b+6,W*.41,b+30,W*.79,b+30,W*.16,h,0,h,0,h*.88,W*.48,b+20,W*.12,b+22]);
 let v=h-b;
 for(let j=0;j<7;j++){
 let y=b+v*(j/7)**1.57;
 stroke(A?I:S,0,y,W,y,.55+j*.13);
 for(let z=0;z<9;z++){
 const x=random()*W;path(A?N:M,[x,y+1,x+random()*27,y+2,x+random()*36,y+random()*5])
 }}
 for(let j=-7;j<=7;j++){let x=X+j*39;stroke(A?I:S,x,b,X+j*124,h,1)}
 path(A?I:N,[0,h,0,h-19,W*.31,h-8,W*.7,h-18,W*.55,h-18,W,h-63,W,h]);
 for(let j=0;j<2;j++){
 let x=j?W*.914:W*.066,y=b+3;stroke(I,x,y,x,y-25,6);ell(I,x,y-22,10,2);path(I,[x-14,y-36,x,y-47,x+14,y-36,x+10,y-35,x+7,y-21,x-7,y-21,x-10,y-35]);a.fillStyle=G;a.fillRect(x-5,y-34,10,9);stroke(V,x,y-35,x,y-22,1.5);ell(I,x,y-47,2.5)
 }
 }
 limb(-15,2,battle?65:47,.34,battle?5:4);
 if(!battle)limb(W+12,3,62,3.12,4);
 for(let j=0;j<(battle?16:12);j++)leaves(random()*W,random()*h,random()*.46+.1,random()*5,pick(A?[R,G,R,O]:[V,R,I]));
}
function tails(x,y,h,red){
 const d=red?R:G;
 for(const s of [-1,1]){let v=x+s*2;line(v,y,0,h,d,2);for(let k=0;k<h;k+=7)line(v-1,y+k,4,3,V,1)}
}
function rosette(x,y,w,c){
 let st='';
 for(let i=0;i<18;i++)st+=`<g transform="rotate(${i*20} 50 50)">`+poly('M50 6Q63 19 50 42Q37 19 50 6Z','none',c,.45)+poly('M50 6L50 38 M47 5L53 5','none',c,.3)+`</g>`;
 ctr(x,y,w,w,svg(100,100,dot(50,50,49,'none',c,.4)+dot(50,50,46,'none',c,.5)+st))
}
