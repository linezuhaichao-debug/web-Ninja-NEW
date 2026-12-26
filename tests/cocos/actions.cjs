'use strict';
// 在仓库根执行 node tests/cocos/actions.cjs。原版固定为根目录 index.html，COCOS_WEB_MOBILE 可指定构建目录。
// 默认串行验证 390×844 和 360×640。REVIEW_WIDTH=360 可单跑一档，ACTIONS=gear,defeat 可按路线重跑。
// 完整日志及命令覆盖写至 cocos/local/actions-<宽度>{,-coverage}.json。单项重跑另存 -partial.json。
const fs = require('node:fs');
const assert = require('node:assert/strict');
const sheet = name => name + '/Border/Sheet/';
const nav = (tap, i) => tap('nav:' + i,'Dock/Tab' + i);

/** @param ui 同档双端。@returns 无。确认订单、重复领取、前往补给和关卡的返回路径。 */
async function wallet({tap,restart,quantity}) {
  const money = sheet('WalletDialog'), daily = sheet('Supplies'), tasks = sheet('Tasks');
  await tap('wallet:1','Header/ruby');
  await tap('daily', money+'Daily');
  await tap('claim',daily+'Daily');
  await tap('claim',daily+'Claimed',{disabled:true});
  await tap('tasks',daily+'Tasks');
  for (const i of [0,1]) await tap('task:'+i,tasks+'Claim'+i);
  await tap('task:0',tasks+'Claim0',{disabled:true});
  await tap('task:2',tasks+'Claim2',{disabled:true});
  await tap('close',tasks+'Close');
  await tap('daily','Cabinet/daily');
  await tap('close',daily+'Close');
  await tap('wallet:2','Header/ticket');
  for (const value of ['','0','-1','1.5','2e0','999','2']) await quantity(value);
  await tap('ticketMax',money+'Max');
  await tap('ticketStep:-1',money+'Minus');
  await tap('ticketStep:1',money+'Plus');
  await tap('buy',money+'Exchange');
  await tap('buy',money+'Exchange',{disabled:true});
  await tap('daily',money+'Daily');
  await tap('close',daily+'Close');
  await restart();
  await tap('wallet:0','Header/coin');
  await tap('nav:4',money+'Go');
  await nav(tap,2);
}

/** @param ui 同档双端。@returns 无。变更选项、按倍率切换、播放历史、验证回看不入账。 */
async function records({tap}) {
  const player = sheet('Player'), history = sheet('History'), odds = sheet('Odds'), settings = sheet('Settings');
  await tap('settings','Header/Settings');
  await tap('sound',settings+'Sound');
  await tap('sound',settings+'Sound');
  await tap('full',settings+'Full',{delay:210});
  await tap('full',settings+'Full',{delay:210});
  await tap('close',settings+'Close');
  await tap('player','Header/Profile');
  await tap('tasks',player+'Tasks');
  await tap('close',sheet('Tasks')+'Close');
  await tap('player','Header/Profile');
  await tap('history',player+'History');
  await tap('record:0',history+'Records/List/Draw0/Details');
  await tap('close',sheet('Result')+'Done');
  await tap('close',history+'Close');
  for (const n of [10,5,2,1]) await tap('rate:'+n,'Cabinet/Rates/Rate'+n);
  await tap('pool','Cabinet/pool');
  for (let i=0;i<2;i++) await tap('guide',odds+'Jump',{delay:340});
  await tap('history',odds+'Log');
  await tap('close',history+'Close');
}

/** @param ui 同档双端。@returns 无。逐个进入十一位角色，比较面板状态、两招说明和养成后的整份存档。 */
async function collection({tap}) {
  const ability = sheet('Profile/Ability');
  for (const tab of [0,1]) {
    await nav(tap,tab);
    const info = 'Profile/Controls/Info/' + (tab ? 'PetSheet/' : '');
    for (const id of tab ? [7,8,9,10,11] : [0,1,2,3,4,5]) {
      await tap('select:'+id,'Character'+id);
      await tap('viewFigure','Profile/Zoom');
      if (id===0 || id===8) {
        await tap('pose','Profile/Pose');
        await tap('pose','Profile/Pose');
      }
      await tap('backProfile','Profile/Back');
      await tap('ability:0',info+'Skill');
      await tap('ability:1',ability+'Awaken');
      await tap('close',ability+'Close');
      if (!tab && !id) {
        await tap('profile:1',info+'Tab1');
        await tap('upgrade:0',info+'Grow');
      }
      if (id===0 || id===8) {
        await tap('profile:2',info+(tab?'Tab1':'Tab2'));
        await tap('upgrade:1',info+'Grow');
        await tap('profile:0',info+'Tab0');
      }
      if (id===9) await tap('pet:9',info+'Tab2');
      await tap('backProfile','Profile/Back');
    }
  }
}

/** @param ui 同档双端。@returns 无。验证取消、转移、卸下、翻页、切换材料和真实消耗的副本编号。 */
async function gear({tap,swipe}) {
  const info = 'Profile/Controls/Info/', row = sheet('Profile/Equip')+'Items/List/Row12/';
  await nav(tap,0);
  await tap('select:1','Character1');
  await tap('profile:3',info+'Tab3');
  await tap('slot:0',info+'Slot0');
  await tap('copy:12',row+'Train');
  await tap('close',sheet('Profile/Train')+'Close');
  await tap('transfer:12',row+'Wear12');
  await tap('close',sheet('Profile/Transfer')+'Cancel');
  await tap('transfer:12',row+'Wear12');
  await tap('wear:12',sheet('Profile/Transfer')+'Accept');
  await tap('slot:0',info+'Slot0');
  await tap('wear:12',row+'Wear12');
  await tap('slot:1',info+'Slot1');
  await tap('close',sheet('Profile/Equip')+'Close');
  await tap('backProfile','Profile/Back');
  await nav(tap,3);
  await tap('shelf:1','Bag/Idle/Next',{delay:330});
  await tap('shelf:-1','Bag/Idle/Prev',{delay:330});
  // 两端横滑不得绕回另一端，箭头则允许循环。每一手都核对当前可见的所有忍具实例号。
  await swipe(-1);
  await swipe(1);
  await swipe(-1);
  await tap('shelf:-1','Bag/Idle/Prev',{delay:330});
  await swipe(1);
  await tap('shelf:1','Bag/Idle/Next',{delay:330});
  await tap('bag:1','Bag/Materials');
  await tap('player','Header/Profile');
  await tap('tasks',sheet('Player')+'Tasks');
  await tap('close',sheet('Tasks')+'Close');
  await tap('bag:0','Bag/Gear');
}

/** @param ui 同档双端。@returns 无。保留相同起始装备，分别检查强化、升星返退和消耗。 */
async function forge({tap}) {
  const train = sheet('Bag/Train'), copies = sheet('Bag/Copies');
  await nav(tap,3);
  await tap('select:12','Bag/Worn/Gear12');
  await tap('upgrade:0',train+'Upgrade');
  await tap('forgeTab:1',train+'Star');
  await tap('upgrade:1',train+'Upgrade');
  await tap('close',copies+'Cancel');
  await tap('upgrade:1',train+'Upgrade');
  await tap('material:16',copies+'Choices/List/Gear16');
  await tap('consume:16',copies+'Accept');
  await tap('forgeTab:0',train+'Level');
  await tap('close',train+'Close');
}

/** @param ui 通关后的同档双端。@returns 无。检查六关侦查内容、余下三个任务、十万铜钱与大额订单。 */
async function maps({tap,quantity}) {
  await tap('player','Header/Profile');
  await tap('tasks',sheet('Player')+'Tasks');
  for (const i of [2,3,4]) await tap('task:'+i,sheet('Tasks')+'Claim'+i);
  await tap('close',sheet('Tasks')+'Close');
  await tap('wallet:2','Header/ticket');
  await quantity('90000000000000');
  await quantity('10000');
  await tap('buy',sheet('WalletDialog')+'Exchange');
  await tap('close',sheet('WalletDialog')+'Close');
  await nav(tap,4);
  for (let i=0;i<6;i++) {
    await tap('stage:'+i,'Stage'+i);
    await tap('scout',sheet('Formation')+'Scout');
    await tap('close',sheet('Formation')+'Close');
  }
}

/** @param ui 同档双端。@returns 无。分别验证队内换位、替补、取消和通灵兽独立出战。 */
async function battle({tap}) {
  const formation=sheet('Formation'), swap=sheet('Swap'), pause=sheet('Battle/Pause');
  await nav(tap,4);
  await tap('stage:0','Stage0');
  await tap('scout',formation+'Scout');
  await tap('scout',formation+'Scout');
  for (const [slot,old,id,cancel] of [[0,2,0,false],[1,2,3,false],[2,1,4,true],[3,8,9,false]]) {
    await tap('swap:'+old,formation+'Slot'+slot);
    await tap('replace:'+id,swap+'Grid/List/Choose'+id);
    if (cancel) await tap('close',swap+'Close');
    else await tap('confirmTeam',swap+'Confirm');
  }
  await tap('start',formation+'Start',{after: native => native.wait('Battle/Deck/Spin')});
  await tap('tome:0','Battle/Deck/Tome0');
  for (const i of [1,2,3,0]) await tap('tome:'+i,'Battle/Tome/Tome'+i);
  await tap('resume','Battle/Tome/Resume');
  for (const key of ['speed','speed','auto','auto','pause']) await tap(key,'Battle/Hud/'+key[0].toUpperCase()+key.slice(1));
  await tap('inspect:rules',pause+'Info3');
  await tap('inspect:team',pause+'Info2');
  const row = pause+'Lineup/List/Member0/';
  await tap('summary',row+'Summary',{selector:'.memberRow:first-child summary'});
  await tap('ability:0',row+'Basic',{selector:'.memberRow:first-child [data-do="ability:0"]'});
  await tap('ability:1',sheet('Battle/Pause/Ability')+'Awaken');
  await tap('close',sheet('Battle/Pause/Ability')+'Close');
  await tap('summary',row+'Summary',{selector:'.memberRow:first-child summary'});
  await tap('resume',pause+'Resume');
  await tap('pause','Battle/Hud/Pause');
  await tap('retreat',pause+'Retreat');
}

/** @param ui 同档双端。@returns 无。自然推进至每次选卷及首通，未改写帧和战斗进度。 */
async function victory({tap,fixRolls,awaitFight}) {
  await fixRolls();
  await nav(tap,4);
  await tap('stage:0','Stage0');
  await tap('start',sheet('Formation')+'Start',{after:native=>native.wait('Battle/Deck/Spin')});
  await tap('speed','Battle/Hud/Speed');
  await awaitFight('spin');
  await tap('battleSpin','Battle/Deck/Spin');
  for (let i=0;i<4;i++) {
    const command = await awaitFight('draft');
    await tap('scrolls','Battle/Draft/Owned');
    await tap('resume',sheet('Battle/Draft/Scrolls')+'Resume');
    await tap(command,'Battle/Draft/Pick0/Learn');
    await tap('tome:'+i,'Battle/Deck/Tome'+i);
    await tap('resume','Battle/Tome/Resume');
  }
  await awaitFight('end');
  await tap('nextRaid','Battle/Report/Next');
  await tap('close',sheet('Formation')+'Close');
}

/** @param ui 同档双端。@returns 无。初级队伍进入最终关，自然败北后点再战、暂停和撤退。 */
async function defeat({tap,fixRolls,awaitFight}) {
  await fixRolls();
  await nav(tap,4);
  await tap('stage:5','Stage5');
  const enter = {after:native=>native.wait('Battle/Deck/Spin')};
  await tap('start',sheet('Formation')+'Start',enter);
  await tap('speed','Battle/Hud/Speed');
  await awaitFight('end');
  await tap('start','Battle/Report/Next',enter);
  await tap('pause','Battle/Hud/Pause');
  await tap('retreat',sheet('Battle/Pause')+'Retreat');
}

/**
 * @param report 完整的逐步比对日志。@returns 当前 HTML 点击分发器中的命令、逐项触达次数及未覆盖项。
 * 仅汇总 data-do 指令类别。滑动、键盘、音画时序和无广告位的回调测试不折算为点击覆盖率。
 */
function coverage(report) {
  const ui = fs.readFileSync('ui.js','utf8');
  const battle = fs.readFileSync('battleUI.js','utf8').split('function action(key, i, arg)')[1].split('function update(ms)')[0];
  const commands = new Set([
    ...Array.from(ui.matchAll(/(?:case |action === )'(\w+)'/g),m=>m[1]),
    ...Array.from(battle.matchAll(/key === '(\w+)'/g),m=>m[1]),
  ]);
  const steps = Object.values(report).flatMap(route=>route.steps);
  const taps = steps.filter(s=>s.target);
  const counts = Object.fromEntries([...commands].map(key=>[key,taps.filter(s=>s.action.split(':')[0]===key).length]));
  const missing = [...commands].filter(key=>!counts[key]);
  return { steps:steps.length, taps:taps.length, inputs:steps.filter(s=>s.action==='input').length,
    swipes:steps.filter(s=>s.action==='swipe').length, covered:commands.size-missing.length,
    commands:commands.size, counts, missing };
}

const routes = { gear, defeat, records, wallet, forge, maps, battle, collection, victory };

/**
 * @param groups 各条路线的实测步骤数组。@param summary 原始计数。
 * @returns 无。独立走一次测试脚本生成操作清单，不能靠日志与按同一日志统计的总数互证。
 * 仅校验动作、参数、目标和采样字段，弹层、存档和点击结果由两端实际执行时比较。
 */
async function verifyOperations(groups,summary) {
  assert.deepEqual(Object.keys(groups).sort(),Object.keys(routes).sort(),'操作路线不完整');
  for (const [name,script] of Object.entries(routes)) {
    const expected = [{action:'boot'}];
    await script({
      tap(action,key,{disabled=false}={}) {
        expected.push({action,target:key.startsWith('Battle/')?key:'Game/'+key,...(disabled?{disabled}: {})});
      },
      quantity(value) { expected.push({action:'input',value}); },
      swipe(direction) { expected.push({action:'swipe',direction}); },
      restart() { expected.push({action:'reload'}); },
      fixRolls() {},
      awaitFight(action) { expected.push({action}); return 'learn:*'; }
    });
    assert.equal(groups[name].length,expected.length,name+' 操作数');
    for(const [i,plan] of expected.entries()) {
      const step=groups[name][i],label=name+' 第 '+(i+1)+' 步';
      // 首个可选秘卷来自 HTML 的实时选项，名称不写死，双尺寸间仍逐项核对实际名称。
      if(plan.action==='learn:*') {
        assert.match(step.action,/^learn:[\w-]+$/,label);
        plan.action=step.action;
      }
      for(const key of ['action','target','value','direction','disabled']) assert.equal(step[key],plan[key],label+' '+key);
      if(!plan.target) continue;
      for(const key of ['html','cocos','size']) {
        const pair=step[key];
        assert(Array.isArray(pair)&&pair.length===2&&pair.every(Number.isFinite),label+' '+key+' 缺失');
      }
      assert(step.size.every(n=>n>0)&&typeof step.inside==='boolean',label+' 热区未记录');
    }
  }
  const report=Object.fromEntries(Object.entries(groups).map(([name,steps])=>[name,{steps}]));
  assert.deepEqual(summary,coverage(report),'操作汇总与 HTML 指令或实际步骤不符');
}

/** @param browser 无头 Chrome。@returns 无。每条路线独立新开一组用户数据，某条失败不截断其余核对。 */
async function run(browser) {
  const { openPair } = require('./actions-pair.cjs');
  const selected = process.env.ACTIONS ? process.env.ACTIONS.split(',') : Object.keys(routes);
  for (const width of (process.env.REVIEW_WIDTH ? [+process.env.REVIEW_WIDTH] : [390,360])) {
    const report = {};
    const suffix = process.env.ACTIONS ? '-partial' : '';
    const file = 'cocos/local/actions-' + width + suffix + '.json';
    fs.mkdirSync('cocos/local',{recursive:true});
    for (const route of selected) {
      const result = report[route] = {steps:[],differences:[]};
      const preset = route==='maps' ? { cleared:6, wins:10, gold:123456, rubies:1234567 } :
        route==='defeat' ? { cleared:5, wins:5 } :
        route==='victory' ? { roster:Object.fromEntries([0,1,2].map(id=>[id,{lv:20,star:8,shards:0}])),
          pets:{8:{rank:8,shards:0}} } : {};
      let ui;
      try {
        ui = await openPair(browser,width,result,preset);
        await routes[route](ui);
      }
      catch (error) {
        result.error = error.message.slice(0,500);
        console.error(width,route,result.pending,result.error);
      } finally {
        try { await ui?.close(); }
        catch (error) { result.error = [result.error,error.message.slice(0,500)].filter(Boolean).join('\n'); }
        fs.writeFileSync(file,JSON.stringify(report,null,2)+'\n');
      }
      if (result.error || result.differences.length) process.exitCode = 1;
      console.log(width,route,result.steps.length,'步',result.differences.length,'处差异',result.error?'中断':'完成');
    }
    if (!process.env.ACTIONS) {
      const summary = coverage(report);
      fs.writeFileSync(file.replace('.json','-coverage.json'),JSON.stringify(summary,null,2)+'\n');
      console.log(width,summary.steps,'步',summary.taps,'次点按',summary.inputs,'次输入',summary.swipes,'次横滑',
        'HTML 点击指令',summary.covered+'/'+summary.commands,'未点按',summary.missing);
      // 目前无正式广告位，广告完成、提前退出、异常和重复回调由 ads.cjs 的独立测试验证。
      if (summary.missing.some(key=>key!=='watchAd')) process.exitCode=1;
    }
  }
}
module.exports = {verifyOperations};
if(require.main===module) require('./player.cjs').check(run).catch(e=>{ console.error(e); process.exitCode = 1; });
