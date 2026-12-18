const fs=require('fs');
let t=fs.readFileSync('battleView.js','utf8');
t=t.replace("const y = height * 0.327,", "const y = Math.max(145,height * .345),")
.replace("ctx.rotate(-0.052);","ctx.rotate(-0.042);if(height<465)ctx.scale(1,.8);")
.replace("grd.addColorStop(0.68, pet ? '#95360d' : tint(e.id));","grd.addColorStop(0.68,e.super?'#d54c08':e.enhanced?'#ae410e':pet?'#95360d':tint(e.id));")
.replace("label(pet ? '通 灵' : '奥 义', 272, -19, 16, '#ffdf85');","label(e.super?'三连觉醒':e.enhanced?'觉醒技':pet?'通 灵':'忍 术', 287, -19, 17, '#ffdf85');")
.replace("label(pet ? petInfo(e.id)[1] : heroes[e.id][2], 276, 13, 36, '#fff5cf');","label(e.title,287,13,e.super?34:32,'#fff5cf');")
.replace("if (!u.enemy && f.guard > f.time) {",`if(!u.enemy&&isAwake(f)&&u.hp){
      ctx.save();ctx.translate(x,y);ctx.scale(size,size);
      const fire=ctx.createLinearGradient(0,-110,0,0);
      fire.addColorStop(0,'#ffd45100');fire.addColorStop(1,'#ff9d2388');
      ellipse(0,-48,42,55,fire);
      for(let i=0;i<9;i++){
        const theta=i*tau/9+(reduced?0:f.time*3);
        const rise=(i*.333+(reduced?0:f.time*1.8))%1;
        const px=Math.cos(theta)*38;
        ellipse(px,-rise*110,1.6,5,'#ffe891');
      }
      ctx.beginPath();ctx.ellipse(0,0,45,9,0,0,tau);ctx.strokeStyle='#ffe087';ctx.lineWidth=2;ctx.stroke();
      ctx.restore();
    }
    if (!u.enemy && f.guard > f.time) {`)
.replace("['link', 'ult', 'pet', 'storm', 'shadow', 'flame', 'crush']","['link', 'ult', 'pet', 'storm', 'shadow', 'flame', 'awakening']")
.replace("const color = bolt", "const color = ['radiant','awakening'].includes(e.kind)?'#ffbe30':bolt")
.replace("const r = (strong ? 105 : 65)",`if(e.kind==='awakening'||e.kind==='radiant'){
        const count=e.kind==='awakening'?10:2;
        for(let j=0;j<count;j++){
          ctx.rotate(tau/count+.32);
          const d=(e.kind==='awakening'?86:33)+t*135;
          stroke([[0,0],[d,-5],[d*1.4,-19]],'#ffad37',3.4);
        }
      }
      const r = (strong ? 105 : 65)`)
.replace("['ult', 'pet', 'storm'].includes","['ult', 'pet', 'storm','awakening'].includes")
.replace("zoom = reduced ? 0 : 0.058;\n        sound(3);","zoom = reduced ? 0 : e.super?.105:.045;\n        sound(e.super?1:3);")
.replace("e.type === 'finish' || e.type === 'awakening'","e.type === 'finish'")
.replace("const y = height * 0.34;","const y = Math.max(142,height * .35);")
.replace("    if (e.type === 'awakening') {\n        sound(1);\n        if (!reduced) zoom = 0.085;\n      }","")
.replace("if (u.broken > f.time || f.freeze > f.time)","if (u.broken > f.time || f.freeze > f.time)");
fs.writeFileSync('battleView.js',t);

