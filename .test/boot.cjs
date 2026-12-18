const {chromium}=require('playwright-core');
(async()=>{let b=await chromium.launch({channel:'chrome'});try{let p=await b.newPage();
await p.goto('file:///D:/NinjaWars/index.html');await p.addScriptTag({path:'combatArt.js'});
console.log(await p.evaluate(async(src)=>{battleAtlas.src=src[2];
const data=[];await battleAtlas.decode();
for(let j=0;j<2;j++){
const im=new Image();im.src=src[j];await im.decode();
const can=document.createElement('canvas');can.width=im.width;can.height=im.height;const ctx=can.getContext('2d',{willReadFrequently:true});ctx.drawImage(im,0,0);
const pixels=ctx.getImageData(0,0,im.width,im.height).data;
for(let id of j?[6,23,12]:[0,1,2,3,4,5]){
const results=[id];
for(const set of [rearBoot,leadBoot]){
let [str,kx,ky,y,sx]=set[id];const points=str.split(' ').map(Number).filter((_,i)=>i%2===0);
const from=Math.min(...points),to=Math.max(...points);let left=1e5,right=0,bottom=0;
for(let a=from;a<to;a++)for(let z=y-15;z<Math.min(im.height,y+7);z++)if(pixels[(z*im.width+a)*4+3]>127){left=Math.min(left,a);right=Math.max(right,a);bottom=Math.max(z+1,bottom)}
results.push([bottom,Math.round((left-kx)*sx),Math.round((right-kx)*sx)])
}
const cv=document.createElement('canvas');cv.width=400;cv.height=308;const c=cv.getContext('2d');c.translate(200,300);c.scale(2.5,2.5);
createPuppet(id,battleAtlas)(c,'idle',0);
for(const dx of [0,200]){const img=c.getImageData(dx,278,200,30).data;let bottom=0;for(let i=3;i<img.length;i+=4)if(img[i]>100)bottom=Math.max(bottom,Math.floor(i/800)+1);results.push((bottom-22)/2.5)}
data.push(results)
}}
return data
},['design/ninja.png','design/raiders.png','assets/combat.png'].map(f=>'data:image/png;base64,'+require('fs').readFileSync(f).toString('base64'))));}finally{await b.close()}})()

