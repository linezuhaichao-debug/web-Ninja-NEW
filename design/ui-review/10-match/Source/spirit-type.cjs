// The ten numerals share a baseline, a 3x canvas and the same upright numerals as the UI.
// Each shape is separate so a rank or power change never requires a new sheet.
const {fs,path,run,png,sha,file}=require('./lib.cjs');
const digits=Array.from('0123456789');
async function make({page,add}){
 const list=await page.evaluate(async({digits,font,numeric})=>{
   document.fonts.add(await new FontFace('MoonDigits','url('+numeric+')',{weight:'700'}).load());
   const face=new FontFace('MoonRank','url('+font+')');
   await face.load();document.fonts.add(face);
   const out=[];
   function sprite(id,desc,w,h,scale,paint){
    const c=document.createElement('canvas');c.width=w*scale;c.height=h*scale;
    const g=c.getContext('2d');g.scale(scale,scale);paint(g);
    out.push({id:'spirit.'+id,desc,px:[c.width,c.height],w,h,data:c.toDataURL().split(',')[1]})
   }
   digits.forEach((p,n)=>sprite('digit'+n,'通灵兽数值 '+n,88,108,3,g=>{
     g.font='700 123px MoonDigits';g.fillStyle='#981d38';g.textAlign='center';
     const ref=g.measureText('0123456789');
     g.fillText(p,44,54+(ref.actualBoundingBoxAscent-ref.actualBoundingBoxDescent)/2)
   }));
   for(const [key,t] of [['rank','阶级'],['power','威力'],['skillPower','技能威力']]){
     const w=100*t.length;
     sprite(key,t,w,108,2,g=>{
       g.font='100px MoonRank';g.fillStyle=g.strokeStyle='#211416';g.lineJoin='round';g.lineWidth=key==='skillPower'?1.8:2.25;
       const m=g.measureText(t),x=(w-m.actualBoundingBoxRight+m.actualBoundingBoxLeft)/2;
       const y=54+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2;
       g.strokeText(t,x,y);g.fillText(t,x,y)
     })
   }
   return out
 },{digits,numeric:file('Fonts/MoonriseNumerals-Bold.ttf'),font:file('Source/brush.woff2')});
 for(const {id,desc,px,w,h,data} of list){
   const r={pack:'MoonriseArt',category:'Lettering',id,file:id+'.png',px,desc,mode:'RGBA',pivot:[.5,.5],method:'simple',unityBorder:[],sizes:[{w,h}],source:'spirit-type.cjs'};
   fs.mkdirSync(path.dirname(png(r)),{recursive:true});
   fs.writeFileSync(png(r),Buffer.from(data,'base64'));add(r)
 }
}
module.exports=make;
if(require.main===module)run(async page=>{
 const sprites=require('../sprites.json').sprites.filter(r=>!r.id.startsWith('spirit.'));
 await make({page,add(r){r.sha256=sha(png(r));sprites.push(r)}});
 fs.writeFileSync('sprites.json',JSON.stringify({sprites},null,1))
});
