const fs=require('fs'),path=require('path'),url=require('url'),assert=require('assert/strict'),crypto=require('crypto');
process.chdir(path.join(__dirname,'..'));
const {chromium}=require(require.resolve('playwright-core',{paths:[path.resolve('../../../.test')]}));
const rows=require('../sprites.json').sprites;
const report=fs.readFileSync('Proof/unity-results.csv','utf8').split(/\r?\n/);
const guids=new Set();
const table=['ID,分组,用途,源图 X,源图 Y,图宽,图高,锚点 X,锚点 Y,Unity pivot X,Unity pivot Y,层级,文件'];
for(const r of rows){
 const rel='Unity/Assets/MoonriseSummon/'+r.category+'/'+r.file,meta=fs.readFileSync(rel+'.meta','utf8'),b=fs.readFileSync(rel),guid=meta.match(/^guid: (\w+)/m)[1];
 assert(!guids.has(guid));guids.add(guid);assert.equal(b[25],r.mode==='RGBA'?6:2);
 assert.equal(crypto.createHash('sha256').update(b).digest('hex'),r.sha256);
 assert(report.some(s=>s.startsWith(r.id+','+r.px.join(',')+',')));
 table.push([r.id,r.group,r.desc,...r.rect,...r.anchor,...r.pivot.map(x=>x.toFixed(6)),r.layer,rel].join(','))
}
fs.writeFileSync('index.csv','\uFEFF'+table.join('\r\n'));
(async()=>{
const browser=await chromium.launch({channel:'chrome'});let tests=[];
try{
for(let [width,height,id] of [[390,844,'0'],[360,640,'1'],[1360,910,'2']]){
 const page=await browser.newPage({viewport:{width,height},reducedMotion:width===360?'reduce':'no-preference',offline:true});
 const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.goto(url.pathToFileURL(path.resolve('index.html')).href);
 await page.waitForFunction(()=>!!window.fixture);
 await page.selectOption('#size',id);await page.evaluate(()=>scrollTo(0,0));
 let xy=await page.locator('#phone').boundingBox(),read=()=>page.evaluate(()=>fixture.read());
 let {hits,geometry}=await read();const scale=xy.width/1080;
 const coords=(x,y)=>[xy.x+x*scale,xy.y+y*scale];
 const min=Math.min(...hits.map(r=>Math.min(r[3],r[4])*scale));
 assert(min>=44,'min='+min);
 const idle=await page.evaluate(()=>fixture.art.cabinetOnly().toDataURL()===fixture.art.cabinetOnly({pull:0}).toDataURL());
 assert(idle);
 const digest=()=>page.evaluate(()=>{const g=document.querySelector('#phone').getContext('2d');let a=g.getImageData(0,0,1080,g.canvas.height).data;let n=0;for(let i=0;i<a.length;i+=19)n=(n*31+a[i])|0;return n});
 let orig=await digest();
 for(let action of ['pool','daily']){
  let [,x,y,w,h]=hits.find(r=>r[0]===action);await page.mouse.move(...coords(x+w/2,y+h/2));await page.mouse.down();
  let test=await read();assert.equal(test.state[action],1);assert.notEqual(orig,await digest());
  await page.mouse.up();await page.waitForFunction(k=>fixture.read().state[k]===0,action);assert.equal(orig,await digest())
 }
 const [a,b]=geometry.ballCenter;await page.mouse.move(...coords(a,b));await page.mouse.down();
 await page.mouse.move(...coords(a,b+geometry.travel*.45),{steps:4});
 assert(Math.abs((await read()).state.pull-.45)<.02);
 await page.mouse.move(...coords(a,b+geometry.travel+3),{steps:4});
 assert.equal((await read()).state.pull,1);assert.notEqual(orig,await digest());
 await page.mouse.up();await page.waitForFunction(()=>fixture.read().state.pull===0);
 assert.equal(orig,await digest());
 for(const choice of ['clean','slot','pulled','normal']){
  await page.click('[data-view='+choice+']');assert.equal((await read()).mode,choice);
  if(choice==='normal')assert.equal(orig,await digest());else assert.notEqual(orig,await digest());
 }
 await page.click('[data-key=hideIcons]');assert.equal((await read()).state.hideIcons,true);
 assert.deepEqual(errors,[]);
 tests.push({width,height,scale,minHitCss:min,hits:hits.length,returnToStart:true,press:true,drag:true,offline:true});
 await page.close()
}
console.log(tests);fs.writeFileSync('Proof/interaction.json',JSON.stringify(tests,null,2))
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
