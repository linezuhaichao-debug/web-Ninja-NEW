'use strict';
// 雪樱的长裙共用一块连续的花纹。上缘缝在腰封上，三根下摆骨从后向前排列，局部坐标向右、向上。
const sakuraHem = [['rearPleat', -24, -28], ['midPleat', -4, -35], ['frontPleat', 18, -27]];
/**
 * @param {object} rig 已创建衣裳各插槽的 Spine 3.8 骨架
 * @returns {void} 用同一张完整裙片建立加权网格。沿外周写入 hull，再填内部顶点。
 * 第一排只受裙腰约束。沿布纹逐渐分配权重，横向在相邻两褶之间插值，避免开缝。
 */
function bindSakuraSilk(rig) {
  const slots = rig.skins[0].attachments.skirt;
  const { path, x, y, width, height } = slots.skirt;
  const mesh = { type: 'mesh', path, width, height, uvs: [], vertices: [], triangles: [], hull: 0 };
  slots.skirt = mesh;
  const waist = rig.bones.findIndex(b => b.name === 'skirt');
  const first = rig.bones.length;
  for (const [name, x, y] of sakuraHem) rig.bones.push({ name, parent: 'skirt', x, y });
  const grid = [];
  const columns = 4, rows = 3;
  /** @param {number} i 横格 @param {number} j 纵格 @returns {void} 写入骨骼索引、局部点和权重。 */
  function vertex(i, j) {
    const u = i / columns, v = j / rows;
    const px = x + width * (u - 0.5), py = y + height * (0.5 - v);
    const pull = [0, 0.21, 0.61, 1][j];
    const influences = [];
    grid[j * (columns + 1) + i] = mesh.uvs.length / 2;
    mesh.uvs.push(u, v);
    if (pull < 1) influences.push(waist, px, py, 1 - pull);
    for (const [k, [, cx, cy]] of sakuraHem.entries()) {
      const weight = pull * (1 - Math.abs(2 * u - k));
      if (weight > 0) influences.push(first + k, px - cx, py - cy, weight);
    }
    mesh.vertices.push(influences.length / 4, ...influences);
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
}
/**
 * @param {object} bones 关节反解完成后的同拍局部轨道
 * @param {object} parts 常态或花衣的髋、裙、膝锚点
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
    const swing = run ? -15 : jog ? -9 : Math.max(-14, 6 + 0.43 * angle + 0.22 * wind);
    rotate.push({ time, angle: n(swing) });
    scale.push({ time, x: n(size), y: n(size) });
    const offset = (k, x, y) => bones[sakuraHem[k][0]].translate.push({ time, x: n(x), y: n(y) });
    if (run || jog) {
      const lag = fraction => stride[(i + period - Math.round(fraction * period)) % period];
      const mid = lag(0.07), back = lag(0.14);
      // 先由膝盖向前撑起白褶，重心换脚时中褶下沉。脚跟离地后花边才从后方甩起。
      const speed = run ? 1 : 0.62;
      offset(2, 0.51 * (reach - 12) + 1.7 * speed, 5 * speed + 0.84 * lift);
      offset(1, -speed * 3 + 0.26 * (mid.reach - mid.trail) - 0.35 * mid.lift, speed * 5.5 + 0.35 * mid.lift + 0.2 * (mid.height - height));
      offset(0, -speed * 6 - 0.33 * back.trail, speed * 8 + 0.35 * back.trail + 0.34 * (height - back.height));
    } else {
      // 原有转身、跃起及收势时序不变，裙边的应答晚于腰部。低姿态只向上收褶。
      const lag = motion[clip === 'idle' ? (i + period - 3) % period : Math.max(0, i - 3)];
      const gust = (wind + 9) / 36;
      const rise = Math.max(0, lag.height - height);
      // 下蹲时腰头下移，收短的白褶要继续搭在膝侧内衬上，避免前襟裂开。
      const bend = Math.max(0, -swing * 0.57 - height * 0.68 - 1.5);
      offset(2, 0.07 * (reach - 26) + bend, 0.18 * (lift - 10) + 0.35 * rise + 0.3 * bend);
      offset(1, 1.4 * gust, 0.3 * rise + 0.6 * Math.abs(gust));
      offset(0, 2.5 * gust, 0.38 * rise + 2.4 * Math.abs(gust));
    }
  }
}
if (typeof module !== 'undefined') module.exports = { bindSakuraSilk, drapeSakuraSilk };
