'use strict';
const assert = require('node:assert/strict');
const { isDeepStrictEqual } = require('node:util');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const vm = require('node:vm');
const { player } = require('./player.cjs');

/** @returns 测试档完全由 HTML 的 game.js 创建。额外提供材料、不同星级的忍具和十条真实记录。 */
function fixture() {
  const game = fs.readFileSync('game.js', 'utf8');
  const web = vm.runInNewContext(game + '\n({initial, ids, draw, addGear})');
  const save = web.initial();
  for (let i = 0; i < 10; i++) web.draw(save, 1, () => 0.1);
  save.stones = 90;
  save.gold = 40000;
  for (const id of web.ids[0]) save.roster[id] = { lv: 1, star: 1, shards: 15 };
  for (const id of web.ids[1]) save.pets[id] = { rank: 1, shards: 15 };
  for (let i = 0; i < 10; i++) web.addGear(save, 12 + i);
  save.equips[web.addGear(save, 12)].lv = 2;
  return save;
}

/** @returns 网页端的可见交互状态。只读当前页面与存档，不调用页面内部操作。 */
function htmlState() {
  const el = q => document.querySelector(q);
  const state = { tab:page, modal, save:JSON.parse(localStorage.getItem('ninjaWars.v2')),
    balances:[...document.querySelectorAll('header .balance')].map(n => n.textContent) };
  if (page === 2) state.multiple = multiple;
  if (page === 3) state.materials = bag === 1;
  if (page === 3 && !bag && !modal) state.shelves = [...document.querySelectorAll('.rackTrack')].map(track => {
    const row = track.children[Math.round(track.scrollLeft/track.clientWidth)];
    return [...row.querySelectorAll('.stockTile')].map(button => Number(button.dataset.do.split(':')[1]));
  });
  // 新抽与回看共用同一张结算纸，通过后续返回到历史列表和存档无变更单独断言回看。
  if (modal === 'replay' || modal === 'result') {
    state.modal = 'result';
    state.draw = el('.drawSummary').textContent;
  }
  if (modal === 'settings') state.full = !!document.fullscreenElement;
  if (modal === 'detail') {
    state.zoom = el('.profile').classList.contains('viewing');
    state.actor = Number(el('.profile').dataset.id);
    if (!state.zoom) state.profile = profileTab;
    if (el('.poseToggle')) state.dynamic = el('.poseToggle').getAttribute('aria-pressed') === 'true';
  }
  if (modal === 'ability') {
    state.effect = el('.abilityEffect p').textContent;
    state.trigger = el('.abilityEffect strong').textContent;
  }
  if (modal === 'formation') {
    state.scout = el('.scout').getAttribute('aria-expanded') === 'true';
    state.stage = el('.partySheet .sheetHeading').textContent.trim();
    if (state.scout) state.boss = el('.scoutInfo').textContent.replace(/\s/g,'');
  }
  if (modal === 'swap') state.confirm = el('[data-do="confirmTeam"]').textContent.trim();
  if (modal === 'pool') state.guide = el('.chances').scrollTop > el('.chances').clientHeight / 2;
  if (modal === 'wallet' && el('.ticketQuantity')) {
    state.amount = el('.ticketQuantity input').value;
    state.buy = el('.ticketActions [data-do="buy"]').textContent.trim();
  }
  if (modal === 'daily') state.claimed = el('[data-do="claim"]').disabled;
  if (modal === 'tasks') state.tasks = [...document.querySelectorAll('.quest button')].map(b => b.textContent.trim());
  if (modal === 'fight') {
    state.auto = el('[data-do="auto"]').getAttribute('aria-pressed') === 'true';
    state.speed = el('[data-do="speed"] b').textContent;
    state.paused = !!el('.inspection');
    if (el('.tomeDetail')) {
      state.tome = el('#tomeTitle').textContent;
      state.effect = el('#tomeEffect').textContent;
    }
    if (state.paused) state.rules = el('#rulesTab')?.getAttribute('aria-selected') === 'true';
    if (el('.memberRow details')) state.expanded = el('.memberRow details').open;
    if (el('.draft')) state.options = [...document.querySelectorAll('.draft button[data-do^="learn:"]')]
      .map(b => b.dataset.do.slice(6));
  }
  if (modal === 'end') state.won = !!el('.recapWin');
  return state;
}

/** @returns 仅从发布版的前景节点、会话和本地分片存档提取 Cocos 实际结果。 */
function nativeState() {
  const app = window.ccGame.find('Canvas').components.find(c => c.play?.session).play;
  const active = key => !!window.find('Game/' + key)?.activeInHierarchy;
  const text = key => window.textAt('Game/' + key);
  const routes = {
    'Profile/Ability':'ability', 'Profile/Transfer':'transfer', 'Profile/Copies':'consume',
    'Profile/Train':'gear', 'Profile/Equip':'candidates', Profile:'detail', 'Bag/Copies':'consume',
    'Bag/Train':'gear', Result:'result', History:'history', Odds:'pool',
    Settings:'settings', Player:'player', Supplies:'daily', Tasks:'tasks', WalletDialog:'wallet',
    Swap:'swap', Formation:'formation'
  };
  const battleAbility = window.find('Battle/Pause/Ability')?.activeInHierarchy;
  const modal = battleAbility ? 'ability' : window.find('Battle/Report')?.activeInHierarchy ? 'end' :
    window.find('Battle')?.activeInHierarchy ? 'fight' :
    Object.entries(routes).find(([key]) => active(key))?.[1] || '';
  const state = { tab:app.page.tab, modal, save:window.save(),
    balances:['coin','ruby','ticket'].map(key => text('Header/' + key + '/Amount')) };
  if (state.tab === 2) state.multiple = Number(text('Cabinet/Fare').slice(1));
  if (state.tab === 3) state.materials = active('Bag/MaterialsBody');
  if (state.tab === 3 && !state.materials && !modal) state.shelves = ['Worn','Idle'].map(row =>
    window.find('Game/Bag/'+row).children.filter(n=>/^Gear\d+$/.test(n.name)).map(n=>Number(n.name.slice(4))));
  if (modal === 'result') state.draw = text('Result/Border/Sheet/Rewards/List/Info');
  if (modal === 'settings') state.full = !!document.fullscreenElement;
  if (modal === 'detail') {
    state.zoom = !active('Profile/Controls');
    const actor = window.find('Game/Profile/Portrait/Rig')?.getComponent(window.ccGame.sp.Skeleton)?.skeletonData?.name;
    state.actor = Number(actor?.slice(5));
    const info = 'Profile/Controls/Info/';
    if (!state.zoom) state.profile = active(info+'Slot0') ? 3 :
      active(info+'PetSheet/Grow') || active(info+'Costs') ? 2 : active(info+'Grow') ? 1 : 0;
    if (window.find('Game/Profile/Artwork')?.children.length) state.dynamic = active('Profile/Portrait');
  }
  if (modal === 'ability') {
    const ability = (battleAbility ? 'Battle/Pause/' : 'Game/Profile/')+'Ability/Border/Sheet/';
    state.effect = window.textAt(ability+'Text');
    state.trigger = window.textAt(ability+'Trigger');
  }
  if (modal === 'formation') {
    const path = 'Formation/Border/Sheet/';
    state.scout = active(path+'Scout/Info');
    state.stage = text(path+'Heading');
    if (state.scout) state.boss = ['Move','Stats','Hint'].map(k=>text(path+'Scout/Info/'+k)).join('').replace(/\s/g,'');
  }
  if (modal === 'swap') state.confirm = text('Swap/Border/Sheet/Confirm/Title');
  if (modal === 'pool') {
    const scroll = window.find('Game/Odds/Border/Sheet/Guide').getComponent(window.ccGame.ScrollView);
    state.guide = scroll.getScrollOffset().y > 247;
  }
  const ticket = 'WalletDialog/Border/Sheet/';
  if (modal === 'wallet' && active(ticket + 'Order')) {
    state.amount = window.find('Game/' + ticket + 'Order').getComponent(window.ccGame.EditBox).string;
    state.buy = text(ticket + 'Exchange/Title');
  }
  if (modal === 'daily') state.claimed = active('Supplies/Border/Sheet/Claimed');
  if (modal === 'tasks') state.tasks = Array.from({length:5}, (_,i)=>text('Tasks/Border/Sheet/Claim' + i + '/Title'));
  if (modal === 'fight') {
    state.auto = app.encounter.raid.auto;
    state.speed = app.encounter.raid.speed + '×';
    state.paused = !!(window.find('Battle/Pause')?.activeInHierarchy || window.find('Battle/Draft/Scrolls')?.activeInHierarchy);
    if (window.find('Battle/Tome')?.activeInHierarchy) {
      state.tome = window.textAt('Battle/Tome/Title');
      state.effect = window.textAt('Battle/Tome/Effect')+window.textAt('Battle/Tome/Progress');
    }
    if (state.paused) state.rules = !!window.find('Battle/Pause/Border/Sheet/Guide')?.activeInHierarchy;
    const member = window.find('Battle/Pause/Border/Sheet/Lineup/List/Member0');
    if (member) state.expanded = !!member.getChildByName('Details')?.active;
    if (window.find('Battle/Draft')?.activeInHierarchy && !state.paused) state.options = app.encounter.raid.fight.options;
  }
  if (modal === 'end') state.won = app.encounter.raid.fight.over === '胜利';
  return state;
}

/** @param browser Chromium。@param width 竖屏宽。@param result 日志。@param preset 场景起始进度。
 * @returns 两端共享的真实点按序列和释放函数。
 */
async function openPair(browser, width, result, preset) {
  const height = width === 390 ? 844 : 640;
  const seed = { ...fixture(), ...preset };
  const html = await browser.newPage({ viewport:{width,height}, hasTouch:true, isMobile:true, offline:true,
    reducedMotion:'reduce' });
  const native = await player(browser, width, height, seed);
  const errors = [];
  html.on('pageerror', error => errors.push(error.message));
  await native.page.emulateMedia({ reducedMotion:'reduce' });
  await html.addInitScript(s => {
    if (!localStorage.getItem('ninjaWars.v2')) localStorage.setItem('ninjaWars.v2', JSON.stringify(s));
  }, seed);
  const start = async () => {
    await Promise.all([html.goto(pathToFileURL(path.resolve('index.html')).href),native.start()]);
    await html.locator('#opening').waitFor({state:'detached'});
  };
  await start();
  html.setDefaultTimeout(15000);
  native.page.setDefaultTimeout(20000);

  /** @param step 操作记录。@returns 无。逐项比较并保留实际差异，整条路线结束后统一判定。 */
  async function compare(step) {
    const expected = await html.evaluate(htmlState);
    const actual = await native.page.evaluate(nativeState);
    step.tab = expected.tab;
    step.modal = expected.modal;
    for (const key of new Set([...Object.keys(expected), ...Object.keys(actual)])) {
      if (isDeepStrictEqual(actual[key], expected[key])) continue;
      // 同一按钮可能跨角色、跨弹层反复出现。记录未过滤的路线步号，方便直接定位到离线表格。
      const issue = { step:result.steps.length+1, action:step.action, target:step.target,
        key, html:expected[key], cocos:actual[key] };
      if (key === 'save') {
        const fields = [...new Set([...Object.keys(expected.save), ...Object.keys(actual.save)])]
          .filter(k => !isDeepStrictEqual(expected.save[k],actual.save[k]));
        for (const k of ['html','cocos']) issue[k] = Object.fromEntries(fields.map(field => [field,issue[k][field]]));
      }
      result.differences.push(issue);
      console.error(width, JSON.stringify(issue).slice(0,450));
    }
    result.steps.push(step);
    delete result.pending;
  }

  /** @param action 原版 data-do。@param key Cocos 节点路径。@param options 定位重名入口或等待真实过渡。
   * @returns 无。以 HTML 可见按钮的中心坐标点按两端，捕获 Cocos 实际收到事件的节点。
   * 仅用节点几何记录偏移，不允许偏移后改点 Cocos 的中心，也不直接调用游戏操作。
   */
  async function tap(action, key, { selector, delay, after, disabled=false } = {}) {
    const button = html.locator(selector || 'button[data-do="' + action + '"]:visible:not([inert] *)').last();
    const target = key.startsWith('Battle/') ? key : 'Game/' + key;
    const step = { action, target };
    result.pending = step;
    await Promise.all([button.waitFor(),native.wait(target)]);
    await button.scrollIntoViewIfNeeded();
    const box = await button.boundingBox();
    const pos = await native.page.evaluate(path => {
      const cc = window.ccGame, node = window.find(path);
      const target = node.getComponent(cc.UITransform);
      const p = target.convertToWorldSpaceAR(new cc.Vec3());
      const size = cc.view.getVisibleSize();
      window.touchPath = '';
      cc.find('Canvas').once(cc.Node.EventType.TOUCH_START, event => {
        const parts = [];
        for (let el = event.target; el && el.name !== 'Canvas'; el = el.parent) parts.unshift(el.name);
        window.touchPath = parts.join('/');
      }, undefined, true);
      return [p.x * innerWidth / size.width, innerHeight - p.y * innerHeight / size.height,
        target.width * node.worldScale.x * innerWidth / size.width, target.height * node.worldScale.y * innerHeight / size.height];
    }, target);
    step.html = [box.x + box.width/2,box.y + box.height/2].map(Math.round);
    step.cocos = pos.slice(0,2).map(Math.round);
    step.size = pos.slice(2).map(Math.round);
    step.inside = step.html.every((v,i) => Math.abs(v-pos[i]) < pos[i+2]/2);
    if (disabled) {
      assert(await button.isDisabled(), 'HTML 应禁止该操作 ' + action);
      step.disabled = true;
    }
    await Promise.all([disabled ? html.touchscreen.tap(...step.html) : button.tap(),
      native.page.touchscreen.tap(...step.html)]);
    await native.page.waitForTimeout(90);
    const hit = await native.page.evaluate(() => window.touchPath);
    assert(hit === target || hit.startsWith(target+'/'), '第 '+(result.steps.length+1)+' 步，原版坐标 '+
      step.html+' 未命中 '+target+'，Cocos 中心 '+step.cocos+'，实际 '+hit);
    if (key.startsWith('Character')) await native.page.waitForFunction(() =>
      !!window.find('Game/Profile/Portrait/Rig')?.getComponent(window.ccGame.sp.Skeleton)?.skeletonData);
    if (delay) await native.page.waitForTimeout(delay);
    if (after) await after(native);
    await compare(step);
  }
  /** @param value 用户输入的原文。@returns 无。多次键盘输入时保留焦点，检查报价与持久化状态。 */
  async function quantity(value) {
    const step=result.pending={action:'input',value};
    const field = html.locator('.ticketQuantity input');
    if (!await native.page.locator('.cocosEditBox:focus').count()) {
      await Promise.all([field.tap(),native.tap('Game/WalletDialog/Border/Sheet/Order')]);
    }
    await Promise.all([field.fill(value),native.page.locator('.cocosEditBox:focus').fill(value)]);
    await compare(step);
  }
  /** @param direction 1 为下一页，-1 为上一页。@returns 无。按照 HTML 闲置货架的边界给两端相同的横向触摸轨迹。 */
  async function swipe(direction) {
    const step=result.pending={action:'swipe',direction};
    const box = await html.locator('.rackTrack').last().boundingBox();
    const sessions = await Promise.all([html,native.page].map(p=>p.context().newCDPSession(p)));
    // 测试页的上一个历史条目是 about:blank。首尾页的越界手势不应把测试切回浏览器空页。
    const urls = [html.url(),native.page.url()];
    await Promise.all(sessions.map(s=>s.send('Page.resetNavigationHistory')));
    const move = (type, t) => Promise.all(sessions.map(session=>session.send('Input.dispatchTouchEvent', {
      type, touchPoints:t==null ? [] : [{ x:box.x+box.width*(.5+direction*(.5-t)*.76), y:box.y+box.height/2, id:1 }]
    })));
    await move('touchStart',0);
    for (let i=1;i<=10;i++) await move('touchMove',i/10);
    await move('touchEnd');
    await Promise.all(sessions.map(s=>s.detach()));
    await native.page.waitForTimeout(600);
    assert.deepEqual([html.url(),native.page.url()],urls,'滑动过程中被浏览器历史导航接管');
    await compare(step);
  }
  const restart = async () => {
    const step=result.pending={action:'reload'};
    await start();
    await compare(step);
  };
  /** @returns 无。仅约束随机源，实际帧时钟、战斗控制器、入账和界面保持生产行为。 */
  const fixRolls = async () => {
    await html.evaluate(() => { Math.random = () => .01; });
    await native.page.evaluate(() => {
      window.ccGame.find('Canvas').components.find(c=>c.play?.session).play.session.random = () => .01;
    });
  };
  /** @param kind 自然到达的节点。@returns 首个可选卷的原版指令，或空字符串。 */
  const awaitFight = async kind => {
    const step=result.pending={action:kind};
    const selector = {spin:'.spinKey:enabled',draft:'.draft button[data-do^="learn:"]',end:'.recapPage'}[kind];
    const timeout = 120000;
    await Promise.all([
      html.locator(selector).first().waitFor({timeout}),
      native.page.waitForFunction(k => {
        const app = window.ccGame.find('Canvas').components.find(c=>c.play?.session).play;
        const f = app.encounter?.raid.fight;
        if (k === 'spin') return f?.phase==='battle' && f.chances > 0 && !f.spin;
        return !!window.find(k==='draft' ? 'Battle/Draft' : 'Battle/Report')?.activeInHierarchy;
      },kind,{timeout}),
    ]);
    await compare(step);
    return kind==='draft' ? html.locator(selector).first().getAttribute('data-do') : '';
  };
  const close = async () => {
    await html.close();
    await native.close();
    assert.deepEqual(errors,[]);
  };
  await compare({action:'boot'});
  return { tap, close, restart, quantity, swipe, fixRolls, awaitFight };
}
module.exports = { openPair };
