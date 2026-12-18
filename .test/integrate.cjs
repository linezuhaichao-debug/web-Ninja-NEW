const fs=require('fs');
const edit=(file,fn)=>fs.writeFileSync(file,fn(fs.readFileSync(file,'utf8').replaceAll('\r\n','\n')));
const replaceRange=(str,start,end,value)=>{if(str.indexOf(start)<0||str.indexOf(end,str.indexOf(start))<0)throw Error(start);return str.slice(0,str.indexOf(start))+value+str.slice(str.indexOf(end,str.indexOf(start)));};
edit('index.html',t=>t.replace('    <script src="ui.js">', ['combatRig','battle','battleView','battleUI'].map(file=>'    <script src="'+file+'.js"></script>\n').join('')+'    <script src="ui.js">'));
edit('bundle.cjs',t=>t.replace("file === 'motion.js'","file === 'motion.js'||file==='battleView.js'"));
edit('build-font.ps1',t=>t.replace('ui.js,game.js,index.html','ui.js,game.js,battle.js,battleUI.js,battleView.js,index.html'));
edit('ui.js',t=>{
 t=replaceRange(t,'  fight,','  toastTimer,','  raidAction,\n');
 t=t.replace('fmt(enemy.hp)','fmt(waveHealth(index,10))').replace('守关敌人','十波守关').replace('点击头像更换成员或交换站位，前排优先承伤','点头像调整阵容，前排优先承伤。选一卷起手秘术。</p>\n    <div class="starterPick">${starterButtons()}</div><p hidden>').replace('<p hidden></p>','').replace('通灵值 <b>3</b>','通灵值 <b>100</b>');
 t=replaceRange(t,'const bar = (n, max)','function navigate(i)',`function endRaid(f) {
  raidAction=null;
  const r=settle(s,f);
  if(r){save();sound(1);stage=Math.min(stages.length-1,f.index+1);}
  dialog('end','战斗'+f.over,
    \`<p>\${stages[f.index].name}　·　第 \${f.wave} 波</p>
    <div class="raidStats">最高 \${f.record} 连击　累计伤害 \${fmt(f.total)}<br>奥义 \${f.casts} 次　秘卷 \${f.scrolls.length} 卷</div>
    \${r ? \`<div class="bank">\${icon(7)}\${r.first?'首次通关':'通关奖励'}</div><p>抽卡券 ×\${r.tickets}　卷轴 ×\${r.scrolls}　铜钱 ×\${r.gold}\${r.first?'　红玉 ×100':''}</p>\`:'<p>试试前排岩藏，抓准敌人蓄力时开启不动阵。</p>'}
    <footer>\${btn('close','返回关卡','action')}\${btn(r?'nextRaid':'nav:0',r?(stage===f.index?'再战一次':'挑战下一关'):'培养忍者','action red')}</footer>\`);
}
`);
 t=t.replace('  switch (action) {',"  if(modal==='fight')return raidAction(action,i,arg);\n  switch (action) {");
 t=replaceRange(t,"    case 'start':","  }\n});\ndocument.addEventListener('keydown'",`    case 'starter':
      initialScroll=starters[i];
      $('.starterPick').innerHTML=starterButtons();
      break;
    case 'nextRaid':
      render();
      showFormation(stage);
      break;
    case 'start':
      modal='fight';
      raidAction=battleUI(startFight(s,stage,initialScroll),endRaid);
      break;
`);
 return t;
});
edit('style.css',t=>{
 t=replaceRange(t,'.boss {\n  gap: 2rem;','@media (prefers-reduced-motion: reduce)','');
 t=replaceRange(t,'.arena {\n  background:', '.strip {','');
 t=replaceRange(t,'.arena {\n  padding: 1.3rem','@media (max-aspect-ratio: 1/2)','');
 t=replaceRange(t,'.boss {\n  gap: 1rem;', '.panel,','');
 return t.replace('.backdrop,\n.arena {','.backdrop {').replace('.boss,\n','').replace('.round,\n.units,\n','');
});
