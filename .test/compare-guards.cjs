const fs=require('node:fs'),{chromium}=require('playwright-core');
(async()=>{
 const root='.test/'+fs.readFileSync('.test/stance-backup.txt','utf8').trim();
 const b=await chromium.launch({channel:'chrome'});try{
 const p=await b.newPage({viewport:{width:1080,height:660},offline:true});
 await p.goto('file:///D:/NinjaWars/index.html');
 await p.addScriptTag({content:'window.initialRig=(()=>{'+fs.readFileSync(root+'/combatRig.js','utf8')+';return createPuppet;})();'});
 await p.evaluate(async png=>{
 const old=new Image();old.src=png;await Promise.all([old.decode(),battleAtlas.decode(),document.fonts.ready]);
 const cv=document.createElement('canvas');cv.width=1080;cv.height=660;
 cv.style='position:fixed;left:0;top:0;z-index:1000;width:1080px;height:660px';
 document.body.append(cv);const c=cv.getContext('2d');
 const {ink,night,gold,mist,paper,slate}=pigment;
 c.fillStyle=mist;c.fillRect(0,0,1080,660);c.fillStyle=ink;c.fillRect(0,0,1080,62);
 c.textAlign='center';c.textBaseline='middle';c.font='bold 28px Microsoft YaHei, sans-serif';
 const cols=[278,607,918];
 for(let i=0;i<3;i++){c.fillStyle=paper;c.fillText(['赤影','岩藏','面具兵'][i],cols[i],31);}
 c.fillStyle=slate;c.fillRect(0,358,1080,2);
 for(let row=0;row<2;row++){
 const y=329+299*row;c.fillStyle=ink;c.fillRect(0,y-170,111,53);
 c.fillStyle=row?gold:paper;c.fillText(row?'调整后':'调整前',55,y-144);
 for(let j=0;j<3;j++){
 const id=[0,2,12][j],x=cols[j];
 c.fillStyle=slate;c.fillRect(x-96,y,192,3);
 c.save();c.translate(x,y);c.scale(id===12?-2:2,2);
 const paint=row?createPuppet(id,battleAtlas):initialRig(id,old);
 paint(c,'idle',0);c.restore();
 }
 }
 },'data:image/png;base64,'+fs.readFileSync(root+'/combat.png').toString('base64'));
 await p.screenshot({path:'.test/guard-comparison.png'});
 }finally{await b.close()}
})();
