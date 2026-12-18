const {fs,run,file}=require('./lib.cjs'),assert=require('node:assert/strict');
const shots=require('../Proof/layout.json');
const result=[];
for(const width of [360,390]){
 for(const id of ['07L','07C','08L','08C','08R']){
  const a=shots[width+'-'+id],count=key=>a.log.filter(r=>r[1]===key).length;
  const only=key=>{assert.equal(count(key),1,key);return a.log.find(r=>r[1]===key)};
  if(id==='07L'){
   assert(!a.letters.some(r=>r[0].includes('月隐之境')));
   assert.equal(count('art.moon')+count('art.tassel'),0);
   assert.equal(count('road.paper'),6);assert.equal(count('trim.lock'),4);only('road.clear');only('road.tick');only('road.next');
   for(const [i,name] of ['月下山道','枫林古寺','迷雾渡口','赤焰山门','幽影回廊','天守之巅'].entries()){
    const row=only('road.scene'+(i+1)),paper=a.log.filter(r=>r[1]==='road.paper')[i];
    const [,px,,x,y]=a.letters.find(t=>t[0]===name);
    assert(paper[6]+paper[8]<=540&&paper[6]>=row[6]);
    assert(x-2*px>paper[6]+12&&x+2*px<paper[6]+paper[8]-12);
    assert(y-px/2>=row[7]&&y+px/2<=row[7]+row[9]);
    assert(a.hits.some(r=>r[0]==='stage'+i))
   }
  }else if(id==='07C'){
   assert(!a.used.includes('scene.boss')&&!a.used.includes('bg.stage.01'));
   const head=only('road.brush'),portrait=only('road.ogre'),seal=only('road.seal'),power=only('road.power');
   assert(head[7]+head[9]<portrait[7]&&seal[6]+seal[8]<portrait[6]+portrait[8]*.26);
   assert.equal(count('road.clouds'),2);assert.equal(count('art.slot'),4);
   const rows=a.log.filter(r=>r[1]==='road.clouds');
   assert(portrait[7]+portrait[9]<rows[0][7]&&rows[0][7]+rows[0][9]<power[7]);
   for(const [j,label] of ['出战小队','通关奖励'].entries()){
    const t=a.letters.find(r=>r[0]===label);assert.equal(t[3],540);assert.equal(t[4],rows[j][7]+rows[j][9]/2)
   }
   assert(a.letters.find(r=>r[0]==='赤')[4]<a.letters.find(r=>r[0]==='鬼')[4])
  }else{
   assert.equal(count('art.slot'),3);only('road.charge');only('road.energy');only('road.swords');
   if(id==='08C'){
    for(const k of ['road.brace','road.rush','road.recoil','road.cursor','road.spent','battle.warning'])only(k);
    const effect=only('v10.combofire'),actor=only('road.recoil');
    assert(effect[6]+effect[8]/2<actor[6]);
    assert(only('road.brace')[7]<actor[7])
   }
  }
  result.push({width,id,layers:a.used.length,hits:a.hits.length})
 }
}
run(async p=>{
 await p.goto(file('index.html')+'#07C');await p.waitForFunction(()=>typeof current!=='undefined'&&current?.used.includes('road.ogre'));
 const panels=await p.evaluate(async root=>{
  const board=document.createElement('canvas');board.width=1248;board.height=883;
  const g=board.getContext('2d');g.fillStyle='#101929';g.fillRect(0,0,1248,883);g.imageSmoothingQuality='high';
  g.font='bold 22px "Microsoft YaHei"';
  for(const [i,k] of ['07L','07C','08C'].entries()){
   const x=18+410*i;g.fillStyle='#ffe4ac';g.fillText(k+'   '+screens[k],x,39);
   const im=new Image;im.src=root+'/390/'+k+'.png';await im.decode();
   g.drawImage(im,0,94,780,1526,x,56,390,763);
  }
  g.fillStyle='#84decb';g.fillText('月下召集    /    10h      ·      实际切图拼装      ·      390 × 844 安全区',18,863);
  const gray=document.createElement('canvas');gray.width=1440;gray.height=1280;
  for(const [i,key] of ['07L','08C'].entries()){
   await openPage(key);const shot=compose(key,360,640,{gray:true}).canvas;
   gray.getContext('2d').drawImage(shot,720*i,0,720,1280)
  }
  return {journey:board.toDataURL(),'journey-gray':gray.toDataURL()}
 },file('Proof'));
 for(const [k,v] of Object.entries(panels))fs.writeFileSync('Proof/'+k+'.png',Buffer.from(v.split(',')[1],'base64'));
 fs.writeFileSync('Proof/journey-check.json',JSON.stringify(result,null,2));
 console.log('Journey checks',result.length)
})
