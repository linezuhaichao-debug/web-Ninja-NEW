const fs=require('fs');
let t=fs.readFileSync('.test/raid-e2e.cjs','utf8');
t=t.replace("await c('starter:1');","assert.equal(await p.locator('.starterPick').count(),0);").replace("await c('starter:0');","").replace("p.locator('.charged')","p.locator('.spinKey:enabled')").replace("await c('skill:0');","await c('battleSpin');");
t=t.slice(0,t.indexOf(" if(wave%3"))+t.slice(t.indexOf(" await p.locator('.choices').waitFor"));
t=t.replace('await p.waitForTimeout(350);console.log(wave', "await p.waitForTimeout(350);assert.equal(await p.locator('.choices button').count(),3);console.log(wave");
fs.writeFileSync('.test/slot-e2e.cjs',t);
let css=fs.readFileSync('style.css','utf8').replace('.scrollRow {\n  display: flex;', '.scrollRow {\n  display: flex;\n  justify-content:flex-start;')
.replace('center/8.33% 100% repeat-x','left center/8.33333% 100% repeat-x');
fs.writeFileSync('style.css',css);
let read=fs.readFileSync('README.md','utf8');
read=read.slice(0,read.indexOf('- 开战前选择'))+`- 战斗开局没有秘卷，三名忍者自动普攻。前排优先承伤，敌人出招前有红圈和预警。全队共用一条查克拉，每次普攻击中增加 12.5 点。每满 100 点获得一次转动，多余查克拉和未用次数跨波保留。战斗转盘不消耗抽卡券，也不计入抽卡任务。
- 点击「转动」启动下半屏的一行三格老虎机。每格独立出现一名出战忍者或出战通灵兽的头像（各 22%），或万能星（12%）。星复制从左往右第一个非星头像，三星按前排结算。普通结果从左到右逐格释放技能，双头像释放两次，倒下的忍者也能以分身响应。
- 三个相同头像合成一次该角色的觉醒大招，命中后全队觉醒 10 秒。觉醒普攻加速、增伤并追加范围攻击。觉醒期间停下的下一组普通结果全部使用强化技能，三连再次施放大招并刷新觉醒时间。计时以战斗时间为准，清场、选卷、暂停都不消耗时间，尚未放完的技能可延续到下一波。
- 点「自动转」让转盘有次数就转，点「1×」切换二倍速。点暂停键或「秘卷」可以查看队员生命、技能、规则、当前秘卷和觉醒统计，也可撤退。
- 每关 10 波。第 3、6、10 波有大型敌人，击空金色韧性条可以打断攻击并提高伤害。最终敌人半血时进入狂暴。前 9 波结束后各有一次秘卷三选一，第 6 波后可选禁术。星引提高万能星概率，长明延长觉醒时间，双生强化重复技能。选卷进入下一波时存活队员回复最大生命的 18%，倒下队员以 28% 生命复起。
`+read.slice(read.indexOf('- 战斗中途刷新'));
fs.writeFileSync('README.md',read.replace('秘卷和觉醒盘','秘卷和战斗转盘'));

