// Use only the approved original and actual browser captures at the same width.
const {run,fs,file}=require('./lib.cjs');
run(async p=>{
 const boards=await p.evaluate(async base=>{
   const output={};
   async function board(name,id,regions){
     const c=document.createElement('canvas'),g=c.getContext('2d');
     c.width=1488;c.height=regions.reduce((a,r)=>a+r[0]+12,52);
     g.fillStyle='#101928';g.fillRect(0,0,c.width,c.height);
     g.imageSmoothingQuality='high';g.font='700 23px "Microsoft YaHei"';
     for(const [index,folder] of ['Original','Before10g','390'].entries()){
       const im=new Image;im.src=base+'/'+folder+'/'+id+'.png';await im.decode();
       const x=16+index*490;
       g.fillStyle=['#ffe6b7','#c0cce4','#83e8cf'][index];
       g.fillText(['原设计稿','调整前　10g','实际切图拼装　10h'][index],x,35);
       let y=52;
       for(const [height,a,b,d] of regions){
         g.drawImage(im,0,[a,b,d][index],im.width,im.width*height/476,x,y,476,height);
         y+=height+12
       }
     }
     output[name]=c.toDataURL().split(',')[1]
   }
   await board('numbers','06C',[[290,440,742,742]]);
   await board('formation','07R',[[172,258,395,395],[164,730,1203,1203]]);
   return output
 },file('Proof'));
 for(const [id,uri] of Object.entries(boards))fs.writeFileSync('Proof/'+id+'.png',Buffer.from(uri,'base64'));
});
