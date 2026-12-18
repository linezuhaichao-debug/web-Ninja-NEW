const fs = require('fs');
function edit(file,run){
 let s=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');
 function change(from,to,replace=''){
   const i=s.indexOf(from), j=to?s.indexOf(to,i+from.length):i+from.length;
   if(i<0||j<0) throw Error(from);
   s=s.slice(0,i)+replace+s.slice(j);
 }
 run(change);
 fs.writeFileSync(file,s);
}
edit("battleUI.js",c=>{
 c('const scrollHints = {','function scrollRow');
 c('   <div class="fieldDraft"', ' </div>');
 c("  const fieldDraft = find('.fieldDraft');\n");
 c("  let shownOptions;\n");
 c('    if (f.options.length) {', "    set(hud['.forecast']", `    if (f.enraged) alert += '　狂暴';
    if (f.guard > f.time) alert += '　减伤';
    if (f.buff > f.time) alert += '　强攻';
    if (f.weak > f.time) alert += '　蝶毒';
`);
 c('    if (shownOptions !== f.options)', '    refreshReels();');
 c('战场上直接选，或点秘卷查看效果。未选次数留到本局结束。',null,'击退一波后自动暂停，选择一卷继续战斗。第六次可选禁术。');
 c('  function openInspection(kind, title, info, content) {', '    menu.innerHTML = ', `  function showDraft() {
    const wave = f.scrolls.length + 1;
    find('.duel').inert = find('.orders').inert = true;
    menu.innerHTML = \`<div class="raidSheet" role="dialog" aria-modal="true" aria-labelledby="draftTitle" aria-describedby="draftHint" tabindex="-1">
      <div class="kicker">第 \${wave} 波　◆　\${stageInfo.name}</div>
      <h2 id="draftTitle">\${wave === 6 ? '禁术现世' : '秘卷三选一'}</h2>
      <p id="draftHint">战斗已暂停，选择一卷后继续</p>
      <div class="choices">\${f.options.map((k) => btn('learn:' + k, scrollRow(k), 'scrollRow')).join('')}</div>
      <div class="ownedScrolls">已习得　\${f.scrolls.map((k) => scrollBook[k][1]).join(' · ') || '暂无'}</div>
    </div>\`;
    menu.hidden = false;
    menu.firstElementChild.focus({ preventScroll: true });
  }
  function closeSheet(trigger) {
    paused = false;
    menu.hidden = true;
    menu.replaceChildren();
    find('.duel').inert = find('.orders').inert = false;
    last = 0;
    find(trigger).focus({ preventScroll: true });
  }
  function openInspection(kind, title, info, content) {
    paused = kind;
    find('.duel').inert = find('.orders').inert = true;
`);
 c('      : f.options.length', '    openInspection(', `      : \`<div class="emptyScrolls">\${art(scrollId)}<strong>尚未习得秘卷</strong>击败本波敌人后，可从三卷中选择一卷。</div>\`;
`);
 c('${picks}');
 c("    if (key === 'learn' &&", "    if (paused) {",`    if (f.phase === 'draft') {
      if (key === 'learn' && chooseScroll(f, arg)) {
        sound(3);
        refresh();
        if (f.phase === 'draft') showDraft();
        else closeSheet(button.disabled ? '.raidPause' : '.spinKey');
      }
      return;
    }
`);
 c("      if (key === 'resume') {", "      if (key === 'retreat'", `      if (key === 'resume') closeSheet(paused === 'pause' ? '.raidPause' : '.bookKey');
`);
 c("        seconds -= slice;\n      }\n      painter.draw(dt * speed);\n      refresh();",null,`        seconds -= slice;
        if (f.phase === 'draft') break;
      }
      painter.draw(dt * speed - seconds);
      refresh();
      if (f.phase === 'draft') showDraft();`);
});
edit('comic.css', c=>{
 c('/* Keep the warning and reward on separate lines above the fighters. */',null,'/* Keep the warning above the fighters. */');
 c('.raidHead:has(.fieldDraft', '.raid .comboCount');
 c('.fieldDraft:not([hidden]) {', '.raid .manaGauge i',`.raid [inert] *,
.raid [inert] *::before,
.raid [inert] *::after {
  animation-play-state: paused !important;
}
`);
});

