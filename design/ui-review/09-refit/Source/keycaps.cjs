// Keep the painted side rails, the selected tab point and the specular edge at one scale.
// Only the quiet center runs shorten, once on export. All keys are Simple at runtime.
module.exports=async({entries,add,page,png,file})=>{
 const fs=require('fs');
 let row=k=>entries.find(r=>r.id===k);
 const display=(e,w)=>{if(!e)return;e.sizes=w.map(n=>({w:n,h:Math.round(n*e.px[1]/e.px[0])}));e.method='simple';e.unityBorder=[]};
 for(let k of ['active','idle'])display(row('art.'+k),[404]);
 for(let k of ['sun','red','sky','jade'])display(row('art.'+k),k==='jade'?[396,432]:[432]);
 display(row('art.goldedge'),[587,676]);display(row('art.summoncta'),[533,585]);
 for(let k of ['red','jade','sun'])display(row('mini.'+k),k==='sun'?[190,216]:[216]);
 async function output(source,id,w,h,left,pointer=0){
   const a=row(source);if(!a)return;
   const data=await page.evaluate(async({url,w,h,left,pointer})=>{
     const im=new Image;im.src=url;await im.decode();
     const c=document.createElement('canvas');c.width=w*2;c.height=h*2;
     const g=c.getContext('2d');g.imageSmoothingQuality='high';
     let l=Math.round(left*im.height),m=im.width/2,p=Math.round(pointer*im.height/2),a=Math.round(left*c.height),b=c.width/2,q=Math.round(pointer*c.height/2);
     let x=[0,l,m-p,m+p,im.width-l,im.width],z=[0,a,b-q,b+q,c.width-a,c.width];
     for(let i=0;i<5;i++){
       if(x[i+1]===x[i])continue;
       g.drawImage(im,x[i],0,x[i+1]-x[i],im.height,z[i],0,z[i+1]-z[i],c.height)
     }
     return c.toDataURL().split(',')[1]
   },{url:file(png(a)),w,h,left,pointer});
   let v={...a,id,file:id+'.png',px:[2*w,2*h],desc:id,source,sideRatio:left,pointerRatio:pointer,method:'simple',unityBorder:[],sizes:[{w,h}]};
   delete v.crop;fs.writeFileSync(png(v),Buffer.from(data,'base64'));add(v)
 }
 await output('art.idle','tab.four.idle',244,146,.43);
 await output('art.active','tab.four.active',244,166,.36,.31);
 for(let k of ['jade','sky','sun'])await output('art.'+k,'mid.'+k,312,136,.365);
 await output('art.sky','mini.sky',216,116,.365);display(row('mini.sky'),[190,216]);
 // Reusable transparent marks for the record and probability cards.
 for(const key of ['hit','chevron','cross','journal','gift','bar','burst','starline']){
   let {px,data}=await page.evaluate(name=>{
     const c=document.createElement('canvas'),g=c.getContext('2d');
     let [w,h]={hit:[328,102],chevron:[60,58],cross:[72,72],journal:[82,82],gift:[94,94],bar:[450,78],burst:[348,304],starline:[205,17]}[name];
     c.width=w*2;c.height=h*2;g.scale(2,2);g.lineJoin='round';g.lineCap='round';
     const draw=(p,color,b,l)=>{if(color){g.fillStyle=color;g.fill(p)}if(b){g.strokeStyle=b;g.lineWidth=l;g.stroke(p)}};
     const path=(p,...args)=>draw(new Path2D(p),...args);
     const box=(x,y,a,b,r,...args)=>{let p=new Path2D();p.roundRect(x,y,a,b,r);draw(p,...args)};
     let brown='#36201a',wine='#8d1920';
     if(name==='hit'){
       g.shadowColor='#ffad00';g.shadowBlur=19;
       box(13,14,302,74,36,'#ffdb1910','#fff220',11);
       g.shadowBlur=0;box(13,14,302,74,36,null,'#fff8b4',4)
     }else if(name==='chevron'){
       path('M2 5H15L31 29 15 53H2L17 29ZM24 5H37L53 29 37 53H24L39 29Z','#ab7243')
     }else if(name==='cross'){
       path('M12 12L60 60M60 12L12 60',null,brown,14)
     }else if(name==='journal'){
       g.transform(1,0,-.1,1,4,0);box(9,6,63,70,9,null,brown,8);path('M26 23H57M26 37H55M13 61H69',null,brown,7)
     }else if(name==='gift'){
       box(7,28,80,20,4,wine);box(14,53,66,35,3,wine);
       path('M47 32 C-8 -2 54 0 47 32 C108 1 41 -4 47 32',null,wine,7);
       box(43,29,8,61,0,'#ffd379')
     }else if(name==='bar'){
       path('M7 39L40 3H410L443 39 410 75H40Z','#98291f','#ffd38f',4);
       path('M39 39L52 26 65 39 52 52ZM385 39L398 26 411 39 398 52Z','#ffdfa1')
     }else if(name==='burst'){
       g.translate(174,152);for(let i=0;i<20;i++){g.rotate(Math.PI/10);path('M-10 137L0 56 10 137Z','#ffc119','#fff5a2',2)}
     }else box(1,1,203,15,6,'#e63218','#a81710',1);
     return {px:[c.width,c.height],data:c.toDataURL().split(',')[1]}
   },key);
   let id='mark.'+key,r={pack:'MoonriseArt',category:'Marks',id,file:id+'.png',px,mode:'RGBA',desc:key,source:'keycaps.cjs',method:'simple',unityBorder:[],pivot:[.5,.5],sizes:[{w:px[0]/2,h:px[1]/2}]};
   fs.mkdirSync(require('path').dirname(png(r)),{recursive:true});
   fs.writeFileSync(png(r),Buffer.from(data,'base64'));add(r)
 }
 if(row('art.goldedge'))await output('art.goldedge','finish.again',422,161,.67);
}
