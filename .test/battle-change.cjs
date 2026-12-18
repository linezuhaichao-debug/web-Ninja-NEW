const fs=require('node:fs');
let ui=fs.readFileSync('ui.js','utf8').replace(/\r\n/g,'\n');
ui=ui.slice(0,ui.indexOf('function battlePage()'))+fs.readFileSync('.test/battle-ui.txt','utf8').trim()+'\n'+ui.slice(ui.indexOf('let replacing;'));
ui=ui.replace("function closeModal() {","function closeModal() {\n  if (modal === 'swap') return showFormation(stage);")
.replace('当前为${names[id]}，选择出战中的忍者可交换位置。','当前为${names[id]}，${id < 6 ? "选择已出战的忍者可交换位置。" : "点击头像选择出战的通灵兽。"}')
.replace("      stage = i;\n      render();","      showFormation(i);")
.replace("      save();\n      closeModal();\n      render();\n      break;\n    }\n    case 'start':","      save();\n      header();\n      showFormation(stage);\n      break;\n    }\n    case 'start':")
.replace('stage = Math.min(5, stage + 1)','stage = Math.min(stages.length-1, stage + 1)').replace('stage = Math.min(s.cleared, 5)','stage = Math.min(s.cleared, stages.length-1)')
fs.writeFileSync('ui.js',ui)
let css=fs.readFileSync('style.css','utf8').replace(/\r\n/g,'\n');
function remove(a,b){const i=css.indexOf(a),j=css.indexOf(b,i);if(i<0||j<0)throw Error(a);css=css.slice(0,i)+css.slice(j)}
remove('.stages {','.boss {')
remove('.formation h3 {','.arena footer {')
remove('.stages {','.boss {')
remove('.squad {','.panel,')
css=css.replaceAll('.detail,\n.formation {','.detail {').replace('.formation,\n.panel {','.panel {').replace('.formation .action,\n.arena footer .action {','.arena footer .action {').replace('.action:disabled,\n.stages button:disabled {','.action:disabled {')
.replaceAll('.panel:has(.smith)',".panel:has(.smith,.briefing)").replace("[data-modal='transfer']) {","[data-modal='transfer'],[data-modal='formation']) {")
fs.writeFileSync('style.css',css)

