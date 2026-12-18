const fs=require('fs');let s=fs.readFileSync('battleView.js','utf8').replaceAll('\r','');
function cut(a,b,v){const i=s.indexOf(a),j=s.indexOf(b,i+1);if(i<0||j<0)throw Error(a);s=s.slice(0,i)+v+s.slice(j)}
s=s.replace('  function actor(u) {',`  const history=new WeakMap();
  function actor(u) {`);
s=s.replace('      travel = 0;', '      air = 0;');
cut('    if (awake) {','    } else if (!u.hp) {',`    if (awake || (u.hp && a?.ult)) {
      const move=awake?f.awake.cast:a;
      const dt=awake?f.awake.elapsed:now-a.start;
      const hit=awake?AWAKEN_HIT:SKILL_HIT, end=awake?AWAKEN_DURATION:SKILL_DURATION;
      const progress=dt/hit;
      const follow=clamp01((dt-hit)/(end-hit));
      clip=awake?'awaken':'skill';
      const contact=awake?AWAKEN_HIT:0.93;
      // Give the strike two readable frames without skipping the follow through.
      const post=easePhase(dt,hit+2/60,end);
      t=dt<hit?progress*contact:contact+(2-contact)*post;
      if(!reduced){
        const dest=spot(move.target||u);
        const close=u.id!==1&&u.id!==5;
        const reach=[75,0,86,62,76,0][u.id]*p.size;
        const launch= u.id===4?0.68:u.id===3?0.46:0.29;
        const dash=easePhase(progress,launch,1);
        const retreat=easePhase(follow,0.24,0.99);
        const travel=dash-retreat;
        const dx=close?dest.x-p.x-reach:13;
        x+=travel*dx;
        if(close)y+=travel*(dest.y-p.y);
        const jump=clamp01((progress-0.22)/0.78);
        const heightLimit=Math.min(height*0.16,[13,12,70,32,62,7][u.id]*(awake?1.18:0.84));
        air=4*jump*(1-jump)*heightLimit;
        if(close) air+=Math.min(21,Math.abs(dx)*0.22+7)*4*retreat*(1-retreat);
        y-=air;
      }
`);
cut("    } else if (a?.ult) {","    } else if (a) {",'');
s=s.replace('      travel = until > 0 ?', '      let travel = until > 0 ?');
s=s.replace('        y += (dest.y - p.y) * travel * laneShift - Math.sin(travel * Math.PI) * 6;',`        air=Math.sin(travel*Math.PI)*6;
        y += (dest.y - p.y) * travel * laneShift - air;`);
cut("      t = Math.max(0, dt - (a.hit - a.start) + 0.29);","    } else if (hurt < 0.25)",`      // Enemy warnings stretch only the anticipation, never restart it.
      const windup=a.hit-a.start-0.17;
      t=until>0.17 ? 0.12*dt/windup : 0.29-until;
`);
s=s.replace('      y -= bounce * 18;', '      air+=bounce*18; y -= bounce * 18;');
s=s.replace('      if (t >= 0.29 && t < 0.29 + 2 / 60) t = 0.29;',`      if (t >= 0.29) t = 0.29+0.37*clamp01((t-0.29-2/60)/(0.37-2/60));`);
s=s.replace('      travel,','      air,');
s=s.replace('function puppet(id, x, y, sz, sy, clip, t, opacity)', 'function puppet(id, x, y, sz, sy, clip, t, opacity, blend)');
s=s.replace('puppets.get(id)(ctx, clip, t);','puppets.get(id)(ctx, clip, t, blend);');
s=s.replace('  function fighter(p) {',`  function transition(p) {
    const prev=history.get(p.u);
    if (prev) {
      if(p.clip==='run')p.t=prev.clip==='run'?(prev.t+(p.x-prev.x)*p.side/(132*p.size)+0.52)%0.52:0;
      if(p.u.enemy&&f.freeze>f.time&&p.clip==='idle')p.t=prev.clip==='idle'?prev.t:0;
      if(prev.clip!==p.clip) {
        prev.blend={clip:prev.clip,t:prev.t,dx:prev.x-p.x,dy:prev.y-p.y,start:f.time};
      }
      if(prev.blend){
        const b=prev.blend;
        b.weight=1-easePhase(f.time-b.start,0,0.095);
        if(b.weight>0){
          p.x+=b.dx*b.weight;p.y+=b.dy*b.weight;p.blend=b;
        }else prev.blend=null;
      }
      prev.x=p.x;prev.y=p.y;prev.t=p.t;prev.clip=p.clip;
    } else history.set(p.u,{x:p.x,y:p.y,t:p.t,clip:p.clip});
    return p;
  }
  function fighter(p) {`);
s=s.replace('    ellipse(x, y + 1, 37 * size, 7 * size, pigment.ink + \'aa\');',`    const footprint=1-0.38*clamp01(p.air/70);
    ellipse(x, y+p.air+1, 37*size*footprint, 7*size*footprint, pigment.ink+'aa');`);
s=s.replace('p.hand = puppet(u.id, x, y, size * side, size, clip, t, 1)', 'p.hand = puppet(u.id, x, y, size * side, size, clip, t, 1,p.blend)');
s=s.replace('.map(actor).sort((a, b)', '.map(actor).map(transition).sort((a, b)');
s=s.replace('    const caster = awake && actors.find','    const caster = awake && awake.cast.slot!==3 && actors.find');
fs.writeFileSync('battleView.js',s);
