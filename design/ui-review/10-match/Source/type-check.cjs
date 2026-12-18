const {fs,file,png,run}=require('./lib.cjs'),assert=require('node:assert/strict');
const roster=require('../sprites.json').sprites, names=require('../screens.json');
run(async p=>{
 await p.addScriptTag({path:'Source/summon.js'});await p.addScriptTag({path:'Source/layout.js'});
 const checks=await p.evaluate(async ({data,ids})=>{
   const art=await makeArt(data),render=studio(art);
   let text=[],summary=[],nameCheck=[],levelCheck=[];
   const proto=CanvasRenderingContext2D.prototype,fill=proto.fillText;
   proto.fillText=function(s,x,y){
    const t=this.getTransform(),m=this.measureText(s);
    text.push({s,x0:t.e+(x-m.actualBoundingBoxLeft)*t.a,x1:t.e+(x+m.actualBoundingBoxRight)*t.a,y:t.f,font:this.font});
    return fill.apply(this,arguments)
   };
   for(const width of [360,390])for(const id of ids){
     text=[];const {used,log,letters,safe:[y]}=render(id,width,width===360?640:844,{record:true});
     if(text.some(t=>t.font.includes('InkBrush')))throw Error('Old brush type '+id);
     if(used.includes('hud.wallet')){
       const images=log.filter(t=>['hud.avatar','hud.settings','money.coin','money.ruby','money.ticket','hud.plus'].includes(t[1])&&Math.abs(t[7]+t[9]/2-y-87)<1);
       const group=text.filter(t=>Math.abs(t.y-y-87)<1&&['12.8K','680','30'].includes(t.s));
       const all=images.map(t=>({s:t[1],x0:t[6],x1:t[6]+t[8]})).concat(group).sort((a,b)=>a.x0-b.x0);
       if(all.length!==11)throw Error(id+' '+JSON.stringify(all));
       const gaps=all.slice(1).map((r,i)=>r.x0-all[i].x1);
       if(Math.min(...gaps)<6)throw Error(id+' '+gaps.join('/'));
       summary.push([id,width,...gaps.map(n=>+(n*width/1080).toFixed(1))]);
     }
     if(/^03/.test(id)){
       const a=text.filter(t=>t.s==='赤影');
       if(a.length!==1||a[0].y<y+600||used.includes('detail.topInk'))throw Error('Name '+id);
       const plate=log.find(r=>r[1]==='detail.level'), prefix=text.find(t=>t.s==='Lv.');
       const value=text.find(t=>/^\d+$/.test(t.s)&&Math.abs(t.y-prefix.y)<10);
       const star=log.find(t=>t[1]==='symbol.star');
       if(!value||value.x0-prefix.x1<6||prefix.x0<plate[6]+16||value.x1>plate[6]+plate[8]-16||star[6]<plate[6]+plate[8])throw Error('Level sign '+id);
       if(id==='03C'){
        const rows=['等级','攻击','生命'].map((label,i)=>{
         const icon=log.find(t=>t[1]===['trim.levelUp','nav.battle','trim.heart'][i]);
         const [,size,,x,cy]=letters.find(t=>t[0]===label);
         const [before,after]=letters.filter(t=>t[2]==='num'&&t[4]===cy);
         const arrow=log.find(t=>t[1]==='detail.step'&&t[7]+t[9]/2===cy);
         if(icon[7]+icon[9]/2!==cy||icon[8]!==icon[9]||!arrow)throw Error('Stat alignment '+label);
         if(!i&&(before[0]!==value.s||Number(after[0])!==Number(value.s)+1))throw Error('Level preview');
         return [icon[6]+icon[8]/2,icon[8],x,size,before[3],arrow[6]+arrow[8]/2,after[3]]
        });
        if(new Set(rows.map(r=>r.join(','))).size!==1)throw Error('Upgrade column mismatch');
        levelCheck.push({width,current:Number(value.s),columns:rows[0]})
       }
     }
     if(id==='02L'||id==='02C'){
      const title=text.find(t=>t.s===(id==='02L'?'忍者':'通灵兽')),quantity=text.find(t=>t.s===(id==='02L'?'5/6':'4/5'));
      if(quantity.x0-title.x1<12||!quantity.font.includes('MoonDigits')||quantity.font.includes('italic'))throw Error('count '+id);
      if(id==='02L')for(const label of ['赤影','雪樱','岩藏','夜蝶','雷牙','空山']){
       const glyph=text.find(t=>t.s===label),level=text.find(t=>t.s.startsWith('Lv.')&&t.x0>glyph.x1&&Math.abs(t.y-glyph.y)<5);
       const firstStar=log.find(t=>t[1]==='symbol.star'&&t[6]>level.x0&&Math.abs(t[7]+t[9]*.5-glyph.y)<4);
       if(!firstStar||level.x0-glyph.x1<10||firstStar[6]-level.x1<8)throw Error('spacing '+label);
       nameCheck.push([width,label,Math.round((level.x0-glyph.x1)*width/1080),Math.round((firstStar[6]-level.x1)*width/1080)])
      }
     }
   }
   proto.fillText=fill;return {summary,nameCheck,levelCheck}
 },{data:roster.map(r=>({...r,url:file(png(r))})),ids:Object.keys(names)});
 assert.equal(checks.summary.length,36);assert.equal(checks.nameCheck.length,12);
 assert.equal(checks.levelCheck.length,2);
 fs.writeFileSync('Proof/type-check.json',JSON.stringify(checks,null,1));
 console.log('Layouts verified',checks.summary.length,checks.nameCheck.length,'minimum spacing (CSS)',Math.min(...checks.summary.flatMap(v=>v.slice(2))));
 const b=await p.evaluate(async folder=>{
   const c=document.createElement('canvas');c.width=1640;c.height=1460;
   let g=c.getContext('2d');
   g.fillStyle='#101929';g.fillRect(0,0,c.width,c.height);
   function label(s,x,y,col,size){g.fillStyle=col;g.font='bold '+size+'px Microsoft YaHei';g.fillText(s,x,y)}
   const gold='#ffce7a',light='#fff1dd',dim='#b6c8df',aqua='#82dfc8';
   label('月下召集　/　文字与间距',32,59,gold,35);label('390 × 844　 ·　2 倍截图局部',1269,55,dim,22);
   label('调整前   ·   10b',30,120,dim,27);label('调整后   ·   10c',830,120,aqua,27);
   for(const [id,top,h,y] of [['01',94,137,142],['02L',225,865,301],['03L',94,173,1189]]){
     for(const [i,dir] of ['Before10b','Before10c'].entries()){
       const im=new Image;im.src=folder+'/'+dir+'/'+id+'.png';await im.decode();
       g.drawImage(im,0,top,780,h,30+i*800,y,780,h)
     }
   }
   label('共用货币栏　 /　 图鉴标题与姓名　 /　 忍者详情顶部',32,1424,light,25);
   return c.toDataURL().split(',')[1]
 },file('Proof'));
 fs.writeFileSync('Proof/typography.png',Buffer.from(b,'base64'))
 const preview=await p.evaluate(async folder=>{
   const c=document.createElement('canvas');c.width=1624;c.height=507;
   const g=c.getContext('2d');g.fillStyle='#101929';g.fillRect(0,0,c.width,c.height);
   for(const [i,dir] of ['Before10c','390'].entries()){
     const im=new Image;im.src=folder+'/'+dir+'/03C.png';await im.decode();
     const x=22+i*800;
     g.fillStyle=i?'#82dfc8':'#b6c8df';g.font='bold 27px Microsoft YaHei';
     g.fillText(i?'调整后　·　10d':'调整前　·　10c',x,42);
     g.drawImage(im,0,754,780,431,x,60,780,431)
   }
   return c.toDataURL().split(',')[1]
 },file('Proof'));
 fs.writeFileSync('Proof/level.png',Buffer.from(preview,'base64'))
})
