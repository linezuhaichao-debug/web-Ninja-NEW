const {fs,png,file,run}=require('./lib.cjs');
const rows=require('../sprites.json').sprites.map(r=>({...r,url:file(png(r))})),screens=require('../screens.json');
run(async p=>{
 await p.addScriptTag({path:'Source/summon.js'});await p.addScriptTag({path:'Source/layout.js'});
 await p.evaluate(async opts=>{
 let {rows,screens,font}=opts;
 const art=await makeArt(rows,font),compose=studio(art);
 let c=document.createElement('canvas'),g;
 const night='#101628',gold='#ffcd72',ivory='#fff3db',muted='#abbbd3',panel='#202d45';
 function start(w,h){c.width=w;c.height=h;g=c.getContext('2d');g.imageSmoothingQuality='high';g.fillStyle=night;g.fillRect(0,0,w,h)}
 function box(x,y,w,h,col=panel,r=8){g.fillStyle=col;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()}
 function txt(s,x,y,px,color=ivory,mode='center',brush=false){
  g.fillStyle=color;g.textAlign=mode;g.textBaseline='middle';g.font=brush?px+'px InkBrush':'600 '+px+'px Microsoft YaHei';g.fillText(s,x,y)
 }
 function head(s,b){txt('月下召集',38,58,58,gold,'left',true);txt('／　'+s,305,55,35,ivory,'left');txt(b,c.width-39,55,23,muted,'right');box(42,105,c.width-84,2,'#3d4860')}
 function phone(x,y,w,id,settings={},small=false){let r=compose(id,small?360:390,small?640:844,settings),h=Math.round(w*r.canvas.height/1080);
  box(x-2,y-2,w+4,h+4,'#596580');g.drawImage(r.canvas,x,y,w,h);return h
 }
 function tile(id,x,y,w,h){
   box(x,y,w,h);let [im,s,t,u,v]=art.sprites[id],a=Math.min((w-25)/u,(h-60)/v);
   g.drawImage(im,s,t,u,v,x+(w-a*u)/2,y+(h-34-a*v)/2,a*u,a*v);
   txt(id,x+w/2,y+h-24,20,muted)
 }
 window.create=(name)=>{
  const keys=Object.keys(screens);
  let fmt='image/png';
  if(name==='overview'||name.startsWith('sheet')){
   const overview=name==='overview',i=overview?0:+name.slice(-1)-1;
   const w=overview?390:423,h=overview?844:915,cols=4;
   start(86+w*cols+72,overview?1063:315+h*3+96);
   head(overview?'界面精修　·　切图试装':['图鉴与养成','强化与战斗','秘卷与召集','资源与反馈'][i],overview?'390 × 844　/　安全区 47 + 34':'0'+(i+1)+'　/　04');
   let list=overview?['05C','11L','12R','13L']:keys.slice(i*12,i*12+12);
   list.forEach((k,j)=>{
    let x=43+j%4*(w+24),y=137+Math.floor(j/4)*(h+89);
    let height=phone(x,y,w,k);
    txt(k,x+3,y+height+38,24,gold,'left');txt(screens[k],x+70,y+height+38,25,ivory,'left')
   });if(!overview)fmt='image/jpeg'
  }else if(name==='atlas'){
   let list=rows.filter(x=>x.pack==='MoonriseArt');start(1830,153+Math.ceil(list.length/7)*248);head('独立切图　·　精修组件',list.length+' 张　/　显示为缩略图');
   list.forEach(({id},j)=>tile(id,42+j%7*251,138+Math.floor(j/7)*248,236,234))
  }else if(name==='layers'){
   start(1764,1123);head('战斗台拆件　·　前排预警','08C　/　单排三槽');
   phone(41,145,408,'08C');txt('手机拼装',246,1074,25);
   let ids=['art.deck','art.tassel','art.slot','art.spin','status.cursor','status.spent','bar.energy.track','bar.energy.charge','bar.energy.ticks'];
   let row=(options,dy,text)=>{
    let src=compose('08C',390,844,options).canvas;
    box(484,dy,671,424);g.drawImage(src,0,1411,1080,854,553,dy+2,530,419);
    txt(text,821,dy+453,24,ivory)
   };
   row({cleanDeck:true},134,'移除所有控件后的净台');
   row({down:'spin'},623,'按住转动键');
   ids.forEach((n,i)=>tile(n,1183+i%3*182,134+Math.floor(i/3)*311,173,295))
  }else if(name==='states'){
   start(1694,1003);head('分层与状态','360 × 640　/　低动态检查');
   [['03C',{noText:true},'隐藏可变文字'],['05C',{bare:true},'撤掉武器选择弹窗'],['08C',{gray:true},'灰度下的顺序和预警'],['14R',{mute:true},'关闭音效']].forEach(([k,o,n],i)=>{
    let x=46+i*405;phone(x,151,386,k,o,true);txt(k+'　'+n,x+193,903,25)
   })
  }else if(name==='growth'){
   start(1694,1050);head('养成四页　·　同一套页签','390 × 844　/　纯文字切角');
   ['03L','03C','03R','05L'].forEach((k,i)=>{let x=46+i*405;phone(x,141,386,k);txt(k+'　'+screens[k],x+193,1011,24)})
  }
  return [fmt,c.toDataURL(fmt,.944).split(',')[1]]
 }
 },{rows,screens,font:file('Source/brush.woff2')});
 for(let name of ['overview','layers','growth','states','atlas','sheet1','sheet2','sheet3','sheet4']){
   let [fmt,body]=await p.evaluate(name=>window.create(name),name);
   fs.writeFileSync('Proof/'+name+(fmt==='image/png'?'.png':'.jpg'),Buffer.from(body,'base64'))
 }
})
