const fs=require('fs');
function edit(file,fn){fs.writeFileSync(file,fn(fs.readFileSync(file,'utf8').replaceAll('\r\n','\n')))}
function cut(t,a,b,s=''){let i=t.indexOf(a),j=t.indexOf(b,i);if(i<0||j<0)throw Error(a);return t.slice(0,i)+s+t.slice(j);}
edit('battle.js',t=>{
 t=t.replace("time: ['气', '长明', '觉醒持续时间延长 4 秒。']","nova: ['气', '破晓', '觉醒技伤害和治疗提高 40%。']").replace('AWAKEN_SECONDS = 10','SOLO_DURATION = 2, SKILL_HIT = 0.38, SKILL_DURATION = 0.82').replace('awakeUntil: 0','solo: null');
 t=cut(t,'function isAwake','function slotId');
 t=cut(t,'  if (!r.index) {','  const pair =',`  if (!r.index) f.result=r;
  r.slot=r.index++;
  r.next=now+SKILL_DURATION;
`);
 t=t.replace('const power = (r.enhanced ? 1.8 : 1) * (pair', 'const power = (pair');
 t=cut(t,"  f.events.push({ type: slot === 3", "  // Keep the cast",`  const cast={slot,id,u,power,target,super:r.triple,impactAt:now+SKILL_HIT};
  if(r.triple){
    // A separate clock runs while all combat, cooldowns and the reels stand still.
    f.solo={cast,elapsed:0};
    return;
  }
  f.events.push({type:slot===3?'summon':'cast',id,title,u,target});
  if (slot!==3 && u.hp){
    u.action={ start:f.time,target,ult:true,hit:f.time+SKILL_HIT,end:f.time+SKILL_DURATION };
    u.cd=Math.max(u.cd,f.time+SKILL_DURATION+.05);
  }
`);
 t=cut(t,'  const { slot, id, u, super: big','  if (slot === 3) {',`  const {slot,id,u,super:big}=cast;
  const has=k=>f.scrolls.includes(k);
  const t=cast.target.hp?cast.target:living(f.enemies)[0];
  const amp=big?3.4*(has('nova')?1.4:1):cast.power,atk=u.atk*amp;
  f.casts++;
  if(big){
    f.awakenings++;
    // One combined impact per target, including the signature effect of the matching portrait.
    const party=f.units.reduce((sum,v)=>sum+v.atk,0);
    const bonus=slot===3?f.value*(has('pact')?1.5:1):u.atk*[2,0,1,1.4,2.8,1][id];
    for(const v of living(f.enemies))hurt(f,u,v,(party*2.7+bonus)*amp,'awakening',92);
    if(id===1||id===10)healParty(f,(id===1?u.atk*1.25:f.value*(has('pact')?1.5:1))*amp);
    if(id===2)f.guard=f.time+5;
    if(id===3)f.weak=f.time+6;
    if(id===5)f.buff=f.time+6;
    if(id===9)freezeEnemies(f,4.5);
    if(id===11)gainChakra(f,55);
    if(slot===3 && has('pact'))gainChakra(f,15);
    return;
  }
`);
 t=cut(t,'    if (id === 9) {','    if (id === 10)',`    if(id===9)freezeEnemies(f,3);
    if(id===11)gainChakra(f,35);
`);
 t=t.replace("function castImpact(f, cast) {",`function freezeEnemies(f,seconds){
   f.freeze=f.time+seconds;
   for(const e of f.enemies){e.action=null;e.cd=f.freeze+.1;}
 }
function castImpact(f, cast) {`).replace(/    if \(enhanced && !big\) for .*\n/,'').replaceAll('(enhanced || big ? 5 : 3)','3').replaceAll('(enhanced || big ? 6 : 4)','4');
 t=cut(t,'  if (enhanced && !big) {','  if (f.lastCaster');
 t=cut(t,'  const awake = isAwake(f);','  gainChakra(f, BASIC_GAIN', "  hurt(f,u,t,u.atk,'cut');\n");
 t=t.replace("  f.time += dt;",`  if(f.solo){
    f.solo.elapsed+=dt;
    if(f.solo.elapsed>=SOLO_DURATION){
      const cast=f.solo.cast;
      f.solo=null;
      f.spin=null;
      castImpact(f,cast);
      finishWave(f);
    }
    return;
  }
  f.time += dt;`).replace("  spinStep(f);","  spinStep(f);\n  if(f.solo)return;").replace(' * (isAwake(f) ? 0.76 : 1)','')
 .replace("  if (!living(f.enemies).length || !living(f.units).length) {","  finishWave(f);\n}\nfunction finishWave(f){\n  if (!living(f.enemies).length || !living(f.units).length) {");
 return t;
});
edit('battleUI.js',t=>{
 t=t.replace('<div class="decision" hidden>', '<canvas class="soloStage" aria-hidden="true" hidden></canvas><div class="decision" hidden>').replace("const painter = battlePainter(find('canvas'), f);","const painter = battlePainter(find('.duel canvas'), f);\n  const solo=soloPainter(find('.soloStage'));");
 t=t.replace(/,\n      awake = isAwake\(f\);/,';').replace("    wrap.classList.toggle('awakened', awake);","    wrap.classList.toggle('showSolo',!!f.solo);").replace("awake ? '觉醒转动' : ","");
 t=cut(t,'    if (r) {\n      if (rolling)', '    set(message, msg);',`    if(rolling)msg='结印中 · 万能星可替代任意头像';
    else if(r)msg=r.triple?'三连觉醒':'';
`);
 t=cut(t,'    <p>三连合成一次','    <p>每格万能星',`    <p>三连时，由对应忍者或通灵兽单独施放一次觉醒技。演出期间战场和计时暂停，落招后恢复战斗。</p>
`);
 t=cut(t,'      isAwake(f)',"        : '选择一卷进入下一波", '       ').replace("        : '选择一卷进入下一波","'选择一卷进入下一波");
 t=t.replace("    if (paused) {","    if(f.solo)return;\n    if (paused) {");
 t=t.replace("      if (!painter.frozen()) {",`      if(f.solo){
        stepFight(f,dt);
      }else if (!painter.frozen()) {`).replace("          seconds -= slice;","          if(f.solo)break;\n          seconds -= slice;").replace("      painter.draw(dt * speed);\n      refresh();",`      if(f.solo){
        if(!wrap.classList.contains('showSolo'))refresh();
        solo(f.solo);
        frame=requestAnimationFrame(update);
        return;
      }
      solo(null);
      painter.draw(dt*speed);
      refresh();`);
 return t;
});
edit('style.css',t=>{
 t=t.replace('.hasSpin .reelLights,\n.awakened .reelLights','.hasSpin .reelLights').replace('.awakened .orders,\n','').replace('.awakened .slotMessage,\n','');
 return cut(t,'.awakened .spinKey {','@media (min-aspect-ratio: 11/20)',`
.soloStage{position:absolute;inset:0;width:100%;height:100%;z-index:8;touch-action:none;}
.showSolo *{animation-play-state:paused!important;transition:none!important;pointer-events:none;}
.showSolo .soloStage{pointer-events:auto;}
`);
});
edit('index.html',t=>t.replace('<script src="battleView.js">','<script src="cinematics.js"></script>\n    <script src="battleView.js">'));
edit('motion.js',t=>t.replace('function animateFigure(canvas, id)', 'function animateFigure(canvas, id, manualImage)').replace('  const image = new Image();','  const image = manualImage || new Image();').replace('  function frame(now) {',`  function renderPose(t,burst){
    pose(t%period,burst);
    ctx.clearRect(0,0,canvas.width,canvas.height);
    for(const paint of patches)paint();
  }
  if(manualImage)return renderPose;
  function frame(now) {`).replace('      pose(((now - start) / 1000) % period, (now - pulse) / 1000);\n      ctx.clearRect(0, 0, canvas.width, canvas.height);\n      for (const paint of patches) paint();','      renderPose((now-start)/1000,(now-pulse)/1000);'));

