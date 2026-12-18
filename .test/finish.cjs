const fs=require('fs'),read=f=>fs.readFileSync(f,'utf8');
let t=read('test.cjs');
if(!t.includes('const before=s.roster'))fs.writeFileSync('test.cjs',t.slice(0,t.indexOf('const ten='))+read('.test/check-multiple.txt')+'\n'+t.slice(t.indexOf('function fight(')));
fs.writeFileSync('ui.js',read('ui.js').replace('下表左侧是指定一条线命中该类的概率，右侧是命中后获得各项的概率。','类别旁为指定一条线命中该类的概率，图标下为命中该类后获得对应物品的概率。').replace('每条同类三连独立发 1 份奖励','每条同类三连独立抽取一项').replace('每次下拉只转一次。选择几倍就消耗几张抽卡券，每条中奖线抽取一项，数量乘以倍率。','下拉一次只转一盘。选几倍就消耗几张抽卡券，每条线抽中的物品数量乘以倍率。').replace('重复忍者转为专属忍者之魂','新物品先解锁 1 份，其余按重复计算。重复忍者转为专属忍者之魂').replace("case 'full':","case 'full': if(!document.fullscreenEnabled)return toast('浏览器不支持全屏');"))
let css=read('style.css').replace(/^\.(draw|paint|paint:before),\s*$/gm,'').replace(/^\.(paint[^{}]*|left|right|red:after)\s*{[^{}]*}/gm,'');
fs.writeFileSync('style.css',css);
