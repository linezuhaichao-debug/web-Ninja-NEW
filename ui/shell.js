'use strict';

/** 按最新余额重绘通用顶栏。读屏及资源窗显示完整数量。@returns {void} */
function header() {
  const wallets = walletKeys
    .map((key, i) => {
      const value = s[key];
      const label = currencies[key].name + ' ' + fmt(value);
      const amount = resourceAmount(value);
      return `<button data-do="wallet:${i}" class="currency${amount.length > (i ? 3 : 5) ? ' longBalance' : ''}" aria-label="${label}" title="${label}">
      <span class="walletPlate">${currencyIcon(key, 'tender')}<strong class="balance">${amount}</strong>${piece('hud.plus', 'addCoin')}</span>
    </button>`;
    })
    .join('');
  $('header').innerHTML =
    `<button data-do="player" class="player" aria-label="影无月，查看等级与战力">${playerFace()}</button>
     <div class="resources">${wallets}</div>
     <button data-do="settings" class="settings" aria-label="设置">
       <span class="gearRim"><span class="cog">${piece('glyph.gear')}</span></span></button>`;
}

/** @param {Array<number|boolean>} indicators 由当前存档推导的养成红点。@returns {string} 五个导航入口。 */
function moonNav(indicators) {
  const icons = ['symbol.ninja', 'nav.fox', 'nav.summon', 'nav.bag', 'nav.battle'];
  return tabs
    .map(
      (title, i) =>
        `<button data-do="nav:${i}" class="${i === page ? 'chosen' : ''}" aria-label="${title}">
      <span class="tabArt">${piece(icons[i])}</span><span class="tabTitle">${title}</span>
      ${growthDot(indicators[i], i === 3 ? '忍具可强化或升星' : '可培养')}</button>`,
    )
    .join('');
}

// 本地存档直接发放，弹窗说明和实际到账使用同一面额。
const rubyRecharge = 1000;

/** @param {number} i 货币索引。@returns {void} 打开当前余额与可用操作。 */
function wallet(i) {
  const key = walletKeys[i];
  const amount = s[key];
  const desc = [
    '用于升级、进阶和强化。<br>通关可获得铜钱。',
    `每次充值获得 ${fmt(rubyRecharge)} 红玉。`,
    '首通、每日补给和任务可得抽卡券。',
  ][i];
  let controls;
  if (key === 'gold') {
    controls = uiButton('nav:4', '前往战斗', 'go');
  } else {
    const action = key === 'rubies'
      ? uiButton('recharge', '充值', 'exchange')
      : uiButton('buy', '100 红玉换 1 张券', 'exchange');
    controls = uiButton('daily', '每日补给', 'mint') + action;
  }
  openSheet(
    'wallet',
    currencies[key].name,
    `${piece(['scene.pile', 'art.ruby', 'art.voucher'][i], 'treasure')}
    <div class="holding ${amount >= 1000000 ? 'longAmount' : ''}">持有 <b>${fmt(amount)}</b></div><p>${desc}</p>${controls}`,
  );
}

/** 显示实时等级、出战战力和记录入口。@returns {void} */
function playerInfo() {
  openSheet(
    'player',
    '个人资料',
    `<div class="playerCard">${playerFace()}<div><strong>影无月</strong>
      <div><span>等级</span>${s.cleared + 1}</div><div><span>战力</span>${fmt(power(s))}</div>
    </div></div>
    <div class="twinKeys">${uiButton('history', piece('mark.journal') + '转盘记录', 'skyKey')}
    ${uiButton('tasks', piece('mark.gift') + '任务奖励', 'sunKey')}</div>`,
    'account',
  );
}

/** 根据当前浏览器状态及存档重绘设置。@returns {void} */
function settings() {
  openSheet(
    'settings',
    '游戏设置',
    `<div class="settingRow">${piece('glyph.sound')}游戏音效
      <button role="switch" aria-checked="${s.sound}" class="soundSwitch" data-do="sound">
        ${s.sound ? '已开启' : '已关闭'}${piece('btn.switch.thumb')}</button>
    </div>
    <div class="settingRow">${piece('glyph.expand')}显示模式
      ${uiButton('full', document.fullscreenElement ? '退出全屏' : '进入全屏', 'blueKey')}
    </div><p>${storageOK ? '进度自动保存在本机当前浏览器。' : '无法写入本机存档，请允许浏览器存储。'}</p>`,
    'account',
  );
}

/** 展示当天补给、已领取状态及任务入口。@returns {void} */
function daily() {
  const done = s.daily === day();
  const rewards = [2, 1, 0]
    .map((i) => `<div>${currencyIcon(walletKeys[i])}${currencies[walletKeys[i]].name}<b>×${dailyGrant[i]}</b></div>`)
    .join('');
  openSheet(
    'daily',
    '每日补给',
    `<div class="luckyFox"><span>福</span></div><p>每日登录即可领取丰厚补给！</p>
    <div class="grantList">${rewards}</div>
    <div class="twinKeys">${uiButton(
      'tasks',
      piece('mark.journal') + '任务奖励' +
        growthDot(
          tasks.some((_, i) => ready(i)),
          '可领取任务奖励',
        ),
      'blueKey',
    )}
      ${uiButton('claim', piece('mark.gift') + (done ? '今日已领取' : '领取补给'), 'sunKey', done)}
    </div>`,
    'supplies',
  );
}

/** 根据任务配置显示实际进度和可领取数量。@returns {void} */
function taskList() {
  const art = ['art.aka', 'face.08', 'art.snow', 'art.rock', 'bg.stage.01'];
  const cards = tasks
    .map(([title, desc, val, goal, count], i) => {
      const progress = Math.min(goal, val(s));
      const text = s.tasks.includes(i) ? '已领取' : ready(i) ? '领取' : '未完成';
      return `<div class="quest">${piece(art[i], 'questArt')}
      <div><strong>${title}</strong><span>${desc.replaceAll(' ', '')}</span>
        <div class="questMeter" style="--progress:${(100 * progress) / goal}%">${progress}/${goal}</div>
      </div>
      <span>${currencyIcon('tickets')}×${count}</span>
      ${uiButton('task:' + i, text, 'smallGold', !ready(i))}
    </div>`;
    })
    .join('');
  openSheet('tasks', '任务奖励', `<div class="questList scrollPaper">${cards}</div>`, 'supplies');
}
