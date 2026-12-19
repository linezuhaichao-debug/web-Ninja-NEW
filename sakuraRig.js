'use strict';
// 雪樱的长裙共用一块连续的花纹。上缘缝在腰封上，三根下摆骨从后向前排列，局部坐标向右、向上。
const sakuraHem = [['rearPleat', -24, -28], ['midPleat', -4, -35], ['frontPleat', 18, -27]];
/**
 * @param {object} region 透明原件，保持 UV、边距和画稿尺寸
 * @param {number} columns 横向格数 @param {number[]} levels 自上而下的 UV 高度
 * @param {Function} bind 返回此顶点的骨号、骨内坐标和权重，每项四个数
 * @returns {object} 外圈逆时针编号的 Spine 网格，网页和导出文件共用
 */
function silkGrid(region, columns, levels, bind) {
  const { path, x, y, width, height } = region;
  const mesh = { type: 'mesh', path, width, height, uvs: [], vertices: [], triangles: [], hull: 0 };
  const grid = [], rows = levels.length - 1;
  /** @param {number} i 网格列 @param {number} j 网格行 @returns {void} 同步登记纹理坐标与骨权重。 */
  function vertex(i, j) {
    const u = i / columns, v = levels[j];
    const weights = bind(x + width * (u - 0.5), y + height * (0.5 - v), u, j);
    grid[j * (columns + 1) + i] = mesh.uvs.length / 2;
    mesh.uvs.push(u, v);
    mesh.vertices.push(weights.length / 4, ...weights);
  }
  for (let i = 0; i < columns; i++) vertex(i, 0);
  for (let i = 0; i < rows; i++) vertex(columns, i);
  for (let i = columns; i > 0; i--) vertex(i, rows);
  for (let i = rows; i > 0; i--) vertex(0, i);
  mesh.hull = mesh.uvs.length / 2;
  for (let j = 1; j < rows; j++) for (let i = 1; i < columns; i++) vertex(i, j);
  for (let j = 0; j < rows; j++) for (let i = 0; i < columns; i++) {
    const a = j * (columns + 1) + i, b = a + columns + 1;
    mesh.triangles.push(grid[a], grid[a + 1], grid[b], grid[b], grid[a + 1], grid[b + 1]);
  }
  return mesh;
}
/**
 * @param {object} rig 已创建衣裳各插槽的 Spine 3.8 骨架
 * @param {boolean} awake 觉醒保留展扇和转腰所用的上衣权重
 * @returns {void} 用同一张完整裙片建立加权网格。沿外周写入 hull，再填内部顶点。
 * 第一排只受裙腰约束。沿布纹逐渐分配权重，横向在相邻两褶之间插值，避免开缝。
 */
function bindSakuraSilk(rig, awake) {
  const slots = rig.skins[0].attachments.skirt;
  const waist = rig.bones.findIndex(b => b.name === 'skirt');
  const first = rig.bones.length;
  for (const [name, x, y] of sakuraHem) rig.bones.push({ name, parent: 'skirt', x, y });
  slots.skirt = silkGrid(slots.skirt, 4, [0, 1/3, 2/3, 1], (px, py, u, j) => {
    const pull = [0, 0.21, 0.61, 1][j];
    const influences = [];
    if (pull < 1) influences.push(waist, px, py, 1 - pull);
    for (const [k, [, cx, cy]] of sakuraHem.entries()) {
      const weight = pull * (1 - Math.abs(2 * u - k));
      if (weight > 0) influences.push(first + k, px - cx, py - cy, weight);
    }
    return influences;
  });

  // 交领和肩窝跟胸腔，常态下腰封与衣身同向，只有觉醒转身时才分开。金穗绕结扣摆动。
  const shirt = rig.skins[0].attachments.body;
  const chest = rig.bones.findIndex(b => b.name === 'body');
  const obi = rig.bones.length;
  rig.bones.push({ name: 'obi', parent: 'hip', x: 0, y: 0 },
    { name: 'fringe', parent: 'obi', x: 6, y: -4 });
  shirt.body = silkGrid(shirt.body, 2, [0, 0.24, 0.355, 0.48, 0.705, 1], (x, y, u, j) => {
    if (j < 2) return [chest, x, y, 1];
    if (j === 2) {
      // 疾跑大幅前倾时，靠近袖窿的外侧顶点只跟肩膀，避免被腰封向后拽开。
      if (!awake && u === 0) return [chest, x, y, 1];
      return [chest, x, y, 0.55, obi, x, y, 0.45];
    }
    if (j < 5) return [obi, x, y, 1];
    return [obi + 1, x - 6, y + 4, 1];
  });
}
/**
 * @param {object} bones 烘焙后的手臂局部轨道 @param {number} i 当前采样
 * @param {object} parts 上臂、前臂与掌根的安装点
 * @returns {void} 把左袖起点从领口移到肩窝。按旧腕点反解屈肘侧，收拳时腕背顺着小臂。
 */
function settleSakuraElbow(bones, i, parts) {
  const { offArm, offHand, offGrip } = bones;
  const shoulder = offArm.translate[i];
  const rad = Math.PI / 180;
  const upper = -parts.offHand[2], lower = -parts.offGrip[2];
  const a = offArm.rotate[i].angle * rad;
  const b = a + offHand.rotate[i].angle * rad;
  const dx = -1.8, dy = -6.2;
  const x = upper * Math.sin(a) + lower * Math.sin(b) - dx;
  const down = upper * Math.cos(a) + lower * Math.cos(b) + dy;
  const reach = Math.hypot(x, down);
  const axis = Math.atan2(x, down);
  // 在衣身局部坐标中求解。两段袖长由原件给定，手腕不随肩窝一起下移。
  const bend = (l, other) => Math.acos(Math.min(1, Math.max(-1,
    (l * l + reach * reach - other * other) / (2 * l * reach))));
  const from = axis - bend(upper, lower), to = axis + bend(lower, upper);
  shoulder.x = +(shoulder.x + dx).toFixed(5);
  shoulder.y = +(shoulder.y + dy).toFixed(5);
  offArm.rotate[i].angle = +(from / rad).toFixed(5);
  offHand.rotate[i].angle = +((to - from) / rad).toFixed(5);
  // 五指收拢后只保留约三分之一的腕部摆角，避免回摆时拳头向下折。
  offGrip.rotate[i].angle = +(0.32 * (b - to) / rad).toFixed(5);
}
/**
 * @param {object} bones 常态局部轨道，颈骨为头骨的父级
 * @param {string} clip 动作名 @param {object} parts 手臂的安装点
 * @returns {void} 颈根压入交领，头骨补回父级位移，只保留收颌量。上衣整片随胸腔前倾。
 */
function fitSakuraStride(bones, clip, parts) {
  const run = clip === 'run', jog = clip === 'walk';
  const lean = bones.body.rotate;
  const duration = lean.at(-1).time;
  // 腰封与衣身共用髋部原点。保持相同角度，交领到腰结之间的布纹就不会在前倾时折断。
  bones.obi = { rotate: lean.map(key => ({ ...key })) };
  const x = run ? -2.95 : jog ? -1.9 : 0;
  const y = run ? -2.6 : jog ? -1.85 : 0;
  bones.neck = { translate: [0, duration].map(time => ({ time, x, y })) };
  const fringe = [];
  bones.fringe = { rotate: fringe };
  for (const [i, { time }] of lean.entries()) {
    const wave = Math.sin(4 * Math.PI * time / duration - 0.9);
    fringe.push({ time, angle: +((run ? 3 : jog ? 2 : 0) * wave).toFixed(5) });
    if (!run && !jog) continue;
    const head = bones.head.translate[i];
    head.x = +(head.x - x - (run ? 1.1 : 0.55)).toFixed(5);
    head.y = +(head.y - y - (run ? 0.9 : 0.45)).toFixed(5);
    if (jog) settleSakuraElbow(bones, i, parts);
    else {
      // 手臂后掠时，袖山向内压住肩窝下沿，不改变原来的抬臂角与肘弯。
      bones.arm.translate[i].x = 1;
      bones.arm.translate[i].y = -1.5;
    }
  }
}
/**
 * @param {object} bones 同时刻的姿势轨道
 * @param {string} clip 动作名 @param {object} parts 上衣和腰带的安装点
 * @returns {void} 常态与觉醒分别处理衣身。觉醒展扇时胸腔与髋部反向转动。
 */
function fitSakuraCoat(bones, clip, parts) {
  if (clip !== 'awaken') return fitSakuraStride(bones, clip, parts);
  const n = x => +x.toFixed(5), rad = Math.PI / 180;
  const lean = bones.body.rotate;
  const shift = bones.body.translate = [];
  const belt = [], fringe = [];
  const ties = bones.sash.translate = [];
  const [, sx, sy] = parts.sash;
  bones.obi = { rotate: belt };
  bones.fringe = { rotate: fringe };
  for (const [i, { time, angle }] of lean.entries()) {
    const tilt = Math.min(17, Math.max(-8, -angle));
    const chest = -angle * rad, waist = tilt * rad;
    belt.push({ time, angle: n(-tilt) });
    fringe.push({ time, angle: n(0.45 * (lean[Math.max(0, i - 5)].angle - angle)) });
    shift.push({ time, x: n(10 * (Math.sin(waist) - Math.sin(chest))),
      y: n(10 * (Math.cos(waist) - Math.cos(chest))) });
    // 腰带的根部随腰封转，飘带的风向仍由原动作控制。将腰部锚点换回上衣局部坐标。
    const turn = waist - chest;
    ties.push({ time, x: n(sx * (Math.cos(turn) - 1) + (sy - 10) * Math.sin(turn)),
      y: n((sy - 10) * (Math.cos(turn) - 1) - sx * Math.sin(turn)) });
    // 发束继续上扬，飘带留在后腰，反向打开的左掌从两者中间经过。
    const lift = Math.max(0, Math.min(1, (time - 0.7) / 0.28, (1.32 - time) / 0.2));
    const back = lift * lift * (3 - 2 * lift);
    bones.sash.rotate[i].angle = n(bones.sash.rotate[i].angle + 22 * back);
    bones.lock.rotate[i].angle = n(bones.lock.rotate[i].angle - 12 * back);
    // 肩轴随上臂预转少许，让背向伸展时袖山仍压住袖窿。
    const reach = Math.min(1, Math.max(0, (bones.arm.rotate[i].angle - 46) / 50));
    bones.arm.translate[i].x = n(-0.45 * reach);
    bones.arm.translate[i].y = n(-0.6 * reach);
  }
}
/**
 * @param {object} bones 关节反解完成后的同拍局部轨道
 * @param {object} parts 两套动作共用的髋、裙、膝锚点
 * @param {string} clip 当前动作，循环步态从上一周期取延迟值
 * @returns {void} 按抬膝、蹬地与髋部起伏烘焙裙摆，各褶的相位差随步频变化。
 */
function drapeSakuraSilk(bones, parts, clip) {
  const lean = bones.body.rotate;
  const n = v => +v.toFixed(5);
  const run = clip === 'run', jog = clip === 'walk';
  const period = lean.length - 1;
  const rotate = [], scale = [];
  bones.skirt = { rotate, scale };
  for (const [name] of sakuraHem) bones[name] = { translate: [] };
  // 由本帧的两条大腿投影求膝盖相对腰头的高度。无论哪条腿向前迈，前褶都从抬高的膝盖处起伏。
  const motion = lean.map(({ angle }, i) => {
    const knee = name => {
      const r = bones[name].rotate[i].angle * Math.PI / 180;
      const dx = parts[name][1] + (bones[name].translate?.[i].x || 0);
      return [dx + 24 * Math.sin(r), 24 * Math.cos(r)];
    };
    const [x1, y1] = knee('leg'), [x2, y2] = knee('backLeg');
    return {
      reach: Math.max(x1, x2), lift: 24 - Math.min(y1, y2),
      trail: -Math.min(x1, x2), height: bones.hip.translate[i].y,
      wind: angle + bones.sash.rotate[i].angle,
    };
  });
  // 换脚的交点处，两条腿的速度相反。用本周期邻帧平滑承重交接，避免裙褶在交点突然折返。
  const stride = run || jog ? motion.map((pose, i) => {
    const smoothed = {};
    for (const key of ['reach', 'lift', 'trail', 'height']) {
      const at = d => motion[(i + period + d) % period][key];
      smoothed[key] = (at(-2) + 2 * at(-1) + 3 * pose[key] + 2 * at(1) + at(2)) / 9;
    }
    return smoothed;
  }) : motion;
  for (const [i, { time, angle }] of lean.entries()) {
    const { height, wind } = motion[i];
    const { lift, reach } = stride[i];
    const clearance = 43 + height + parts.skirt[2];
    const size = Math.min(1, (clearance - 1.2) / (parts.skirt[4] * 0.98));
    // 前膝高过腰下 15 单位时，裙腰顺着抬腿回转，白褶横向展开盖住膝侧内衬。
    const raised = clip === 'awaken' ? Math.max(0, Math.min(1, (lift - 9) / 9, (reach - 19) / 9)) : 0;
    const forward = raised * raised * (3 - 2 * raised);
    const swing = run ? -22 : jog ? -9 : Math.max(-14, 6 + 0.43 * angle + 0.22 * wind) + 14 * forward;
    rotate.push({ time, angle: n(swing) });
    scale.push({ time, x: n(size), y: n(size) });
    const offset = (k, x, y) => bones[sakuraHem[k][0]].translate.push({ time, x: n(x), y: n(y) });
    if (run || jog) {
      const lag = fraction => stride[(i + period - Math.round(fraction * period)) % period];
      const mid = lag(0.07), back = lag(0.14);
      // 先由膝盖向前撑起白褶，重心换脚时中褶下沉。脚跟离地后花边才从后方甩起。
      const speed = run ? 1 : 0.62;
      // 裙身向身后转时，前褶仍由前膝撑住，盖在内衬上。中后褶自由向后扬。
      const support = run ? 4 : 0;
      offset(2, 0.51 * (reach - 12) + 1.7 * speed + support, 5 * speed + 0.84 * lift);
      offset(1, -speed * 3 + 0.26 * (mid.reach - mid.trail) - 0.35 * mid.lift + 0.45 * support,
        speed * 5.5 + 0.35 * mid.lift + 0.2 * (mid.height - height));
      offset(0, -speed * 6 - 0.33 * back.trail, speed * 8 + 0.35 * back.trail + 0.34 * (height - back.height));
    } else {
      // 转身、跃起及收势时，裙边的应答晚于腰部。低姿态只向上收褶。
      const lag = motion[clip === 'idle' ? (i + period - 3) % period : Math.max(0, i - 3)];
      const gust = (wind + 9) / 36;
      const rise = Math.max(0, lag.height - height);
      // 下蹲时腰头下移，收短的白褶要继续搭在膝侧内衬上，避免前襟裂开。
      const bend = Math.max(0, -swing * 0.57 - height * 0.68 - 1.5);
      const liftSilk = clip === 'awaken' ? Math.min(1, Math.max(0, (height - 7) / 17)) : 0;
      offset(2, 0.07 * (reach - 26) + bend + 9 * forward, 0.18 * (lift - 10) + 0.35 * rise + 0.3 * bend + 8 * liftSilk + 4 * forward);
      offset(1, 1.4 * gust - 3 * liftSilk, 0.3 * rise + 0.6 * Math.abs(gust) + 6 * liftSilk);
      offset(0, 2.5 * gust - 6 * liftSilk, 0.38 * rise + 2.4 * Math.abs(gust) + 9 * liftSilk);
    }
  }
}
if (typeof module !== 'undefined') module.exports = { fitSakuraCoat, bindSakuraSilk, drapeSakuraSilk };
