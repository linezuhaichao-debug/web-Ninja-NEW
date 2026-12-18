const {file,fs,run,png}=require('./lib.cjs'),assert=require('node:assert/strict');
const rows=require('../sprites.json').sprites,letter=k=>rows.find(r=>r.id==='battle.'+k);
const data={
 units:'1080-wide',baseline:'center',prefix:'battle.digit',height:202,labelHeight:136,tuckLabel:37,space:33,spaceOne:44,widthSingle:398,widthMulti:457,
 digits:Array.from({length:10},(_,n)=>{let r=letter('digit'+n),width=202*r.px[0]/r.px[1];return {digit:String(n),id:r.id,file:png(r).replace('Unity/',''),px:r.px,width,advance:width-(n===1?44:33)}}),
 waves:['wave1','wave2','wave3','wave4','boss'].map(k=>letter(k).id),
 level:'trim.levelUp',attack:'nav.battle',life:'trim.heart',spin:{base:'art.spin',word:'battle.spinword',badge:'detail.counter',buttonW:792,labelCenter:[396,76],badgeCenter:[396,161],textMaxWidth:140,allowedPreview:['1','5','10']}
};
fs.writeFileSync('combat.json',JSON.stringify(data,null,2));
const logs=require('../Proof/battle-variants.json');
for(const [name,info] of Object.entries(logs)){
 let [w,id,n]=name.split('-');
 for(let [,k,sx,sy,sw,sh,x,y,W,H,a,b,c,d,e,f] of info.log){
   assert(Math.min(sw,sh,W,H)>0,k);
   if(!k.startsWith('battle.'))continue;
   assert(Math.abs(W*sh/(H*sw)-1)<.0001,k);
   if(k.startsWith('battle.digit'))assert(a*x+e>=0&&(x+W)*a+e<=478.01,name)
 }
 if(id==='08L')assert(info.used.includes(data.waves[+n-1]),name);
 if(id==='08C')assert.equal(info.log.filter(t=>t[1].startsWith('battle.digit')).map(t=>t[1].slice(-1)).reverse().join(''),n);
 if(id==='08R'){
  let r=info.log.find(row=>row[1]==='art.spin'),counter=info.log.find(row=>row[1]==='detail.counter');
  const caption=info.letters.find(row=>row[0]==='×'+n);
  assert(caption&&caption[3]===540);
  assert(counter[7]+counter[9]<r[7]+r[9]*.745);
  assert.equal(counter[7]+counter[9]/2,caption[4]);
 }
}
console.log('All battle states checked',Object.keys(logs).length);
run(async p=>{
 await p.setViewportSize({width:1310,height:905});
 const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto(file('index.html')+'#08L');await p.waitForFunction(()=>document.querySelectorAll('#layers input').length>4);
 for(let i=1;i<=5;i++){
   await p.selectOption('#waveNo',String(i));assert(await p.evaluate(id=>current.used.includes(id),data.waves[i-1]));
 }
 await p.evaluate(()=>openPage('08C'));
 for(let v of ['0','8','12','108','999','3456','7890']){
   await p.fill('#comboNo',v);assert.equal(await p.evaluate(()=>st.combo),v);
   assert(await p.evaluate(v=>Array.from(v).every(n=>current.used.includes('battle.digit'+n)),v));
 }
 await p.evaluate(()=>openPage('08R'));
 for(let v of ['5','10','1']){
  await p.selectOption('#costNo',v);assert(await p.evaluate(n=>current.letters.some(r=>r[0]==='×'+n),v));
 }
 await p.evaluate(()=>openPage('04L'));
 const box=async name=>p.evaluate(name=>{
  const q=document.querySelector('#display').getBoundingClientRect(),[,x,y,a,b]=current.hits.find(v=>v[0]===name);
  return [q.x+(x+a/2)*q.width/1080,q.y+(y+b/2)*q.height/current.canvas.height]
 },name);
 await p.mouse.click(...await box('right'));await p.waitForFunction(()=>id==='04C');
 await p.mouse.click(...await box('left'));await p.waitForFunction(()=>id==='04L');
 await p.evaluate(()=>openPage('03L'));
 assert(await p.evaluate(()=>['nav.battle','trim.heart','detail.skillBrush','detail.flamecut'].every(k=>current.used.includes(k))));
 await p.evaluate(()=>openPage('08L'));
 const results=await p.evaluate(async()=>{
   let c=document.createElement('canvas'),g=c.getContext('2d');
   const gold='#ffd17e',teal='#91ead4',milk='#fff5df',blue='#a4bdd3',floor='#101b2a';
   function init(W,H){c.width=W;c.height=H;g.imageSmoothingQuality='high';g.fillStyle=floor;g.fillRect(0,0,W,H)}
   function label(s,x,y,z=24,col=milk,align='left'){g.textAlign=align;g.textBaseline='middle';g.fillStyle=col;g.font='bold '+z+'px Microsoft Yahei';g.fillText(s,x,y)}
   function sprite(k,x,y,w,h){
    let a=art.sprites[k],u=Math.min(w/a[3],h/a[4]);g.drawImage(...a,x+(w-a[3]*u)/2,y+(h-a[4]*u)/2,a[3]*u,a[4]*u)
   }
   function bg(x,y,w,h){g.fillStyle='#22334a';g.beginPath();g.roundRect(x,y,w,h,13);g.fill()}
   function pic(){return c.toDataURL().split(',')[1]}
   for(let k of ['08R','08C','08L'])await openPage(k);
   init(1500,1226);
   label('忍战 · 月下召集',40,52,37,gold);label('战斗美术字',376,53,29);label('独立 PNG     /     按位拼装',1460,52,23,blue,'right');
   label('01    波次提示',40,124,24,teal);
   ['wave1','wave2','wave3','wave4','boss'].forEach((k,i)=>{
    bg(40+i*287,156,272,154);sprite('battle.'+k,44+i*287,162,264,142)
   });
   label('02    连击数字',40,367,24,teal);
   for(let i=0;i<10;i++){bg(40+i*143.5,402,128,144);sprite('battle.digit'+i,45+i*143.5,406,118,136)}
   label('03    游戏内试装',40,604,24,teal);
   for(let [i,combo] of ['8','12','108'].entries()){
    let x=40+i*478;
    let screen=compose('08C',390,844,{combo}).canvas;
    g.drawImage(screen,0,564,535,263,x,646,463,228);
    label(combo+' 连击',x+231,908,23,milk,'center')
   }
   for(let [i,cost] of [1,5,10].entries()){
    let x=40+i*478;
    let screen=compose('08R',390,844,{cost}).canvas;
    g.drawImage(screen,122,1950,836,293,x,971,463,162);
    label('×'+cost,x+231,1170,24,milk,'center')
   }
   let type=pic();init(1536,1225);
   label('忍战 · 月下召集',38,52,38,gold);label('战斗试装',374,52,28);label('390 × 844    /    安全区内',1496,52,22,blue,'right');
   for(let [i,k]of ['08L','08C','08R'].entries()){
    let x=38+496*i;
    label(k+'　'+screens[k],x,121,25,teal);
    let screen=compose(k,390,844).canvas;g.drawImage(screen,0,130,1080,2113,x,164,467,914);
    label(['五张独立波次美术字','数字、连击与预警分层','觉醒插画与转动按钮'][i],x,1138,24);
    label(['第一波至第四波、首领战','按位组合 0 至 9','倍率文字独立居中'][i],x,1182,20,blue);
   }
   return {type,action:pic()}
 });
 for(let [key,b64] of Object.entries(results))fs.writeFileSync('Proof/'+key+'.png',Buffer.from(b64,'base64'));
 assert.deepEqual(errs,[]);console.log('Interactive states OK')
})
