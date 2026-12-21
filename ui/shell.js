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
      <span class="tabArt">${piece(icons[i])}${growthDot(indicators[i], i === 3 ? '忍具可强化或升星' : '可培养')}</span>
      <span class="tabTitle">${title}</span></button>`,
    )
    .join('');
}

const rubyAdReward = 1000;
const rubyAdSeconds = 5;

/**
 * 展示离线版也能观看的游戏内广告。倒计时绑定本次弹窗，提前关闭后再打开不会续算或重复发奖。
 * @returns {Promise<void>} 看完自动发放红玉，只刷新顶栏和钱包，保留当前页面的滚动位置。
 */
async function watchRubyAd() {
  openSheet(
    'rubyAd',
    '广告',
    `${piece('road.ogre', 'treasure')}
     <strong>月隐之境</strong>
     <p>集结三名忍者，迎战赤鬼！</p>
     <div class="holding" role="timer"><span>${rubyAdSeconds}</span> 秒后获得 ${fmt(rubyAdReward)} 红玉</div>
     <p>提前关闭无法获得奖励</p>`,
    'wallet',
  );
  const timer = $('[data-modal="rubyAd"] [role="timer"] span');
  let remaining = rubyAdSeconds;
  while (remaining > 0) {
    await delay(1000);
    if (!timer.isConnected) return;
    if (!document.hidden) timer.textContent = --remaining;
  }
  s.rubies += rubyAdReward;
  save();
  header();
  wallet(1);
  toast('红玉 +' + fmt(rubyAdReward));
}

/** @returns {string} 数量是本次弹窗的临时选择。总价和可操作状态在挂载后按存档计算。 */
function ticketControls() {
  const ruby = currencyIcon('rubies');
  return `<div class="ticketQuantity" role="group" aria-label="兑换数量，每张消耗 ${ticketPrice} 红玉">
    <button class="stepDown" data-do="ticketStep:-1" aria-label="减少一张"></button>
    <input type="text" inputmode="numeric" autocomplete="off" value="1" aria-label="兑换张数">
    <button class="stepUp" data-do="ticketStep:1" aria-label="增加一张"></button>
    ${uiButton('ticketMax', '最大', 'blueKey')}
    <div class="ticketPrice" aria-live="polite">
      <span>单价${ruby}<b>${ticketPrice}</b></span>
      <span>合计${ruby}<b class="ticketTotal"></b></span>
    </div>
  </div>
  <div class="ticketActions">${uiButton('daily', '每日补给', 'smallJade')}${uiButton('buy', '兑换', 'sunKey')}</div>`;
}

/** @returns {number} 只读取十进制整数。空值、负数、小数与混合文本均不可成交。 */
function ticketCount() {
  const text = $('.ticketQuantity input').value.trim();
  return /^\d+$/.test(text) ? Number(text) : NaN;
}

/**
 * @param {number|'max'} [step] 点按增减或最大时更新输入值，手输时保留原文供玩家修改。
 * @returns {void} 原地更新报价和按钮，保留输入焦点，不写入存档。
 */
function updateTicketOrder(step) {
  const row = $('.ticketQuantity');
  const input = row.querySelector('input');
  const limit = ticketLimit(s);
  if (!limit || step === 'max') input.value = limit;
  else if (step) input.value = Math.min(limit, Math.max(1, (ticketCount() || 0) + step));
  const count = ticketCount();
  const cost = ticketCost(s, count);
  // 布局按余额决定，输入过程中保持按钮位置固定。
  const largeOrder = limit >= 10000;
  row.classList.toggle('largeOrder', largeOrder);
  input.disabled = !limit;
  input.setAttribute('aria-invalid', String(limit > 0 && cost === null));
  row.querySelector('.stepDown').disabled = !limit || !(count > 1);
  row.querySelector('.stepUp').disabled = !limit || count >= limit;
  row.querySelector('[data-do="ticketMax"]').disabled = !limit || count === limit;
  $('.ticketTotal').textContent = cost === null ? '—' : fmt(cost);
  const buy = $('.ticketActions [data-do="buy"]');
  buy.disabled = cost === null;
  if (!limit) buy.textContent = '红玉不足';
  else if (count > limit) buy.textContent = largeOrder ? '超出上限' : '最多 ' + fmt(limit) + ' 张';
  else if (cost === null) buy.textContent = '请输入正整数';
  else buy.textContent = count >= 10000 ? '确认兑换' : '兑换 ' + fmt(count) + ' 张';
}

/** @param {number} i 货币索引。@returns {void} 打开当前余额与可用操作。 */
function wallet(i) {
  const key = walletKeys[i];
  const amount = s[key];
  let controls;
  if (key === 'gold') {
    controls = '<p>用于升级、进阶和强化。<br>通关可获得铜钱。</p>' + uiButton('nav:4', '前往战斗', 'go');
  } else if (key === 'rubies') {
    controls = `<p>看完 ${rubyAdSeconds} 秒广告可得 ${fmt(rubyAdReward)} 红玉。</p>` +
      uiButton('daily', '每日补给', 'mint') + uiButton('watchAd', '看广告', 'adKey');
  } else {
    controls = ticketControls();
  }
  openSheet(
    'wallet',
    currencies[key].name,
    `${piece(['scene.pile', 'art.ruby', 'art.voucher'][i], 'treasure')}
    <div class="holding ${amount >= 1000000 ? 'longAmount' : ''}">持有 <b>${fmt(amount)}</b></div>${controls}`,
  );
  if (key === 'tickets') {
    const input = $('.ticketQuantity input');
    input.addEventListener('focus', () => input.select());
    input.addEventListener('input', () => updateTicketOrder());
    updateTicketOrder();
  }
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
