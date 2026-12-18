const fs=require('node:fs');
let ui=fs.readFileSync('ui.js','utf8').replace(/\r\n/g,'\n');
ui=ui.slice(0,ui.indexOf('function openSlot(slot)'))+fs.readFileSync('.test/slot-panel.txt','utf8').trim()+'\n'+ui.slice(ui.indexOf('// The same preview is used'));
ui=ui.replace("case 'slot':\n      openSlot(i);","case 'slot':\n      pickerScroll = 0;\n      openSlot(i);")
.replace("case 'copy':\n      showGear(i);","case 'copy':\n      pickerScroll = $('.candidates').scrollTop;\n      showGear(i);")
.replace("case 'transfer':\n      confirmTransfer(i);","case 'transfer':\n      pickerScroll = $('.candidates').scrollTop;\n      confirmTransfer(i);")
.replace('const picture = `<span class="itemFrame">${art(kind)}${grade(kind)}</span>`;','const picture = `<span class="itemFrame">${art(kind)}${grade(kind)}${count > 1 ? `<span class="stackCount">×${count}</span>` : \'\'}</span>`;')
.replace('      ${count > 1 ? `<span class="stackCount">×${count}</span>` : \'\'}\n','');
fs.writeFileSync('ui.js',ui);
let css=fs.readFileSync('style.css','utf8').replace(/\r\n/g,'\n');
css=css.slice(0,css.indexOf('.compare {'))+fs.readFileSync('.test/slot-panel.css','utf8').trim()+'\n\n'+css.slice(css.indexOf('/* Forge and inventory'));
css=css.replace('.candidate .art {','.itemFrame .art {').replaceAll('.panel:has(.smith, .briefing)', '.panel:has(.smith, .briefing, .candidates)').replace("[data-modal='formation']) {","[data-modal='formation'],[data-modal='candidates']) {");
fs.writeFileSync('style.css',css);

