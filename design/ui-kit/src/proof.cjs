'use strict';
const {chromium}=require(require.resolve('playwright-core',{paths:[require('path').resolve(__dirname,'../../../.test')]}));
const fs=require('fs'),path=require('path');
process.chdir(path.resolve(__dirname,'..'));
const items=require('../Manifest/sprites.json').sprites;
fs.mkdirSync('Proof',{recursive:true});
const font=fs.readFileSync('../../assets/brush.woff2').toString('base64');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--allow-file-access-from-files']});
 try{
 const p=await browser.newPage();
 const src={};
 const fileURL=x=>require('node:url').pathToFileURL(path.resolve(x)).href;
 await p.goto(fileURL('Unity/Assets/MoonriseUI/Common/btn.cta.gold.png'));
 const mobile=process.argv.includes('mobile');
 if(mobile){
 for(let name of ['../../art.js','../../combatRig.js','src/screens.js'])await p.addScriptTag({path:name});
 await p.emulateMedia({reducedMotion:'reduce'});
 }
 for(const row of items)if(mobile||row.category!=='Scenes')src[row.id]={...row,url:fileURL('Unity/Assets/MoonriseUI/'+row.category+'/'+row.file)};
 const result=await p.evaluate(async({src,font,mobile,combat})=>{
 const jf=await new FontFace('Brush','url(data:font/woff2;base64,'+font+')').load();document.fonts.add(jf);
 const checks=[];
 await Promise.all(Object.values(src).map(async r=>{let im=new Image;im.src=r.url;await im.decode();r.im=im}));
 const c=document.createElement('canvas'),ctx=c.getContext('2d');
 function init(w,h){c.width=w;c.height=h;ctx.fillStyle='#101328';ctx.fillRect(0,0,w,h);ctx.imageSmoothingQuality='high'}
 const put=(id,x,y,w,h)=>{
   const {im,slicePx}=src[id];let [l,t,r,b]=slicePx||[0,0,0,0];
   let a=[0,l,im.width-r,im.width],e=[0,t,im.height-b,im.height],g=[x,x+l,x+w-r,x+w],f=[y,y+t,y+h-b,y+h];
   for(let i=0;i<3;i++)for(let j=0;j<3;j++)if(g[i+1]>g[i]&&f[j+1]>f[j])ctx.drawImage(im,a[i],e[j],a[i+1]-a[i],e[j+1]-e[j],g[i],f[j],g[i+1]-g[i],f[j+1]-f[j])
 };
 const label=(s,x,y,size,color='#101328',max=950,brush=true)=>{
  ctx.font=(brush?'':'bold ')+size+'px '+(brush?'Brush,':'')+'"Microsoft YaHei",sans-serif';ctx.fillStyle=color;ctx.textBaseline='middle';ctx.textAlign='center';
  let w=ctx.measureText(s).width;if(w>max)throw Error(s+' '+w+' > '+max);ctx.fillText(s,x,y);checks.push([s,w,max])};
 const btn=(id,x,y,w,h,s,z=54,fg='#101328')=>{put(id,x,y,w,h);label(s,x+w/2,y+h/2-4,z,fg,w-48)};
 const box=(y,h,t)=>{put('panel.dialog.paper',48,y,984,h);put('plate.title.night',108,y-54,864,168);put('deco.moon',468,y-152,144,144);
  for(let x of [51,907])put('deco.tassel',x,y+37,122,122);label(t,540,y+28,76,'#fff2cf',672)};
 const line=(x,y,w,h,col)=>{ctx.fillStyle=col;ctx.fillRect(x,y,w,h)};
 const panel=(x)=>{ctx.save();ctx.translate(x,0);line(0,0,1080,1780,'#252c4e')};
 if(mobile)return await phoneProof({c,ctx,src,init,put,label,btn,box,line,checks,combat});
 init(3300,1780);const white='#fff2cf';
 panel(0);box(225,1150,'忍者升级');
 for(let [i,s,v,n] of [[0,'等级','8','9'],[1,'攻击','82','88'],[2,'生命','316','340']]){
 let y=430+i*133;line(128,y-54,824,108,'#f2dbb9');label(s,239,y,53);label(v,473,y,50,'#101328',178,false);label('→',646,y,58,'#981d38');label(n,814,y,49,'#08644f',180,false)}
 label('升级消耗',540,865,52,'#981d38');label('修行卷轴  12 / 3',315,982,44,'#101328',402,false);label('铜钱  12800 / 800',760,982,44,'#101328',422,false);
 btn('btn.cta.gold',168,1116,744,180,'确认升级',66);
 for(let i=0;i<4;i++){btn('btn.tab.'+(i===1?'active':'idle'),42+i*252,1450,240,156,['详情','升级','进阶','装配'][i],60,i===1?'#101328':white)}
 put('btn.tab.point',366,1571,96,96);ctx.restore();
 panel(1110);box(468,860,'转移忍具');label('翠竹扇  +3',540,740,72);label('雪樱   →   赤影',540,885,57,'#981d38');label('原武器将放回背包',540,992,42,'#252c4e',800,false);
 btn('btn.action.cancel',156,1100,312,144,'取消',48);btn('btn.action.primary',492,1100,432,144,'确认转移');ctx.restore();
 panel(2220);box(176,1450,'任务奖励');
 ['初试身手','集结同伴','初入山门','夜行百里','决战天守'].forEach((s,i)=>{
 let y=373+i*232;label(s,295,y+44,54);label(['10 / 10','5 / 5','1 / 3','4 / 10','1 / 6'][i],254,y+128,42,'#485c86',300,false);
 label('×'+[5,6,8,10,20][i],563,y+82,52,'#981d38');
 btn('btn.action.'+(i?'locked':'primary'),706,y+22,216,132,i===0?'领取':i===1?'已领取':'未完成',48,i?white:'#101328');
 if(i<4)line(146,y+195,788,3,'#dcb588')});ctx.restore();
 let preview=c.toDataURL().split(',')[1],sheets={};
 for(let cat of ['Common','Icons','Special']){
 let rows=Object.values(src).filter(r=>r.category===cat);if(!rows.length)continue;
 let cols=cat==='Icons'?7:4;init(cols*366,Math.ceil(rows.length/cols)*235);
 rows.forEach(({im,id},i)=>{let x=i%cols*366,y=Math.floor(i/cols)*235;
 line(x+2,y+2,362,229,'#252c4e');
 const fit=Math.min(320/im.width,160/im.height);
 ctx.drawImage(im,x+183-im.width*fit/2,y+94-im.height*fit/2,im.width*fit,im.height*fit);
 label(id,x+183,y+204,19,white,355,false)});
 sheets[cat]=c.toDataURL().split(',')[1]
 }
 return {preview,checks,sheets};
 },{src,font,mobile,combat:mobile?fs.readFileSync('../../assets/combat.png').toString('base64'):null});
 if(mobile){
 for(let [name,b64] of Object.entries(result.shots))fs.writeFileSync('Proof/'+name+'.png',Buffer.from(b64,'base64'));
 fs.writeFileSync('Proof/layout.json',JSON.stringify(result.log,null,2));
 console.log(result.log.length,'layouts, labels',result.widths);return;
 }
 fs.writeFileSync('Proof/reuse.png',Buffer.from(result.preview,'base64'));
 for(let [cat,bytes] of Object.entries(result.sheets))fs.writeFileSync('Proof/'+cat+'.png',Buffer.from(bytes,'base64'));
 console.log('Label widths verified',result.checks.length)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
