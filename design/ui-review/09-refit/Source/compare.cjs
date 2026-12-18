// Compare 08 exports and 09 exports at identical zoom. Review boards never feed game art.
const {fs,file,run}=require('./lib.cjs');
const layout=require('../Proof/layout.json'),rows=require('../sprites.json').sprites;
let cases=[],keys=new Set(),max=0;
for(let [screen,data] of Object.entries(layout)){
 for(let [plane,id,l,t,w,h,x,y,W,H,a,b,c,d] of data.log){
  if(!/^(?:tab\.four\.|mid\.|mini\.|finish\.|art\.(?:idle|active|sun|jade|sky|red|goldedge|summoncta|cta)$)/.test(id))continue;
  let r=rows.find(r=>r.id===id);
  let ratio=W*Math.hypot(a,b)*h/(H*Math.hypot(c,d)*w),err=Math.abs(ratio-1);
  if(r.unityBorder?.length||l!==0||t!==0||w!==r.px[0]||h!==r.px[1]||err>1e-5)throw Error(screen+' '+id+' '+ratio);
  cases.push([screen,plane,id,w,h,W.toFixed(3),H.toFixed(3),ratio.toFixed(6)].join(','));keys.add(id);max=Math.max(max,err)
 }
}
fs.writeFileSync('Proof/key-ratios.csv','\uFEFF画面,层,资源ID,原宽,原高,显示宽,显示高,横纵缩放比\r\n'+cases.join('\r\n'));
console.log('Checked',cases.length,'key draws',keys.size,'unique keys, max ratio error',max);
run(async p=>{
 const refs=[12,13].map(i=>file('../05-moonrise/'+fs.readdirSync('../05-moonrise').find(f=>f.startsWith(i+'-')&&f.endsWith('.png'))));
 let ids=['03L','05C','11L','11R','12L','12C','12R','13L','13C','13R','17C','14C','14R','15L','15C','15R'];
 let paths=Object.fromEntries(ids.flatMap(k=>[[k,file('Proof/390/'+k+'.png')],['old'+k,file('../08-moonrise/Proof/390/'+k+'.png')]]));
 await p.evaluate(async data=>{
  let im={};await Promise.all(Object.entries(data).map(async([name,url])=>{let img=new Image;img.src=url;await img.decode();im[name]=img}));
  let c=document.createElement('canvas'),g=c.getContext('2d');
  const title='#fff1d4',gold='#ffce71',dim='#adc0d9';
  function txt(s,x,y,z,color=title){g.textBaseline='middle';g.fillStyle=color;g.font='bold '+z+'px Microsoft YaHei';g.fillText(s,x,y)}
  function start(w,h,a,b){
    c.width=w;c.height=h;g.fillStyle='#11172a';g.fillRect(0,0,w,h);g.imageSmoothingQuality='high';
    txt(a,33,55,39,title);g.textAlign='right';txt(b,w-35,56,24,dim);g.textAlign='left';
    g.fillStyle='#424e68';g.fillRect(33,102,w-66,2)
  }
  function controls(){
    start(1644,1176,'按钮与页签  /  同尺寸对比','390 × 844　·　局部 2×');
    for(let side=0;side<2;side++){
      const left=side?831:33,from=k=>im[(side?'':'old')+k];
      txt(side?'09　修订后':'08　修订前',left,147,30,side?gold:dim);
      function detail(k,label,top,y,h){txt(label,left,top,25,dim);g.drawImage(from(k),0,y,780,h,left,top+26,780,h)}
      detail('11L','胜利结算',208,1450,165);
      detail('11R','败北结算',433,1450,165);
      detail('03L','四栏页签',661,1473,146);
      txt('武器与护具选择',left,872,25,dim);
      [657,966,1375].forEach((v,i)=>{let y=Math.round((367+v+48)*.7222);
        g.drawImage(from('05C'),369,y-56,348,112,left+22+388*(i%2),897+Math.floor(i/2)*128,348,112)
      });let v=Math.round((367+1362+48)*.7222);g.drawImage(from('17C'),369,v-56,348,112,left+410,1025,348,112)
    }
  }
  window.compare=(name)=>{
   if(name==='buttons'){controls()}
   if(name==='reference'){
    start(1888,1150,'召集  /  设计稿与实际切图','原稿按单栏截取　·　右侧为 390 × 844 拼装');
    ['转盘记录','转盘记录','转盘概率说明','转盘概率说明'].forEach((n,i)=>{
      let x=34+i*458;txt(n+'　·　'+(i%2?'09 拼装':'原设计稿'),x,150,26,i%2?gold:dim);
      if(i%2)g.drawImage(im[i===1?'12R':'13L'],0,94,780,1526,x,204,442,865);
      else g.drawImage(im[i===0?'a':'b'],i===0?1024:0,0,512,1024,x,195,442,884)
    });
    txt('为便于比较，手机拼装只展示安全区内的内容。',34,1110,22,dim)
   }
   if(name==='summon'||name==='account'){
    let list=name==='summon'?['12L','12C','12R','13L','13C','13R']:['14C','14R','15L','15C','15R'];
    let cols=name==='summon'?3:5,w=name==='summon'?506:390,h=Math.round(w*844/390),count=Math.ceil(list.length/cols);
    start((w+21)*cols+49,130+(h+83)*count,name==='summon'?'召集结果、记录与概率':'资料、设置与资源','09　/　390 × 844');
    list.forEach((k,i)=>{
      let x=34+i%cols*(w+21),y=136+Math.floor(i/cols)*(h+83);g.drawImage(im[k],x,y,w,h);
      txt(k+'　'+({'12L':'命中','12C':'未连线','12R':'转盘记录','13L':'概率说明','13C':'每日补给','13R':'任务奖励','14C':'个人资料','14R':'游戏设置','15L':'铜钱','15C':'红玉','15R':'抽卡券'})[k],x,y+h+37,25,gold)
    })
   }
   return c.toDataURL().split(',')[1]
  }
 },{...paths,a:refs[0],b:refs[1]});
 for(let name of ['buttons','reference','summon','account']){
    let png=await p.evaluate(k=>window.compare(k),name);
    fs.writeFileSync('Proof/'+name+'.png',Buffer.from(png,'base64'))
 }
})
