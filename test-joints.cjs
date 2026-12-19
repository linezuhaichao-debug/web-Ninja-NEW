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
  /**
   * @param {object} world 当帧各骨的世界变换 @param {object} pixels 各插槽独立的实色测试
   * @param {number} t 骨架时间（秒） @returns {number} 两条手臂的连续性检查次数
   */
  function checkFanDancer(world, pixels, t) {
    const { hand, grip, edge, arm, offArm, offHand } = world;
    // 执扇手的手背朝外，扇钉在食指侧。左右袖口的腕根覆盖在两套骨架上一起检查。
    const dx = edge.x - grip.x, dy = edge.y - grip.y;
    const deg = 180 / Math.PI;
    // 手掌图自带 103° 预转。由腕轴的局部位置反解扇钉，并单独核对四指的实色遮挡。
    const wrist = (grip.r - hand.r) * deg;
    const fan = (edge.r - grip.r) * deg - 103;
    if (Math.abs(dx * grip.c + dy * grip.s - 2.39) > 0.01 || Math.abs(dx * grip.s - dy * grip.c + 7.66) > 0.01 ||
        Math.abs(wrist) > 32 || Math.abs(fan) > 40)
      throw Error(['雪樱扇柄偏离食指', t, wrist, fan].join(' '));
    for (const [upper, lower, name, end] of [[arm, hand, 'hand', 13], [offArm, offHand, 'offHand', 13]]) {
      const bend = (upper.r - lower.r) * deg;
      if (bend < 0 || bend > 95) throw Error(['雪樱手肘反折', name, t, bend].join(' '));
      for (let along = 3; along <= end; along++) {
        for (const across of [-1, 0, 1]) {
          const x = lower.x + across * lower.c - along * lower.s;
          const y = lower.y + across * lower.s + along * lower.c;
          if (!pixels[name](x, y)) throw Error(['雪樱前臂缺失', name, t, along, across].join(' '));
        }
      }
    }
    // 左掌在扬袖时向上托花。由腕点沿掌骨检查到掌心，直线延长前臂会穿出弯起的手掌。
    const { offGrip, head, body, blossom } = world;
    if (Math.abs(offGrip.r - offHand.r) * deg > 32) throw Error('雪樱托花时折腕过度 ' + t);
    for (let d = 0; d <= 5; d++) {
      for (const width of [-1, 0, 1]) {
        const x = offGrip.x + width * offGrip.c - d * offGrip.s;
        const y = offGrip.y + width * offGrip.s + d * offGrip.c;
        if (!pixels.offHand(x, y) && !pixels.offGrip(x, y)) throw Error('雪樱副手掌心断开 ' + t);
      }
    }
    // 腾空时左手向前托花，右手的扇钉要在发髻之后。再从裙前兜回，送出樱花。
    const airborne = t >= 0.88 && t <= 1.28;
    if (t >= 0.88 && t <= 1.16) {
      if (offHand.x < body.x + 8 || offGrip.x < head.x + 28 || edge.x > head.x - 30)
        throw Error('雪樱扇舞展臂不足 ' + t);
      const dx = blossom.x - offGrip.x, dy = offGrip.y - blossom.y;
      if (dx < 5 || dx > 13 || dy < 9 || dy > 21) throw Error('雪樱花心偏离左掌 ' + t);
    }
    if (t >= 1.31 && t <= 1.48 && edge.x < head.x + 18) throw Error('雪樱送扇挡脸 ' + t);
    for (const [shoe, calf] of [['foot', 'shin'], ['backFoot', 'backShin']]) {
      const boot = world[shoe], shin = world[calf];
      const arch = (boot.r - shin.r) * deg;
      if (arch < (airborne ? 16 : -26) || arch > 45)
        throw Error(['雪樱足背折角异常', shoe, t, arch].join(' '));
      for (const d of [-1, 0, 1]) {
        const x = boot.x + d * shin.c, y = boot.y + d * shin.s;
        if (!pixels[shoe](x, y) || !pixels[calf](x, y))
          throw Error(['雪樱鞋跟与踝带接缝', shoe, t, d].join(' '));
      }
    }
    return 2;
  }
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
    // 从左到右按脚底投影采样。两足的太鼓狸和蛙仙只检查后腿，前臂参与施法。
    const feetOrder = [8, 9, 11].includes(id) ? ['heel', 'heelFar', 'handFar', 'hand'] : ['foot', 'footFar'];
    const { width, pixels } = pages[Number(beast)];
    const render = createPuppet(id, null, true);
    for (const action of id===12 ? ['idle'] : !beast && id>=6 ? ['skill'] : ['skill', 'awaken']) {
      const rig = beast ? spiritRig(id, action) : combatRig(id, action);
      const matrices = {};
      const contours = {};
      const feet = new Map();
      const footing = new Map();
      // 一个网格使用多次 drawImage。按导出的三角形在 UV 空间分配实色像素，避免把整个
      // 贴图矩形重复算作每个面片的轮廓。上下边界按列缓存，覆盖所有实际姿势和过渡。
      const surfaces = new Map();
      let triangle = 0;
      for (const [key, choices] of Object.entries(rig.skins[0].attachments)) {
        const mesh = choices[key];
        if (mesh?.type !== 'mesh') continue;
        const faces = [];
        surfaces.set(key, faces);
        const { x, y, w, h } = boardFrames[mesh.path];
        const opaque = (u, v) => u >= 0 && v >= 0 && u < w && v < h &&
          pixels[((y + Math.floor(v)) * width + x + Math.floor(u)) * 4 + 3] > 150;
        for (let i = 0; i < mesh.triangles.length; i += 3) {
          const p = mesh.triangles.slice(i, i + 3).map(k => [mesh.uvs[k * 2] * w, mesh.uvs[k * 2 + 1] * h]);
          const inside = (u, v) => p.every(([a, b], k) => {
            const [c, d] = p[(k + 1) % 3];
            return (c - a) * (v - b) >= (d - b) * (u - a) - 1e-5;
          });
          const outline = [];
          for (let u = 0.5; u < w; u++) {
            let lo = h, hi = -1;
            for (let v = 0.5; v < h; v++) if (opaque(u, v) && inside(u, v)) {
              lo = Math.min(lo, v);
              hi = v;
            }
            if (hi >= 0) outline.push([u, lo], [u, hi]);
          }
          faces.push({ outline, contains: (u, v) => inside(u, v) && opaque(u, v) });
        }
        matrices[key] = (x, y) => faces.some(({ inverse: m, contains }) =>
          contains(m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f));
      }
      let visible, index, bottom, lowest;
      // 只记录变换和纹理，避免把已合成画面中其他部件的颜色误算为两件接合。
      ctx.drawImage = (_, sx, sy, w, h, x, y, dw, dh) => {
        const transform = ctx.getTransform();
        const m = transform.inverse();
        const faces = surfaces.get(visible[index]);
        if (faces) {
          if (transform.a * transform.d - transform.b * transform.c <= 0)
            throw Error('网格翻面 ' + id + ' ' + visible[index]);
          const face = faces[triangle++];
          face.inverse = m;
          for (const [a, b] of face.outline) {
            const y = transform.b * a + transform.d * b + transform.f;
            if (y > bottom) { bottom = y; lowest = visible[index]; }
          }
          if (triangle === faces.length) { triangle = 0; index++; }
          return;
        }
        const slot = visible[index++];
        // 踏爪与伸爪共享一根骨。用当帧主导轮廓检查落点，透明备用件不能替代实际受力的爪子。
        const key = beast ? slot.replace(/Air$/, '') : slot;
        const footSlot = beast && feetOrder.includes(key.replace(/^pose_/, ''));
        if (footSlot && ctx.globalAlpha < .5) return;
        if (
          footSlot ||
          (!beast && key === 'edge') ||
          (!beast &&
            ['skirt', 'foot', 'backFoot', 'backCuff', 'leg', 'backLeg', 'shin', 'backShin', 'grip', 'offGrip', 'palm']
              .includes(key))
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
          let foot = -Infinity, left = Infinity, right = -Infinity;
          for (const [a, b] of contour) {
            const y = transform.b * a + transform.d * b + transform.f;
            if (footSlot) {
              const x = transform.a * a + transform.c * b + transform.e;
              foot = Math.max(foot, y);
              // 狐狸单独检查整掌。其他兽按肉垫贴地的范围比较相邻落点，排除上方的脚踝。
              if (id === 8 || y >= -3.5) {
                left = Math.min(left, x);
                right = Math.max(right, x);
              }
            }
            if (y > bottom) {
              bottom = y;
              lowest = key;
            }
          }
          if (footSlot) feet.set(key, { foot, left, right });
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
        // 准备完整站姿的绘制顺序，按实际起停时机分别切换双手和靴型。
        const switching = id === 0 && action === 'skill';
        const clan = !beast && id !== 0 && action !== 'awaken';
        const armed = rig.slots
          .filter((s) => {
            if (clan && s.name === 'edge') return true;
            if (switching && (s.name === 'edge' || s.name === 'backCuff')) return true;
            const keys = anim.slots?.[s.name]?.attachment;
            return keys ? keys[0].name : s.attachment;
          })
          .map((s) => s.name);
        const side = armed.filter((key) => key !== 'backCuff');
        const empty = side.filter((key) => key !== 'edge');
        const palms = armed.filter((key) => key !== 'edge');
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
          if (['arc', 'sprig', 'spark', 'sparkLow', 'spray', 'flare', 'wing', 'orb', 'drum'].includes(name)) continue;
          const joins = beast ? {} : id !== 0 ? {foot:'shin',backFoot:'backShin'} : { foot: 'shin', backFoot: 'backShin', leg: 'belt', backLeg: 'belt' };
          const parent = joins?.[b.name] || (b.parent === 'hip' ? 'body' : b.parent);
          if (!armed.includes(parent) || b.name === parent) continue;
          joints.push([b.name, parent]);
        }
        /** @param {number} t 当前秒数 @param {object} blend 被打断的动作及权重 */
        function check(t, blend) {
          index = 0;
          bottom = -Infinity;
          if (beast) feet.clear();
          const pose = blend?.weight > 0.5 ? blend.clip : clip;
          const open = (switching && ['run', 'skill'].includes(pose)) || (clan && pose==='run');
          const moving =
            switching &&
            (['walk', 'run'].includes(clip) || (blend?.weight > 0.15 && ['walk', 'run'].includes(blend.clip)));
          visible = open ? (moving ? empty : palms) : moving ? side : armed;
          // 合握时远拳要压在短柄上，前臂仍留在躯干后。检查实际绘制顺序，独立于渲染器的排序实现。
          const fistTime = blend?.weight > 0.5 ? blend.t : t;
          const braced = id === 2 && pose === 'skill' && fistTime >= 0.125 && fistTime < 0.61;
          if (braced) {
            visible = visible.filter(key => key !== 'offGrip');
            visible.splice(visible.indexOf('edge') + 1, 0, 'offGrip');
          }
          const world = render(ctx, clip, t, blend);
          if (index !== visible.length) throw Error('实际绘制与插槽不符 ' + id + ' ' + clip + ' ' + t);
          if ([3, 4, 5].includes(id)) {
            // 鞋带横向必须同时覆盖护胫和鞋面。单测重叠面积会漏掉护胫末端压在鞋尖上的情况。
            for (const [shoe, calf] of [['foot', 'shin'], ['backFoot', 'backShin']]) {
              const boot = world[shoe], shin = world[calf];
              const gap = Math.hypot(shin.x - 23 * shin.s - boot.x, shin.y + 23 * shin.c - boot.y);
              if (gap > 0.4 || Math.abs(shin.r - boot.r) > Math.PI / 3)
                throw Error(['踝点偏移或反折', id, shoe, clip, t, blend?.clip, gap].join(' '));
              for (const d of [-1.5, 0, 1.5]) {
                const x = boot.x + d * boot.c, y = boot.y + d * boot.s;
                if (!matrices[shoe](x, y) || !matrices[calf](x, y))
                  throw Error(['靴口露缝', id, shoe, clip, t, blend?.clip, d].join(' '));
              }
            }
          }
          if (id === 2) {
            if (braced && !blend) {
              const { edge, head } = world;
              for (const [key, d] of [['grip', 3.2], ['offGrip', -9.3]]) {
                const hand = world[key], x = edge.x + d * edge.c, y = edge.y + d * edge.s;
                if (Math.hypot(x - hand.x + 6.4 * hand.s, y - hand.y - 6.4 * hand.c) > 0.4 ||
                    !matrices[key](x, y) || !matrices.edge(x, y)) throw Error('不动阵握点偏移 ' + key + ' ' + t);
              }
              if (edge.x - head.x < 18) throw Error('不动阵举锤遮面 ' + t);
              if (t >= 0.38 && t <= 0.55 && Math.hypot(edge.x - 52, edge.y + 47.2) > 0.4)
                throw Error('不动阵沉肩时锤底离位 ' + t);
            }
            // 短锤在拳心内不可自转。检查整段出招的腕角、肘弯及握柄两端的实际遮挡。
            if (clip === 'attack' && !blend) {
              const { arm, hand, grip, edge } = world;
              const deg = 180 / Math.PI;
              const elbow = (arm.r - hand.r) * deg;
              if (Math.abs((edge.r - grip.r) * deg - 60) > 0.01 || Math.abs(grip.r - hand.r) * deg > 20 ||
                  elbow < 15 || elbow > 135 || visible.indexOf('grip') < visible.indexOf('edge'))
                throw Error('岩藏普攻翻腕或肘部反折 ' + t);
              for (const u of [-3, 0, 3]) {
                const x = edge.x + u * edge.c, y = edge.y + u * edge.s;
                if (!matrices.grip(x, y) || !matrices.edge(x, y)) throw Error('岩藏短柄滑出拳心 ' + t);
              }
            }
            // 旧护腕的开口和鞋尖也会产生大片重叠。要在踝轴上同时采到护胫和靴帮的实色。
            for (const [shoe, calf] of [['foot', 'shin'], ['backFoot', 'backShin']]) {
              const ankle = world[shoe], shin = world[calf];
              if (visible.indexOf(shoe) < visible.indexOf(calf)) throw Error('岩藏护胫压住鞋扣 ' + shoe);
              for (const d of [-1.35, 0, 1.35]) {
                const x = ankle.x + d * shin.c, y = ankle.y + d * shin.s;
                if (!matrices[shoe](x, y) || !matrices[calf](x, y))
                  throw Error(['岩藏踝轴脱节', shoe, clip, t, blend?.clip, d].join(' '));
              }
            }
            if (!blend && ['idle', 'attack', 'skill'].includes(clip)) {
              // 后脚抬跟时以前掌为支点。不允许随重心上下移动而滑步、浮空或钻入地板。
              const { x, y, c, s } = world.backFoot;
              if (Math.hypot(x + 12.2 * c - 7.3 * s + 36, y + 12.2 * s + 7.3 * c) > 0.65)
                throw Error(['岩藏后脚支点滑动', clip, t].join(' '));
            }
          }
          if (id === 2 && clip === 'awaken') {
            // 两拳都要压住柄的实色中轴。按实际绘制顺序检查，防止副手隔着锤柄空握。
            const { edge, head } = world;
            for (const [key, d] of [['grip', 0], ['offGrip', 16]]) {
              const x = edge.x + d * edge.c, y = edge.y + d * edge.s;
              if (Math.hypot(x - world[key].x, y - world[key].y) > 0.25 ||
                  visible.indexOf(key) < visible.indexOf('edge')) throw Error('握锤滑动 ' + key + ' ' + t);
              for (const u of [-2, 0, 2]) {
                const a = x + u * edge.c, b = y + u * edge.s;
                if (!matrices[key](a, b) || !matrices.edge(a, b)) throw Error('锤柄穿拳 ' + key + ' ' + t);
              }
            }
            if (t >= 0.93 && t <= 1.15 && (edge.x - head.x < 25 || edge.y > head.y - 5))
              throw Error('高举遮脸 ' + t);
            if (t >= 1.31 && t <= 1.6 && Math.abs(edge.y + 58 * edge.s + 11 * edge.c) > 0.9)
              throw Error('末端方钉没有压住地面 ' + t);
          }
          if (id === 1) {
            // 除了轮廓交叠，两形态的足踝都应在草履内。腰头应始终收在同一条腰封里。
            for (const [child, parent] of [['skirt', 'body'], ['foot', 'shin'], ['backFoot', 'backShin']]) {
              const { x, y } = world[child];
              if (!matrices[child](x, y) || !matrices[parent](x, y))
                throw Error(['雪樱衣饰离开转轴', child, clip, t, blend?.clip].join(' '));
            }
            if (action === 'awaken') {
              count += checkFanDancer(world, matrices, t);
              // 膝盖抬起时，从裙腹横扫到内衬。单独检查腰部锚点无法发现两片之间的三角形破口。
              const { hip, shin } = world;
              if (shin.y < hip.y + 11 && shin.x > hip.x + 25) {
                for (let dx = 9; dx <= 20; dx++)
                  if (!matrices.skirt(hip.x + dx, hip.y + 13) && !matrices.leg(hip.x + dx, hip.y + 13))
                    throw Error('雪樱扬扇时内衬与前褶脱开 ' + t);
              }
            } else if (['idle', 'walk', 'run'].includes(clip) && (!blend || ['idle', 'walk', 'run'].includes(blend.clip))) {
              const { body, neck, head, offArm, obi, skirtTop } = world;
              // 颈根随收颌移动，量肩高仍以原件领口为准。待机收扇时手臂抬高，单独检查走跑的肩窝。
              const collar = boards[1].base.neck[2];
              const shoulder = (offArm.x - body.x) * body.s - (offArm.y - body.y) * body.c;
              if (!blend && clip !== 'idle' &&
                  (shoulder > collar - 5 || !matrices.body(offArm.x, offArm.y) || !matrices.offArm(offArm.x, offArm.y)))
                throw Error('雪樱左肩未固定在领下 ' + clip + ' ' + t);
              // 将下颌反投影到衣身局部空间。慢跑起步和急停期间也不能越过交领中心。
              const chin = (head.x - body.x) * body.c + (head.y - body.y) * body.s;
              if (chin > -0.8 || chin < -2.5) throw Error(['雪樱下颌偏出交领', clip, t, chin].join(' '));
              if (!matrices.head(head.x, head.y) || !matrices.neck(head.x, head.y))
                throw Error('雪樱下颌脱离颈部 ' + clip + ' ' + t);
              // 颈片下缘的两侧均须落在交领实色内，单验下巴交叠会漏掉凸出衣领的三角形。
              for (const d of [-2, 0, 4.5]) {
                const x = neck.x + d * neck.c + neck.s, y = neck.y + d * neck.s - neck.c;
                if (!matrices.neck(x, y) || !matrices.body(x, y))
                  throw Error(['雪樱颈根悬在领外', clip, t, d].join(' '));
              }
              // 上衣可以弯腰，疾跑时刚性缝合的是腰封与裙头。沿腰封横截面检查两层实际覆盖。
              if (Math.abs(obi.r - body.r) > 0.5 || (!blend && clip === 'run' && Math.abs(obi.r - skirtTop.r) > 1e-5))
                throw Error('雪樱腰封与衣裙错转 ' + clip + ' ' + t);
              // 扫过腰封中线，检查覆盖中心的连续宽度。待机时裙头偏向前腿，跑动时两侧都要盖住五个单位。
              const overlap = dx => {
                const x = obi.x + dx * obi.c, y = obi.y + dx * obi.s;
                return matrices.body(x, y) && matrices.skirt(x, y);
              };
              let left = 0, right = 0;
              while (left < 7 && overlap(-left - 0.5)) left += 0.5;
              while (right < 7 && overlap(right + 0.5)) right += 0.5;
              const standing = clip === 'idle' || blend?.clip === 'idle';
              if (!overlap(0) || left + right < 10 || Math.min(left, right) < (standing ? 4 : 5))
                throw Error(['雪樱裙腰没有压进腰封', clip, t, left, right].join(' '));
              // 疾跑时轮流抬膝。在腰结下方横向扫到外轮廓，前褶和任一侧内衬之间都不能透底。
              if (!blend && clip === 'run') {
                const { hip } = world;
                for (let dy = 10; dy <= 18; dy++) {
                  let outside = false;
                  for (let dx = 0; dx <= 29; dx++) {
                    const x = hip.x + dx, y = hip.y + dy;
                    if (!matrices.skirt(x, y) && !matrices.leg(x, y) && !matrices.backLeg(x, y)) outside = true;
                    else if (outside) throw Error(['雪樱裙面与内褶开缝', t, dx, dy].join(' '));
                  }
                }
              }
            }
            for (const [forearm, wrist] of [['hand', 'grip'], ['offHand', 'offGrip']]) {
              const arm = world[forearm], hand = world[wrist];
              for (const d of [-1, 0, 1]) {
                const px = hand.x + d * arm.c, py = hand.y + d * arm.s;
                if (!matrices[wrist](px, py) || !matrices[forearm](px, py))
                  throw Error(['雪樱掌根露出袖口', wrist, clip, t, blend?.clip, d].join(' '));
              }
            }
            if (!open) {
              const { x, y } = world.edge;
              if (!matrices.grip(x, y) || !matrices.edge(x, y) || visible.indexOf('grip') < visible.indexOf('edge'))
                throw Error('扇钉没有压在指下 ' + clip + ' ' + t);
            }
          }
          if (switching) {
            // 沿踝轴横截面取三点。绑腿、踝带和靴身要同时覆盖，不能只在鞋边擦过。
            if (!moving) {
              const ankle = world.backFoot;
              const shin = world.backShin;
              for (const d of [-1.4, 0, 1.4]) {
                const ax = ankle.x + d * shin.c,
                  ay = ankle.y + d * shin.s;
                for (const name of ['backShin', 'backCuff', 'backFoot'])
                  if (!matrices[name](ax, ay))
                    throw Error(['后踝接缝露底', name, blend?.clip, clip, t, d].join(' '));
                // 从踝轴沿胫骨向上检查靴口，防止踝带只压在鞋面、没有包住绑腿。
                const sx = ax + 3.4 * shin.s,
                  sy = ay - 3.4 * shin.c;
                if (!matrices.backShin(sx, sy) || !matrices.backCuff(sx, sy))
                  throw Error(['绑腿脱出后靴口', blend?.clip, clip, t, d].join(' '));
              }
            }
            // 在衣身局部坐标沿领口取左、中、右三点，再取前襟上的一点。混合中也不能露底或盖住前襟。
            const { x, y, c, s } = world.body;
            // 起落、出刀和跨动作混合时，右袖须始终盖住镜头侧的肩窝。
            for (const u of [-10, -8, -6]) {
              if (!matrices.arm(x + u * c + 19 * s, y + u * s - 19 * c))
                throw Error(['右袖离开肩窝', blend?.clip, clip, t, u].join(' '));
            }
            const neckHeight = (world.head.x - world.neck.x) * s - (world.head.y - world.neck.y) * c;
            if (neckHeight < 3.9 || neckHeight > 5.1)
              throw Error(['下颌没有留在颈部上缘', blend?.clip, clip, t, neckHeight].join(' '));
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
          if (open && switching) {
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
          if (id === 0 && clip === 'awaken') {
            // 红巾在颈根上层。检查领口中线以及下颌两侧都有颈部承接。
            const { head, neck } = world;
            if (!matrices.neck(neck.x + neck.s, neck.y - neck.c) || !matrices.body(neck.x + neck.s, neck.y - neck.c))
              throw Error('红莲颈根离开围巾 ' + t);
            for (const d of [-1, 0, 1]) {
              const hx = head.x + d * head.c + head.s, hy = head.y + d * head.s - head.c;
              if (!matrices.neck(hx, hy) || !matrices.head(hx, hy)) throw Error('红莲下颌脱节 ' + t);
            }
            // 刀柄从腕扣斜上方穿过指根。分解到刀自身的方向，整臂劈下时也不能翻腕。
            const { x, y, c, s } = world.edge;
            const dx = x - world.grip.x, dy = y - world.grip.y;
            if (dx * c + dy * s < 2 || dx * s - dy * c < 6) throw Error('举刀握向反转 ' + t);
            // 肘、膝只沿屈曲方向转动。两只靴口在整个腾空过程中都必须和绑腿有宽度地交叠。
            const degrees = 180 / Math.PI;
            const elbow = (world.offArm.r - world.offHand.r) * degrees;
            if (elbow < 0 || elbow > 100) throw Error('探掌肘关节反折 ' + t);
            for (const [thigh, calf, boot] of [
              ['leg', 'shin', 'foot'],
              ['backLeg', 'backShin', 'backFoot'],
            ]) {
              const shin = world[calf], ankle = world[boot];
              const bend = (shin.r - world[thigh].r) * degrees;
              if (bend < 0 || bend > 145) throw Error(['膝盖反折或过屈', thigh, t, bend].join(' '));
              for (const d of [-1.1, 0, 1.1]) {
                const ax = ankle.x + d * shin.c, ay = ankle.y + d * shin.s;
                if (!matrices[boot](ax, ay) || !matrices[calf](ax, ay))
                  throw Error(['腾空靴口露底', boot, t, d].join(' '));
              }
            }
          }
          // 单看最低点会漏掉一条腿悬空。静止时四爪各自接地，并按后、前肢的落点顺序分开。
          if (beast) {
            const planted = t <= (action === 'awaken' ? .395 : .23) || t === duration;
            let previous = -Infinity;
            for (const part of feetOrder) {
              const key = action === 'awaken' ? 'pose_' + part : part;
              const point = feet.get(key);
              if (!Number.isFinite(point?.foot) || point.foot > 1 || (planted && point.foot < -1))
                throw Error(id + ' 脚底离位 ' + key + ' ' + clip + ' ' + t.toFixed(3) + ' ' + point?.foot);
              if (planted && (!Number.isFinite(point.left) || !Number.isFinite(point.right) || point.left <= previous)) throw Error(id + ' 站姿腿爪重叠 ' + clip + ' ' + key);
              // 低伏时重心前后移，支撑爪必须留在入场的落点。取轮廓中点，避免只测脚尖。
              const center = (point.left + point.right) / 2;
              if (t === 0) footing.set(key, center);
              if (planted && Math.abs(center - footing.get(key)) > .75)
                throw Error(id + ' 支撑爪滑动 ' + key + ' ' + clip + ' ' + t.toFixed(3));
              previous = point.right;
            }
          }
          // 人形允许桥面的两像素接触范围。
          if (!beast && (!Number.isFinite(bottom) || bottom > 2))
            throw Error(
              '部件离位或探入地面 ' + id + ' ' + lowest + ' ' + clip + ' ' + t.toFixed(3) + ' ' + bottom,
            );
          if (blend) transitions++;
          else frames++;
          for (const [child, parent] of joints) {
            if (open && child === 'edge') continue;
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
        if (switching || clan) {
          // 所有常态动作与待机双向衔接，另测两种跑姿的加速和急停出招。
          const sources = (clip === 'idle' ? Object.keys(rig.animations) : ['idle', 'walk', 'run'])
            .filter((from) => from !== clip);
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
    // 忍者十段，首领九段，面具兵八段，契约兽两段。缺失任何动作均由 test-moonrise 检出。
    const rainFrames = 1 + Math.ceil(1.67 * 60);
    const petFrames = 1 + Math.ceil(1.28 * 60), awakeFrames = 1 + 2 * 60;
    assert.equal(frames, 5120 + 5 * (petFrames + awakeFrames) + rainFrames);
    // 每名常态人形从待机进出八组动作，两种跑姿再转向七种动作。面具兵各少一组技能。
    assert.equal(transitions, (8 * (8 + 8 + 2 * 7) + (7 + 7 + 2 * 6)) * 16 * 12);
    // 疾跑 33 帧、焰雨阵按 60 帧采样并包含尾帧。两者分别有 10、4 组进出过渡，每组各占一半的空手采样。
    assert.equal(unarmed, 33 + rainFrames + (10 + 4) * 16 * 6);
    // 独立附件需要至少 12 个重叠实像素。雪樱的右腕独立成骨，另检查从肘到腕的连续截面。
    // 依次是太鼓狸、稻荷狐、雪狛、蛙仙和镰鼬。祭鼓、莲台和兽灵挂于根骨，与身体分离。
    // 蛙仙觉醒时独立检查红穗和玉瓢绳结的连接，每帧共 15 处。
    const petContacts = petFrames * (14 + 17 + 13 + 13 + 16) + awakeFrames * (15 + 23 + 15 + 15 + 16);
    const sakuraWrist = 1 + 2 * 60;
    // 独立前裾与腰封在常态、转场、觉醒各增加一组接缝检查。
    const sakuraSkirt = 490 + (8 + 8 + 2 * 7) * 16 * 12 + sakuraWrist;
    // 觉醒副手也拆为独立展掌，袖口到掌根新增一组接缝。
    assert.equal(count, 960515 + petContacts + 2 * sakuraWrist + sakuraSkirt);
    assert.deepEqual(issues, {});
  } finally {
    await browser.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
