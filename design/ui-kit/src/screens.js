async function phoneProof({c,ctx:g,src,init,put,label,btn,box,line,checks,combat}){
 const shots={},log=[],I='#101328',G='#ffca47',W='#fff2cf',N='#252c4e',V='#981d38';
 const atlas=new Image;atlas.src='data:image/png;base64,'+combat;await atlas.decode();
 const rig=[0,1,2,6].map(id=>createPuppet(id,atlas));
 const profiles=[[720,1280,32,48],[1080,1920,0,0],[1080,2160,72,48],[1170,2532,141,102],[1080,2400,96,72],[1440,3360,120,96],[360,640,0,0],[390,844,47,34]];
 const plate=(id,x,y,w)=>put(id,x,y,w,w*src[id].px[1]/src[id].px[0]);
 const ico=(id,cx,cy,w)=>put(id,cx-w/2,cy-w/2,w,w);
 const outline=(s,x,y,z,fill=W)=>{g.save();g.font=z+'px Brush,"Microsoft YaHei"';g.textAlign='center';g.textBaseline='middle';g.lineWidth=z*.13;g.lineJoin='round';g.strokeStyle=I;g.strokeText(s,x,y);g.fillStyle=fill;g.fillText(s,x,y);g.restore()};
 const gallery=document.createElement('canvas');gallery.width=4*390+36;gallery.height=844;let a=gallery.getContext('2d');a.imageSmoothingQuality='high';a.fillStyle=I;a.fillRect(0,0,gallery.width,844);
 const targets=[];
 let Y,Z,H,h,compact;
 function hit(key,x,y,w=144,b=144){
 if(w<144||b<144||x<0||y<Y-.01||x+w>1080||y+b>Z+.01)throw Error('size '+[key,x,y,w,b,Y,Z]);
 for(let [name,l,t,sw,sh] of targets)if(Math.min(l+sw,x+w)>Math.max(x,l)+.1&&Math.min(t+sh,y+b)>Math.max(t,y)+.1)throw Error('overlap '+name+' '+key);
 targets.push([key,x,y,w,b])
 }
 function back(id){put('bg.'+id,0,(H-2520)/2,1080,2520)}
 function wallet(){
 let y=Y+84;ico('btn.round.gold',83,y,144);g.save();g.beginPath();g.arc(83,y-4,56,0,7);g.clip();ico('face.00',83,y-4,120);g.restore();hit('profile',11,y-72);
 for(let i=0;i<3;i++){
 let x=162+i*252;put('plate.wallet.base',x,y-42,252,84);ico(['money.coin','money.ruby','money.ticket'][i],x+32,y-2,72);
 label(['12800','680','30'][i],x+129,y-3,42,W,133,false);ico('glyph.plus',x+218,y-3,48);hit('money'+i,x,y-72,252)}
 ico('btn.round.ink',997,y,120);ico('glyph.gear',997,y-2,72);hit('settings',925,y-72)
 }
 function summon(){
 back('summon');
 let nav=Z-(compact?240:264),gh=compact?576:648,gw=compact?648:672,gy=nav-(compact?330:360)-gh;
 
 // Preserve the heights of the lower shelves. Resize only the span beside the reel cells.
 let cabinet=src['slot.cabinet'].im;
 g.drawImage(cabinet,0,0,1080,100,0,gy-86,1080,100);
 g.drawImage(cabinet,0,100,1080,651,0,gy+14,1080,gh-12);
 g.drawImage(cabinet,0,751,1080,329,0,gy+gh+2,1080,nav-gy-gh-2);
 
 let roofY=gy-215;
 let dw=Math.min(1110,(roofY+136-Y-155)/.617);
 plate('scene.duo',540-dw/2,roofY+132-dw*.60,dw);
 plate('scene.eaves',-28,roofY,1136);
 plate('deco.crest',317,gy-139,446);ico('deco.moon',540,gy-101,148);
 for(let x of [94,986]){plate('deco.chain',x-28,gy-85,56);ico('deco.charm',x,gy+98,166);ico(x>500?'nav.bag':'symbol.blade',x,gy+100,106)}
 plate('scene.lantern',4,gy+159,180);
 let names=['fox','blade','ninja','ninja','star','fox','blade','ninja','blade'];
 names.forEach((s,i)=>{let w=gw/3,b=gh/3,x=540-gw/2+i%3*w,y=gy+Math.floor(i/3)*b;
 put('slot.cell.paper',x,y,w,b);ico('symbol.'+s,x+w/2,y+b/2-3,b)});
 const rateY=gy+gh+29;
 for(let i=0;i<4;i++){let x=186+180*i;put('btn.rate.'+(i===2?'active':'idle'),x,rateY,168,120);label('×'+[1,2,5,10][i],x+84,rateY+53,54,I,140,false);hit('rate'+i,x,rateY-12,168)}
 ico('status.check',682,rateY+14,48);
 let kn=gy+gh-335;plate('slot.rail',897,gy+gh-370,144);plate('slot.handle',915,kn,108);ico('slot.knob',969,kn,192);hit('lever',897,kn-96,183,486);
 put('plate.cost.base',324,rateY+156,432,108);ico('money.ticket',478,rateY+207,89);label('×5',600,rateY+205,58);
 put('panel.nav.base',0,nav,1080,H-nav);
 for(let i=0;i<5;i++){
 let x=108+216*i;let y=nav+(compact?89:104);
 if(i===2){g.save();g.shadowColor=G;g.shadowBlur=28;ico('deco.moon',x,y,184);g.restore()}
 ico(['symbol.ninja','nav.fox','nav.summon','nav.bag','nav.battle'][i],x,y,i===2?192:156);
 outline(['忍者','通灵兽','转盘','背包','战斗'][i],x,Z-54,50,i===2?G:W);hit('nav'+i,i*216,nav,216,Z-nav)
 }
 wallet()
 }
 function battle(){
 const dh=compact?648:780,fy=Z-dh,fh=fy-Y;
 back('river');
 const bw=Math.max(1080,fh*.87);
 plate('scene.bridge',(1080-bw)/2,Y+fh*.56-bw*.211,bw);
 let floor=Y+fh*.56+bw*(2/3-.211);
 if(floor<fy+160)g.drawImage(src['scene.bridge'].im,0,851,1536,173,(1080-bw)/2,floor-1,bw,fy+160-floor);
 const enemyY=Y+235;
 g.save();g.globalAlpha=.33;line(0,0,1080,Y+293,I);g.restore();
 let y=Y+26;
 for(let [x,w,tx] of [[22,144,''],[186,312,'月下山道'],[517,144,'5/5'],[687,144,'1×'],[850,216,'自动']]){
 btn('btn.hud.ink',x,y,w,96,tx,42,W);if(!tx)ico('glyph.pause',x+72,y+45,55);if(x===22||x>=687)hit(tx||'pause',x,Y,w)
 }
 ico('btn.round.gold',94,enemyY-16,144);g.save();g.beginPath();g.arc(94,enemyY-19,55,0,7);g.clip();ico('face.06',94,enemyY-19,120);g.restore();
 outline('赤鬼',248,enemyY-49,52);put('bar.enemy.track',151,enemyY-18,912,48);put('bar.enemy.hp',151,enemyY-18,752,48);put('bar.enemy.guard',151,enemyY+24,470,33);
 function puppet(id,x,f,sz,clip='idle',t=.3){
 let py=Y+f*fh;
 g.save();g.translate(x,py);g.scale(id===3?-sz:sz,sz);g.fillStyle='rgba(16,19,40,.52)';g.beginPath();g.ellipse(0,0,48,6,0,0,7);g.fill();
 if(id===0){g.lineWidth=4;g.strokeStyle='#ff503d';g.beginPath();g.ellipse(0,0,63,11,0,0,7);g.stroke()}
 rig[id](g,clip,t);g.restore()
 }
 puppet(1,158,.675,2.24);puppet(2,383,.801,2.52);puppet(3,893,.873,3.19);puppet(0,304,.927,2.68,'attack',.2);
 let wY=Y+fh*.365;
 g.save();g.translate(764,wY);g.rotate(-.12);put('fx.warning',-310,-108,620,216);ico('glyph.warn',-177,6,85);outline('前排遇袭',29,3,67);g.restore();
 line(0,fy+99,1080,H-fy-99,N);put('battle.deck',0,fy,1080,dh);
 let q=fy+(compact?79:89);
 for(let i=0;i<3;i++){let x=92+i*334;put('bar.ally.track',x+22,q-18,240,36);put('bar.ally.hp',x+22,q-18,225,36);
 ico('btn.round.gold',x,q,102);g.save();g.beginPath();g.arc(x,q,39,0,7);g.clip();ico('face.0'+[1,2,0][i],x,q,86);g.restore()}
 let e=fy+(compact?131:151);
 put('bar.energy.track',168,e,744,72);put('bar.energy.charge',168,e,542,72);put('bar.energy.ticks',168,e,744,72);ico('status.energy',173,e+34,99);
 let cy=fy+(compact?301:360),cw=compact?188:254;
 for(let i=0;i<3;i++){
 let cx=540+(i-1)*(cw+58);ico('slot.battle.frame',cx,cy,cw);g.save();if(i===0)g.filter='grayscale(100%)';ico('face.0'+[1,2,0][i],cx,cy,cw-45);g.restore();
 if(i===0)ico('status.spent',cx,cy,cw-34);if(i===1)ico('status.cursor',cx,cy-cw/2+13,88);
 if(i<2)ico('glyph.next',cx+cw/2+29,cy,60)
 }
 const spin=compact?756:864,sy=Z-spin/3;
 for(let x of [34,1046])ico('deco.tassel',x,cy-50,115);plate('btn.spin.gold',540-spin/2,sy,spin);
 label('转动',540,sy+spin*.108,compact?84:96);g.fillStyle=V;g.beginPath();g.roundRect(452,sy+spin*.169,176,50,25);g.fill();label('×1',540,sy+spin*.169+25,42,W,142,false);
 hit('spin',540-spin/2,sy,spin,spin/3)
 }
 function loadScene(){
 back('summon');const leapW=Math.min(1054,(h-773)*.759);
 plate('scene.leap',(1080-leapW)/2,Z-230-leapW*1584/1170,leapW);
 plate('scene.logo',36,Y+35,1008);
 plate('scene.eaves',-45,Z-402,1170);put('bar.load.track',36,Z-130,1008,48);put('bar.load.progress',36,Z-130,654,48);outline('载入中  65%',540,Z-184,53);
 }
 function gear(){
 back('profile');wallet();g.fillStyle='rgba(16,19,40,.22)';g.fillRect(0,Y+172,1080,h-172);
 let ty=Z-214;put('panel.dialog.paper',48,Y+350,984,ty-Y-380);put('plate.title.night',108,Y+245,864,168);outline('忍具装配',540,Y+325,75);
 for(let i=0;i<4;i++){let x=42+i*252;btn('btn.tab.'+(i===3?'active':'idle'),x,ty,240,156,['详情','升级','进阶','装配'][i],60,i===3?I:W);hit('tab'+i,x,ty,240,156)}
 ico('btn.tab.point',918,ty+158,96);
 let y=Y+(compact?416:486);
 for(let i=0;i<2;i++){
 let x=96+i*453;put('card.slot.base',x,y,435,456);ico(i?'item.13':'item.12',x+218,y+174,288);
 label(i?'赤胴甲':'风魔手里剑',x+218,y+373,53,W,370)
 }
 for(let i=0;i<2;i++){
 let t=y+(compact?476:490)+i*(compact?198:235);
 put('card.row.base',110,t,860,compact?194:218);ico(i?'item.19':'item.15',213,t+108,168);
 label(i?'霜华兜':'鸣雷刀',438,t+87,49);label(i?'生命 +80':'攻击 +16',438,t+152,42,V,250,false);
 btn('btn.action.jade',681,t+42,216,132,'更换',48,W);hit('equip'+i,681,t+36,216)
 }
 if(h>=1900)label('选择忍具后可更换装备',540,ty-(compact?336:367),42,N,860,false);
 let by=ty-(compact?237:285);
 btn('btn.cta.gold',168,by,744,180,'确认装配',66);hit('confirm',168,by,744,180)
 }
 for(let [w,b,t,bot] of profiles){
 H=Math.round(1080*b/w);Y=Math.round(1080*t/w);Z=H-Math.round(1080*bot/w);h=Z-Y;compact=h<2100;
 for(let [i,fn] of [summon,battle,gear,loadScene].entries()){
 
 init(1080,H);targets.length=0;fn();
 log.push({screen:fn.name,width:w,height:b,safe:[Y,Z],layout:compact?'compact':'long',targets:targets.slice()});
 if(w===360||w===390){
 let sh=document.createElement('canvas');sh.width=w;sh.height=b;let z=sh.getContext('2d');z.imageSmoothingQuality='high';z.drawImage(c,0,0,w,b);shots[fn.name+w]=sh.toDataURL().split(',')[1];
 if(w===390){a.drawImage(c,i*402,0,390,844);shots[fn.name+'HD']=c.toDataURL().split(',')[1]}
 if(i===1){z.filter='grayscale(100%)';z.drawImage(c,0,0,w,b);shots['gray'+w]=sh.toDataURL().split(',')[1]}
 }
 }
 }
 shots.phones=gallery.toDataURL().split(',')[1];
 init(7*324,1660);
 ['summon','collection','bag','profile','river','field','dusk'].forEach((name,i)=>{put('bg.'+name,8+i*324,8,308,719);label(name,i*324+162,762,27,W,288,false)});
 ['duo','victory','defeat','boss','empty','leap','logo','bridge','eaves','pile','lantern'].forEach((name,i)=>{
 let x=i%6*378,y=801+Math.floor(i/6)*290;line(x+5,y,368,277,i%2?N:'#85acbe');
 let id='scene.'+name,[w,b]=src[id].px,r=Math.min(355/w,220/b);put(id,x+189-w*r/2,y+118-b*r/2,w*r,b*r);outline(name,x+189,y+250,28)
 });
 for(let i=0;i<6;i++)put('bg.stage.0'+(i+1),109+i%3*756,1383+Math.floor(i/3)*136,528,132);
 shots.Scenes=c.toDataURL().split(',')[1];return {log,shots,widths:checks.length}
}
