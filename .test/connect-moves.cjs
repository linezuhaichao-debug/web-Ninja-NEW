const fs = require('node:fs');
let s=fs.readFileSync('battleView.js','utf8').replaceAll('\r','');
function cut(start,end,insert=''){
 let i=s.indexOf(start), j=s.indexOf(end,i+1);if(i<0||j<0)throw Error(start);s=s.slice(0,i)+insert+s.slice(j)
}
cut('const battleSheets =','const puppets =');
s=s.replace('  const vfx = inkEffects(ctx);','  const vfx = inkEffects(ctx);\n  const spirit = spiritPainter(ctx, vfx, reduced);');
cut("    if (clip === 'skill' || clip === 'awaken') {","    p.hand = puppet",`    if (!u.enemy && u.hp && f.buff > f.time) {
      const tip = y - 77 * size;
      for(let i=0;i<2;i++) {
        const off=tip+i*6;
        vfx.shape([[x-37,off],[x-29,off-6],[x-21,off],[x-21,off+4],[x-29,off-1],[x-37,off+4]],pigment.gold);
      }
    }
`);
s=s.replace('    if (u.enemy && u.hp) {\n      const yy',`    if (u.enemy && u.hp) {
      if (f.freeze>f.time) vfx.spires(x,y,31*size,1,inkPalette[7],true);
      const yy`);
cut('  function showMove(e, t) {','    if (e.type === \'finish\') {',`  function showMove(cast, t, actors) {
    const big = cast.super, hit = big ? AWAKEN_HIT : SKILL_HIT, end = big ? AWAKEN_DURATION : SKILL_DURATION;
    if (t < 0 || t >= end) return;
    const {id,u}=cast;
    const allies=actors.filter(p=>!p.u.enemy && p.u.hp);
    const foes=actors.filter(p=>p.u.enemy && p.u.hp);
    const focus=foes.find(p=>p.u===cast.target) || foes[0];
    if (cast.slot === 3) {
      spirit(cast,t,height,foes,allies,focus);
    } else {
      const caster=actors.find(p=>p.u===u);
      const phase=t<hit?t/hit:1+(t-hit)/(end-hit);
      if (!u.hp && !big) {
        const ghost={...caster,x:u.x,y:spot(u).y-0.08*height};
        ghost.hand=puppet(id,ghost.x,ghost.y,ghost.size,ghost.size,'skill',t*2/end,0.68);
        if(ghost.hand)vfx.ninjaMove(id,ghost,foes,allies,phase,big,reduced);
      } else if(caster?.hand) vfx.ninjaMove(id,caster,foes,allies,phase,big,reduced);
    }
    if(t>=hit && (id===1||id===10)) for(const p of allies)vfx.recovery(p,t-hit,reduced);
  }
  function effect(e, actors) {
    const t = f.time - e.at;
    if (e.type === 'cast' || e.type === 'summon') {
      showMove(e.cast,t,actors);
      return;
    }
`);
cut("    if (e.kind === 'awakening' && t < 0.5)", "    if (e.type === 'break')", `    const technique=e.kind==='pet'||e.kind==='ult'||e.kind==='awakening';
    if(technique) vfx.castHit(e.school,x,cy,size,t,e.kind==='awakening',reduced);
`);
s=s.replace("} else if (e.type === 'hit' && t < 0.36)","} else if (!technique && e.type === 'hit' && t < 0.36)");
s=s.replace("if (!melee && !['burn', 'ult', 'pet'].includes(e.kind))","if (!melee && e.kind!=='burn')");
s=s.replace('      e.at = f.time;', '      e.at ??= f.time;');
cut("    if (caster) {\n      let origin", "    fx = fx.filter", `    if (awake) showMove(awake.cast,awake.elapsed,actors);
`);
s=s.replaceAll(') effect(e);',') effect(e,actors);');
fs.writeFileSync('battleView.js',s);

