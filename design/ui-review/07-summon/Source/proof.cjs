const fs=require('fs'),path=require('path'),url=require('url');
process.chdir(path.join(__dirname,'..'));
const {chromium}=require(require.resolve('playwright-core',{paths:[path.resolve('../../../.test')]}));
const base='Unity/Assets/MoonriseSummon/',file=p=>url.pathToFileURL(path.resolve(p)).href;
fs.mkdirSync('Proof',{recursive:true});
(async()=>{
const browser=await chromium.launch({channel:'chrome',args:['--allow-file-access-from-files']});
try{
 const p=await browser.newPage({reducedMotion:'reduce'});await p.goto(file(base+'Cabinet/cabinet.clean.png'));
 await p.addScriptTag({path:'Source/assemble.js'});
 const rows=require('../sprites.json').sprites.map(r=>({...r,url:file(base+r.category+'/'+r.file)}));
 const r=await p.evaluate(async({rows,font})=>{
 const art=await makeArt(rows,font);
 let pics={},checks=[];
 const save=(name,c)=>pics[name]=c.toDataURL().split(',')[1];
 function make(w,h,color){let c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.imageSmoothingQuality='high';if(color){g.fillStyle=color;g.fillRect(0,0,w,h)}return g}
 const shots=[{}, {pool:1},{daily:1},{pull:.45},{pull:1},{clean:true},{socketOnly:true},{hideIcons:true}];
 const dark='#101328',white='#fff2cf',gold='#ffca47',night='#232d4c';
 const tag=(g,txt,x,y,size,fill=white)=>{g.font='bold '+size+'px "Microsoft YaHei"';g.textAlign='center';g.textBaseline='middle';g.fillStyle=fill;g.fillText(txt,x,y)};
 for(let args of [[360,640,0,0],[390,844,47,34],[540,1080,0,0],[720,1280,32,48],[1080,2160,72,48],[1080,2400,96,72],[1440,3360,120,96]]){
   let {canvas:c,hits,geometry,safe}=art.phone(...args);let [w,h]=args;
   checks.push({args,hits,geometry,safe});
   if(w<=540){
    const a=make(w,h);a.drawImage(c,0,0,w,h);save('summon-'+w,a.canvas);
    if(w===390){save('summon-HD',c);save('pull-HD',art.phone(...args,{pull:1}).canvas)}
   }
 }
 const pair=make(792,844,dark);
 pair.drawImage(art.phone(390,844,47,34).canvas,0,0,390,844);
 pair.drawImage(art.phone(390,844,47,34,{pull:1,pool:1}).canvas,402,0,390,844);
 save('phone-pair',pair.canvas);
 const idle=art.cabinetOnly(),empty=art.cabinetOnly({clean:true}),down=art.cabinetOnly({pull:1});
 save('assembled',idle);save('pulled',down);
 const trip=make(1800,686,dark);
 [empty,idle,down].forEach((c,i)=>{let x=i*600;trip.fillStyle=night;trip.fillRect(x+6,6,588,674);tag(trip,['补全柜体','切图拼装','拉杆到底'][i],x+300,49,32,i===1?gold:white);trip.drawImage(c,x+9,86,582,582)});
 save('compare',trip.canvas);
 const detail=make(1810,1234,dark);
 function box(x,y,w,h,txt){detail.fillStyle=night;detail.fillRect(x,y,w,h);tag(detail,txt,x+w/2,y+38,26)}
 for(let i=0;i<4;i++){
  let x=i*453+7;
  const both=art.cabinetOnly([{}, {pool:1},{daily:1},{hideIcons:true}][i]);
  box(x,7,437,398,['默认','按下左牌','按下右牌','隐藏图案'][i]);
  for(let side=0;side<2;side++)detail.drawImage(both,side?965:52,156,232,345,x+side*218,72,218,324);detail.fillStyle=dark;detail.fillRect(x+216,72,5,324)
 }
 for(let i=0;i<5;i++){
  let x=7+i*361;box(x,417,350,808,['移除整组','固定滑槽','待机','下拉 45%','下拉到底'][i]);
  let c=art.cabinetOnly([shots[5],shots[6],shots[0],shots[3],shots[4]][i]);
  detail.drawImage(c,926,467,303,625,x,487,350,722);
 }
 save('states',detail.canvas);
 const tools=rows.filter(r=>['Lever','Pendants'].includes(r.category)||r.id==='lantern');
 const sheet=make(1518,1230,dark);
 tools.forEach(({id},i)=>{
  let x=i%5*304+4,y=Math.floor(i/5)*410+5,[im]=art.sprites[id];
  sheet.fillStyle=night;sheet.fillRect(x,y,294,399);
  for(let by=0;by<16;by++)for(let bx=0;bx<14;bx++){
    sheet.fillStyle=(bx+by)%2?'#8597ac':'#9eafc2';sheet.fillRect(x+7+20*bx,y+6+20*by,20,20)
  }
  let k=Math.min(264/im.width,293/im.height);sheet.drawImage(im,x+147-im.width*k/2,y+165-im.height*k/2,im.width*k,im.height*k);
  tag(sheet,id,x+147,y+355,21);tag(sheet,im.width+' × '+im.height,x+147,y+382,15,gold)
 });save('parts',sheet.canvas);
 return {pics,checks}
 },{rows,font:file('Source/brush.woff2')});
 for(let [n,s] of Object.entries(r.pics))fs.writeFileSync('Proof/'+n+'.png',Buffer.from(s,'base64'));
 fs.writeFileSync('Proof/geometry.json',JSON.stringify(r.checks,null,2));console.log('OK',Object.keys(r.pics),r.checks.length)
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
