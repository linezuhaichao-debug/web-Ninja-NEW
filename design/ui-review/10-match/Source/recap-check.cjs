// Measure the final layout in the shipped offline viewer. Preview images only use rendered proofs.
const {fs,file,run}=require('./lib.cjs');
run(async p=>{
 await p.goto(file('index.html')+'#11L');
 await p.waitForFunction(()=>document.querySelectorAll('#layers input').length>5);
 const {images,checks}=await p.evaluate(async root=>{
  const checks=[],images={};
  const proto=CanvasRenderingContext2D.prototype,fill=proto.fillText;
  let words=[];
  proto.fillText=function(s,x,y){
    const a=this.getTransform(),m=this.measureText(String(s));
    if(a.a===1&&a.b===0)words.push({s:''+s,left:a.e+x-m.actualBoundingBoxLeft,right:a.e+x+m.actualBoundingBoxRight,
     top:a.f+y-m.actualBoundingBoxAscent,bottom:a.f+y+m.actualBoundingBoxDescent,color:this.fillStyle});
    return fill.apply(this,arguments)
  };
  for(const screen of ['09R','10R','11L','11R']){
    await openPage(screen);
    for(const w of [390,360]){
     words=[];
     const shot=compose(screen,w,w===390?844:640,{record:true});
     const all=k=>shot.log.filter(a=>a[1]===k).map(a=>({left:a[6],top:a[7],right:a[6]+a[8],bottom:a[7]+a[9]}));
     const sprite=k=>all(k)[0];
     const text=s=>words.find(a=>a.s===s);
     function verify(v,label){if(!v)throw Error(screen+' '+w+' '+label)}
     for(const [x,y] of [[30,10],[1060,10],[540,shot.canvas.height-3]])verify(shot.canvas.getContext('2d').getImageData(x,y,1,1).data[3]===255,'incomplete background');
     if(screen==='09R'){
       verify(sprite('recap.shield').left>text('22%').right+8,'shield spacing')
     }else if(screen==='10R'){
       const book=sprite('recap.foxBook'),ink=sprite('recap.emptyInk'),hint=text('击败本波敌人后可选一卷');
       verify(book.bottom<ink.top&&ink.bottom<hint.top&&hint.bottom<sprite('art.spin').top,'empty state spacing');
       verify(all('recap.dash').length===2&&!!text('尚未习得秘卷'),'missing callout')
     }else{
       const win=screen==='11L',key=win?'recap.victoryMark':'recap.defeatMark';
       verify(sprite('recap.stage').bottom<sprite(win?'recap.cheerPose':'recap.restPose').top,'stage');
       verify(sprite(key).bottom<sprite('art.result').top+20,'cut off title');
       verify(all('recap.stat').length===2&&all('recap.divider').length>=1,'stat labels');
       const nums=[win?'36':'18',win?'12800':'9200',win?'8':'6',win?'2':'1','4'];
       for(const s of nums)verify(text(s)?.color==='#a41d20',s+' is not a separate value');
       if(win){
         const cells=all('recap.reward');verify(cells.length===4,'reward count');
         [['抽卡券','×6'],['卷轴','×3'],['铜钱','×600'],['红玉','×100']].forEach(([s,n],i)=>{
           const a=text(s),b=text(n),r=cells[i];
           verify(a.bottom<b.top&&b.bottom<r.bottom&&b.left>r.left&&b.right<r.right&&b.color==='#100e15','reward '+s)
         })
       }else{
         const track=sprite('recap.track'),amount=text('12%');
         verify(sprite('guide.oni').right<track.left&&track.right<amount.left&&text('赤鬼剩余生命').bottom<track.top,'enemy row');
         const hp=sprite('recap.life'),x=hp.left,y=(hp.top+hp.bottom)/2;
         const pixels=shot.canvas.getContext('2d').getImageData(x,y,520,1).data;
         let red=0;for(let i=0;i<pixels.length;i+=4)if(pixels[i]>180&&pixels[i+1]<145)red++;
         verify(Math.abs(red/520-.12)<.008,'hp fraction '+red)
       }
       verify(!compose(screen,w,w===390?844:640,{noText:true}).used.includes(key),'hidden lettering')
     }
     for(const [down] of shot.hits)compose(screen,w,w===390?844:640,{down,gray:true});
     checks.push({screen,w,buttons:shot.hits.map(r=>r[0]),sprites:shot.used.length})
    }
  }
  proto.fillText=fill;
  async function panel(name,ids,zoom){
    const c=document.createElement('canvas'),cw=zoom?480:372,pad=15;
    c.width=ids.length*2*(cw+pad)+pad;c.height=57+(zoom?408:Math.round(cw*2))+pad;
    const g=c.getContext('2d');g.fillStyle='#101928';g.fillRect(0,0,c.width,c.height);
    g.imageSmoothingQuality='high';g.font='bold 22px Microsoft YaHei';
    let x=pad;
    for(const [code,label] of ids)for(const [i,src] of ['Original','390'].entries()){
      const im=new Image();im.src=root+'/'+src+'/'+code+'.png';await im.decode();
      g.fillStyle=i?'#82e6d1':'#ffe1a1';g.fillText(i?'实际切图拼装  10j':code+'   '+label+'   原稿',x,37);
      if(zoom){
        const top=code==='09R'?[379,812][i]:[335,567][i],h=im.width*408/cw;
        g.drawImage(im,0,top,im.width,h,x,57,cw,408)
      }else{
        const h=[im.height,1526][i],height=Math.round(h*cw/im.width);
        g.drawImage(im,0,i?94:0,im.width,h,x,57+Math.round((cw*2-height)/2),cw,height)
      }
      x+=cw+pad
    }
    images[name]=c.toDataURL().split(',')[1]
  }
  await panel('results',[['11L','战斗胜利'],['11R','战斗败北']]);
  await panel('empty-book',[['09R','本局秘卷'],['10R','尚未习得']]);
  return {images,checks}
 },file('Proof'));
 for(const [name,data] of Object.entries(images))fs.writeFileSync('Proof/'+name+'.png',Buffer.from(data,'base64'));
 fs.writeFileSync('Proof/recap-check.json',JSON.stringify(checks,null,1));
 console.log('Result and tome checks',checks.length)
});
