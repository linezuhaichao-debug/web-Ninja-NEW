'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(
  require.resolve('playwright-core', { paths: [__dirname, path.join(__dirname, '.test')] }),
);
/**
 * 用实际的父子绘制矩阵将关节附近的采样点反投影到两块 PNG，检查共同覆盖的不透明区域。
 * 不计入特效、背景及其他遮住关节的衣物。采样步长 1 个战场单位。
 * @param {string[]} data 两张透明图集
 * @returns {Promise<object>} 采样帧数，连接数和覆盖不足的关节
 */
async function sampleJoints(data) {
  const pages = await Promise.all(
    data.map(async (src) => {
      const image = Object.assign(new Image(), { src });
      await image.decode();
      const { width, height } = image;
      const c = Object.assign(document.createElement('canvas'), { width, height }).getContext('2d');
      c.drawImage(image, 0, 0);
      return { width, pixels: c.getImageData(0, 0, width, height).data };
    }),
  );
  const ctx = document.createElement('canvas').getContext('2d');
  const contacts = new Map();
  let frames = 0,
    count = 0;
  for (const id of [...combatIds, 7, 8, 9, 10, 11]) {
    const beast = id >= 7 && id <= 11;
    const { width, pixels } = pages[Number(beast)];
    const rig = beast ? spiritRig(id) : combatRig(id);
    const render = createPuppet(id, null, true);
    const matrices = {};
    let visible, index, contour, bottom;
    // 只记录变换和纹理，避免把已合成画面中其他部件的颜色误算为两件接合。
    ctx.drawImage = (_, sx, sy, w, h, x, y, dw, dh) => {
      const transform = ctx.getTransform();
      const m = transform.inverse();
      const key = visible[index++];
      if (!beast && key === 'edge') {
        // 同一把兵器所有动作共用原件。每列两端的实色点足以求出任意旋转后的最低点，
        // 也会覆盖不在刀尖中线上的刃口和狼牙棒尖刺。
        if (!contour) {
          contour = [];
          for (let i = 0; i < w; i++) {
            for (const fromTop of [true, false]) {
              for (let j = 0; j < h; j++) {
                const v = fromTop ? j : h - 1 - j;
                if (pixels[((sy + v) * width + sx + i) * 4 + 3] <= 127) continue;
                contour.push([x + (dw * (i + 0.5)) / w, y + (dh * (v + 0.5)) / h]);
                break;
              }
            }
          }
          if (!contour.length) throw Error('兵器没有实色像素 ' + id);
        }
        bottom = -Infinity;
        for (const [a, b] of contour) {
          bottom = Math.max(bottom, transform.b * a + transform.d * b + transform.f);
        }
      }
      matrices[key] = (px, py) => {
        const u = (m.a * px + m.c * py + m.e - x) / dw;
        const v = (m.b * px + m.d * py + m.f - y) / dh;
        return (
          u >= 0 &&
          u < 1 &&
          v >= 0 &&
          v < 1 &&
          pixels[((sy + Math.floor(v * h)) * width + sx + Math.floor(u * w)) * 4 + 3] > 150
        );
      };
    };
    for (const [clip, anim] of Object.entries(rig.animations)) {
      const duration = Math.max(
        ...Object.values(anim.bones).flatMap((t) => Object.values(t).map((keys) => keys.at(-1).time)),
      );
      visible = rig.slots
        .filter((s) => (anim.slots?.[s.name] ? anim.slots[s.name].attachment[0].name : s.attachment))
        .map((s) => s.name);
      const joints = [];
      for (const b of rig.bones) {
        if (!visible.includes(b.name)) continue;
        const name = b.name.replace(/^pose_/, '');
        if (['arc', 'sprig', 'spark', 'spray', 'flare', 'wing', 'orb', 'drum'].includes(name)) continue;
        const parent = b.parent === 'hip' ? 'body' : b.parent;
        if (!visible.includes(parent) || b.name === parent) continue;
        joints.push([b.name, parent]);
      }
      for (let i = 0; i <= Math.ceil(duration * 60); i++) {
        const t = Math.min(i / 60, duration);
        index = 0;
        bottom = undefined;
        const world = render(ctx, clip, t);
        if (index !== visible.length) throw Error('实际绘制与插槽不符 ' + id + ' ' + clip + ' ' + t);
        // 允许桥面的两像素接触范围。
        if (!beast && !(bottom <= 2))
          throw Error('兵器离位或探入地面 ' + id + ' ' + clip + ' ' + t.toFixed(3) + ' ' + bottom);
        frames++;
        for (const [child, parent] of joints) {
          const { x, y } = world[child];
          const a = matrices[child],
            b = matrices[parent];
          count++;
          // 关节须有实际面积交叠，不能只有边框或单点接触。
          let overlap = 0;
          outer: for (let dy = -10; dy <= 10; dy++) {
            for (let dx = -10; dx <= 10; dx++) {
              if (a(x + dx, y + dy) && b(x + dx, y + dy) && ++overlap >= 12) break outer;
            }
          }
          if (overlap >= 12) continue;
          const key = id + ' ' + child + ' ' + parent;
          if (!contacts.has(key) || contacts.get(key).overlap > overlap)
            contacts.set(key, { clip, at: t.toFixed(3), overlap });
        }
      }
    }
  }
  return { count, frames, issues: Object.fromEntries(contacts) };
}
/** @returns {Promise<void>} 离线检查动作册所用的真实图集，输出最薄弱关节、动作与秒数 */
async function main() {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const page = await browser.newPage({ offline: true, reducedMotion: 'reduce' });
    await page.goto(pathToFileURL(path.resolve(__dirname, 'Moonrise.html')).href);
    await page.waitForSelector('#plates canvas');
    const urls = ['duel', 'beasts'].map(
      (s) => 'data:image/png;base64,' + fs.readFileSync(path.join(__dirname, 'assets', s + '.png'), 'base64'),
    );
    const { count, frames, issues } = await page.evaluate(sampleJoints, urls);
    console.log(frames + ' frames, ' + count + ' joint contacts');
    if (Object.keys(issues).length) console.table(issues);
    assert.ok(count > 80000 && !Object.keys(issues).length);
  } finally {
    await browser.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
