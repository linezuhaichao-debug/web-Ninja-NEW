'use strict';
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { check } = require('./player.cjs');

/**
 * @param browser 无头 Chrome。
 * @returns {Promise<void>} 在桌面浏览器内操作真实预览页，切换设备尺寸后确认进度未丢失。
 */
async function desktop(browser) {
  const server = spawn(process.execPath, ['tools/cocos/preview.cjs', '--built'], {
    env: { ...process.env, PREVIEW_PORT: '0' }, windowsHide: true, stdio: ['ignore', 'pipe', 'inherit'],
  });
  try {
    const [line] = await Promise.race([once(server.stdout, 'data'), once(server, 'exit').then(() => {
      throw new Error('预览服务在启动时退出');
    })]);
    const url = line.toString().match(/http:\/\/127\.0\.0\.1:\d+\//)[0];
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.setDefaultTimeout(15000);
    await page.goto(url);
    for (const [width, height, expected] of [[390, 844, 25], [360, 640, 24]]) {
      if (width === 360) {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await Promise.all([page.waitForEvent('framenavigated', frame => frame !== page.mainFrame()),
          page.getByText('360 × 640').click()]);
      }
      const frame = page.frames()[1];
      await frame.waitForLoadState('load');
      await frame.evaluate(async () => {
        const cc = window.ccGame = await window.System.import('cc');
        window.find = name => cc.find('Canvas/' + name);
        window.balance = () => cc.find('Canvas').components.find(c => c.play?.session).play.session.read().progress.tickets;
      });
      await frame.waitForFunction(() => window.find('Opening/Status')?.getComponent(window.ccGame.Label).string.includes('就绪'));
      const box = await page.locator('iframe').boundingBox();
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      await frame.waitForFunction(() => window.find('Game/Cabinet/Lever')?.activeInHierarchy);
      const spot = await frame.evaluate(() => {
        const cc = window.ccGame;
        const lever = window.find('Game/Cabinet/Lever').getComponent(cc.UITransform);
        const pos = lever.convertToWorldSpaceAR(new cc.Vec3());
        const v = cc.view.getVisibleSize();
        return { x: pos.x / v.width, y: 1 - pos.y / v.height, dy: lever.height / v.height / 4,
          width: innerWidth, height: innerHeight, balance: window.balance() };
      });
      assert.deepEqual([spot.width, spot.height], [width, height]);
      assert.equal(spot.balance, width === 390 ? 30 : 25);
      const x = box.x + box.width * spot.x;
      await page.mouse.move(x, box.y + box.height * (spot.y - spot.dy));
      await page.mouse.down();
      await page.mouse.move(x, box.y + box.height * (spot.y + spot.dy), { steps: 10 });
      await page.mouse.up();
      await frame.waitForFunction(() => window.find('Game/Result')?.activeInHierarchy);
      assert.equal(await frame.evaluate(() => window.balance()), expected);
      console.log(width, height, '鼠标召集后余券', expected);
    }
    assert.deepEqual(errors, []);
    await page.close();
  } finally { server.kill(); }
}
check(desktop).catch(error => { console.error(error); process.exitCode = 1; });
