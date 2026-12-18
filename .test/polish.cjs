const fs=require('fs');
const edit=(file,fn)=>fs.writeFileSync(file,fn(fs.readFileSync(file,'utf8').replaceAll('\r\n','\n')));
edit('battleUI.js',t=>t.replace('if(spinning){','if(!spinning||!f.rolls)menu.firstElementChild.style.animation="none";\n   if(spinning){')
.replace("if(rolling)return;","if(rolling)return;")
.replace("const menu=find('.decision');",`const menu=find('.decision');
 const queue=[];
 find('.raidPause').setAttribute('aria-label','暂停');
 function toggleQueue(i){
   const n=queue.indexOf(i);
   if(n<0)queue.push(i);else queue.splice(n,1);
 }
 function flushQueue(){
   if(f.time<f.lock||!queue.length)return;
   const i=queue[0];
   if(f.units[i]?.hp===0||release(f,i))queue.shift();
 }`)
.replace("if(!release(f,n))toast(f.units[n]?.hp===0?'下波复起':(n===3?f.charge:f.units[n].energy)<100?'尚未蓄满':'奥义施放中');",`if(f.units[n]?.hp===0)return toast('下波复起');
     if((n===3?f.charge:f.units[n].energy)<100)return toast('尚未蓄满');
     if(queue.length||!release(f,n))toggleQueue(n);
     refresh();`)
.replace("set(text,dead?'倒下':ready?", "set(text,dead?'倒下':queue.includes(i)?'待连携':ready?")
.replace("stepFight(f,slice,auto);","if(f.phase==='battle')flushQueue();\n         stepFight(f,slice,auto&&!queue.length);")
.replace('painter.draw(dt*speed);refresh();',"if(f.phase!=='battle')queue.length=0;\n     painter.draw(dt*speed);refresh();")
.replace("if(key==='pause')pauseMenu();","if(key==='pause')pauseMenu();")
.replace("不同忍者接连释放奥义，可触发追击。","不同忍者接连释放奥义，可触发追击。连点不同头像可排队，再点取消。")
.replace('金条耗尽触发破防','韧性耗尽触发破防')
.replace("const total=waveHealth","const total=waveHealth")
.replace("const broken=main?.broken>f.time;","const broken=foes.some(v=>v.broken>f.time);")
.replace("const windup=foes.find(e=>e.action&&!e.action.done);","const windup=foes.find(e=>e.action?.all&&!e.action.done)||foes.find(e=>e.action&&!e.action.done);")
.replace("let alert=broken?'破防 · 全队追击':f.freeze>f.time?'冰封':windup?(windup.action.all?'全体重击':'前排遇袭'):boss?", "let alert=windup?(windup.action.all?'全体重击':'前排遇袭'):broken?'破防 · 全队追击':f.freeze>f.time?'冰封':boss?")
.replace('if(f.awake)alert+=','if(f.awake)alert+=')
.replace('点头像','点头像'));
edit('battle.js',t=>t.replace('if(u.enemy&&u.burn>now','if(!living(f.units).length)break;\n    if(u.enemy&&u.burn>now').replace('if(!living(f.units).length)break;','if(u.enemy&&!f.units.some(v=>v.hp))break;')
.replace("if(f.phase!=='battle'||f.time<f.lock)return false;","if(f.phase!=='battle'||f.time<f.lock||!f.units.some(v=>v.hp))return false;")
.replace("if(!t)return;","if(!t)return;\n  a.target=t;")
.replace('每 4 次普攻落雷，目标燃烧时只需 2 次。','每 4 次普攻落雷，目标燃烧时只需 2 次。'));
edit('battleView.js',t=>t.replace('const dest=spot(a.target),until', 'const dest=spot(a.target),until')
.replace("if(e.type==='wave')fx=[];", "if(e.type==='wave')fx=[];")
.replace("if(e.type==='hit'||e.type==='break'){",`if(e.type==='hit'&&e.kind==='link'){
      const last=fx.findLast(x=>x.kind==='link');
      if(!last||e.at-last.at>.56)e.callout=true;
    }
    if(e.type==='hit'||e.type==='break'){`)
.replace('const {x,y,size}=e.pos,cy=y-size*55;',`const {x,y,size}=e.pos,cy=y-size*55;
   if(e.callout&&t<.58){
     ctx.save();ctx.globalAlpha=clamp01((.58-t)*5);label('连 携',327,height*.44-t*22,26,'#ffe184');ctx.restore();
   }`)
.replace("const last=fx.findLast(x=>x.kind==='link');", "const last=fx.slice().reverse().find(x=>x.kind==='link');"));
edit('style.css',t=>t.replace('animation:spinSeal .19s','animation:spinSeal .19s'));

