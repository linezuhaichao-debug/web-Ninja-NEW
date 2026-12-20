'use strict';
// node test-portraits.cjs [NinjaWars.html] [--preview]。使用临时浏览器，所有角色只解锁在测试存档内。
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { chromium } = require(require.resolve('playwright-core', { paths: [__dirname, '.test'] }));
const file = process.argv.slice(2).find(arg => arg !== '--preview') || 'index.html';

/**
 * @param {HTMLElement} frame 实机页面中的角色卡、品质图标或名签上的菱形扣。
 * @param {{id:number,shard:boolean}} expected 由测试路径指定的编号和材料状态。
 * @returns {void} 校验使用的头像切片、框形、颜色与碎片标志。解锁和等级不能影响品质。
 */
function inspectPortrait(frame, { id, shard }) {
  const supply = id === scrollId || id === stoneId;
  const tier = supply ? 'none' : quality[id];
  const shared = getComputedStyle(document.documentElement);
  const expected = supply ? shared.getPropertyValue('--mist') :
    tier === 4 && !shard ? shared.getPropertyValue('--gold') : window.testPalette[tier];
  const style = getComputedStyle(frame);
  const fail = reason => { throw Error(names[id] + ' ' + reason + ' ' + frame.getAttribute('class')); };
  if (frame.dataset.kind !== String(id) || frame.dataset.tier !== String(tier) ||
      style.getPropertyValue('--tier').trim() !== expected.trim()) fail('框色错误');
  if (frame.getBoundingClientRect().width < 12 || style.filter.includes('grayscale')) fail('框体异常');
  const gem = frame.matches('.qualityGem');
  const card = frame.matches('.characterPlaque');
  const ema = card && frame.closest('.rosterCard');
  if (frame.matches('.itemFrame') && (style.boxShadow !== 'none' || style.backgroundColor !== 'rgba(0, 0, 0, 0)'))
    fail('切角外有多余底色或阴影');
  if (gem || supply || shard) {
    const shape = gem ? 'tierJewel' : supply ? 'itemRim' : 'faceRim';
    if (!frame.querySelector('use[href="#' + shape + '"]') || frame.querySelector('.portraitBorder')) fail('框形错误');
    if (gem) return;
  } else if (ema) {
    if (frame.querySelector('.emaBorder')?.getAttribute('src') !== uiSource('art.card') ||
        frame.querySelector('.portraitBorder') || getComputedStyle(frame.querySelector('.cardCrop')).clipPath === 'none')
      fail('绘马框或肖像遮罩错误');
  } else {
    const rim = frame.querySelector('.portraitBorder');
    if (!rim || rim.getAttribute('src') !== uiSource('art.slot') || frame.querySelector('use[href="#itemRim"]'))
      fail('角色未使用金属切角框');
    const tone = getComputedStyle(rim).filter;
    if (tier === 4 ? tone !== 'none' : !tone.includes(['rimSilver','rimJade','rimSky','rimViolet'][tier])) fail('金属框色错误');
  }
  const art = frame.querySelector(supply ? '.uiGear' : '.uiFace');
  if (id === stoneId ? !art?.querySelector('use[href="#forgeStone"]') : art?.outerHTML !== itemImage(id)) fail('头像或图集格子错误');
  if (!!frame.querySelector('.shardSeal') !== shard) fail('碎片角标错误');
  if (card && frame.querySelector('.cardLine strong')?.textContent !== names[id]) fail('缺少角色名签');
  if (ema) {
    const obj = owned(id);
    const count = obj?.star ?? obj?.rank ?? 0;
    const line = frame.querySelector('.cardLine');
    const stars = line.querySelectorAll('.starBar img');
    const level = line.querySelector('.cardLevel');
    if (!!frame.querySelector('.lockSeal') !== !obj) fail('图鉴锁定状态错误');
    if (stars.length !== maxCharacterStars || stars.length - line.querySelectorAll('.unlit').length !== count)
      fail('图鉴星数不一致');
    const label = !obj ? '' : id < 6 ? 'Lv.' + obj.lv : obj.rank + '阶';
    if ((level?.textContent || '') !== label) fail('图鉴等级或阶级错误');
    const box = line.getBoundingClientRect();
    let right = box.left;
    for (const part of line.querySelectorAll('strong,.cardLevel,.starBar')) {
      const r = part.getBoundingClientRect();
      if (r.left < right || r.right > box.right || r.top < box.top || r.bottom > box.bottom ||
          (!part.matches('.starBar') && (r.height < 12 || parseFloat(getComputedStyle(part).fontSize) < 12)))
        fail('名签内容过小、重叠或越界');
      right = r.right;
    }
    for (const star of stars) {
      const r = star.getBoundingClientRect();
      if (r.width < 7 || r.left < box.left || r.right > box.right || r.top < box.top || r.bottom > box.bottom)
        fail('星星过小或超出名签');
    }
  }
}

/**
 * @param {number} id 临时存档内已解锁的角色编号。
 * @returns {Promise<void>} 对照技能图标和弹窗检查两种持有状态，恢复库存并停在进阶页供后续核对。
 */
async function checkDetail(id) {
  const table = id < 6 ? s.roster : s.pets;
  const saved = table[id];
  selected = id;
  profileTab = 0;
  delete table[id];
  for (const unlocked of [false, true]) {
    if (unlocked) table[id] = saved;
    showDetail();
    const bar = document.querySelector('.portraitBar');
    if (bar.textContent.trim() || bar.querySelectorAll('button[aria-label] img').length !== 2)
      throw Error(names[id] + ' 顶部应只显示返回和放大图标');
    const card = document.querySelector('.abilityInfo');
    const buttons = [...card.querySelectorAll('button')];
    const pictures = [...card.querySelectorAll('img.skillIcon')];
    await Promise.all(pictures.map(img => img.decode()));
    if (pictures.length !== 2 || new Set(pictures.map(el => el.src)).size !== 2 || buttons.length !== 2)
      throw Error(names[id] + ' 技能和觉醒技未独立显示');
    for (const el of card.querySelectorAll('.abilityFrame, .abilityFrame img')) {
      const { width, height } = el.getBoundingClientRect();
      if (width < 44 || Math.abs(width - height) > .1)
        throw Error(names[id] + ' 技能图标尺寸错误');
    }
    const panel = card.parentElement;
    if (card.scrollWidth > card.clientWidth + 1 || panel.scrollHeight > panel.clientHeight + 1)
      throw Error(names[id] + ' 技能卡版式或空间错误');
    for (const [i, btn] of buttons.entries()) {
      const name = i ? finisher(id) : slotSkill(id);
      const image = i ? 'awaken.' + id : id === 8 ? 'detail.spiritfire' : 'skill.' + id;
      if (btn.querySelector('strong').textContent !== name || pictures[i].getAttribute('src') !== uiSource(image) ||
          (location.pathname.endsWith('NinjaWars.html') && !pictures[i].src.startsWith('blob:')) ||
          btn.scrollWidth > btn.clientWidth + 1 || btn.offsetHeight < 44)
        throw Error(names[id] + ' 招式名称、图标或热区不符');
      btn.click();
      const sheet = document.querySelector('[data-modal="ability"]');
      if (sheet.querySelector('[aria-pressed="true"] strong').textContent !== name ||
          sheet.querySelector('.abilityEffect p').textContent !== abilityEffect(id, !!i) ||
          sheet.querySelector('.sheetInside').scrollHeight > sheet.querySelector('.sheetInside').clientHeight + 1)
        throw Error(name + ' 招式说明错误或超出弹窗');
      sheet.querySelector('.sealClose').click();
      if (document.activeElement !== btn || modal !== 'detail' || profileTab !== 0)
        throw Error(name + ' 关闭后未恢复焦点和详情');
    }
    if (!unlocked) closeModal();
  }
  changeProfileTab(2);
}

/**
 * @param {object} browser 测试浏览器。@param {number} width CSS 宽度。@param {number} height CSS 高度。
 * @returns {Promise<void>} 逐件进入真实界面，选择器和养成消耗使用同一批角色。
 */
async function check(browser, width, height) {
  const page = await browser.newPage({ viewport: { width, height }, offline: true,
    isMobile: true, hasTouch: true, deviceScaleFactor: 2, reducedMotion: 'reduce' });
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  page.on('requestfailed', req => errors.push(req.url().slice(0, 80)));
  const preview = width === 390 && process.argv.includes('--preview');
  const shots = {};
  const inspect = async (id, selector, key, shard = false) => {
    const target = page.locator(selector);
    await target.evaluate(inspectPortrait, { id, shard });
    if (key && preview) {
      await target.evaluate(el => el.scrollIntoView({ block: 'center' }));
      const bytes = await target.screenshot({ animations: 'disabled' });
      (shots[id] ??= {})[key] = bytes.toString('base64');
    }
  };
  await page.goto(pathToFileURL(file).href);
  const { heroes, pets, scroll, stone, labels } = await page.evaluate(() => {
    pool();
    window.testPalette = [...document.querySelectorAll('.rarityList span')].map(el => getComputedStyle(el).getPropertyValue('--tier'));
    return { heroes: ids[0], pets: ids[1], scroll: scrollId, stone: stoneId, labels: names.map((name,id) => [name,qualityNames[quality[id]]]) };
  });
  const roster = [...heroes, ...pets];
  for (const id of roster) await inspect(id, '.itemChances [data-kind="' + id + '"]', 'pool');
  // 先看锁定状态，解锁后再检查装备、养成与阵容。存档的升星数字故意与品质错开。
  await page.evaluate(() => navigate(0));
  for (const id of heroes) await inspect(id, '[data-do="select:' + id + '"] .characterPlaque');
  await page.evaluate(() => navigate(1));
  for (const id of pets) await inspect(id, '[data-do="select:' + id + '"] .characterPlaque');
  await page.evaluate(() => {
    for (const id of ids[0]) s.roster[id] = { lv: 8, star: 2, shards: 15 };
    for (const id of ids[1]) s.pets[id] = { rank: 2, shards: 12 };
    navigate(3);
    bag = 1;
    render();
  });
  await inspect(scroll, '.supplies .scrollSquare', 'bag');
  await inspect(stone, '.supplies .stoneSquare');
  for (const id of roster) await inspect(id, '.shardCell [data-kind="' + id + '"]', 'bag', true);
  for (const group of [heroes, pets]) {
    await page.evaluate(i => navigate(i), group === heroes ? 0 : 1);
    for (const id of group) {
      await inspect(id, '[data-do="select:' + id + '"] .characterPlaque', 'catalog');
      await page.evaluate(checkDetail, id);
      await inspect(id, '.qualityGem');
      await inspect(id, '.materialCosts .shardSquare', 'cost', true);
      if (id === heroes[0]) {
        await page.evaluate(() => changeProfileTab(1));
        await inspect(scroll, '.materialCosts .scrollSquare', 'cost');
      }
      await page.evaluate(() => closeModal());
    }
  }
  await page.evaluate(() => { navigate(4); showFormation(0); });
  await inspect(scroll, '.partyLoot .scrollSquare', 'preview');
  await inspect(stone, '.partyLoot .stoneSquare');
  for (const group of [heroes, pets]) {
    await page.evaluate(pet => swap(pet ? s.pet : s.team[0]), group === pets);
    for (const id of group) await inspect(id, '[data-do="replace:' + id + '"] .characterPlaque', 'pick');
    await page.evaluate(() => closeModal());
  }
  for (const id of roster) {
    await page.evaluate(i => {
      if (i < 6) s.team = [i, ...ids[0].filter(n => n !== i).slice(0,2)];
      else s.pet = i;
      showFormation(0);
    }, id);
    await inspect(id, '[data-do="swap:' + id + '"] .itemFrame', 'team');
  }
  await page.evaluate(() => {
    const fight = startFight(s, 0);
    endRaid(Object.assign(fight, { over: '胜利', wave: 5 }));
  });
  await inspect(scroll, '.stageLoot .scrollSquare', 'recap');
  await inspect(stone, '.stageLoot .stoneSquare');
  await page.evaluate(() => {
    navigate(2);
    s.history = [...ids[0], ...ids[1]].map((id, i) => {
      const group = id < 6 ? 0 : 1;
      return { num: i + 1, board: [group,group,group,0,1,2,1,2,0],
        rewards: [{ line: 0, group, picks: [{ id, first: false }] }] };
    });
    historyList();
  });
  for (const [i, id] of roster.entries()) await inspect(id, '[data-do="record:' + i + '"] .itemFrame', 'history', true);
  for (const id of roster) {
    await page.evaluate(i => showResult(s.history[i], true), roster.indexOf(id));
    await inspect(id, '.prizeArt .itemFrame', 'result', true);
  }
  assert.deepEqual(errors, []);
  if (preview) await require('./tools/ui-review/portraits.cjs')(browser, shots, roster, scroll, labels);
  await page.close();
  console.log(width, height, '六名忍者、五只通灵兽、十一种碎片、修行卷轴与强化石核对通过');
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    for (const size of [[360, 640], [390, 844], [320, 568], [583, 924]]) await check(browser, ...size);
  } finally {
    await browser.close();
  }
})();
