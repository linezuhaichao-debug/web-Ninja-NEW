'use strict';
const assert = require('node:assert/strict');
const { check, player } = require('./player.cjs');

/**
 * @param browser 独立 Chrome。@param width 预览宽。@param height 预览高。
 * @param top 微信胶囊下沿。@param bottom 系统手势保留区。均以 CSS 像素计。
 * @returns {Promise<void>} 测试时注入窗口数据，检查主界面和战斗的完整触摸区域。
 */
async function exercise(browser, width, height, top, bottom) {
  const { start, page, tap, wait, shot, close } = await player(browser, width, height);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await start();
  await page.evaluate(({ top, bottom }) => {
    document.body.style.filter = 'grayscale(1)';
    const cc = window.ccGame;
    const size = cc.view.getVisibleSize();
    const h = bottom * size.height / innerHeight;
    cc.sys.getSafeAreaRect = () => new cc.Rect(0, h, size.width, size.height - h);
    window.wx = {
      getWindowInfo: () => ({ windowHeight: innerHeight }),
      getMenuButtonBoundingClientRect: () => ({ bottom: top }),
    };
    cc.find('Canvas').components.find(c => c.play?.session).play.navigate(2);
  }, { top, bottom });
  await page.waitForTimeout(150);
  const verify = async keys => {
    const bounds = await page.evaluate(keys => {
      const cc = window.ccGame;
      const size = cc.view.getVisibleSize();
      return keys.map(key => {
        const item = window.find(key).getComponent(cc.UITransform);
        const center = item.convertToWorldSpaceAR(new cc.Vec3());
        const upper = (size.height - center.y - item.height / 2) * innerHeight / size.height;
        const lower = (size.height - center.y + item.height / 2) * innerHeight / size.height;
        return { key, upper, lower, width: item.width, height: item.height };
      });
    }, keys);
    for (const rect of bounds) {
      assert(rect.upper >= top - 0.5 && rect.lower <= height - bottom + 0.5, JSON.stringify(rect));
      assert(rect.width >= 44 && rect.height >= 44, JSON.stringify(rect));
    }
  };
  await verify(['Game/Header/Settings', 'Game/Header/Profile', 'Game/Cabinet/Lever', 'Game/Dock/Tab4']);
  await shot('insets-home');
  await tap('Game/Dock/Tab4');
  await tap('Game/Stage0');
  await tap('Game/Formation/Border/Sheet/Start');
  await wait('Battle/Deck/Spin');
  await verify(['Battle/Hud/Auto', 'Battle/Hud/Pause', 'Battle/Deck/Spin']);
  await page.waitForFunction(() => window.ccGame.find('Canvas').components.find(c => c.play?.session)
    .play.encounter.raid.fight.chances > 0);
  await tap('Battle/Deck/Spin');
  await page.waitForTimeout(1080);
  await shot('insets-battle');
  await tap('Battle/Hud/Pause');
  await tap('Battle/Pause/Border/Sheet/Retreat');
  await wait('Game/Stage0');
  await close();
  console.log(width, height, '胶囊及底部安全区', top, bottom, '通过');
}
check(async browser => {
  await exercise(browser, 390, 844, 88, 34);
  await exercise(browser, 360, 640, 58, 20);
}).catch(error => { console.error(error); process.exitCode = 1; });
