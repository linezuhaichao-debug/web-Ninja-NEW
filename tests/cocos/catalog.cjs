'use strict';
const assert = require('node:assert/strict');
const { check, player } = require('./player.cjs');
const { ts } = require('./domain.cjs');

/** @returns 满货架、全部角色和足量材料的独立 v2 测试档，进度只写浏览器临时上下文。 */
function inventory() {
  const s = ts.initial();
  s.stones = 90;
  s.gold = 40000;
  for (const k of ts.ids[0]) s.roster[k] = { lv: 1, star: 1, shards: 15 };
  for (const k of ts.ids[1]) s.pets[k] = { rank: 1, shards: 15 };
  for (let i = 0; i < 3; i++) ts.addGear(s, 12);
  for (let i = 0; i < 26; i++) ts.addGear(s, 12 + i % 10);
  return s;
}

/** @param browser 浏览器。@param width 宽。@param height 高。@returns 无。逐个挂载角色，验证交易与跨页返回。 */
async function verify(browser, width, height) {
  const { page, start, tap, shot, wait, read, close } = await player(browser, width, height, inventory());
  await start();
  const profile = 'Game/Profile/';
  const equip = profile + 'Equip/Border/Sheet/Items/List/';
  const bag = 'Game/Bag/';
  const train = bag + 'Train/Border/Sheet/';
  for (const tab of [0, 1]) {
    const info = profile + 'Controls/Info/' + (tab ? 'PetSheet/' : '');
    await tap('Game/Dock/Tab' + tab);
    for (const id of ts.ids[tab]) {
      await tap('Game/Character' + id);
      await page.waitForFunction(() => !!window.find('Game/Profile/Portrait/Rig')?.getComponent(window.ccGame.sp.Skeleton)?.skeletonData);
      const who = await page.evaluate(p => window.find(p).getComponent(window.ccGame.sp.Skeleton).skeletonData.name, profile + 'Portrait/Rig');
      assert.equal(who, 'hero-' + id);
      await tap(profile + 'Zoom');
      await tap(profile + 'Zoom');
      await tap(info + 'Awaken');
      await tap(profile + 'Ability/Border/Sheet/Close');
      if (id === 0 || id === 8) {
        await tap(info + 'Tab1');
        await tap(info + 'Grow');
        if (id === 0) {
          await tap(info + 'Tab2');
          await tap(info + 'Grow');
        }
      }
      if (id === 1) {
        await tap(info + 'Tab3');
        await tap(info + 'Slot0');
        await tap(equip + 'Row12/Wear12');
        await tap(profile + 'Transfer/Border/Sheet/Accept');
        assert.equal((await read()).equips[12].owner, 1);
        await tap(info + 'Slot0');
        await tap(equip + 'Row12/Wear12');
        assert.equal((await read()).equips[12].owner, null);
        await tap(info + 'Slot0');
        // 闲置列表按品质降序，穿戴最前面的可选武器。
        const k = ts.slotCandidates(await read(), 1, 0).idle[0];
        const active = await page.evaluate(({ name, k }) => {
          const cc=window.ccGame;
          const view=window.find(name+'Items').getComponent(cc.ScrollView);
          const row=window.find(name+'Items/List/Row'+k);
          view.scrollToOffset(new cc.Vec2(0,Math.max(0,-row.position.y-140)),0);
          return !!row;
        }, {name:profile+'Equip/Border/Sheet/',k});
        assert(active);
        await page.waitForTimeout(160);
        await tap(equip + 'Row'+ k+'/Wear' + k);
        assert.equal((await read()).equips[k].owner, 1);
      }
      if (id === 9) await tap(info + 'Tab2');
      await tap(profile + 'Back');
    }
  }
  const grown = await read();
  assert.deepEqual([grown.roster[0].lv, grown.roster[0].star, grown.pets[8].rank, grown.pet], [2, 2, 2, 9]);
  await tap('Game/Dock/Tab3');
  await tap(bag + 'Idle/Next');
  await tap(bag + 'Idle/Prev');
  await tap(bag + 'Materials');
  await shot('materials');
  await tap(bag + 'Gear');
  const current = ts.gearGroups(grown).equipped.find(id => grown.equips[id].owner === 1);
  await tap(bag + 'Worn/Gear' + current);
  await tap(train + 'Upgrade');
  await wait('Toast');
  await tap(train + 'Star');
  await tap(train+'Upgrade');
  const copy = ts.gearStarUp(await read(), current).candidates[0];
  await tap(bag + 'Copies/Border/Sheet/Choices/List/Gear' + copy);
  await tap(bag+'Copies/Border/Sheet/Accept');
  await tap(train+'Close');
  const forged = await read();
  assert.equal(forged.equips[current].lv, 2);
  assert.equal(forged.equips[current].star, 2);
  assert.equal(forged.equips[copy], undefined);
  assert.equal(forged.stones, 89);
  await start();
  assert.deepEqual(await read(), forged);
  await close();
  console.log(width, '十一角色、全屏、培养、转移卸下、分页、强化、升星及重启通过');
}
if (require.main === module) check(async browser => {
  await verify(browser, 390, 844);
  await verify(browser, 360, 640);
}).catch(e => { console.error(e); process.exitCode = 1; });
module.exports = { inventory };
