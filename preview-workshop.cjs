// Record the approved layout using game frames on an isolated, offline browser.
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(require.resolve('playwright-core', { paths:[__dirname,path.join(__dirname,'.test')] }));
const url = pathToFileURL(path.join(__dirname,'index.html')).href;
const file = name => path.join(__dirname,'output','Workshop-'+name+'.png');

// A press may change the gear, never the sky outside its circular rim.
async function captureSettings(page) {
  await page.evaluate(async ()=>{
    s.gold=13300; s.rubies=1180; s.tickets=30; multiple=1;
    s.history=[{board:[1,2,2,0,1,1,1,0,2],rewards:[]}];
    render();
    await Promise.all([...document.images].map(img=>img.decode()));
  });
  const button=page.locator('.settings'), rim=page.locator('.gearRim');
  await page.waitForTimeout(300);
  const {x,y,width,height}=await rim.boundingBox();
  const a=x+width/2, b=y+height/2;
  const before=await page.screenshot({path:file('Wallet')});
  await page.mouse.move(a,b);
  await page.mouse.down();
  await page.waitForTimeout(180);
  assert.ok(await button.evaluate(el=>el.matches(':active')));
  const pressed=await page.screenshot({path:file('Gear-Pressed')});
  const [onIcon,outside]=await page.evaluate(async ({urls,a,b,radius})=>{
    const pixels=await Promise.all(urls.map(async url=>{
      const image=new Image();
      image.src=url;
      await image.decode();
      const surface=document.createElement('canvas');
      surface.width=image.naturalWidth; surface.height=image.naturalHeight;
      const ctx=surface.getContext('2d');
      ctx.drawImage(image,0,0);
      return new Uint32Array(ctx.getImageData(0,0,surface.width,surface.height).data.buffer);
    }));
    let onIcon=0, outside=0;
    for(let i=0;i<pixels[0].length;i++){
      if(pixels[0][i]===pixels[1][i]) continue;
      const distance=Math.hypot(i%innerWidth-a,Math.floor(i/innerWidth)-b);
      if(distance<=radius) onIcon++;
      // Check the header and the sky down to the hanging charms. The
      // navigation selection at the bottom animates independently.
      if(distance>radius+10 && Math.floor(i/innerWidth)<innerHeight*.14) outside++;
    }
    return [onIcon,outside];
  },{urls:[before,pressed].map(png=>'data:image/png;base64,'+png.toString('base64')),a,b,radius:width/2});
  assert.ok(onIcon>100,'the gear must react to a press');
  assert.equal(outside,0,'pressing the gear changed the scenery');
  console.log('Settings press:',onIcon,'pixels changed inside gear,',outside,'in surrounding scene');
  await page.mouse.up();
  await page.locator('[data-modal=settings]').waitFor({timeout:3000});
}

async function bossFrame(page) {
  await page.evaluate(async () => {
    await Promise.all([actors03.src.decode(),battleAtlas.decode(),spiritAtlas.decode(),document.fonts.ready]);
    window.requestAnimationFrame = cb => { window.stepUI=cb; return 1; };
    s.sound=false;
    // Seed only this disposable encounter. Boss AI, damage, reels and artwork
    // are all supplied by the same scripts as a normal game.
    const f=startFight(s,0,()=>.7);
    f.wave=f.cleared=FINAL_WAVE-1;
    f.scrolls=['guard','crit','moon','nova'];
    f.enemies=[]; f.incoming=[]; f.queue=[];
    sendReinforcements(f);
    const boss=f.enemies[0];
    boss.hp-=1458; boss.x=289; boss.poise=121;
    f.chances=1; f.chakra=59;
    modal='fight'; raidAction=battleUI(f,()=>{});
    let now=1;
    stepUI(now);
    window.advance=n=>{for(let j=0;j<n;j++) stepUI((now+=1000/60))};
    advance(38);
    for(const u of f.units){u.cd=20;u.action=null}
    boss.action={target:f.units[0],basic:'close',all:true,start:f.time-.12,hit:f.time+.44,end:f.time+.88};
    const u=f.units.find(u=>u.id===0);
    u.action={target:boss,basic:'close',start:f.time-.28,hit:f.time+.01,end:f.time+.38};
    f.lastHit=f.time; f.combo=11; advance(2);
  });
  assert.equal(await page.locator('.comboCount b').textContent(),'12');
  assert.equal(await page.locator('.forecast').textContent(),'全体 · 崩山锤');
  const widths=await page.locator('.slotWindow').evaluateAll(els=>els.map(el=>el.clientWidth));
  assert.ok(widths.length===3 && widths.every(w=>w>60));
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  const errors=[];
  const open = async (width,height,deviceScaleFactor=1)=>{
    const page=await browser.newPage({viewport:{width,height},offline:true,deviceScaleFactor,hasTouch:true,isMobile:true});
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(url);
    await page.evaluate(()=>document.fonts.ready);
    return page;
  };
  try {
    const settings=await open(629,916);
    await captureSettings(settings);
    await settings.close();
    const mobile=await open(390,844,2);
    const shot=async name=>{
      await mobile.waitForTimeout(180);
      await mobile.screenshot({path:file(name)});
    };
    await shot('Summon');
    await mobile.locator('[data-do="nav:0"]').tap();
    await shot('Roster');
    await mobile.locator('[data-do="select:0"]').tap();
    await mobile.waitForTimeout(340);
    await shot('Hero');
    await mobile.locator('[data-do="backProfile"]').tap();
    await bossFrame(mobile);
    await shot('Battle');
    await mobile.evaluate(()=>{raidAction('battleSpin');advance(103)});
    await shot('Skill');
    await mobile.close();

    // Original double-page size with a six-pixel gutter, rendered live in two frames.
    const proof=await open(1254,1254);
    await proof.setContent(`<!doctype html><style>
      body{display:flex;margin:0;gap:6px;background:#101328}
      iframe{border:0;flex:none;height:1254px}
    </style><iframe width="625" src="${url}"></iframe><iframe width="623" src="${url}"></iframe>`);
    const [,left,right]=proof.frames();
    await left.evaluate(()=>document.fonts.ready);
    await bossFrame(right);
    await proof.waitForTimeout(250);
    await proof.screenshot({path:file('Preview')});
    assert.deepEqual(errors,[]);
    console.log('Workshop mobile screenshots and 1254 × 1254 double page captured.');
  } finally { await browser.close(); }
})();
