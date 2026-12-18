const fs=require('fs');
const old=fs.readFileSync('battleUI.js','utf8');
const section=(a,b)=>old.slice(old.indexOf(a),old.indexOf(b,old.indexOf(a)));
fs.writeFileSync('battleUI.js',"'use strict';\n"+section('const schoolIcons','  let paused')+`
 let paused=false,auto=false,speed=1,last=0,frame;
 function cell(k){
   if(k===SLOT_STAR)return '<div class="slotFace joker">'+star+'<b>万能星</b></div>';
   const id=slotId(f,k);
   return '<div class="slotFace">'+art(id)+'<b>'+names[id]+'</b></div>';
 }
 root.innerHTML=\`<section class="raid">
 <div class="duel"><canvas aria-label="三忍连携战场"></canvas>
 <div class="raidHead">
   <div class="raidTools">\${btn('pause','Ⅱ','raidPause')}<h2>\${stageInfo.name}</h2>
   \${btn('speed','1×')}\${btn('auto','自动转')}</div>
   <div class="waveInfo"><span></span><b></b><small></small></div>
   <div class="foeHp"><i></i></div><div class="poise"><i></i></div>
   <div class="forecast"></div>
 </div>
 <div class="comboCount"><b></b> 连击</div>
 </div>
 <div class="orders">
   <div class="raidTeam">\${f.units.map(u=>'<div class="raidAlly">'+art(u.id)+'<div>'+names[u.id]+'<div class="vital"><i></i></div></div></div>').join('')}
   \${btn('pause','秘卷 <b>0</b> ›','bookKey')}</div>
   <div class="manaRow"><span>查克拉</span><div class="manaGauge"><i></i></div><b></b></div>
   <div class="reelBox" aria-label="战斗转盘">
     <div class="reelLights"></div>
     <div class="slotLane">\${[0,1,2].map((k)=>'<div class="slotWindow"><div class="reelTape">'+cell(k)+'</div><em></em></div>').join('')}</div>
     <div class="reelLights"></div>
   </div>
   <div class="slotMessage"></div>
   \${btn('battleSpin','<strong>转动</strong><span></span>','spinKey')}
 </div>
 <div class="decision" hidden></div></section>\`;
 const wrap=root.firstElementChild,find=q=>wrap.querySelector(q);
 const painter=battlePainter(find('canvas'),f);
 const vitals=[...wrap.querySelectorAll('.vital i')];
 const windows=[...wrap.querySelectorAll('.slotWindow')].map(el=>({el,tape:el.firstElementChild,tag:el.lastElementChild}));
 const button=find('.spinKey'),title=button.firstElementChild,bank=button.lastElementChild;
 const mana=find('.manaGauge i'),counter=find('.manaRow b'),message=find('.slotMessage');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let lastSpin=null,ready=0;
 `+section('  const hud =','  const queue =').replace("'.scrollStrip b',","'.bookKey b',").replace("      '.scrollStrip span',","")+`
 find('.raidPause').setAttribute('aria-label','暂停');
 function refreshReels(){
   const r=f.spin,elapsed=r?f.activeTime-r.start:0;
   const rolling=r&&!r.index,awake=isAwake(f);
   if(r&&r!==lastSpin){
     lastSpin=r;sound(2);
     windows.forEach(({el,tape,tag},i)=>{
       const run=Array.from({length:7+i*3},(_,n)=>cell((n*3+i+f.spins)%5));
       tape.innerHTML=cell(f.result?.raw[i]??i)+run.join('')+cell(r.raw[i]);
       el.classList.remove('stopped','litReel');tag.textContent='';
     });
   }
   if(r)windows.forEach(({el,tape,tag},i)=>{
     const progress=clamp01(elapsed/reelStops[i]);
     if(progress<1){
       const v=reduced?0:1-(1-progress)**1.65;
       tape.style.transform='translateY('+(-100*v*(tape.children.length-1))+'%)';
     }else if(!el.classList.contains('stopped')){
       tape.innerHTML=cell(r.raw[i]);tape.style.transform='none';
       el.classList.add('stopped');sound(0);
     }
     el.classList.toggle('litReel',!!r.index&&(r.triple||r.slot===i));
     if(r.index&&r.raw[i]===SLOT_STAR)set(tag,'化为'+names[slotId(f,r.icons[i])]);
   });
   else for(const w of windows)w.el.classList.remove('litReel');
   wrap.classList.toggle('awakened',awake);
   wrap.classList.toggle('jackpot',!!(r?.index&&r.triple));
   wrap.classList.toggle('hasSpin',!!f.chances);
   button.disabled=!!r||!f.chances||f.phase!=='battle';
   if(f.chances>ready&&!r)sound(3);
   ready=f.chances;
   bar(mana,f.chakra/CHAKRA_MAX);
   set(counter,Math.floor(f.chakra)+' / 100');
   set(bank,'次数 ×'+f.chances);
   set(title,rolling?'转动中':r?'施放中':awake?'觉醒转动':'转 动');
   let msg=f.chances?'点击转动 · 三个相同头像触发觉醒':'普攻击中积攒查克拉 · 满条获得一次转动';
   if(r){
     if(rolling)msg='结印中 · 万能星可替代任意头像';
     else{
      const id=slotId(f,r.icons[r.slot]);
      msg=(r.triple?'三连 · ':r.enhanced?'觉醒 · ':'')+names[id]+'  '+(r.triple?finisher(id):slotSkill(id));
     }
   }
   if(awake){
     const time=(f.awakeUntil-f.activeTime).toFixed(1);
     msg='觉醒 '+time+' 秒　'+(!r||rolling?(rolling?'转动中':'普攻强化 · 技能强化'):msg.replace('觉醒 · ',''));
   }
   set(message,msg);
   for(const u of f.units){
     const el=vitals[u.slot];bar(el,u.hp/u.max);el.closest('.raidAlly').classList.toggle('downed',!u.hp);
   }
 }
`+section('  function bar(', "    set(hud['.scrollStrip b']").replace("if (f.awake)", "if (f.enraged)").replace('破防 · 全队追击','破防 · 伤害提升')+`
    set(hud['.bookKey b'], f.scrolls.length);
    refreshReels();
 }
`+section('  function sheet','  function pauseMenu')+`
 function pauseMenu(){
   paused=true;
   sheet('战斗转盘','战斗已暂停 · 秘卷与转盘次数仅本局有效',
    \`<div class="archive">
    <p>全队每次普攻击中积攒 12.5 点查克拉。满 100 点存一次转动，次数跨波保留。打开自动转后，有次数就转。</p>
    <p>每格对应一次技能，按从左到右施放，倒下的忍者也能以分身响应。万能星复制最左边的非星头像，三星按前排结算。</p>
    <p>三连合成一次觉醒大招，随后全队觉醒 \${AWAKEN_SECONDS+(f.scrolls.includes('time')?4:0)} 秒。普攻加速并追加群攻，觉醒期间停盘的技能整组强化。再次三连刷新时间。</p>
    <p>每格万能星 \${f.scrolls.includes('luck')?20:12}%，其余四种头像各 \${f.scrolls.includes('luck')?20:22}%。</p>
    \${f.units.map(u=>'<p>'+names[u.id]+'　'+u.hp+'/'+u.max+'　'+heroes[u.id][2]+' · '+heroes[u.id][3]+'</p>').join('')}
    <p>\${names[f.pet]}　\${petInfo(f.pet)[1]} · \${petInfo(f.pet)[2]}</p>
    <div class="raidStats">转动 \${f.spins} 次　觉醒 \${f.awakenings} 次</div>
    \${f.scrolls.map(k=>'<div class="scrollRow">'+scrollRow(k)+'</div>').join('')}</div>
    <footer>\${btn('retreat','撤退','action')}\${btn('resume','继续战斗','action red')}</footer>\`);
 }
`+section('  function choices()', '    if (rolling) return;')+section('    if (paused) {',"    if (f.phase === 'wheel')")+section("    if (f.phase === 'draft') {","    if (f.phase === 'battle' && (key").replace("auto ? '自动中' : '自动'","auto ? '自动中' : '自动转'")+`
   if(key==='battleSpin'&&startSpin(f))refreshReels();
 }
 function update(ms){
   const dt=last?Math.min(.09,(ms-last)/1000):0;last=ms;
   if(!paused&&!document.hidden&&['battle','clear'].includes(f.phase)){
     if(!painter.frozen()){
       let seconds=dt*speed*(f.phase==='clear'&&f.next-f.time>.78?.48:1);
       while(seconds>0){
         const slice=Math.min(1/60,seconds);
         stepFight(f,slice,auto);seconds-=slice;
       }
     }
     painter.draw(dt*speed);refresh();
     if(f.phase==='draft')choices();
     if(f.over){stop();onEnd(f);return;}
   }
   frame=requestAnimationFrame(update);
 }
 refresh();frame=requestAnimationFrame(update);
 return action;
}
`);

