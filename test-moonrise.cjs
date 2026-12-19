'use strict';
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const assert = require('node:assert/strict');
const { combatIds, combatRig } = require('./combatRig');
const { spiritRig, spiritRegions } = require('./spiritRig');
const read = (file) => fs.readFileSync(path.join(__dirname, file), 'utf8');
const data = (file) => JSON.parse(read('spine/' + file + '.json'));
const signs = data('signs');
for (const id of [...combatIds, 7, 8, 9, 10, 11]) {
  const beast = id >= 7 && id <= 11;
  const normal = data('combat-' + id),
    enemy = !beast && id >= 6,
    rig = enemy ? null : data('awaken-' + id);
  const make = beast ? spiritRig : combatRig;
  assert.deepEqual(normal, JSON.parse(JSON.stringify(make(id, id === 12 ? 'idle' : 'skill'))));
  if (enemy) {
    assert.throws(() => make(id, 'awaken'), RangeError);
    assert.ok(!fs.existsSync(path.join(__dirname, 'spine/awaken-' + id + '.json')));
    if (id !== 12) {
      assert.equal(normal.slots.find(s=>s.name==='arc').color,'ffffff00');
      assert.equal(normal.animations.attack.slots.arc.attachment[0].name,null);
      assert.equal(normal.animations.skill.slots.arc.attachment[0].name,'arc');
    }
    if (id === 12) assert.throws(() => make(12, 'skill'), RangeError);
  } else {
    assert.deepEqual(rig, JSON.parse(JSON.stringify(make(id, 'awaken'))));
    assert.deepEqual(Object.keys(rig.animations), ['awaken']);
  }
  if (!beast && id > 0) {
    for (const form of [normal, rig].filter(Boolean)) {
      const parents = Object.fromEntries(form.bones.map((b) => [b.name, b.parent]));
      for (const [name, base] of Object.entries({
        head: 'neck',
        neck: 'body',
        grip: 'hand',
        edge: 'grip',
        shin: 'leg',
        backShin: 'backLeg',
      }))
        assert.equal(parents[name], base);
    }
    assert.equal(normal.animations.run.slots.edge.attachment[0].name, null);
    if (rig)
      for (const key of id === 1 ? ['head'] : ['head', 'edge'])
        assert.notEqual(normal.skins[0].attachments[key][key].path, rig.skins[0].attachments[key][key].path);
  }
  if ([3, 4, 5].includes(id)) {
    // 常态、觉醒都应将护腿末端绑在踝点，鞋帮压住护腿，不能把鞋换到小腿后面。
    for (const form of [normal, rig]) {
      const order = form.slots.map(slot => slot.name);
      for (const [boot, shin] of [['foot', 'shin'], ['backFoot', 'backShin']]) {
        const parts = form.skins[0].attachments;
        assert.ok(order.indexOf(boot) > order.indexOf(shin));
        assert.equal(parts[boot][boot].type, 'mesh');
        const calf = parts[shin][shin];
        assert.equal(calf.type, 'mesh');
        const bones = new Set();
        for (let i = 0; i < calf.vertices.length;) {
          for (let n = calf.vertices[i++]; n > 0; n--, i += 4) bones.add(form.bones[calf.vertices[i]].name);
        }
        assert.deepEqual(bones, new Set([shin, boot]));
      }
    }
  }
  if (id === 2) {
    const { offGrip, grip } = normal.skins[0].attachments;
    assert.equal(offGrip.offGrip.path, 'clan_iwazoInward');
    assert.equal(offGrip.offGrip.rotation, -90);
    assert.notEqual(offGrip.offGrip.path, grip.grip.path);
    // 仅不动阵临时把远拳移到锤柄前方，两只手必须在同一帧握紧、松开。
    const ward = normal.animations.skill;
    assert.equal(grip.brace.path, 'clan_ironFist');
    assert.equal(offGrip.brace.path, offGrip.offGrip.path);
    assert.equal(normal.animations.attack.drawOrder, undefined);
    const index = name => normal.slots.findIndex(slot => slot.name === name);
    assert.deepEqual(ward.drawOrder, [
      { time: 0.125, offsets: [{ slot: 'offGrip', offset: index('edge') - index('offGrip') }] },
      { time: 0.61, offsets: [] },
    ]);
    for (const name of ['grip', 'offGrip'])
      assert.deepEqual(ward.slots[name].attachment, [
        { time: 0, name }, { time: 0.125, name: 'brace' }, { time: 0.61, name },
      ]);
    for (const form of [normal, rig]) {
      const skin = form.skins[0].attachments;
      for (const key of ['foot', 'backFoot']) assert.equal(skin[key][key].path, 'clan_iwazoSandal');
      for (const key of ['shin', 'backShin']) assert.equal(skin[key][key].path, 'clan_iwazoGreave');
    }
  }
  if (id === 1) {
    // 雪樱共用衣服、马尾和折扇。两张表情只换头骨附件，掌心向上的手型只用于扇舞。
    const parts = require('./poseData')[id];
    assert.deepEqual(parts.faces.gaze.slice(1, 8), parts.base.head.slice(1, 8));
    const { head, offGrip } = rig.skins[0].attachments;
    assert.equal(head.head.path, 'clan_sakuraGrace');
    assert.equal(head.gaze.path, 'clan_sakuraGaze');
    assert.equal(offGrip[rig.animations.awaken.slots.offGrip.attachment[0].name].path, 'clan_sakuraPalm');
    for (const [key, piece] of Object.entries(parts.base)) {
      if (key === 'head') assert.deepEqual(parts.strike.head.slice(1, 8), piece.slice(1, 8));
      else assert.deepEqual(parts.strike[key], piece, '雪樱觉醒更换了 ' + key);
    }
    assert.equal(parts.base.arm[0], parts.base.offArm[0]);
    assert.equal(parts.base.hand[0], parts.base.offHand[0]);
    // 慢跑握拳、疾跑并指后掠、施法展掌。检查实际选择的原件，避免换了插槽名却仍用同一只手。
    for (const [clip, path] of [['walk', 'clan_grips0'], ['run', 'clan_grips2'], ['skill', 'clan_grips1']]) {
      const key = normal.animations[clip].slots.offGrip.attachment[0].name;
      assert.equal(normal.skins[0].attachments.offGrip[key].path, path);
    }
    // 两套骨架的裙腰固定，褶边由三根骨分别牵引。损坏的权重会让花纹随角色移动漂离腰封。
    for (const form of [normal, rig]) {
      const shirt = form.skins[0].attachments.body.body;
      assert.equal(shirt.type, 'mesh');
      const drivers = new Set();
      for (let i = 0; i < shirt.vertices.length;) {
        let weight = 0;
        for (let n = shirt.vertices[i++]; n > 0; n--, i += 4) {
          drivers.add(form.bones[shirt.vertices[i]].name);
          weight += shirt.vertices[i + 3];
        }
        assert.ok(Math.abs(weight - 1) < 1e-6);
      }
      assert.deepEqual(drivers, new Set(['body', 'obi', 'fringe']));
      const mesh = form.skins[0].attachments.skirt.skirt;
      assert.equal(mesh.type, 'mesh');
      let i = 0;
      for (let uv = 0; uv < mesh.uvs.length; uv += 2) {
        let weight = 0;
        for (let n = mesh.vertices[i++]; n > 0; n--) {
          const bone = form.bones[mesh.vertices[i]].name;
          if (mesh.uvs[uv + 1] === 0) assert.equal(bone, form === normal ? 'skirtTop' : 'skirt');
          weight += mesh.vertices[i + 3];
          i += 4;
        }
        assert.ok(Math.abs(weight - 1) < 1e-6);
      }
      assert.equal(i, mesh.vertices.length);
    }
    for (const { bones } of [normal.animations.walk, normal.animations.run]) {
      const lift = name => bones[name].translate.map(key => key.y);
      const front = lift('frontPleat'), middle = lift('midPleat'), rear = lift('rearPleat');
      assert.ok(Math.max(...front) - Math.min(...front) > 5);
      assert.ok(Math.max(...rear) - Math.min(...rear) > 4);
      // 一个跨步里，中褶的最高点应晚于迎膝的前褶。
      const peak = values => values.indexOf(Math.max(...values.slice(0, values.length >> 1)));
      assert.ok(peak(middle) > peak(front));
    }
  }
  assert.ok(!normal.animations.awaken);
  if (beast) {
    assert.deepEqual(Object.keys(normal.animations), ['skill']);
    assert.ok(normal.slots.every((s) => !s.name.startsWith('pose_')));
    assert.ok(rig.slots.every((s) => s.name.startsWith('pose_')));
    assert.throws(() => make(id, 'run'));
  }
  if (id === 0) {
    // 空中双靴以胫骨为父级，常态仍由地面控制点反解双膝。两套姿势不能串用。
    for (const [boot, calf] of [
      ['foot', 'shin'],
      ['backFoot', 'backShin'],
    ]) {
      assert.equal(rig.bones.find((b) => b.name === boot).parent, calf);
      assert.equal(normal.bones.find((b) => b.name === boot).parent, 'root');
    }
    // 颈根从围巾下接入，转头围绕下颌旋转。
    assert.equal(rig.bones.find((b) => b.name === 'neck').parent, 'body');
    assert.equal(rig.bones.find((b) => b.name === 'head').parent, 'neck');
    const stack = rig.slots.map((s) => s.name);
    assert.ok(stack.indexOf('neck') < stack.indexOf('body') && stack.indexOf('body') < stack.indexOf('head'));
    assert.ok(rig.animations.awaken.bones.palm.scale.some((k) => k.x > 1.1));
    assert.ok(normal.skins[0].attachments.offGrip && !normal.skins[0].attachments.palm);
    assert.ok(rig.skins[0].attachments.palm && !rig.skins[0].attachments.offGrip);
    // 刀在指节下层，与手型共用拳心。动作内只允许手腕带刀转动。
    for (const form of [normal, rig].filter(Boolean)) {
      const pair = form.slots.filter((s) => s.name === 'edge' || s.name === 'grip');
      assert.deepEqual(
        pair.map((s) => [s.name, s.bone]),
        [
          ['edge', 'edge'],
          ['grip', 'edge'],
        ],
      );
      assert.equal(form.bones.find((b) => b.name === 'edge').parent, 'grip');
      for (const anim of Object.values(form.animations)) {
        assert.ok(!anim.bones.edge?.rotate);
        const seat = anim.bones.edge?.translate;
        if (seat) assert.ok(seat.every((k) => k.x === seat[0].x && k.y === seat[0].y));
      }
    }
    const raised = rig.skins[0].attachments;
    assert.equal(raised.grip.grip.path, 'c0_wrap');
    assert.equal(raised.grip.grip.rotation, -180);
    assert.equal(raised.grip.grip.scaleX, -1);
    // 手套和刀身分别挂图，校验火刀也绕刀柄上下翻面，防止只翻了手套。
    const blade = raised.edge.edge;
    assert.equal(blade.path, 'strike0_edge');
    assert.equal(blade.rotation, -180);
    assert.equal(blade.scaleX, -1);
    assert.ok(blade.x > 0 && blade.y < 0, '火刀必须从拳心向前下方弯');
    assert.equal(raised.offHand.offHand.path, 'strike0_reach');
    assert.equal(raised.foot.foot.path, 'strike0_tuck');
    assert.equal(raised.backFoot.backFoot.path, 'strike0_pointe');
    assert.equal(normal.skins[0].attachments.grip.grip.path, 'c0_wrap');
    const run = normal.animations.run.slots;
    assert.deepEqual(run.edge.attachment, [{ time: 0, name: null }]);
    assert.equal(normal.skins[0].attachments.grip.trail.scaleX, 1);
    assert.equal(normal.skins[0].attachments.offGrip.trail.scaleX, -1);
    for (const key of ['grip', 'offGrip']) {
      assert.deepEqual(run[key].attachment, [{ time: 0, name: 'trail' }]);
      assert.equal(normal.skins[0].attachments[key].trail.path, 'c0_trail');
    }
    // 朝右时，左拳从躯干后伸出，右肩、右腕、刀柄在前。包括刚导入的绑定姿势。
    const order = normal.slots.map((slot) => slot.name);
    assert.deepEqual(order.slice(order.indexOf('offArm')), [
      'offArm',
      'offHand',
      'offGrip',
      'body',
      'neck',
      'belt',
      'head',
      'arm',
      'hand',
      'edge',
      'grip',
    ]);
    const skin = normal.skins[0].attachments;
    // 压低重心时，踝带仍随小腿转动，并始终盖在靴身和绑腿上面。
    assert.equal(normal.slots.find((s) => s.name === 'backCuff').bone, 'backShin');
    assert.deepEqual(order.slice(order.indexOf('backFoot'), order.indexOf('backLeg')), [
      'backFoot',
      'backShin',
      'backCuff',
    ]);
    assert.equal(skin.backFoot.backFoot.path, 'c0_stance');
    assert.equal(skin.backCuff.backCuff.path, 'c0_cuff');
    assert.equal(skin.offGrip.offGrip.path, 'c0_inward');
    assert.equal(skin.offGrip.offGrip.rotation, -90);
    assert.equal(skin.offGrip.offGrip.scaleX, 1);
    for (const piece of [skin.offArm.offArm, skin.offHand.offHand, skin.offGrip.offGrip, skin.offGrip.trail])
      assert.equal(piece.color, 'd8d8d8ff');
    for (const [key, clip] of Object.entries(normal.animations)) {
      assert.ok(!clip.drawOrder);
      const moving = key === 'walk' || key === 'run';
      assert.deepEqual(clip.slots.backFoot.attachment, [{ time: 0, name: moving ? 'side' : 'backFoot' }]);
      assert.deepEqual(clip.slots.backCuff.attachment, [{ time: 0, name: moving ? null : 'backCuff' }]);
      if (key === 'run' || key === 'skill') {
        for (const name of ['edge', 'grip', 'offGrip']) assert.deepEqual(clip.slots[name], run[name]);
        continue;
      }
      for (const name of ['edge', 'grip', 'offGrip'])
        assert.deepEqual(clip.slots[name].attachment, [{ time: 0, name }]);
      assert.deepEqual(clip.bones.edge.translate[0], { time: 0, x: 0, y: 0 });
      assert.deepEqual(clip.bones.offGrip.translate[0], { time: 0, x: 0, y: 0 });
    }
    for (const key of ['head', 'sash', 'lock', 'edge']) {
      assert.notEqual(normal.skins[0].attachments[key][key].path, rig.skins[0].attachments[key][key].path);
    }
  }
  // 雪樱行礼、岩藏落锤时切换同轴表情，肢体和服饰从首帧开始一直由骨骼驱动。
  if (rig) {
    const awake = rig.animations.awaken;
    const live = [];
    for (const slot of rig.slots) {
      const keys = awake.slots[slot.name]?.attachment;
      if (keys) {
        if (id === 1 && slot.name === 'head') {
          assert.deepEqual(keys.map(k => k.name), ['gaze', 'head', 'gaze']);
          assert.ok(keys[1].time > 0 && keys[1].time < 0.16 && keys[2].time > 1.075 && keys[2].time < 1.31);
        } else if (id === 2 && slot.name === 'head') {
          assert.deepEqual(keys.map(k => k.name), ['steady', 'head', 'steady']);
          assert.deepEqual(rig.skins[0].attachments.head.steady, normal.skins[0].attachments.head.head);
          assert.ok(keys[1].time > 1.1 && keys[1].time < 1.31 && keys[2].time > 1.5);
        } else assert.equal(keys.length, 1, 'mid-clip switch ' + id + ' ' + slot.name);
        assert.equal(keys[0].time, 0);
      }
      if (keys ? keys[0].name : slot.attachment) live.push(slot.bone);
    }
    const torso = beast ? 'pose_body' : 'body';
    assert.ok(live.includes(torso));
    assert.ok(live.includes(beast ? 'pose_head' : 'head'));
    const moving = live.filter((key) => {
      if (awake.slots[key]?.color) return false;
      const angles = awake.bones[key]?.rotate?.map((k) => k.angle) || [];
      return Math.max(...angles) - Math.min(...angles) > 6;
    });
    assert.ok(moving.length >= 5, 'independent joints ' + id + ' ' + moving);
    const keys = awake.bones[beast ? 'pose_body' : 'hip'].translate;
    assert.ok(keys.some((k) => k.time === 1.31));
    assert.ok(keys.some((k) => k.time > 1.31 && k.time < 2));
    assert.deepEqual([keys[0].x, keys[0].y], [keys.at(-1).x, keys.at(-1).y]);
  }
  const atlas = read('spine/' + (beast ? 'beasts' : 'combat') + '.atlas').replaceAll('\r\n', '\n');
  for (const setup of [normal, rig].filter(Boolean)) {
    const seen = new Set();
    for (const b of setup.bones) {
      if (b.parent) assert.ok(seen.has(b.parent));
      seen.add(b.name);
    }
    for (const s of setup.slots) {
      const options = setup.skins[0].attachments[s.name];
      for (const { path } of Object.values(options)) assert.ok(atlas.includes('\n' + path + '\n'));
      if (s.attachment) assert.ok(options[s.attachment]);
      assert.ok(seen.has(s.bone));
    }
    const clips = setup.animations;
    const expected =
      setup === rig
        ? ['awaken']
        : beast
          ? ['skill']
          : ['idle', 'walk', 'run', 'down', 'attack', 'skill', 'hurt', 'win', 'break'].filter(
              (key) => id !== 12 || key !== 'skill',
            );
    assert.deepEqual(Object.keys(clips).sort(), expected.sort());
    for (const key of expected) {
      const clip = clips[key];
      const end = { attack: 0.66, skill: id === 0 ? 1.67 : beast ? 1.28 : enemy ? 1.55 : 0.82, awaken: 2, down: 0.75 }[key];
      for (const [name, tracks] of Object.entries(clip.bones)) {
        assert.ok(seen.has(name));
        for (const keys of Object.values(tracks)) {
          assert.equal(keys[0].time, 0);
          keys.forEach((frame, i) => {
            assert.ok(Object.values(frame).every(Number.isFinite));
            if (i) assert.ok(frame.time > keys[i - 1].time);
          });
          if (end) assert.ok(Math.abs(keys.at(-1).time - end) < 1e-6);
          if (['idle', 'walk', 'run'].includes(key))
            for (const prop of Object.keys(keys[0]).filter((p) => p !== 'time'))
              assert.ok(Math.abs(keys[0][prop] - keys.at(-1)[prop]) < 1e-5, [id, key, name, prop].join(' '));
        }
      }
      const hit = { attack: 0.29, skill: id === 0 ? 0.62 : beast ? 0.60 : enemy ? 1.18 : 0.38, awaken: 1.31 }[key];
      if (hit) assert.deepEqual(clip.events, [{ time: hit, name: 'hit' }]);
    }
  }
  const fx = signs.animations['awaken-' + id];
  if (enemy) {
    assert.ok(!fx);
    continue;
  }
  assert.ok(fx && !fx.events);
  for (const slot of Object.values(fx.slots)) {
    assert.ok(slot.color.some((k) => k.time === 1.31 && k.color === 'ffffffff'));
    assert.equal(slot.attachment.at(-1).name, null);
  }
}
for (const { x, y, w, h } of Object.values(spiritRegions)) {
  assert.ok(x >= 6 && x + w <= 1821 && y >= 6 && y + h <= 1884);
}
console.log('25 independent combat rigs, loop seams, attack events and independent FX passed');
const {
  initial,
  startFight,
  sendReinforcements,
  impact,
  hurt,
  bossOpening,
  freezeEnemies,
  castImpact,
  stepFight,
} = vm.runInNewContext(
  read('game.js') +
    '\n' +
    read('battle.js') +
    '\n({initial,startFight,sendReinforcements,impact,hurt,bossOpening,freezeEnemies,castImpact,stepFight})',
);
/** @param {number} index 关卡索引 @returns {object} 刚抬手的首领和固定无暴击的战斗 */
function encounter(index) {
  const f = startFight(initial(), index, () => 0.99);
  f.wave = 4;
  f.enemies = [];
  f.incoming = [];
  sendReinforcements(f);
  const boss = f.enemies[0],
    hero = f.units[0];
  boss.action = { target: hero, start: 0, hit: 1.18, end: 1.55, all: true };
  return { f, boss, hero };
}
{
  const { f, boss, hero } = encounter(0);
  boss.action.all = false;
  hurt(f, hero, boss, 10, 'ult', 28);
  assert.equal(boss.poise, 28);
  boss.action.all = true;
  hurt(f, hero, boss, 10, 'ult', 28);
  assert.equal(boss.poise, 84);
  f.scrolls.push('crush');
  hurt(f, hero, boss, 10, 'ult', 28);
  assert.ok(Math.abs(boss.poise - 179.2) < 1e-6);
  hurt(f, hero, boss, 10, 'ult', 28);
  assert.equal(boss.action, null);
  assert.ok(boss.broken > f.time);
  assert.equal(bossOpening(boss, f.time), null);
}
for (const kind of ['shadow', 'link']) {
  const { f, boss, hero } = encounter(1);
  assert.equal(bossOpening(boss, 0), null);
  f.time = 1.18;
  impact(f, boss, boss.action);
  boss.action = null;
  const hp = boss.hp;
  hurt(f, hero, boss, 100, 'ult');
  assert.equal(hp - boss.hp, 135);
  assert.equal(bossOpening(boss, 2.38), null);
  hurt(f, hero, boss, 10, kind, 5);
  assert.ok(boss.broken > f.time);
  assert.equal(bossOpening(boss, f.time), null);
}
{
  const { f, boss } = encounter(1);
  freezeEnemies(f, 3);
  assert.equal(bossOpening(boss, 1.2), null);
}
// 验证实际秘卷产生的延时追击。持有秘卷和主动技本身都不应跳过命中判定。
for (const scroll of ['shade', 'echo', 'chain', 'star']) {
  const { f, boss, hero } = encounter(1);
  f.time = boss.action.hit;
  impact(f, boss, boss.action);
  boss.action = null;
  f.scrolls.push(scroll);
  if (scroll === 'echo') f.ninjaCasts = 1;
  if (scroll === 'chain') {
    f.lastCaster = f.units[1];
    f.lastCast = f.time - 1;
  }
  if (scroll === 'star') {
    // 追击落地前禁用其他忍者的自动普攻，只观察这一次分身命中。
    for (const unit of f.units) unit.cd = 20;
    f.combo = 6;
    f.lastHit = f.time;
  }
  castImpact(f, { id: hero.id, u: hero, target: boss, slot: 0, power: 1 });
  if (scroll === 'star') {
    assert.equal(f.combo, 6);
    assert.equal(f.queue.length, 0);
    hero.action = { target: boss, basic: 'close' };
    impact(f, hero, hero.action);
    hero.action = null;
    assert.equal(f.combo, 7);
  }
  assert.ok(
    f.queue.some((q) => q.kind === (scroll === 'chain' ? 'link' : 'shadow')),
    scroll,
  );
  assert.ok(boss.broken <= f.time, scroll);
  for (let frame = 0; frame < 20; frame++) stepFight(f, 1 / 60);
  assert.ok(boss.broken > f.time, scroll);
  if (scroll === 'star') assert.equal(f.combo, 7);
}
// 追加伤害保留总伤害和削韧，但不能续连或在 7、8 的倍数重复触发秘卷。
{
  const { f, hero, boss } = encounter(0);
  f.scrolls.push('star', 'drain');
  hero.action = { target: boss, basic: 'close' };
  hero.hp = 1;
  for (let i = 0; i < 7; i++) impact(f, hero, hero.action);
  const total = f.total;
  f.time = 2;
  for (const kind of ['bolt', 'storm', 'link', 'burn', 'flame', 'shadow', 'ult', 'pet', 'awakening'])
    hurt(f, hero, boss, 1, kind);
  assert.ok(f.total > total);
  assert.deepEqual([f.combo, f.record, f.lastHit, f.queue.length, hero.hp], [7, 7, 0, 1, 1]);
  impact(f, hero, hero.action);
  const healed = hero.hp;
  assert.ok(healed > 1);
  f.time = 4;
  hurt(f, hero, boss, 1, 'burn');
  assert.equal(hero.hp, healed);
  f.time = 4.51;
  impact(f, hero, hero.action);
  assert.deepEqual([f.combo, f.record], [1, 8]);
}
console.log('Boss tells, counter scrolls, interruptions and recovery windows passed');
