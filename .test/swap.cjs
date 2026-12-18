const fs=require('fs'),read=f=>fs.readFileSync(f,'utf8');
function insert(s,a,b,r){return s.slice(0,s.indexOf(a))+r+'\n'+s.slice(s.indexOf(b,s.indexOf(a)))}
fs.writeFileSync('game.js',insert(read('game.js'),'function award','// Lines overlap',read('.test/award.txt')))
let ui=insert(read('ui.js'),'function home','function dialog',read('.test/handle.txt')).replace('  results = [],','').replaceAll('转盘券','抽卡券')
.replace('十转逐次结算，无保底。','无保底。').replace('  <p>下表左侧','  <p>每次下拉只转一次。选择几倍就消耗几张抽卡券，每条中奖线抽取一项，数量乘以倍率。未中奖也扣券，倍率不影响概率。</p><p>下表左侧')
.replace('转动一次消耗 1 张券。','每转消耗与倍率相同的抽卡券。')
.replace("case 'spin':\r\n      spin(i);","case 'rate':\r\n      multiple=i;$('.controls').innerHTML=controls();")
.replace("case 'spin':\n      spin(i);","case 'rate':\n      multiple=i;$('.controls').innerHTML=controls();")
.replace('    !b ||','    !b || drag ||')
fs.writeFileSync('ui.js',ui)
let css=read('style.css');
css=insert(css,'.loot {','.stages {','');
css=insert(css,'@media (min-aspect-ratio','@media (prefers-reduced-motion','');
css=insert(css,'@media (orientation: portrait)','.strip{height:100%}','');
css=css.slice(0,css.indexOf('@media(orientation:portrait)'));
css=insert(css,'.lever {','.paint,\n'.replace('\n',css.includes('\r\n')?'\r\n':'\n'),'');
fs.writeFileSync('style.css',css.replace('assets/shrine.png','assets/portrait.png'))
