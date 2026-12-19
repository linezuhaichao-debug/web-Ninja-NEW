// Run on a disposable offline page. Never read or write an existing user profile.
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(require.resolve('playwright-core', { paths: [__dirname, path.join(__dirname, '.test')] }));

async function check(browser, width, height) {
  const page = await browser.newPage({
    viewport: { width, height },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    offline: true,
    reducedMotion: width === 360 ? 'reduce' : 'no-preference',
  });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const open = () => page.goto(pathToFileURL(path.join(__dirname, process.argv[2] || 'index.html')).href);
  await open();
  await page.evaluate(() => document.fonts.ready);
  assert.equal(await page.locator('.rates [aria-pressed=true]').textContent(), '×5');
  assert.equal(await page.locator('.windows .face .reelArt img').count(), 9);
  assert.equal(await page.locator('nav .tabArt img').count(), 5);
  assert.equal(await page.locator('button .printPiece').count(), 0);
  assert.equal(await page.locator('.pendant svg').count(), 2);
  assert.equal(await page.locator('.settings .cog img').count(), 1);
  assert.deepEqual(await page.evaluate(async () => {
    await battleAtlas.decode();
    return [battleAtlas.naturalWidth, battleAtlas.naturalHeight];
  }), [3072, 3072]);
  // Long balances, overlapping controls, or a sprite stylesheet missing in the bundle.
  const layout = await page.evaluate(async () => {
    const missing = [];
    for (const key of ['--master', '--pass', '--workbench', '--badges', '--portraits', '--regions']) {
      const url = getComputedStyle(document.documentElement).getPropertyValue(key);
      const img = new Image();
      img.src = url.match(/url\(["']?([^"')]+)/)?.[1] || '';
      await img.decode();
      if (!img.naturalWidth) missing.push(key);
    }
    const old = s;
    for (const [gold,rubies,tickets] of [[13300,1180,30],[99999,9999,9999],[123456789,123456,12345]]) {
      s = { ...old, gold,rubies,tickets };
      header();
      const wallets=[...document.querySelectorAll('.walletPlate')];
      // 晴岚月轮顶栏用 K/M/B/T 向下截断，完整金额仍由无障碍名称和资源窗提供。
      const ruby = $('.currency:nth-child(2)');
      if(wallets.length!==3 || (rubies===1180 &&
          (ruby.querySelector('.balance').textContent!=='1.1K' || ruby.getAttribute('aria-label')!=='红玉 1,180')))
        throw Error('Wrong wallet values');
      for(const plate of wallets) {
        const [icon,amount,plus]=Array.from(plate.children,n=>n.getBoundingClientRect());
        const {right}=plate.getBoundingClientRect();
        if(icon.width<19 || plus.width<12 || icon.right>amount.left+1.5 ||
            amount.right>plus.left+.1 || plus.right>right+1)
          throw Error('Wallet icons or number overlap: '+plate.innerText);
      }
    }
    const gear=$('.gearRim').getBoundingClientRect();
    if(Math.abs(gear.width-gear.height)>.1 || getComputedStyle($('.gearRim')).borderRadius!=='50%')
      throw Error('Settings rim lost circular proportions');
    const headerOverflow = $('header').scrollWidth - $('header').clientWidth;
    const playerOverlap = $('.player').getBoundingClientRect().right - $('.resources').getBoundingClientRect().left;
    s = old;
    header();
    const blocked = [];
    for (const el of document.querySelectorAll('button')) {
      const {x,y,width:w,height:h} = el.getBoundingClientRect();
      if (!el.contains(document.elementFromPoint(x+w/2,y+h/2))) blocked.push(el.dataset.do || el.className);
    }
    return { missing, headerOverflow, playerOverlap, blocked };
  });
  assert.deepEqual(layout.missing, []);
  assert.deepEqual(layout.blocked, []);
  assert.ok(layout.headerOverflow <= 1 && layout.playerOverlap <= 1, JSON.stringify(layout));
  const tap = name => page.locator('[data-do="' + name + '"]').last().tap({timeout:4000});
  await tap('settings');
  await tap('close');
  for (const n of [10, 1, 2, 5]) {
    await tap('rate:' + n);
    assert.equal(await page.locator('.rates [aria-pressed="true"]').textContent(), '×'+n);
    assert.equal(await page.locator('.cost b').textContent(), '×'+n);
  }
  const grip = await page.locator('.grip').boundingBox();
  const lever = await page.locator('.lever').boundingBox();
  const x = grip.x + grip.width/2, y = grip.y + grip.height/2;
  const pull = async fraction => {
    await page.mouse.move(x,y);
    await page.mouse.down();
    await page.mouse.move(x,y+lever.height*fraction,{steps:5});
    await page.mouse.up();
  };
  const tickets = () => page.evaluate(() => s.tickets);
  const before = await tickets();
  await pull(.06);
  assert.equal(await tickets(), before);
  await pull(.65);
  await page.locator('.panel .settlement').waitFor({timeout:5500});
  assert.equal(await tickets(), before - 5);
  const order = () => page.evaluate(() =>
    [...document.querySelectorAll('.windows .face')].every((el,i) =>
      Number(el.dataset.symbol) === s.history[0].board[(i%3)*3+Math.floor(i/3)]));
  assert.ok(await order());
  await tap('close');
  await page.reload();
  assert.equal(await page.locator('.rates [aria-pressed=true]').textContent(), '×1');
  assert.equal(await tickets(), before - 5);
  assert.ok(await order());
  await tap('pool');
  await tap('history');
  assert.equal(await page.locator('.mini .badge').count(),9);
  await tap('close');
  assert.deepEqual(errors, []);
  await page.close();
  console.log(width+' × '+height+' cabinet, pulls, saved board and textures passed');
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    for (const [width,height] of [[360,640], [390,844], [629,916]]) await check(browser,width,height);
  } finally {
    await browser.close();
  }
})();
