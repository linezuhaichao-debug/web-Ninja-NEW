'use strict';
// 每项依次为取样编号、弹窗名称、实际底框类和可选的状态切换。短横线前是手册中的起点。
// 按用途分组，保留同一底框的典型状态。全屏详情、战报和短暂文字提示留在逐屏索引。
module.exports = {
  '资料与资源': [
    ['14C', '个人资料', 'accountSheet'],
    ['14R', '游戏设置', 'accountSheet'],
    ['03L-ability', '招式说明', 'accountSheet', () => inspectAbility(0, 0)],
    ['15L', '铜钱用途', 'walletSheet'],
    ['15C', '看广告领红玉', 'walletSheet'],
    ['15R', '抽卡券兑换', 'walletSheet'],
  ],
  '召集与奖励': [
    ['13C', '每日补给', 'suppliesSheet'],
    ['13R', '任务奖励', 'suppliesSheet'],
    ['13L', '转盘概率说明', 'suppliesSheet'],
    ['13L-guide', '玩法图解', 'suppliesSheet', () => turnGuide()],
    ['12L', '召集命中', 'wonSpinSheet'],
    ['12C', '未连线', 'missSpinSheet'],
    ['12R', '转盘记录', 'historySheet'],
    ['12R-replay', '记录回看', 'wonSpinSheet', () => showResult(s.history[0], true)],
  ],
  '忍具养成': [
    ['05C', '选择武器', 'pickerSheet'],
    ['17C', '选择护具', 'pickerSheet'],
    ['05R', '转移忍具', 'pickerSheet'],
    ['06C', '忍具强化', 'trainSheet'],
    ['06C-rank', '忍具升星', 'trainSheet', () => showGear(12, true)],
    ['06R', '确认升星', 'trainSheet'],
  ],
  '出战阵容': [
    ['07C', '出战小队', 'partySheet'],
    ['07R', '调整阵容', 'heroPickSheet'],
    ['16L', '选择通灵兽', 'petPickSheet'],
  ],
  '战斗与秘卷': [
    ['09L', '战斗暂停', 'pause'],
    ['09C', '战斗说明', 'pause'],
    ['09R', '本局秘卷', 'scrolls'],
    ['10R', '尚未习得秘卷', 'scrolls'],
    ['10L', '秘卷三选一', 'draft'],
    ['10C', '禁术现世', 'forbidden'],
    ['09L-tome', '秘卷详情', 'tomeDetail', () => { raidAction('resume'); raidAction('tome', 0); }],
    ['09L-ban', '禁术详情', 'tomeDetail', () => { raidAction('resume'); raidAction('tome', 3); }],
  ],
};
