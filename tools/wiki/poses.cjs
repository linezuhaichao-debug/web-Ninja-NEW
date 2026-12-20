'use strict';
// 仅在 Spine 文件或贴图改变时重拍。读已交付的 JSON，避免把战斗播放器和大图集载入 Wiki。
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(require.resolve('playwright-core', { paths: [process.cwd(), path.resolve(__dirname, '../../.test')] }));
const root = path.resolve(__dirname, '../..');
const out = path.join(root, 'wiki/poses');

/**
 * @param {{id:number,rig:object,clip:string,time:number}} input 角色、独立骨架、动作与采样秒数。
 * @returns {{image:string,width:number,height:number,joints:Array}} 透明原图及同一画布下的父子关节坐标。
 * 在 Chrome 中使用项目的插槽排序、加权网格和原件变换，保留起手和命中帧，不叠加战场特效。
 */
function sample({ id, rig, clip, time }) {
  const scale = 4, origin = 1024;
  const sheet = document.createElement('canvas');
  sheet.width = sheet.height = origin * 2;
  const c = sheet.getContext('2d', { willReadFrequently: true });
  c.translate(origin, origin);
  c.scale(scale, scale);
  const world = bindPuppet(rig, window.sheetImage, true, id)(c, clip, time);
  // 裁到实色边界。禁止用固定缩放硬裁，以免截到伸出的武器或觉醒尾焰。
  const pixels = c.getImageData(0, 0, sheet.width, sheet.height).data;
  let x0 = sheet.width, y0 = sheet.height, x1 = 0, y1 = 0;
  for (let i = 3; i < pixels.length; i += 4) {
    if (!pixels[i]) continue;
    const x = (i >> 2) % sheet.width, y = (i >> 2) / sheet.width | 0;
    x0 = Math.min(x0, x);
    y0 = Math.min(y0, y);
    x1 = Math.max(x1, x);
    y1 = Math.max(y1, y);
  }
  if (x0 < 1 || y0 < 1 || x1 >= sheet.width - 1 || y1 >= sheet.height - 1 || x1 <= x0)
    throw Error('检查取景 ' + id + ' ' + clip);
  const tile = document.createElement('canvas');
  const width = tile.width = x1 - x0 + 3;
  const height = tile.height = y1 - y0 + 3;
  tile.getContext('2d').drawImage(sheet, 1 - x0, 1 - y0);
  // 只在图上标主关节，省去场景、火花、装饰物和原点连线。父子关系直接取自导出文件。
  const main = /^(hip|body|neck|head|leg|shin|foot|backLeg|backShin|backFoot|offArm|offHand|offGrip|arm|hand|grip|edge|palm|tail\d*|tip\d+|calf|heel|fore|blade|stick|bell|flask|orb)(Far)?$/;
  const joints = [];
  const indices = new Map();
  for (const { name, parent } of rig.bones) {
    const m = world[name];
    if (!main.test(name.replace(/^pose_/, '')) || m.size < .01) continue;
    const x = Math.round(origin + scale * m.x) - x0 + 1, y = Math.round(origin + scale * m.y) - y0 + 1;
    if (x < 0 || x > width || y < 0 || y > height) continue;
    indices.set(name, joints.length);
    joints.push([name, indices.get(parent) ?? -1, x, y]);
  }
  return { image: tile.toDataURL('image/webp', .94).split(',')[1], width, height, joints };
}

/** @returns {Promise<void>} 生成每人三张静帧及关节表，无需启动游戏或读写玩家存档。 */
async function build() {
  const browser = await chromium.launch({ channel: 'chrome' });
  const frames = {};
  try {
    fs.mkdirSync(out, { recursive: true });
    const page = await browser.newPage({ offline: true });
    for (const file of ['art', 'poseData', 'boardRig', 'combatMesh', 'combatRig'])
      await page.addScriptTag({ path: path.join(root, file + '.js') });
    for (const [sheet, ids] of [['duel', [0, 1, 2, 3, 4, 5]], ['beasts', [7, 8, 9, 10, 11]]]) {
      const png = fs.readFileSync(path.join(root, 'assets', sheet + '.png')).toString('base64');
      await page.evaluate(async src => {
        window.sheetImage = Object.assign(new Image(), { src });
        await window.sheetImage.decode();
      }, 'data:image/png;base64,' + png);
      for (const id of ids) {
        frames[id] = {};
        for (const key of ['start', 'skill', 'awaken']) {
          const rig = require(path.join(root, 'spine', (key === 'awaken' ? 'awaken-' : 'combat-') + id + '.json'));
          const clip = key === 'start' ? (id < 6 ? 'idle' : 'skill') : key;
          const time = key === 'start' ? 0 : rig.animations[clip].events.find(e => e.name === 'hit').time;
          const { image, ...frame } = await page.evaluate(sample, { id, rig, clip, time });
          const file = id + '-' + key + '.webp';
          fs.writeFileSync(path.join(out, file), Buffer.from(image, 'base64'));
          frames[id][key] = { ...frame, time, bones: rig.bones.length, slots: rig.slots.length };
        }
      }
    }
    fs.writeFileSync(path.join(root, 'wiki/data/poses.js'), '// 由 node tools/wiki/poses.cjs 从 Spine 导出文件取样。\n' +
      'const wikiPoses = {\n' + Object.entries(frames).map(([id, poses]) => '  ' + id + ': ' + JSON.stringify(poses)).join(',\n') + '\n};\n');
  } finally { await browser.close(); }
}
build();
