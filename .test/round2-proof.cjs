const {chromium}=require("playwright-core"),{pathToFileURL}=require("node:url"),path=require("node:path"),fs=require("node:fs");
(async()=>{const b=await chromium.launch({channel:'chrome'});try{
const p=await b.newPage({offline:true,deviceScaleFactor:1,reducedMotion:'reduce'});
for(const s of process.argv.slice(2)){
const uri=pathToFileURL(path.resolve(s)).href;
const doc=path.resolve(__dirname,'round2-frames.html');
fs.writeFileSync(doc,'<!doctype html><meta charset="utf-8"><style>body{margin:0;display:flex;background:#101328}img{width:100%;height:100vh;object-fit:contain}</style><img alt="" src="'+uri+'">');
await p.goto(pathToFileURL(doc).href);
console.log(s,await p.evaluate(()=>[document.images[0].naturalWidth,document.images[0].naturalHeight]));
for(const [w,h] of [[360,640],[390,844]]){
await p.setViewportSize({width:w*2,height:h});
await p.evaluate(async w=>{const img=document.images[0];await img.decode();img.style.filter=w===360?'grayscale(1)':''},w);
await p.screenshot({path:path.join(__dirname,'proof-'+path.parse(s).name+'-'+w+'.png')})
}
}
}finally{await b.close()}})()
