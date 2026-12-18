const {fs,sha,png,file,run}=require('./lib.cjs');
const screens=require('../screens.json'),rows=require('../sprites.json').sprites;
for(let r of rows){if(sha(png(r))!==r.sha256)throw Error(r.id)}
let full=!process.argv[2],ids=Object.keys(screens).filter(s=>full||RegExp(process.argv[2]).test(s));
run(async page=>{
 await page.addScriptTag({path:'Source/summon.js'});
 await page.addScriptTag({content:fs.readFileSync('Source/layout.js','utf8')});
 await page.evaluate(async data=>{window.art=await makeArt(data.rows);window.compose=studio(art)},{
  rows:rows.map(r=>({...r,url:file(png(r))}))
 });
 let audit={},refs={},warnings=[];
 for(let w of [360,390]){
  let dir='Proof/'+w;fs.mkdirSync(dir,{recursive:true});
  for(let id of ids){
   const {data,...info}=await page.evaluate(([w,id])=>{
    let h=w===390?844:640;
    let {canvas:c,...rest}=compose(id,w,h,{record:true});
    let d=document.createElement('canvas');d.width=w*2;d.height=h*2;
    let g=d.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(c,0,0,w*2,h*2);
    return {...rest,data:d.toDataURL().split(',')[1]}
   },[w,id]);
   let prev=[];let [Y,Z]=info.safe;
   for(let [k,x,y,a,b] of info.hits){
    if(a<144||b<144||x<0||y<Y||x+a>1080||y+b>Z)throw Error([id,w,k,x,y,a,b]);
    for(let [n,l,t,c,d] of prev)if(x<l+c&&x+a>l&&y<t+d&&y+b>t)throw Error([id,k,n]);prev.push([k,x,y,a,b])
   }
   for(let [s,n,font,x,y] of info.letters)if(n<36||y<Y||y>Z)warnings.push([w,id,s,n,y]);
   for(let k of info.used)(refs[k]??=new Set()).add(id);
   fs.writeFileSync(dir+'/'+id+'.png',Buffer.from(data,'base64'));
   audit[w+'-'+id]=info;
   if(id.endsWith('R'))console.log(w,id)
  }
 }
 if(full){
  let variants={};
  for(let w of [360,390])for(let [id,values] of [
   ['08L',[1,2,3,4,5].map(wave=>({wave}))],['08C',['0','8','12','108','999','0123','4567','89'].map(combo=>({combo}))],
   ['08R',[1,5,10].map(cost=>({cost}))]]){
    for(const state of values){
      const info=await page.evaluate(([id,w,st])=>{
        const {log,letters,used}=compose(id,w,w===390?844:640,{...st,record:true});
        return {log,letters,used}
      },[id,w,state]);
      variants[w+'-'+id+'-'+Object.values(state)[0]]=info;
    }
  }
  fs.writeFileSync('Proof/battle-variants.json',JSON.stringify(variants));
  fs.writeFileSync('Proof/layout.json',JSON.stringify(audit));
  for(let r of rows)r.refs=Array.from(refs[r.id]||[]);
  fs.writeFileSync('sprites.json',JSON.stringify({sprites:rows},null,1));
  console.log('unused',rows.filter(r=>!r.refs.length).map(r=>r.id))
 }
 console.log('ok',Object.keys(audit).length,'screens, issues',warnings)
})
