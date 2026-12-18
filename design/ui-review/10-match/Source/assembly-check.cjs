const {fs,run,file}=require('./lib.cjs'),assert=require('node:assert/strict');
const data=require('../Proof/layout.json'),assets=require('../sprites.json').sprites;
const spec='../../ui-spec/tokens.json';
const utility=fs.existsSync(spec)?JSON.parse(fs.readFileSync(spec,'utf8')).families.find(f=>f.id==='utility').assembly:require('../utility.json');
const {S,M, screens}=utility;
const keys=Object.values(screens).flat(),live=keys.filter(k=>!screens.overlay.includes(k));
const controls=new Set([...Object.values(S).flat(),...Object.values(M).flat()]);
const isUtility=k=>['expand','back'].includes(k);
for(const [name,shot] of Object.entries(data)){
 const k=name.split('-')[1];
 assert.equal(shot.hits.some(([id])=>isUtility(id)),live.includes(k),name+' utility hits');
 assert.equal(shot.used.some(id=>controls.has(id)&&id!=='glyph.expand'),keys.includes(k),name+' utility refs');
 for(const id of ['glyph.back','trim.glass','trim.pluszoom'])assert(!shot.used.includes(id),name+' obsolete '+id)
}
for(const id of controls)assert.equal(assets.filter(r=>r.id===id).length,1,id);
run(async p=>{
 await p.goto(file('index.html')+'#04L');
 await p.waitForFunction(()=>typeof current!=='undefined'&&current?.hits.length>0);
 const results=await p.evaluate(async ({keys,utility,ids})=>{
  const {S,M,screens}=utility,checks=[],gaps=[],materials=[],captions=[];
  const check=(value,message)=>{if(!value)throw Error(message)};
  const proto=CanvasRenderingContext2D.prototype,fill=proto.fillText;
  let texts=[];
  proto.fillText=function(s,x,y){
   const m=this.measureText(s),t=this.getTransform();
   texts.push({s,fill:this.fillStyle,font:this.font,l:t.e+(x-m.actualBoundingBoxLeft)*t.a,
    r:t.e+(x+m.actualBoundingBoxRight)*t.a,cy:t.f});
   return fill.apply(this,arguments)
  };
  for(const w of [360,390]){
   const h=w===360?640:844,stored={};
   for(const k of keys){
    await openPage(k);
    const m=screens.M.includes(k),full=screens.fullscreen.includes(k),overlay=screens.overlay.includes(k);
    for(const down of overlay?['']:['','back','expand']){
     const a=compose(k,w,h,{record:true,down}),rows=a.log.filter(e=>ids.includes(e[1]));
     const pair=m?M:S;
     const wanted=[...pair.back,...(full?S.fullscreen:pair.expand)];
     check(rows.map(r=>r[1]).join()===wanted.join(),k+' layer mismatch');
     const hits=a.hits.filter(e=>['back','expand'].includes(e[0]));
     check(hits.length===(overlay?0:2),k+' hits');
     const positions=rows.map(r=>r.slice(6));
     const ref=(m?'M':'S')+down;
     const snapshot=JSON.stringify(positions.slice(0,3));
     if(stored[ref])check(stored[ref]===snapshot,k+' placement');else stored[ref]=snapshot;
     if(!full){
      const glyph=JSON.stringify(positions[3]);
      if(stored[ref+'icon'])check(stored[ref+'icon']===glyph,k+' icon placement');
      else stored[ref+'icon']=glyph
     }
     if(!overlay){
      const box=JSON.stringify(hits),slot=(m?'M':'S')+'hits';
      if(stored[slot])check(stored[slot]===box,k+' hot area');else stored[slot]=box;
      for(const [i,[x,y,width,height,s,,,sy,dx,dy]] of positions.entries()){
       const [key,left,top,A,B]=hits[i>>1],press=key===down;
       check(Math.abs(s-(press?.94:1))<.001&&s===sy,k+' pressed scale');
       check(Math.abs(dx-(1-s)*(left+A/2))<.01&&Math.abs(dy-(1-s)*(top+B/2)-(press?6:0))<.01,k+' press offset');
       check(x*s+dx>=left-1&&y*s+dy>=top-1&&(x+width)*s+dx<=left+A+1&&(y+height)*s+dy<=top+B+1,k+' hit bounds')
      }
     }
     check(a.used.includes('trim.collection')===k.startsWith('04'),k+' heading');
     checks.push({k,w,down,images:wanted,hits})
    }
   }
   for(const k of ['05C','05R','06C','06R','17R']){
    await openPage(k);
    for(const material of k==='06R'?[0,1]:[0]){
     texts=[];
     const a=compose(k,w,h,{record:true,material}),rows=a.log.filter(e=>e[0]==='浮层');
     const all=id=>rows.filter(r=>r[1]===id).map(r=>({l:r[6],r:r[6]+r[8],t:r[7],b:r[7]+r[9],cy:r[7]+r[9]/2}));
     const one=id=>{const list=all(id);check(list.length===1,k+' '+id);return list[0]};
     const sep=(higher,lower)=>+(w*(lower.t-higher.b)/1080).toFixed(2);
     const text=(s,color)=>texts.find(r=>r.s===s&&r.fill===color);
     if(k==='05C'){
       const levels=texts.filter(r=>['+2','+3'].includes(r.s)&&r.fill==='#ba2020');
       check(levels.map(r=>r.s).join()==='+2,+3,+2','Weapon suffixes');
       for(const [i,s] of ['风魔手里剑','翠竹扇','鸣雷刀'].entries()){
         const name=text(s,'#211416');check(name&&name.font.includes('52px')&&name.r+5<=levels[i].l&&levels[i].font.includes('MoonDigits')&&!levels[i].font.includes('italic'),s+' style');
         captions.push([w,s,levels[i].s,levels[i].fill])
       }
     }else if(k==='05R'){
       const tags=one('trim.gearName'),av=all('hud.avatar'),arrow=one('trim.transfer'),tip=one('trim.wash');
       const padding=[sep(one('v10.fanleaf'),tags),sep(tags,av[0]),sep(av[0],tip),sep(tip,one('art.sun'))];
       check(Math.min(...padding)>=6&&av[0].r+14<arrow.l&&av[1].l>arrow.r+14&&text('+3','#ffe16a'),k+' '+padding);
       gaps.push({w,padding})
     }else{
       check(a.letters.find(t=>t[0]===(k==='06R'?'确认强化':'忍具养成'))[3]===540,k+' centre');
       if(k==='06C'||k==='17R'){
         check(text(k==='06C'?'+2':'+12','#ffe16a')&&one('trim.inkName'),k+' separated caption');
         if(k==='06C'){
          const frames=all('trim.inset'),stars=all('symbol.star');
          check(frames.length===18&&stars.length===12&&stars.every(t=>t.t>frames[0].t&&t.b<frames[8].b),'Framed progress');
          check(frames[8].b<frames[9].t&&frames[17].b<one('art.cta').t,'Cost gaps')
         }
       }else{
         const mat=all('trim.material'),bg=one('trim.choice');
         check(!all('hud.avatar').length&&all('trim.inkShort').length===2&&all('trim.gain').length===2,'Before/after');
         check(mat.length===2&&mat[0].b<mat[1].t&&bg.cy===mat[material].cy&&one('trim.picked').cy+6===bg.cy&&one('trim.empty').cy+6===mat[1-material].cy,'Selection '+material);
         check(text('+2','#fff9e9')&&text('+3','#aafa3c')&&text('×2','#101328')&&text('×1','#101328')&&text('400','#087323'),'Confirm colours');
         check(mat[1].b<one('money.coin').t&&one('money.coin').b<one('art.sun').t,'Coin position');
         materials.push({w,material})
       }
     }
    }
   }
  }
  proto.fillText=fill;
  return {checks,gaps,materials,captions}
 },{keys,utility,ids:[...controls]});
 assert.equal(results.checks.length,60);assert.equal(results.materials.length,4);
 fs.writeFileSync('utility.json',JSON.stringify(utility,null,2)+'\n');
 fs.writeFileSync('Proof/assembly-check.json',JSON.stringify(results,null,1));
 console.log('Verified headers',results.checks.length,'transfer gaps CSS px',results.gaps,'material states',results.materials.length)
});
