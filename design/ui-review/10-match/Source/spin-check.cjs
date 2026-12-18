// Test the shipped inspector and the very same records used for layout and history.
const {fs,file,run}=require('./lib.cjs'),assert=require('node:assert/strict');
run(async p=>{
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('requestfailed',r=>errors.push(r.url()));
 await p.goto(file('index.html')+'#12L');await p.waitForFunction(()=>document.querySelectorAll('#layers input').length>5);
 const report=await p.evaluate(async()=>{
   const check=(v,n)=>{if(!v)throw Error(n)};
   const result={cases:[],history:[],routes:[],interactions:[],metrics:0,checkedBars:0,minDiamondGap:999,scrollStarts:[],widths:[]};
   const {lines,cases,history,names}=spinBook;await openPage('12L');
   const proto=CanvasRenderingContext2D.prototype,old=proto.fillText;
   let boxes=[],context='';
   proto.fillText=function(s,x,y){
     const m=this.getTransform(),t=this.measureText(s);
     if(!m.b){
       const box={a:m.e+(x-t.actualBoundingBoxLeft)*m.a,b:m.e+(x+t.actualBoundingBoxRight)*m.a,u:m.f+y-t.actualBoundingBoxAscent,v:m.f+y+t.actualBoundingBoxDescent,s};
       if(/\d/.test(s))check(Math.abs(m.a-m.d)<.001,'compressed number '+context+' '+s);
       boxes.push(box)
     }
     return old.apply(this,arguments)
   };
   for(w of [360,390]){
     const test=(id,opt={})=>{
       boxes=[];context=[id,w,opt.spinRecord?.num,opt.scrollY].join('/');
       const shot=compose(id,w,w===360?640:844,{...opt,record:true});
       const rows=shot.letters;check(rows.every(x=>x[1]>=36),'legibility '+context);
       // Only include captions on the sheet. Controls beneath the dimmer have their own test.
       const sheet=boxes.slice(-rows.length);
       const view=shot.spinView.scroll;
       if(view){
         for(const b of sheet){
           if(!['收下','返回记录','命中','条线','转盘记录'].includes(b.s)&&!/^[1-8]$/.test(b.s)){
             b.u=Math.max(b.u,view.y);b.v=Math.min(b.v,view.end)
           }
         }
       }
       for(const box of sheet){
         check(box.a>46&&box.b<1034,'outer edge '+box.s);
         for(const r of sheet){
           if(box===r)continue;
           const dx=Math.min(box.b,r.b)-Math.max(box.a,r.a),dy=Math.min(box.v,r.v)-Math.max(box.u,r.u);
           check(dx<1||dy<1,'overlap '+context+' '+[box.s,r.s,dx,dy]);
         }
       }
       for(const log of shot.log.filter(l=>l[0]==='浮层'&&l[1]==='mark.bar')){
         const [x,y,d,h]=log.slice(6,10);
         if(y<view.y||y+h>view.end)continue;
         const captions=sheet.filter(b=>b.v>y&&b.u<y+h&&b.u<b.v);
         check(captions.length===(id==='12R'?1:2),'caption count '+context+' '+JSON.stringify(captions));
         for(const b of captions){
           const gap=Math.min(b.a-(x+d*130/900),x+d*770/900-b.b);
           result.minDiamondGap=Math.min(result.minDiamondGap,gap);
           check(gap>=10,'diamond overlap '+b.s+' '+gap);
         }
         result.checkedBars++
       }
       result.metrics++;return shot
     };
     function verifyGrid(grid,r){
       check(String(r.board)===String(grid.board)&&grid.routes.length===r.rewards.length,'grid');
       for(const [i,{line,centres}] of grid.routes.entries()){
         check(r.rewards[i].line===line,'line data');
         const group=r.rewards[i].group;
         lines[line].forEach((cell,j)=>{
           const [x,y]=centres[j];
           check(Math.abs(x-(grid.x+(cell%3+.5)*grid.d/3))<.01&&Math.abs(y-(grid.y+(Math.floor(cell/3)+.5)*grid.d/3))<.01,'endpoints');
           check(r.board[cell]===3||r.board[cell]===group,'wild group')
         })
       }
     }
     function verifyRecord(r,summary=false){
       const k=r.rewards.length?'12L':'12C',n=r.rewards.length;
       const st={spinRecord:r,fromHistory:!summary},first=test(k,st),info=first.spinView;
       verifyGrid(info.grid,r);
       check(info.count===r.multiple*n&&info.multiple===r.multiple,'deduction/draw count');
       const sum=new Map;
       for(const {group,picks} of r.rewards){
         check(picks.length===r.multiple,'missing picks');
         for(const {id,first} of picks){
           const key=id+'-'+(group===2?'gear':first?'first':'shard');
           sum.set(key,(sum.get(key)||0)+1)
         }
       }
       const v=info.scroll,seen=new Set();
       const pinned=first.hits.find(a=>a[0]==='ok');
       check(!first.letters.some(a=>a[0].includes('本次获得')),'old summary');
       check(info.grid.x+info.grid.d/2===540,'centred grid');
       check(info.totals.length===sum.size&&info.totals.every(a=>sum.get(a.id+'-'+a.kind)===a.count),'reward mismatch');
       if(n){
         const offsets=new Set([0,v.max]);
         for(let j=0;j<n;j++){
           const initial=info.lead+j*info.groupHeight;offsets.add(initial);
           if(j===0)offsets.add(Math.min(v.max,100));
         }
         for(const offset of offsets){
           const shot=offset===0?first:test(k,{...st,scrollY:offset});
           const view=shot.spinView;verifyGrid(view.grid,r);
           const amount=Math.min(offset,v.max);
           check(view.grid.y===info.grid.y-amount&&view.costY===info.costY-amount,'body must scroll as one');
           check(String(pinned)===String(shot.hits.find(a=>a[0]==='ok')),'fixed footer');
           check(view.scroll.y<=info.costY-35&&view.scroll.end<pinned[2],'body bounds');
           check(shot.hits.every(a=>['ok','spinList'].includes(a[0])),'old pager');
           for(const g of view.groups)for(const a of g.items){
             check(a.id===r.rewards[g.index].picks[a.index].id,'pick mismatch');
             if(a.y-a.size/2>=Math.max(g.head+60,v.y)&&a.end<=v.end)seen.add(g.index+'-'+a.index)
           }
         }
         check(seen.size===n*r.multiple,'missing items '+[w,r.num,seen.size,n*r.multiple])
       }
       return {w,num:r.num,lines:n,multiple:r.multiple,count:info.count,types:sum.size,seen:seen.size}
     }
     for(const [name,r] of cases)result.cases.push({name,...verifyRecord(r,true)});
     const book=test('12R').spinView,step=book.history[0].height+8;
     const checked=new Set();
     for(let i=0;i<history.length;i+=3){
       const {spinView:v}=test('12R',{scrollY:i*step});
       for(const item of v.history){
         if(checked.has(item.index))continue;
         checked.add(item.index);const r=history[item.index];verifyGrid(item.grid,r);
         check(item.more+item.shown.length===item.totals.length,'preview remainder');
         result.history.push(verifyRecord(r))
       }
     }
     check(checked.size===60,'scrollable history');
     check(test('12R',{history:[]}).spinView.history.length===0,'empty history');
     check(test('12R',{history:history.slice(0,4),scrollY:1e6}).spinView.history.at(-1).index===3,'short history');
     check(test('12R',{history:[cases[1][1],cases[13][1]]}).spinView.history[1].shown[0].count===80,'history count');
     for(const [,r] of cases.slice(3,11)){
       const {grid:v}=test('12L',{spinRecord:r,gray:true}).spinView;result.routes.push({w,strokeWidths:v.strokeWidths,...v.routes[0]})
     }
   }
   for(const w of [360,390]){
     const lines=result.routes.filter(v=>v.w===w);
     check(new Set(lines.map(l=>l.line)).size===8&&new Set(lines.map(l=>String(l.strokeWidths))).size===1,'line thickness');
     result.widths.push({w,widths:lines[0].strokeWidths})
   }
   proto.fillText=old;return result
 });
 async function press(key){
   const [x,y]=await p.evaluate(k=>{
     const v=current.hits.find(entry=>entry[0]===k),r=$('#display').getBoundingClientRect();
     if(!v)throw Error('no hit '+k);
     return [r.left+(v[1]+v[3]/2)*r.width/1080,r.top+(v[2]+v[4]/2)*r.height/current.canvas.height]
   },key);
   await p.mouse.click(x,y);report.interactions.push(key)
 }
 async function point(fraction){
   return p.evaluate(f=>{
     const r=$('#display').getBoundingClientRect(),v=current.spinView.scroll;
     return [r.left+r.width*.5,r.top+(v.y+v.height*f)*r.height/current.canvas.height]
   },fraction)
 }
 async function drag(from,to){
   await p.mouse.move(...await point(from));await p.mouse.down();
   await p.mouse.move(...await point(to),{steps:4});await p.mouse.up();
   report.interactions.push('drag')
 }
 for(const width of [390,360]){
   await p.setViewportSize({width:width,height:width===360?640:844});
   await p.evaluate(async size=>{w=size;await openPage('12L')},width);
   const initial=await p.evaluate(()=>current.spinView);
   const v=initial.scroll;
   for(const [part,y] of [['text',initial.costY],['grid',initial.grid.y+initial.grid.d/2],['rewards',initial.groups[0].items[0].y]]){
     const fraction=(y-v.y)/v.height;
     await drag(fraction,fraction-.115);
     const after=await p.evaluate(()=>current.spinView),dy=after.scroll.offset;
     assert(dy>65,part+' did not drag '+dy);
     for(const delta of [initial.costY-after.costY,initial.grid.y-after.grid.y,initial.groups[0].head-after.groups[0].head])
       assert(Math.abs(delta-dy)<.01,part+' scroll drift');
     report.scrollStarts.push({width,part,dy});
     await p.locator('#display').focus();await p.keyboard.press('Home')
   }
   await drag(.95,.035);
   assert.equal(await p.evaluate(()=>current.spinView.groups.at(-1).index),1);
   await drag(.06,.96);
   assert.equal(await p.evaluate(()=>current.spinView.scroll.offset),0);
   await p.selectOption('#spinCase','1');
   await p.waitForFunction(()=>current.spinView.count===80);
   await p.locator('#display').focus();await p.keyboard.press('End');
   assert.equal(await p.evaluate(()=>current.spinView.groups.at(-1).index),7);
   await p.evaluate(()=>openPage('12R'));await drag(.87,.27);
   const pos=await p.evaluate(()=>current.spinView.scroll.offset);assert(pos>300);
   await p.mouse.click(...await point(.5));await p.waitForFunction(()=>st.fromHistory);
   await press('ok');await p.waitForFunction(()=>id==='12R');
   assert.equal(await p.evaluate(()=>current.spinView.scroll.offset),pos);
   await p.locator('#display').focus();await p.keyboard.press('Home');
   await p.mouse.click(...await point(.5));await p.waitForFunction(()=>id==='12C');
   await press('ok');await p.waitForFunction(()=>id==='12R');
   await p.mouse.move(...await point(.5));await p.mouse.wheel(0,32000);
   await p.waitForFunction(()=>current.spinView.scroll.offset===current.spinView.scroll.max);
   await p.mouse.click(...await point(.85));await p.waitForFunction(()=>st.fromHistory);
   assert.equal(await p.evaluate(()=>current.spinView.num),1);
   await press('ok');await p.waitForFunction(()=>id==='12R'&&current.spinView.scroll.offset===current.spinView.scroll.max);
 }
 const cards=await p.evaluate(async()=>{await openPage('12L');
   const render=(id,ops={},width=390)=>compose(id,width,width===390?844:640,ops);
   const panels={};
   function board(key,views,cols,width=390){
     const cw=width,ch=width===390?763:640,gap=14,head=54;
     const c=document.createElement('canvas');c.width=(cw+gap)*cols+gap;c.height=(ch+head)*Math.ceil(views.length/cols)+gap;
     const g=c.getContext('2d');g.fillStyle='#0e1728';g.fillRect(0,0,c.width,c.height);
     g.imageSmoothingQuality='high';g.font='bold 20px Microsoft YaHei';
     views.forEach(([name,id,opt],i)=>{
       const shot=render(id,opt,width),x=gap+(i%cols)*(cw+gap),y=Math.floor(i/cols)*(ch+head);
       g.fillStyle=i===1?'#88e7d0':'#ffdc93';g.fillText(name,x,y+35);
       g.drawImage(shot.canvas,0,shot.safe[0],1080,shot.safe[1]-shot.safe[0],x,y+head,cw,ch)
     });
     panels[key]=c.toDataURL().split(',')[1]
   }
   board('spin-overview',[['初始位置  ·  交叉连线','12L'],['上滑中  ·  盘面与奖励同步移动','12L',{scrollY:237}],['滑到底部  ·  两组奖励','12L',{scrollY:1e6}]],3);
   board('spin-capacity',[['八线全中  ·  80 抽','12L',{spinCase:1}],['逐线查看  ·  忍具','12L',{spinCase:1,scrollY:2240}],['第 8 条线 · 最后十抽','12L',{spinCase:1,scrollY:1e6}],['未连线  ·  回看记录','12C',{fromHistory:true}]],4,360);
   const c=document.createElement('canvas');c.width=1158;c.height=700;
   const g=c.getContext('2d');g.fillStyle='#0e1728';g.fillRect(0,0,c.width,c.height);g.imageSmoothingQuality='high';
   for(let j=0;j<8;j++){
     const shot=render('12L',{spinCase:j+3}),v=shot.spinView.grid;
     const x=j%4*286+18,y=Math.floor(j/4)*345+12;
     g.fillStyle='#ffdf9f';g.textAlign='center';g.font='bold 24px Microsoft YaHei';
     g.fillText(spinBook.lineNames[j],x+131,y+33);
     g.drawImage(shot.canvas,v.x-10,v.y-10,v.d+20,v.d+20,x,y+52,262,262)
   }
   panels['spin-directions']=c.toDataURL().split(',')[1];return panels
 });
 await p.setViewportSize({width:1300,height:960});
 await p.goto(file('compare.html')+'#12L');
 for(const key of ['12L','12R']){
   if(key==='12R')await p.selectOption('#pages',key);
   const f=await p.waitForSelector('#actualLive',{state:'visible'}),view=await f.contentFrame();
   await view.waitForFunction(k=>window.document.querySelector('#display')&&id===k&&current?.spinView?.scroll,key,{timeout:6500});
   const box=await view.locator('#display').boundingBox();
   const ratio=await view.evaluate(()=>{const v=current.spinView.scroll;return (v.y+v.height/2)/current.canvas.height});
   await p.mouse.move(box.x+box.width*.48,box.y+box.height*ratio);
   await p.mouse.wheel(0,115);await view.waitForFunction(()=>current.spinView.scroll.offset>0,null,{timeout:4500});
   report.interactions.push('compare-'+key)
 }
 assert.deepEqual(errors,[]);
 for(const [key,b64] of Object.entries(cards))fs.writeFileSync('Proof/'+key+'.png',Buffer.from(b64,'base64'));
 fs.writeFileSync('Proof/spin-check.json',JSON.stringify(report,null,1));
 console.log('Checks',report.metrics,'cases',report.cases.length,'history',report.history.length,'directions',report.routes.length,'taps',report.interactions.length)
});
