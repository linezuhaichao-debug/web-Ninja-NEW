const fs=require('fs');
function edit(file,fn){fs.writeFileSync(file,fn(fs.readFileSync(file,'utf8').replaceAll('\r\n','\n')))}
edit('battleView.js',t=>t.replace("e.points=living(e.id===1||e.id===10?f.units:f.enemies).map(spot);","e.targets=living(e.id===1||e.id===10?f.units:f.enemies);")
.replace("for(const target of e.points){","e.points??=e.targets.map(actor);\n      for(const target of e.points){")
.replace("const {x,y,size}=target;","const {x,y,size}=(id===1||id===10)?actor(target.u):target;")
.replace("      for (const j", "      for (const j")
.replace("const r = (e.kind==='cut'||e.kind==='enemy'?31:strong?72:49)", "const r = (e.kind==='cut'||e.kind==='enemy'?31:strong?72:49)")
.replace("const p = spot(u),","const p = spot(u),")
.replace("    if (hurt < 0.19 && !reduced)", "    if(u.enemy&&u.hp&&now-u.slam<.34&&!reduced){const bounce=Math.sin(Math.PI*(now-u.slam)/.34);x+=bounce*17;y-=bounce*18;}\n    if (hurt < 0.19 && !reduced)")
.replace("        e.pos = actor(e.target || e.u);", "        e.pos = actor(e.target || e.u);\n        if(e.kind==='awakening')e.target.slam=f.time;")
.replace("    if (e.type === 'wave' || e.type === 'finish') {", "    if (e.type === 'wave' || e.type === 'finish') {")
.replace("    if (e.type === 'break') {","    if(e.kind==='awakening'&&t<.5)vfx.burst(e.school,x,cy,91,t*2);\n    if (e.type === 'break') {")
.replace("    if (bolt&&e.kind!=='ult') {","    if (bolt) {")
.replace('    for (const p of actors) fighter(p);','    for (const p of actors) fighter(p);'));
edit('battle.js',t=>t.replace("force = 8)","force = 8,school=u.id)").replace("target, amount, kind, crit","target, amount, kind, crit,school")
.replace("amp,'awakening',92);","amp,'awakening',92,id);")
.replace("  const title = r.triple ? finisher(id) : slotSkill(id);","  const title=slotSkill(id);"));
edit('cinematics.js',t=>t.replace('6,7,1,5','6,7,8,5')
.replace("['#117abb','#58f0ff','#d5fffd'],","['#117abb','#58f0ff','#d5fffd'],['#03ac94','#72ffcf','#edfff5'],")
.replace('if(k===0||k===6){\n      for(let j=0;j<13;j++){',`if(k===0||k===6){
      for(let j=0;j<13;j++){`)
.replace("const v=j/12-.5,dx=x+r*v*1.5,dy=y+r*.39;","const v=j/12-.5,dx=x+r*v*1.5,dy=y+r*(.39-.64*v*v-.22*t);")
.replace("      c.fillStyle=j%3?pal[0]+'b0':pal[1]+'bd';c.fill();","      const fill=c.createLinearGradient(dx,dy-h,dx,dy+2);fill.addColorStop(0,pal[j%2]+'da');fill.addColorStop(.73,pal[j%2]+'a2');fill.addColorStop(1,pal[0]+'00');c.fillStyle=fill;c.fill();")
.replace('const x=190+amount*dx,y=center+140-lift*amount;','const x=181+amount*dx*.67,y=center+140-lift*amount;')
.replace('const size=2.27+amount*(.34*phase+.39*snap-.32*soar);','const size=2.25+amount*(.3*phase+.27*snap-.32*soar);')
.replace("}else if(k===4){\n       for(let j=-2;",`}else if(k===8){
       for(let j=0;j<7;j++){
         const a=j*fullTurn/7+v;
         fx.crescent(x,y,r*(.76+j*.065),a,.44,pal,s);
         fx.glow(x+Math.cos(a)*176,y+Math.sin(a)*148,24,pal[1]);
       }
     }else if(k===4){
       for(let j=-2;`)
.replace('if(k===0||k===6||k===3||k===5){',`if(id===7){
         for(let j=-1;j<=1;j++)fx.crescent(186,y+j*39,254,-.85,.21,pal,easePhase(q,.03,.42));
       }else if(k===0||k===6||k===3||k===5||k===8){`)
.replace("if(id<6&&battleAtlas.naturalWidth){","if(id<6&&battleAtlas.naturalWidth){")
.replace("}else if(id>=7)drawSpirit(c,id,x,y-132,302+snap*73,t);",`}else if(id>=7){
     const swoop=amount*(easePhase(t,.23,.76)-easePhase(t,1.05,1.38));
     drawSpirit(c,id,x+16-32*swoop+25*snap,y-125-swoop*(id===11?74:33),297+snap*59,t);
   }`));
edit('battleUI.js',t=>t.replace("function action(key, i, arg) {","function action(key, i, arg) {")
.replace("heroes[u.id][3] + '</p>'","heroes[u.id][3] + '<br>觉醒技 · '+finisher(u.id)+'</p>'")
.replace("${petInfo(f.pet)[2]}</p>","${petInfo(f.pet)[2]}<br>觉醒技 · ${finisher(f.pet)}</p>"));
edit('README.md',t=>t.replace(/- 三个相同头像合成.*\n/,'- 三连由对应忍者或通灵兽单独施放一次觉醒技。全屏演出持续 2 秒，期间暂停敌我动作、转盘、查克拉和战斗时钟。演出结束时对每个敌人结算一次伤害，随后恢复普通战斗。普通技能直接在战场上表演，不显示技能横幅。\\n'.replace('\\n','\n')).replace('长明延长觉醒时间','破晓增强觉醒技的伤害和治疗').replace('秘卷和觉醒随本局结束清除','秘卷和转动次数随本局结束清除').replace('和 8 组动作','，每名忍者有 9 组动作，包含各自独立的技能和觉醒关键帧').replace('battleView.js 负责角色、特效和声音','battleView.js 负责战场角色和声音，cinematics.js 负责技能特效和全屏演出'));

