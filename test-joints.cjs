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
    transitions = 0,
    unarmed = 0,
    count = 0;
  for (const id of [...combatIds, 7, 8, 9, 10, 11]) {
    const beast = id >= 7 && id <= 11;
    const { width, pixels } = pages[Number(beast)];
    const render = createPuppet(id, null, true);
    for (const action of ['skill', 'awaken']) {
      const rig = beast ? spiritRig(id, action) : combatRig(id, action);
      const matrices = {};
      const contours = {};
      let visible, index, bottom, lowest;
      // 只记录变换和纹理，避免把已合成画面中其他部件的颜色误算为两件接合。
      ctx.drawImage = (_, sx, sy, w, h, x, y, dw, dh) => {
        const transform = ctx.getTransform();
        const m = transform.inverse();
        const key = visible[index++];
        if (
          (!beast && key === 'edge') ||
          (id === 0 &&
            ['foot', 'backFoot', 'leg', 'backLeg', 'shin', 'backShin', 'grip', 'offGrip', 'palm'].includes(
              key,
            ))
        ) {
          // 同一插槽能换不同外形，例如赤影的站姿靴和侧靴。按实际绘制的原件和尺寸复用轮廓。
          const shape = [sx, sy, dw, dh].join(',');
          let contour = contours[shape];
          // 每列两端的实色点足以求出任意旋转后的最低点，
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
            if (!contour.length) throw Error('部件没有实色像素 ' + id + ' ' + key);
            contours[shape] = contour;
          }
          for (const [a, b] of contour) {
            const y = transform.b * a + transform.d * b + transform.f;
            if (y > bottom) {
              bottom = y;
              lowest = key;
            }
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
        // 赤影跑停混合时刀、展掌与层序一起换。按预期的遮挡关系独立构造慢跑插槽。
        const switching = id === 0 && action === 'skill';
        const armed = rig.slots
          .filter((s) => {
            if (switching && s.name === 'edge') return true;
            const keys = anim.slots?.[s.name]?.attachment;
            return keys ? keys[0].name : s.attachment;
          })
          .map((s) => s.name);
        const empty = armed.filter((key) => key !== 'edge');
        const jog = switching && [
          ...armed.slice(0, armed.indexOf('arm')),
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
        ];
        // 红巾和上衣共用一张图。颈部须盖住后领的暗面，头部再盖住颈部上缘。
        if (
          switching &&
          !(armed.indexOf('body') < armed.indexOf('neck') && armed.indexOf('neck') < armed.indexOf('head'))
        )
          throw Error('赤影的领口、颈部与下颌遮挡顺序异常');
        const joints = [];
        for (const b of rig.bones) {
          if (!armed.includes(b.name)) continue;
          const name = b.name.replace(/^pose_/, '');
          if (['arc', 'sprig', 'spark', 'spray', 'flare', 'wing', 'orb', 'drum'].includes(name)) continue;
          const joins = id === 0 && { foot: 'shin', backFoot: 'backShin', leg: 'belt', backLeg: 'belt' };
          const parent = joins?.[b.name] || (b.parent === 'hip' ? 'body' : b.parent);
          if (!armed.includes(parent) || b.name === parent) continue;
          joints.push([b.name, parent]);
        }
        /** @param {number} t 当前秒数 @param {object} blend 被打断的动作及权重 */
        function check(t, blend) {
          index = 0;
          bottom = -Infinity;
          const pose = blend?.weight > 0.5 ? blend.clip : clip;
          const running = switching && pose === 'run';
          visible = running ? empty : switching && pose === 'walk' ? jog : armed;
          const world = render(ctx, clip, t, blend);
          if (index !== visible.length) throw Error('实际绘制与插槽不符 ' + id + ' ' + clip + ' ' + t);
          if (switching) {
            // 在衣身局部坐标沿领口取左、中、右三点，再取前襟上的一点。混合中也不能露底或盖住前襟。
            const { x, y, c, s } = world.body;
            // 慢跑和其他动作交接时，镜头侧的袖山必须一直盖住上衣的深色肩窝。
            if (blend?.clip === 'walk' || clip === 'walk') {
              const sleeve = matrices[pose === 'walk' ? 'arm' : 'offArm'];
              for (const u of [-10, -8, -6]) {
                if (!sleeve(x + u * c + 19 * s, y + u * s - 19 * c))
                  throw Error(['袖山离开肩窝', blend?.clip, clip, t, u].join(' '));
              }
            }
            for (const [u, v, covered] of [
              [-2, 29, true],
              [1, 29, true],
              [4.5, 29, true],
              [1, 26, false],
            ]) {
              const px = x + u * c + v * s,
                py = y + u * s - v * c;
              if (!matrices.body(px, py) || matrices.neck(px, py) !== covered)
                throw Error(['颈根偏离领口', blend?.clip, clip, t, u, v].join(' '));
            }
          }
          if (running) {
            unarmed++;
            for (const key of ['grip', 'offGrip']) {
              const { x, y } = world[key];
              if (!matrices[key](x, y)) throw Error('展掌未覆盖腕扣 ' + key + ' ' + t);
            }
          } else if (id === 0) {
            // 沿刀柄中轴检查拳心和两侧，避免贴图只在拳缘与刀柄相接。
            const { x, y, c, s } = world.edge;
            for (const d of [-2, 0, 2]) {
              const px = x + d * c,
                py = y + d * s;
              if (!matrices.grip(px, py) || !matrices.edge(px, py))
                throw Error(['握点偏移', blend?.clip, clip, t, d].join(' '));
            }
          }
          // 允许桥面的两像素接触范围。
          if (!beast && (!Number.isFinite(bottom) || bottom > 2))
            throw Error(
              '部件离位或探入地面 ' + id + ' ' + lowest + ' ' + clip + ' ' + t.toFixed(3) + ' ' + bottom,
            );
          if (blend) transitions++;
          else frames++;
          for (const [child, parent] of joints) {
            if (running && child === 'edge') continue;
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
        for (let i = 0; i <= Math.ceil(duration * 60); i++) check(Math.min(i / 60, duration));
        // 复查实战打断、持刀慢跑起停、加速和出刀。每段取 16 个起点及 12 个过渡帧。
        if (id === 0 && action === 'skill') {
          const sources = [clip === 'run' ? 'idle' : 'run'];
          if (['run', 'idle', 'attack'].includes(clip)) sources.push('walk');
          if (clip === 'walk') sources.push('idle');
          for (const from of sources) {
            const period = rig.animations[from].bones.hip.rotate.at(-1).time;
            const reel = (from === 'walk' && clip === 'run') || (from === 'idle' && clip === 'walk');
            const span = reel ? 0.12 : 0.095;
            for (let start = 0; start < 16; start++)
              for (let f = 0; f < 12; f++) {
                const t = (f / 12) * span;
                check(t, { clip: from, t: (start * period) / 16, weight: 1 - easePhase(t, 0, span) });
              }
          }
        }
      }
    }
  }
  return { count, frames, transitions, unarmed, issues: Object.fromEntries(contacts) };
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
    const { count, frames, transitions, unarmed, issues } = await page.evaluate(sampleJoints, urls);
    console.log(frames + ' frames, ' + transitions + ' blended frames, ' + count + ' joint contacts');
    if (Object.keys(issues).length) console.table(issues);
    // 人形每人十段，契约兽每只两段。缺失任何动作均由 test-moonrise 检出。
    assert.equal(frames, 6359);
    assert.equal(transitions, 13 * 16 * 12);
    // 跑步 33 帧，另有 10 组涉及进出疾跑的过渡，各一半采样是空手，少一处刀柄接触。
    assert.equal(unarmed, 33 + 10 * 16 * 6);
    // 赤影常态 490 帧及所有过渡多检查一处连接，分别验证下颌与颈部、颈部与领口。
    assert.equal(count, 77260 + 490 + 19 * transitions - unarmed);
    assert.deepEqual(issues, {});
  } finally {
    await browser.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
