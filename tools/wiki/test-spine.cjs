'use strict';
const assert = require('node:assert/strict');

/**
 * @param {import('playwright-core').Page} page 离线 Wiki。
 * @param {string} wiki 本地入口 URL。
 * @returns {Promise<void>} 核对 11 个图解、独立骨架与动作册的角色和命中时间。
 */
module.exports = async function checkSpine(page, wiki) {
  const members = { rigs: [0, 1, 2, 3, 4, 5], fox: [8, 7, 9, 10, 11] };
  const player = await page.context().browser().newPage({ offline: true, reducedMotion: 'reduce' });
  player.setDefaultTimeout(10000);
  const errors = [];
  player.on('pageerror', err => errors.push(err.message));
  try {
    for (const [key, ids] of Object.entries(members)) {
      await page.goto(wiki + '#motion');
      await page.locator('.row[href="#' + key + '"]').click();
      await page.locator('.roleTabs').waitFor();
      assert.equal(await page.locator('.roleTabs a').count(), ids.length);
      for (const id of ids) {
        await page.locator('.roleTabs a[href$="role=' + id + '"]').click();
        const tab = page.locator('.roleTabs a[aria-current="page"]');
        await page.locator('.roleTabs a[aria-current="page"][href$="role=' + id + '"]').waitFor();
        const name = (await tab.textContent()).trim();
        assert.equal(await page.locator('.rigGuide h2').textContent(), name);
        const frames = await page.evaluate(n => wikiPoses[n], id);
        const moves = await page.evaluate(([k, n]) => library.get(k).roles.find(r => r.id === n).moves, [key, id]);
        await page.locator('#bones').check();
        for (const [i, pose] of ['start', 'skill', 'awaken'].entries()) {
          await page.locator('[data-pose="' + i + '"]').click();
          const rig = require('../../spine/' + (i === 2 ? 'awaken-' : 'combat-') + id + '.json');
          const frame = frames[pose];
          assert.equal(frame.bones, rig.bones.length);
          assert.equal(frame.slots, rig.slots.length);
          assert.equal(frame.time, i ? rig.animations[pose].events.find(e => e.name === 'hit').time : 0);
          assert.ok(frame.joints.length >= 8 && frame.joints.every(([name]) => rig.bones.some(b => b.name === name)));
          const view = page.locator('.rigStage figure:visible');
          assert.equal(await view.locator('svg:visible circle').count(), frame.joints.length);
          assert.deepEqual(await view.locator('img').evaluate(async img => {
            await img.decode();
            return [img.naturalWidth, img.naturalHeight];
          }), [frame.width, frame.height]);
          if (i) assert.equal(await page.locator('.poseNote:visible strong').textContent(), moves[i - 1].name);
        }
        await page.locator('#bones').uncheck();
        assert.equal(await page.locator('.rigStage svg:visible').count(), 0);
        for (const width of [1024, 1366, 1920]) {
          await page.setViewportSize({ width, height: 768 });
          assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth &&
            document.querySelector('.rigTools').scrollWidth <= document.querySelector('.rigTools').clientWidth));
        }
        // 同一路径更换 hash 不会自动重启播放器，模拟从 Wiki 独立打开的新文档。
        await player.goto('about:blank');
        await player.goto(await page.locator('.rigGuide a').evaluate(a => a.href));
        await player.locator('nav button[aria-pressed="true"]').waitFor();
        assert.equal(await player.locator('h2').textContent(), name);
        assert.equal(await player.locator('#json').getAttribute('href'), 'spine/combat-' + id + '.json');
        assert.equal(await player.locator('#awakeJson').getAttribute('href'), 'spine/awaken-' + id + '.json');
        assert.deepEqual(await player.evaluate(n => [skillTiming(n).hit, awakeningTiming(n).hit], id), moves.map(m => m.hit));
      }
      await page.locator('.workflow details').last().locator('summary').click();
      await page.locator('.workflow .rigLinks a').first().waitFor();
      await page.locator('.workflow > a').click();
      await page.locator('.paper #chapters').waitFor();
      await page.locator('.readerBar a').first().click();
      await page.locator('.roleTabs').waitFor();
    }
  } finally { await player.close(); }
  assert.deepEqual(errors, []);
  await page.goto(wiki + '#rigs?find=Spine');
  await page.locator('.roleTabs').waitFor();
  await page.goto(wiki + '#fox?find=' + encodeURIComponent('瓶口'));
  await page.locator('.spine mark').waitFor();
  assert.equal(await page.locator('.rigGuide h2').textContent(), '蛙仙');
  await page.goto(wiki + '#rigs?find=' + encodeURIComponent('镜面碎开'));
  await page.locator('.poseNote mark').waitFor();
  assert.equal(await page.locator('.rigGuide h2').textContent(), '空山');
  await page.goto(wiki + '#fox?find=inariStride');
  await page.locator('.paper mark').waitFor();
  console.log('两册 Spine 模板、11 位角色跳转、33 张静帧、主骨骼、双时钟与原文检索通过。');
};
