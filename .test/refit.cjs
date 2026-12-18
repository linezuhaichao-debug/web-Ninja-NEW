const fs=require('node:fs'),read=f=>fs.readFileSync(f,'utf8');
let t=read('test.cjs').replaceAll('migrateInventory','addGear')
.replace('s.stones, 1','improvement(s,12).have, 1')
.replace('improvement(s, 12).apply()','improvement(s, 12).apply(cross[0].picks[0].copy)')
.replace('s.stones, 0','improvement(s,12).have, 0')
.replace('data.stones, m','improvement(data,13).have, m')
.replace('many.stones, 10','Object.keys(many.equips).length, 12');
t=t.slice(0,t.indexOf('// Legacy conversion'))+read('.test/instance-tests.txt')+'\n'+t.slice(t.indexOf('const loadout ='));
t=t.replace('loadout.stones = 2;','').replace('improvement(loadout, 12).apply()','improvement(loadout, 12).apply(addGear(loadout,12))').replace('improvement(loadout, 13).apply()','improvement(loadout, 13).apply(addGear(loadout,13))');
t=t.replace('assert.ok(improvement(loadout, 12).apply(addGear(loadout,12)));','const weaponCopy=addGear(loadout,12);assert.ok(improvement(loadout,12).apply(weaponCopy));').replace('assert.ok(improvement(loadout, 13).apply(addGear(loadout,13)));','const armorCopy=addGear(loadout,13);assert.ok(improvement(loadout,13).apply(armorCopy));');
fs.writeFileSync('test.cjs',t);
let doc=read('README.md').replace('每件忍具同时归一名忍者使用，转给其他忍者后原槽位会空出，强化等级保留。','每次抽到忍具都增加一件，不同忍者可以同时穿戴同款忍具。每件分别记录等级与装备者。空槽优先选择闲置忍具，也可手动转移已穿戴的忍具。')
.replace('每件重复忍具自动转为 1 颗忍具强化石，可用于强化任意忍具。','同款同级的闲置忍具在背包中合并显示数量。强化时选择另一件闲置的同名忍具，确认后消耗该件和铜钱。已穿戴的忍具不可作为材料。')
.replace(/^旧存档中.*$/m,'本版使用独立的测试存档，首次打开从初始资源开始。');
fs.writeFileSync('README.md',doc);
