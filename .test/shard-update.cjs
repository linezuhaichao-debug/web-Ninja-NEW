const fs=require('fs'),read=f=>fs.readFileSync(f,'utf8'),write=(f,value)=>fs.writeFileSync(f,value);
let ui=read('ui.js');
ui=ui.slice(0,ui.indexOf('function record('))+read('.test/payouts.txt')+'\n'+ui.slice(ui.indexOf('function dialog('));
ui=ui.replace('s = JSON.parse(localStorage.getItem(key)) || s;', 'const stored = JSON.parse(localStorage.getItem(key));\n  if (stored) s = migrateInventory(stored);')
.replace('下拉右侧摇杆　每条中奖线奖励 <b>×${multiple}</b>','下拉摇杆　每条线独立抽 <b>${multiple} 次</b>')
.replace('条线　奖励 ×${multiple}','条线　共抽 ${multiple*rewards.length} 次')
.replace('奖励倍率 ×${multiple}', '共抽取 ${multiple*rewards.length} 次')
.replace('用于升级、升星、进阶和强化','用于升级、进阶和强化')
.replace('每条同类三连独立抽取一项，交叉线可共用格子。','同类三连确定奖励类别，交叉线可共用格子。')
.replace('每条线抽中的物品数量乘以倍率。未中奖也扣券，倍率不影响概率。','每条中奖线都在对应类别里独立抽取相应次数，可重复。比如 ×5 命中两条忍者线，共随机抽 10 名忍者。未中奖也扣券，倍率不改变概率。')
.replace('新物品先解锁 1 份，其余按重复计算。重复忍者转为专属忍者之魂，重复通灵兽转为专属通灵玉，重复忍具可用于强化。','首次抽到直接解锁。每次重复忍者或通灵兽转为 1 个同名碎片，只能用于该角色进阶。每件重复忍具转为 1 颗忍具强化石，所有忍具通用。')
.replace("' 阶　通灵玉 ×' + obj.jade","' 阶　专属碎片 ×' + obj.shards")
.replace("'　·　备用 ×' + obj.extra","'　·　忍具强化石 ×' + s.stones")
.replace("  ${Object.keys(s.roster)\n    .map((x) => row(x, names[x] + ' · 忍者之魂 ×' + s.roster[x].soul, '用于对应忍者升星'))", "  ${row(15, '忍具强化石 ×' + s.stones, '所有忍具通用')}\n  ${Object.keys(s.roster)\n    .map((x) => row(x, names[x] + '碎片 ×' + s.roster[x].shards, '仅用于'+names[x]+'进阶'))")
.replace("row(15, names[x] + ' · 通灵玉 ×' + s.pets[x].jade, '用于对应通灵兽进阶')","row(x, names[x] + '碎片 ×' + s.pets[x].shards, '仅用于'+names[x]+'进阶')");
if(ui.includes('.soul'))ui=ui.replace(/  \$\{Object.keys\(s.roster\)\s+\.map\(\(x\) => row\(x, names\[x\] \+ ' · 忍者之魂 .*?\)\)/,"  ${row(15, '忍具强化石 ×' + s.stones, '所有忍具通用')}\n  ${Object.keys(s.roster)\n    .map((x) => row(x, names[x] + '碎片 ×' + s.roster[x].shards, '仅用于'+names[x]+'进阶'))");
write('ui.js',ui);
let doc=read('README.md')
.replace('倍率只影响消耗和中奖数量','倍率只影响消耗和每条中奖线的抽取次数')
.replace('每条同类三连独立抽取一项，再乘以倍率。','每条三连先确定类别，再按倍率在该类里逐次独立随机抽取，可以重复。')
.replace(/^4\. 例如 .*$/m,'4. 例如 ×5 命中一条忍者线，扣 5 张抽卡券并在忍者池抽 5 次，可能抽到赤影、雪樱、雷牙、雷牙、岩藏。若原本没有雷牙，第一次解锁，第二次得到 1 个雷牙碎片。同盘再命中一条通灵兽线，就额外在通灵兽池抽 5 次，不再扣券。')
.replace('使用专属忍者之魂升星','使用同名忍者碎片进阶提升星级')
.replace('使用专属通灵玉进阶','使用同名通灵兽碎片进阶')
.replace('「背包」可以为忍者换装或强化忍具，','每个重复忍者或通灵兽自动转为 1 个同名碎片，不能混用。每件重复忍具自动转为 1 颗忍具强化石，可用于强化任意忍具。「背包」可以为忍者换装或强化忍具，')
.replace('## 开发','旧存档中的忍者之魂、通灵玉按原归属等量转换为同名碎片，所有备用忍具按件合计为忍具强化石。原强化等级和装备关系保留，旧转盘记录不重新发奖。\n\n## 开发');
write('README.md',doc)
