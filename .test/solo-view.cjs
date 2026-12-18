const fs=require('fs');
let t=fs.readFileSync('battleView.js','utf8').replaceAll('\r\n','\n');
function cut(a,b,s=''){let i=t.indexOf(a),j=t.indexOf(b,i);if(i<0||j<0)throw Error(a);t=t.slice(0,i)+s+t.slice(j);}
cut('const battleSheets =','const puppets =',`const battleSheets = [null,null,new Image()];
battleSheets[2].src=portraitSheets.spirits;
`);
t=t.replace('  const tau = Math.PI * 2;','  const tau = Math.PI * 2;\n  const vfx=inkEffects(ctx);');
t=t.replace("    } else if (a) {",`    } else if(a?.ult){
       const dest=spot(a.target),dt=now-a.start;
       const leap=easePhase(dt,.07,.29)-easePhase(dt,.33,.51);
       travel=easePhase(dt,.13,.37)-easePhase(dt,.53,.81);
       const forward=dest.x-p.x;
       switch(u.id){
         case 0:x+=(forward-62)*travel;y+=(dest.y-p.y)*travel-15*leap;break;
         case 1:x+=21*travel;y-=38*leap;break;
         case 2:x+=(forward-81)*travel;y+=(dest.y-p.y)*travel-90*(easePhase(dt,.04,.23)-easePhase(dt,.24,.38));break;
         case 3:x+=(forward+18)*travel;y+=(dest.y-p.y-15)*travel-51*leap;break;
         case 4:x+=(forward-49)*(easePhase(dt,.27,.38)-easePhase(dt,.49,.8));y+=(dest.y-p.y)*travel-61*leap;break;
         case 5:x+=32*travel;y-=24*leap;break;
       }
       clip='skill';t=dt*2/SKILL_DURATION;
    } else if (a) {`);
t=t.replace('      const melee = u.id !== 1 || !a.ult;\n      if (melee) {','      {').replace('(a.ult ? 44 : 12)','12').replace("clip = a.ult ? 'skill' : 'attack';","clip = 'attack';").replace('(a.ult ? 0.36 : 0.29)','0.29').replace('    return { ...p, x, y, clip, t, side, hurt, travel,','    if(clip===\'attack\')t/=.66;\n    return { ...p, x, y, clip, t, side, hurt, travel,');
cut('    if (!u.enemy && isAwake(f)', '    if (!u.enemy && f.guard');
t=t.replace('    if (p.travel > 0.1 && !reduced) {',`    if(clip==='skill'){
      const pal=inkPalette[styleFor[u.id]];
      ctx.save();ctx.translate(x,y);ctx.scale(1,.31);
      ctx.globalAlpha*=Math.sin(clamp01(t/2)*Math.PI);
      vfx.seal(0,0,size*63,t,pal);ctx.restore();
      vfx.glow(x,y-55*size,63,pal[0],.32);
    }
    if (clip==='skill'&&p.travel > 0.1 && !reduced) {`);
cut('  function banner(', '  function effect(e)',`  function showMove(e,t){
    if(t>SKILL_DURATION)return;
    const {id,u}=e,k=styleFor[id],pal=inkPalette[k],a=actor(u);
    const q=clamp01(t/SKILL_DURATION),hit=(t-SKILL_HIT)/.43;
    const pet=e.type==='summon';
    ctx.save();
    if(pet){
      const x=69+easePhase(t,0,.44)*126+easePhase(t,.45,.83)*225;
      const y=height*.72-Math.sin(q*Math.PI)*46;
      ctx.globalAlpha*=easePhase(t,0,.11)*(1-easePhase(t,.55,.82));
      vfx.glow(x,y,89,pal[0],.71);
      drawSpirit(ctx,id,x,y,152,t);
    }else{
      if(!u.hp)puppet(id,a.x,a.y-.08*height,a.size,a.size,'skill',q*2,.61);
      const x=a.x,y=a.y-a.size*58;
      if(t<.52){
        const p=easePhase(t,.04,.38);
        ctx.save();ctx.globalAlpha*=1-easePhase(t,.39,.52);
        if(id===0||id===3)vfx.crescent(x,y,109*a.size,t*6-2,.51,pal,p);
        if(id===4)vfx.bolt(x,y,135,t,pal,2.2);
        if(id===1||id===5)vfx.seal(x,y,68*p,t*3,pal);
        if(id===2)vfx.crescent(x,y+9,73,.7,1,pal,p);
        ctx.restore();
      }
    }
    if(hit>=0){
      for(const target of e.points){
        const {x,y,size}=target;
        vfx.burst(id,x,y-size*51,Math.min(91,66*size),hit);
      }
    }
    ctx.restore();
  }
`);
t=t.replace('      banner(e, t);','      showMove(e, t);').replace("      if (e.target || e.type === 'heal') {",`      if(e.type==='cast'||e.type==='summon'){
         e.points=living(e.id===1||e.id===10?f.units:f.enemies).map(spot);
      }
      if (e.target || e.type === 'heal') {`)
.replace("const r = (strong ? 105 : 65)", "const r = (e.kind==='cut'||e.kind==='enemy'?31:strong?72:49)")
.replace("e.kind === 'awakening' || e.kind === 'radiant'","e.kind === 'awakening'")
.replace("const count = e.kind === 'awakening' ? 10 : 2;","const count=13;")
.replace("const d = (e.kind === 'awakening' ? 86 : 33) + t * 135;","const d=86+t*135;")
.replace("e.kind === 'flame' || (e.kind === 'ult' && e.u.id === 0)","e.kind === 'flame'")
.replace("if (e.kind !== 'burn') {","if (!['burn','ult','pet'].includes(e.kind)) {")
.replace("if (bolt) {","if (bolt&&e.kind!=='ult') {")
.replace("const bolt = ['bolt', 'storm'].includes(e.kind) || (e.kind === 'ult' && e.u.id === 4);","const bolt=['bolt','storm'].includes(e.kind);")
.replace("['radiant', 'awakening'].includes(e.kind)", "e.kind==='awakening'")
.replace("zoom = reduced ? 0 : e.super ? 0.105 : 0.045;","zoom = reduced?0:.034;")
.replace("sound(e.super ? 1 : 3);","battleSound(false,e.id===4||e.id===1);")
.replace("        if (heavy || f.time - lastSound > 0.12)","        if ((heavy&&f.time>lastSound)|| f.time-lastSound>.12)")
.replace("      if (e.type === 'finish' && !reduced)","      if(e.type==='hit'&&e.kind==='awakening'&&!reduced){freeze=.108;shake=9;zoom=.092;}\n      if (e.type === 'finish' && !reduced)")
.replace("    for (const e of fx) effect(e);","    for(const e of fx)if(!e.amount)effect(e);\n    for(const e of fx)if(e.amount)effect(e);");
fs.writeFileSync('battleView.js',t);

