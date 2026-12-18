const fs=require('fs');
let s=fs.readFileSync('combatRig.js','utf8').replaceAll('\r','');
let i=s.indexOf("  clip(\n    'run'"),j=s.indexOf('  {\n    const fan',i);
if(i<0||j<0)throw Error();
s=s.slice(0,i)+`  // A half-cycle separates opposite footfalls. Angles for the lower
  // segment are authored in world space to keep the planted sole level.
  const thigh=[-48,-44,-38,-31,7,15,-14,-66,-48];
  const shin=[0,4,11,14,82,95,96,54,0];
  const offset=(track,base,shift=0)=>track.map((_,i)=>track[(i+shift)%8]-base);
  const knee=shin.map((angle,i)=>angle-thigh[i]);
  const runArm=[8,-2,-17,-28,-33,-21,-4,7,8];
  const runBody=[17,19,19,16,17,19,19,16,17];
  clip(
    'run',
    thigh.map((_,i)=>i*0.065),
    {
      body: runBody,
      head: runBody.map((a)=>-a*0.78),
      arm:runArm.map(a=>a+stance.arm),
      hand:runArm.map(a=>stance.hand-a*0.66-5),
      edge:runArm.map((a,i)=>stance.edge-a*0.34-runBody[i]+5),
      offArm:runArm.map(a=>stance.offArm-a*1.1),
      offHand:runArm.map(a=>stance.offHand+a*0.35),
      leg:offset(thigh,-44), foot:offset(knee,55),
      backLeg:offset(thigh,35,4), backFoot:offset(knee,3,4),
      sash:[-6,2,10,6,-6,2,10,6,-6],
      lock:[0,6,11,7,0,6,11,7,0],
    },
    [0,-1,-4,-6,0,-1,-4,-6,0],
  );
`+s.slice(j);
s=s.replace("['low', 'draw', 'split', 'sweep', 'low', 'draw', 'thrust', 'extend', 'rest']","['draw', 'split', 'glide', 'glide', 'draw', 'split', 'sweep', 'extend', 'rest']");
s=s.replace("['fan', 'lift', 'float', 'bloom', 'toss', 'lift', 'fan', 'float', 'rest']","['toss', 'fan', 'float', 'float', 'lift', 'bloom', 'extend', 'fan', 'rest']");
s=s.replace("['cross', 'sky', 'leap', 'leap', 'fall', 'sky', 'low', 'low', 'rest']","['cross', 'sky', 'leap', 'leap', 'sky', 'fall', 'low', 'low', 'rest']");
s=s.replace("['draw', 'glide', 'cross', 'thrust', 'glide', 'split', 'sweep', 'low', 'rest']","['draw', 'cross', 'glide', 'glide', 'split', 'cross', 'sweep', 'low', 'rest']");
s=s.replace("['split', 'lift', 'sky', 'leap', 'fall', 'lift', 'thrust', 'extend', 'rest']","['split', 'lift', 'sky', 'leap', 'leap', 'fall', 'thrust', 'extend', 'rest']");
s=s.replace("['fan', 'cross', 'bloom', 'extend', 'fan', 'lift', 'thrust', 'extend', 'rest']","['fan', 'bloom', 'float', 'float', 'lift', 'bloom', 'extend', 'fan', 'rest']");
s=s.replace("['fan', 'cross', 'bloom', 'extend', 'fan', 'lift', 'thrust', 'extend', 'rest']","['fan', 'bloom', 'float', 'float', 'lift', 'bloom', 'extend', 'fan', 'rest']");
s=s.replace("['fan', 'cross', 'bloom', 'extend', 'fan', 'lift', 'thrust', 'extend', 'rest']","['fan', 'bloom', 'float', 'float', 'lift', 'bloom', 'extend', 'fan', 'rest']");
s=s.replace("['toss', 'bloom', 'fan', 'lift', 'float', 'cross', 'extend', 'fan', 'rest']","['fan', 'bloom', 'float', 'float', 'lift', 'bloom', 'extend', 'fan', 'rest']");
s=s.replace("['cross', 'leap', 'fall', 'low', 'low', 'extend']","['draw', 'sky', 'fall', 'low', 'low', 'extend']");
s=s.replace("['toss', 'float', 'bloom', 'fan', 'lift', 'rest']","['fan', 'float', 'bloom', 'extend', 'fan', 'rest']");
s=s.replace("['fan', 'cross', 'bloom', 'extend', 'fan', 'rest']","['fan', 'lift', 'bloom', 'extend', 'fan', 'rest']");
s=s.replace("if (t <= b.time) return a[prop] + ((b[prop] - a[prop]) * (t - a.time)) / (b.time - a.time);",`if (t <= b.time) {
        // Ease into holds without slowing a swing at intermediate keys.
        const v=(t-a.time)/(b.time-a.time), delta=b[prop]-a[prop];
        const before=keys[i-2], after=keys[i+1];
        const enter=!before||(a[prop]-before[prop])*delta<=0;
        const exit=!after||(after[prop]-b[prop])*delta<=0;
        const smooth=v+v*(1-v)*((exit?v:0)-(enter?1-v:0));
        return a[prop]+delta*smooth;
      }`);
s=s.replace('return (ctx, clip, time) => {','return (ctx, clip, time, blend) => {');
s=s.replace('    for (const b of data.bones) {',`    const prev=blend && tracks[blend.clip];
    for (const b of data.bones) {`);
s=s.replace(`      const r = (-(b.rotation + at(k?.rotate, t, 'angle')) * Math.PI) / 180 + (p?.r || 0);
      const x = b.x + at(k?.translate, t, 'x');
      const y = -b.y - at(k?.translate, t, 'y');`,`      let angle=at(k?.rotate,t,'angle'),x=b.x+at(k?.translate,t,'x'),y=-b.y-at(k?.translate,t,'y');
      if(prev){
        const old=prev.bones[b.name],sample=blend.t, weight=blend.weight;
        const diff=at(old?.rotate,sample,'angle')-angle;
        angle+=(diff-360*Math.round(diff/360))*weight;
        x+=(b.x+at(old?.translate,sample,'x')-x)*weight;
        y+=(-b.y-at(old?.translate,sample,'y')-y)*weight;
      }
      const r=(-(b.rotation+angle)*Math.PI)/180+(p?.r||0);`);
fs.writeFileSync('combatRig.js',s);
