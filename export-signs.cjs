'use strict';
const fs = require('node:fs');
const path = require('node:path');
const pose = require('./signatureArt');
const { combatIds } = require('./combatRig');

/**
 * 另存觉醒后景，由引擎按需与角色的分件觉醒叠加。
 * @returns {object} 同原点、同秒数的 Spine 3.8 JSON。只播画面，不重复派发伤害事件。
 */
function effectRig() {
  const attachments = {};
  const rig = {
    skeleton: { spine: '3.8.99', x: -152, y: -44, width: 320, height: 264, images: '../assets/' },
    bones: [{ name: 'root' }],
    slots: [],
    skins: [{ name: 'default', attachments }],
    animations: {},
  };
  const round = (value) => +value.toFixed(5);
  for (const id of [...combatIds.filter((id) => id < 6), 7, 8, 9, 10, 11]) {
    const clip = { bones: {}, slots: {} };
    rig.animations['awaken-' + id] = clip;
    // 采样包含命中和透明端点，缩放轨道相对 100×100 的附件。
    const times = [
      0, 0.32, 0.44, 0.56, 0.7, 0.85, 0.94, 1, 1.06, 1.12, 1.18, 1.24, 1.31, 1.35, 1.41, 1.47, 1.54, 1.62,
      1.7, 2,
    ];
    for (const time of times) {
      let order = 0;
      const phase = time <= 1.31 ? time / 1.31 : 1 + (time - 1.31) / 0.69;
      pose(id, phase, false, (index, x, y, w, h, r, opacity) => {
        const name = 'layer' + order++;
        const key = 'sign' + index;
        if (!attachments[name]) {
          rig.bones.push({ name, parent: 'root' });
          rig.slots.push({ name, bone: name });
          attachments[name] = {};
        }
        attachments[name][key] = { path: key, width: 100, height: 100 };
        const bone = (clip.bones[name] ??= { rotate: [], translate: [], scale: [] });
        const slot = (clip.slots[name] ??= {
          attachment: [
            { time: 0, name: key },
            { time: 2, name: null },
          ],
          color: [],
        });
        bone.translate.push({ time, x: round(x), y: round(-y) });
        bone.rotate.push({ time, angle: round((-r * 180) / Math.PI) });
        bone.scale.push({ time, x: round(w / 100), y: round(h / 100) });
        slot.color.push({
          time,
          color:
            'ffffff' +
            Math.round(opacity * 255)
              .toString(16)
              .padStart(2, '0'),
        });
      });
    }
  }
  return rig;
}
let atlas = '../assets/signs.png\nsize: 1448,1448\nformat: RGBA8888\nfilter: Linear,Linear\nrepeat: none\n';
for (let i = 0; i < 16; i++) {
  atlas +=
    'sign' +
    i +
    '\n  rotate: false\n  xy: ' +
    (i % 4) * 362 +
    ', ' +
    Math.floor(i / 4) * 362 +
    '\n  size: 362, 362\n  orig: 362, 362\n  offset: 0, 0\n  index: -1\n';
}
fs.writeFileSync(path.join(__dirname, 'spine/signs.atlas'), atlas);
fs.writeFileSync(path.join(__dirname, 'spine/signs.json'), JSON.stringify(effectRig()));
