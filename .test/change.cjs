const fs=require('node:fs')
let s=fs.readFileSync('ui.js','utf8').replace(/\r\n/g,'\n')
function sub(a,b){if (!s.includes(a))throw Error(a);s=s.replaceAll(a,()=>b)}
function block(a,b,t){const p=s.indexOf(a),q=s.indexOf(b,p+1); if(p<0||q<0)throw Error(a);s=s.slice(0,p)+t+s.slice(q)}
block("const icon =", "const btn =",`function icon(i, item = false) {
  const extra = item && (i === 7 || (i >= 14 && i < scrollId));
  const index = !item ? i : extra ? (i === 7 ? 8 : i - 14) : i === scrollId ? 14 : i === nightBoss ? 7 : i;
  const cols = extra ? 3 : 4;
  const step = 100 / (cols - 1);
  return \`<i aria-hidden="true" class="\${extra ? 'item more' : item ? 'item' : 'icon'}" style="background-position:\${(index % cols)*step}% \${Math.floor(index / cols)*step}%"></i>\`;
}
const art = (id) => \`<div class="art q\${quality[id] ?? 'none'}">\${icon(id, true)}</div>\`;
const grade = (id) => \`<span class="grade q\${quality[id]}" aria-label="\${qualityNames[quality[id]]}色品质">\${qualityNames[quality[id]]}</span>\`;
`)
sub('pets[id - 8]', 'petInfo(id)')
sub('pets[pet - 8]', 'petInfo(pet)')
sub('if (i >= 8) s.pet = i;', 'if (ids[1].includes(i)) s.pet = i;')
sub("row(14, '修行卷轴", "row(scrollId, '修行卷轴")
sub("if (page === 0) return showDetail();\n  }", "if (page === 0) return openSlot(slotOf(previous));\n  }\n  if (modal === 'candidates') return showDetail();")
sub("if (modal === 'gear') {\n    inspectedGear = null;", "if (modal === 'gear') {\n    const previous = inspectedGear;\n    inspectedGear = null;")
sub('class="pick ${first', 'class="pick q${quality[id]} ${first')
sub('图标下为命中该类后获得对应物品的概率。</p>', '图标下为命中该类后每次抽到该项的概率。</p><div class="tierOdds">${qualityNames.map((name,i)=>\`<div class="q\${i}">\${name}<b>\${qualityOdds[i]}%</b></div>\`).join(\'\')}</div><p>三类奖池的品质概率相同，同品质内各项平分概率。</p>'.replaceAll('\\',''))
sub('<div>${art(x)}${names[x]}<b>', '<div class="q${quality[x]}">${art(x)}<span>${names[x]}</span><b>')
sub('art(kind) +\n      `<strong>', 'art(kind) + grade(kind) +\n      `<strong>')
sub("'tile ' + (chosen", "'tile q' + quality[kind] + ' ' + (chosen")
sub('<b>${sub}</b>', '<b>${grade(id)} ${sub}</b>')
sub('<strong>${caption}</strong>', '<strong>${filled ? grade(s.equips[id].kind) : ""} ${caption}</strong>')
sub('function gearStacks(keys, preferred = null)', 'function gearStacks(keys)')
sub('    if (id === preferred) stack.id = id;\n','')
block("function openSlot(slot)", "function gearDetail(id)", `function openSlot(slot) {
  const {type,stat}=gearSlots[slot];
  const current=equippedItem(s,selected,slot);
  const bonus=current==null ? 0 : gearValue(s,current);
  const order=(id)=>id===current ? 0 : s.equips[id].owner==null ? 1 : 2;
  const stacks=gearStacks(slotItems(s,slot)).sort((a,b)=>order(a.id)-order(b.id)||gearValue(s,b.id)-gearValue(s,a.id));
  const rows=stacks.map(({id,count})=>{
    const {kind,lv,owner}=s.equips[id];
    const value=gearValue(s,id);
    const diff=value-bonus;
    const change=diff===0?'':\`<span class="\${diff>0?'gain':'loss'}">\${diff>0?'↑':'↓'}\${Math.abs(diff)}</span>\`;
    const status=id===current?'当前装备':owner==null?'闲置'+(count>1?' ×'+count:''):names[owner]+'装备中';
    const action=id===current?btn('wear:'+id,'卸下','action'):owner==null?btn('wear:'+id,current==null?'装配':'替换','action red'):btn('copy:'+id,'转移','action');
    return \`<div class="candidate q\${quality[kind]} \${id===current?'worn':''}">
       \${btn('copy:'+id,art(kind)+\`<span><strong>\${grade(kind)} \${names[kind]} +\${lv}</strong><span>\${stat} +\${value} \${change}</span><small>\${status}</small></span>\`,'candidateInfo')}
       \${btn('copy:'+id,'养成','inspect')}\${action}
       </div>\`;
  }).join('');
  dialog('candidates','选择'+type,\`<div class="compare"><b>\${names[selected]}</b><span>当前\${type}加成　\${stat} +\${bonus}</span></div><div class="candidates">\${rows||'<p>暂无'+type+'，可通过转盘获得</p>'}</div>\`);
}
`)
block("  let action = '',\n    choices = '';", "  return `<div class=\"detail gearDetail", `  let action = '';
  if (page === 0) {
    const current = equippedItem(s, selected, slot);
    const label = owner === selected ? '卸下' : (owner != null ? '转给' : current == null ? '装备给' : '换给') + names[selected];
    action = btn('wear:' + id, label, 'action');
  }
`)
sub('<b>${type}　强化', '<b>${grade(kind)} ${type}　强化')
sub('    ${choices}\n','')
sub("      inspectedGear = i;\n      $('.panel .content').innerHTML = gearDetail(i);","      showGear(i);")
block("    case 'wear':", "    case 'stage':",`    case 'wear': {
      if (page !== 0 || !['gear','candidates'].includes(modal) || !s.equips[i]) return;
      const remove = s.equips[i].owner === selected;
      if (!setEquipment(s, selected, slotOf(i), remove ? null : i)) return;
      save();
      header();
      inspectedGear = null;
      $('#toast').classList.remove('show');
      showDetail();
      break;
    }
`)
fs.writeFileSync("ui.js",s)

