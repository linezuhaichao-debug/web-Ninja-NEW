const fs=require('fs');let s=fs.readFileSync('ui.js','utf8').replace(/\r\n/g,'\n')
function cut(a,b,t=''){const i=s.indexOf(a),j=s.indexOf(b,i);if(i<0||j<0)throw Error(a);s=s.slice(0,i)+t+s.slice(j)}
cut('function upgrade(', 'function loadout(')
cut('function detail(', '// Only identical',fs.readFileSync('.test/profile-ui.txt','utf8').trim()+'\n')
cut("function showDetail() {\n  if (selected >= 12)",'function refreshDetail()')
s=s.replace("  $('.panel .content').innerHTML = modal === 'gear' ? gearDetail(inspectedGear) : detail(selected);","  if(modal==='gear') $('.panel .content').innerHTML=gearDetail(inspectedGear);else changeProfileTab(profileTab);")
.replace("    case 'select':","    case 'profile':changeProfileTab(i);break;\n    case 'backProfile':returnProfile();break;\n    case 'viewFigure':toggleFigure();break;\n    case 'select':\n      profileTab=0;")
.replace("modal !== 'fight') closeModal();","modal !== 'fight') modal==='detail'?returnProfile():closeModal();")
.replace('class="row">${art(id)}<b>${n}', 'class="row">${id===scrollId?art(id):fragment(+id)}<b>${n}')
fs.writeFileSync('ui.js',s)

