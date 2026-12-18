const fs=require('fs');
const edit=(file,fn)=>fs.writeFileSync(file,fn(fs.readFileSync(file,'utf8').replaceAll('\r\n','\n')));
edit('style.css',t=>t.replace('background:url(assets/field.png) center/100% 100%;','background:#0c0c14 url(assets/field.png) center 19%/auto 78% no-repeat;').replace('center bottom/100% 372%','center bottom/200% 372%').replace('top:56%;background:linear-gradient(#11152821,#100a1533 35%,#10091399)','top:56%;background:linear-gradient(#11152821,#100a1555 35%,#100913aa)').replace('left:1.7rem;top:41%','left:1.7rem;top:39%').replace('.raidHead{bottom:auto;', '.raidHead{bottom:auto;'));
edit('game.js',t=>t.replace('敌人4 秒','敌人 4 秒').replace('[48, 76, 105, 132, 163, 199]','[48, 76, 100, 126, 151, 178]'));
edit('combatRig.js',t=>t.replace('rotation:-r','rotation:-r-(name===\'edge\'&&(id===1||id===5)?43:0)'));
edit('battle.js',t=>t.replace('u.hp?.18:.28','u.hp ? .18 : .28')
.replace('if(f.combo%8===0',`if(f.wave===10&&target.hp&&target.hp<=target.max*.5&&!f.awake){
    f.awake=true;
    f.events.push({type:'awakening',title:'三忍觉醒'});
    f.charge=100;
    living(f.units).forEach((ally,i)=>{
      ally.energy=100;
      f.queue.push({at:f.time+.4+i*.2,u:ally,target,kind:'link',base:ally.atk*3});
    });
  }
  if(f.combo%8===0`)
.replace('f.enemies.length>1?3.9:3.05','f.enemies.length>1?3.9:f.awake?2.35:3.05')
.replace("const target=targets[foe?0:u.slot%targets.length];","const lane=[1,2,0][u.slot];\n      const target=foe?targets[0]:targets.find(v=>lane===(f.enemies.length===2?v.slot*2:v.slot))||targets[0];")
.replace("const foe=u.enemy,all=foe&&++u.attacks%3===0;","const foe=u.enemy,all=foe&&++u.attacks%(u.id===nightBoss?2:3)===0;")
.replace("if(!f.lines.length)","if(!f.lines.length)")
.replace('f.lock=f.time+.68;','f.lock=f.time+.72;'));
edit('battleView.js',t=>t.replace("e.type==='wave'||e.type==='finish'","e.type==='wave'||e.type==='finish'||e.type==='awakening'")
.replace("if(e.type==='finish'&&!reduced)","if(e.type==='awakening'){sound(1);if(!reduced)zoom=.085;}\n    if(e.type==='finish'&&!reduced)")
.replace("x+=(dest.x-side*(dest.boss?83:p.boss?88:63)-p.x)*travel;\n       y+=(dest.y+(u.slot-1)*9-p.y)*travel-Math.sin(travel*Math.PI)*(a.ult?44:12);",`const lane= u.enemy ? u.slot-1 : [0,1,-1][u.slot];
       const reach=dest.boss?93:p.boss?108:74;
       const other=a.target.action;
       const passing=other&&other.target===u&&Math.abs(other.hit-now)<.225;
       const tx=passing?(p.x+dest.x-side*reach)/2:dest.x-side*reach;
       x+=(tx-p.x)*travel;
       y+=((passing?(dest.y+p.y)/2:dest.y)+lane*(dest.boss?32:14)-p.y)*travel-Math.sin(travel*Math.PI)*(a.ult?44:12);`)
.replace("x-74,y-18","x-100,y-18-(e.u.slot%3)*15")
.replace("ctx.translate(x,cy);ctx.rotate(e.angle);",`ctx.translate(x,cy);ctx.rotate(e.angle);`)
.replace('if(e.kind!==\'burn\'){',`if(e.kind==='flame'||e.kind==='ult'&&e.u.id===0){
       for(let i=0;i<17;i++){
         const k=(i*23%17)/17,dx=(k-.5)*146,dy=Math.sin(3*k+12*t)*14-96*t;
         ctx.fillStyle=i%2?'#ff501e':'#ec2817';ctx.beginPath();ctx.moveTo(dx-14,dy+25);
         ctx.quadraticCurveTo(dx-8,dy-28,dx+30,dy-55-k*50);ctx.quadraticCurveTo(dx,dy-7,dx+15,dy+12);ctx.fill();
       }
     }
     if(e.kind!=='burn'){`)
.replace("if(e.amount&&t<.74)","if(e.amount&&t<.62)")
.replace('(.74-t)*4','(.62-t)*5')
.replace('cy-23-53*Math.sqrt(t)','cy-29-64*Math.sqrt(t)')
.replace('Math.random()*72-36','((fx.length*37)%86)-43')
.replace('ellipse(x+Math.sin(i*26+r)*23,y-r*50,4*(1-r),9*(1-r)','ellipse(x+Math.sin(i*26+r)*23,y-r*50,3*(1-r),6*(1-r)'));
edit('battleUI.js',t=>t.replace("if(f.guard>f.time)", "if(f.awake)alert+='　狂暴';\n   if(f.guard>f.time)").replace('第 ${f.wave} 波　◆','第 ${f.wave} 波　◆'));

