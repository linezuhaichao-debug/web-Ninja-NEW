const {chromium}=require('playwright-core'),fs=require('fs');
(async()=>{
const b=await chromium.launch({channel:'chrome'});try{
const p=await b.newPage();for(let id=7;id<=11;id++) {
 console.log(id,await p.evaluate(async data=>{
 const img=Object.assign(new Image(),{src:data});await img.decode();
 const cv=document.createElement('canvas');cv.width=1536;cv.height=1024;const ctx=cv.getContext('2d');ctx.drawImage(img,0,0);
 const px=ctx.getImageData(0,0,1536,1024).data;
 let out=[];
 for(let i=0;i<3;i++){
 let x0=0,y0=[0,338,676][i],y1=[338,676,1024][i];
 const xcnt=Array(1536).fill(0);
 for(let y=y0;y<y1;y++)for(let x=0;x<1536;x++)if(px[4*(1536*y+x)+3]>134)xcnt[x]++;
 let groups=[],begin=-1;
 for(let x=0;x<=1536;x++){
 if(xcnt[x]>1&&begin===-1)begin=x;
 if(!(xcnt[x]>1)&&begin>=0){if(x-begin>2)groups.push([begin,x-1]);begin=-1}
 }
 let bb=[];for(const [l,r] of groups){let a=y1,w=0;for(let x=l;x<=r;x++)for(let y=y0;y<y1;y++)if(px[4*(1536*y+x)+3]>165){w=Math.max(y,w);a=Math.min(y,a)}bb.push([l,a,r,w])}
 out.push(bb)
 }return out;
 },'data:image/png;base64,'+fs.readFileSync('design/spirit-'+id+'.png').toString('base64')));
}
}finally{await b.close()}})()
