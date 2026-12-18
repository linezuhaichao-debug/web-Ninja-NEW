// 仅在全新临时浏览器上下文内测量旧版工程，不读取用户存档。
const path = require("node:path"), fs = require("node:fs");
const base = path.resolve(__dirname,"../..");
const {chromium}=require(require.resolve('playwright-core',{paths:[base,path.join(base,'.test')]}));
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 const data=[];
 try{
 for(const [width,height] of [[360,640],[390,844]]){
 const p=await browser.newPage({viewport:{width,height},reducedMotion:width===360?'reduce':'no-preference'});
 await p.goto(require('node:url').pathToFileURL(path.join(base,'index.html')).href);
 await p.locator('.machine .keycap').first().waitFor();
 const tap=async key=>p.locator('[data-do="'+key+'"]').first().click({timeout:5000});
 async function read(page,targets){
  await p.evaluate(()=>document.fonts.ready);
  await p.waitForTimeout(480);
  for(const [label,sel] of Object.entries(targets)){
    const dims=await p.locator(sel).first().evaluate(el=>{
     let r=el.getBoundingClientRect(),b=el.closest("button")?.getBoundingClientRect(),round=Math.round;
     return [round(r.width),round(r.height),parseFloat(getComputedStyle(el).fontSize).toFixed(1),b?round(b.width):'',b?round(b.height):'']
    },null,{timeout:4000});
    data.push([width,height,page,label,sel,...dims]);
  }
 }
 await read("召集",{"头像":'.portraitRim',"资源":'.walletPlate',"余额":'.balance',"设置":'.gearRim',"格内图":'.reelArt',"盘面":'.windows',"倍率":'.keycap',"球头":'.grip',"导航图":'nav .tabArt',"导航字":'nav .tabTitle'});
 await tap('nav:0');await tap('select:0');
 await read("详情",{"页签":'.profileTabs button',"技能":'.skillIcon',"技能说明":'.skillLine p',"返回":'.returnProfile',"放大":'.viewFigure'});
 await tap('profile:1');await read("升级",{"确认":'.sheetBody .action'});
 await tap('backProfile');await tap('nav:4');await tap('stage:0');await read("编队",{"开战":'[data-do=start]'});
 await tap('start');await read("战斗",{"转动":'.spinKey',"三格单格":'.slotWindow',"倍速":'[data-do=speed]',"自动":'[data-do=auto]'});
 await p.close();
 }
 fs.writeFileSync(path.join(__dirname,'runtime.csv'),'\uFEFF视口宽,视口高,页面,对象,选择器,盒宽,盒高,计算字号,所属按钮宽,所属按钮高\n'+data.map(x=>x.join(',')).join('\n')+'\n');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
