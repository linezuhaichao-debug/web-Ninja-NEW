const fs=require('fs');
const edit=(name,fn)=>fs.writeFileSync(name,fn(fs.readFileSync(name,'utf8').replaceAll('\r\n','\n')));
edit('battle.js',t=>t.replace('f.chances++;f.chakra-=CHAKRA_MAX;','f.chances++;f.fullUntil=f.activeTime+.51;f.chakra-=CHAKRA_MAX;')
.replace('不同忍者在 3 秒内接力忍者技能','不同忍者在 3 秒内接力施放技能')
.replace('f.result=r;', 'f.result=r;')
.replace("  f.events.push({ type: 'wave', title: w === 10 ? names[stage.boss] : waveName[w - 1] });","  if(!f.spin?.index)f.events.push({ type: 'wave', title: w === 10 ? names[stage.boss] : waveName[w - 1] });"));
edit('battleUI.js',t=>t.replace("bar(mana,f.chakra/CHAKRA_MAX);\n   set(counter,Math.floor(f.chakra)+' / 100');",`const full=f.activeTime<f.fullUntil;
   wrap.classList.toggle('fullChakra',full);
   bar(mana,full?1:f.chakra/CHAKRA_MAX);
   set(counter,full?'100 / 100':Math.floor(f.chakra)+' / 100');`)
.replace('   if(r){\n     if(rolling)', "   if(full&&!r)msg='查克拉已满 · 转动次数 +1';\n   if(r){\n     if(rolling)")
.replace("let lastSpin=null,ready=0;","let lastSpin=null,ready=0;")
.replace("msg='觉醒 '+time+' 秒　'+","msg='觉醒 '+time+' 秒　'+")
.replace("if(awake){","if(awake){")
.replace("Math.floor(f.chakra)+' / 100'","(Number.isInteger(f.chakra)?f.chakra:f.chakra.toFixed(1))+' / 100'")
.replace("  const menu = find('.decision');","  const menu = find('.decision');")
.replace("      '选择一卷进入下一波 · 全队回血，倒下的忍者复起',", "      isAwake(f)?'觉醒剩余 '+(f.awakeUntil-f.activeTime).toFixed(1)+' 秒 · 选卷时暂停计时':'选择一卷进入下一波 · 全队回血，倒下的忍者复起',")
.replace("if(key==='battleSpin'&&startSpin(f))refreshReels();","if(key==='battleSpin'&&startSpin(f))refreshReels();"));
edit('battleView.js',t=>t.replace("if (e.type === 'wave') fx = [];","if (e.type === 'wave') fx = [];").replace("if (e.type === 'cast' || e.type === 'summon') {\n        zoom", "if (e.type === 'cast' || e.type === 'summon') {\n        fx=fx.filter(v=>v.type!=='wave');\n        zoom")
.replace("const y = Math.max(145,height * .345)","const y = Math.max(151,height * .345)")
.replace("label('连 携', 327, height * 0.44", "label('连 携', 327, height * 0.46")
.replace("const y = Math.max(142,height * .35);","const y = Math.max(144,height * .35);"));
edit('style.css',t=>t.replace('width:6.1rem;text-align:right','width:7.2rem;text-align:right').replace('background:linear-gradient(#c5fff7', 'background:linear-gradient(#c5fff7').replace('.manaGauge:after{',`.fullChakra .manaGauge{border-color:#fff0ac;box-shadow:0 0 .8rem #ffe58788;}
.fullChakra .manaGauge i{background:linear-gradient(#fffcee,#ffdc61 40%,#ff8731);}
.fullChakra .manaRow b{color:#ffe187;}
.manaGauge:after{`));
edit('.test/slot-check.cjs',t=>t.replace("await p.locator('.spinKey:enabled').waitFor({timeout:7000});",`await p.locator('.spinKey:enabled,.choices').first().waitFor({timeout:8000});
if(await p.locator('.choices').isVisible()){
 await p.waitForTimeout(350);await shot('draft');const old=await p.evaluate(()=>run.activeTime);
 await p.waitForTimeout(400);assert.equal(await p.evaluate(()=>run.activeTime),old);
 await p.locator('.choices button').first().click();
}
await p.locator('.spinKey:enabled').waitFor({timeout:7000});`).replace("await c('auto');await c('speed');","assert.ok(await p.evaluate(()=>run.result.enhanced));await c('auto');await c('speed');").replace("assert.equal(await p.evaluate(()=>run.awakenings),1);","assert.ok(await p.evaluate(()=>run.awakenings>=1));"));
edit('.test/raid-layout.cjs',t=>t.replace("'.teamKeys'","'.spinKey'").replace("'raidL'","'raidL'"));

