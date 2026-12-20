'use strict';
// 穿阵结束到扣血只留细刀光，停留时间等同于 60 Hz 下的 20 帧。
const lotusRush = { start: 0.93, end: LOTUS_HIT - 20 / 60 };
// 斩痕先以原速扫过目标，105 毫秒后火莲从刃后绽放。
const lotusBloomStart = 0.105;

/**
 * 命中后连续采样原两秒动画，受击与跳字跟随刀痕，飞瓣单独加速展开。
 * 只读取演出时间，跳帧或回拖不会触发伤害结算。
 * @param {number} t 从觉醒开始计的秒数
 * @param {boolean} petals 是否采样莲瓣的爆发和飘落，镜头和敌人仍按原节奏回位
 * @returns {number} 命中特效的局部秒数，负数表示尚未命中
 */
function lotusImpactAge(t, petals = false) {
  const age = t - LOTUS_HIT;
  // 连播按总时长定位再减去片段起点，浮点误差不能让命中键落回停刀帧。
  if (Math.abs(age) < 1e-9) return 0;
  if (age <= lotusBloomStart) return age;
  // 停刀只占用命中前的时间，后半段仍映射到原骨架的收势区间。
  const span = LOTUS_DURATION - LOTUS_HIT - lotusBloomStart;
  const sourceSpan = AWAKEN_DURATION - AWAKEN_HIT - lotusBloomStart;
  const u = Math.min(1, (age - lotusBloomStart) / span);
  if (petals) {
    // 爆开时飞瓣快速冲出，随后逐渐减速飘落。
    const phase = 0.2 * (1 - (1 - u) ** 14) + u * (1.1 - 0.3 * u);
    return lotusBloomStart + sourceSpan * phase;
  }
  // 将延长的演出时间分给整个收势。曲线从原速平滑过渡，红刃和跳字不会在峰值停住。
  const extra = span - sourceSpan;
  return lotusBloomStart + span * u - extra * u * u * (2 - u);
}

/**
 * @param {CanvasRenderingContext2D} c 战场画布，宽 400
 * @param {Function} player 红莲骨架 @param {number} t 觉醒时间
 * @param {number} h 画布高度 @param {boolean} reduced 减少动态
 * @param {Set<string>} skip 骨架隐藏件 @param {object} field 敌阵和实战命中事件，动作册另带木桥底图
 * @param {Set<string>} hidden 动作册隐藏的特效 @returns {void}
 */
function lotusFinish(c, player, t, h, reduced, skip, field, hidden) {
  const { background, targets } = field;
  const age = lotusImpactAge(t);
  const arc = !hidden?.has('pose_arc');
  const bloom = !hidden?.has('pose_cloud');
  const petalAge = bloom && !reduced ? lotusImpactAge(t, true) : age;
  if (background) drawPreviewBridge(c,background,h);
  c.save();
  const restore = easePhase(age, 0.38, AWAKEN_DURATION - AWAKEN_HIT);
  const tension = reduced ? 0 : easePhase(t, lotusRush.end - 0.08, lotusRush.end) - easePhase(age, 0.165, 0.42);
  c.globalAlpha *= (0.76 + 0.2 * tension) * (1 - restore);
  c.fillStyle = pigment.ink;
  c.fillRect(0, 0, 400, h);
  c.restore();
  if (!targets.length) return;

  const mid = (key) => targets.reduce((sum, p) => sum + p[key], 0) / targets.length;
  const x = mid('x'),
    y = mid('y');
  const hit = age >= 0;
  const print = hit && age < 0.047 && !reduced && arc;
  c.save();
  if (hit && !reduced) {
    // 命中沿刀路撞入，反白结束时反向回弹。两次衰减后回稳，伤害数字留在镜头外层。
    const kick = Math.cos(age * 20 * Math.PI) * (1 - easePhase(age, 0, 0.2));
    const scale = 1 + 0.16 * (1 - easePhase(age, 0, 0.22));
    c.translate(x + 16 * kick, y - 10 * kick);
    c.scale(scale, scale);
    c.translate(-x, -y);
  }
  if (print) {
    // 仅在刀路内露出纸色，保留暗场边缘。反白的三帧之后再出现真正的火莲。
    c.save();
    c.translate(x, y);
    c.rotate(-0.336);
    const d = 56 + age * 520;
    c.fillStyle = pigment.paper;
    c.beginPath();
    c.moveTo(-540, -24);
    c.lineTo(-114, -d);
    c.lineTo(-196, -d + 23);
    c.lineTo(390, -d - 19);
    c.lineTo(390, 46);
    c.lineTo(-350, d + 18);
    c.lineTo(-273, d - 3);
    c.lineTo(-540, d);
    c.fill();
    lotusInk.draw(c, 'brush', -102, -d, 637, 56, -0.02);
    lotusInk.draw(c, 'brush', -97, d, -582, -47, -0.026);
    c.restore();
  } else if (hit && bloom) {
    c.save();
    c.translate(Math.max(136, Math.min(247, x - 27)), y + 37);
    if (!reduced) lotusScatter(c, petalAge, false);
    lotusBloom(c, petalAge, age, reduced);
    c.restore();
  }
  for (const p of targets) {
    c.save();
    if (print) c.filter = 'brightness(0)';
    if (hit && !reduced && !p.armored) {
      const f = easePhase(age, 0, 0.112) - easePhase(age, 0.13, 0.39);
      c.translate(p.x + 14 * f, p.y - 12 * f);
      c.rotate(0.24 * f);
      c.translate(-p.x, -p.y);
    }
    p.paint(c, print, age);
    c.restore();
  }
  if (!hit) lotusPass(c, player, t, x, y, reduced, skip, arc);
  else {
    c.save();
    c.translate(x, y);
    if (arc) lotusCut(c, targets, age, reduced, print, x, y);
    if (!reduced) {
      if (arc) lotusSparks(c, age);
      if (bloom) lotusScatter(c, petalAge, true);
    }
    c.restore();
  }
  c.restore();
  if (hit) awakeningDamage(c, targets, age, reduced);
}

/**
 * 冲刺前半段，绸带般的焰尾从人物背后卷出。人物出画后收成一线，固定到命中时刻。
 * @param {CanvasRenderingContext2D} c 战场画布 @param {Function} player 觉醒骨架播放器
 * @param {number} t 觉醒时间 @param {number} x 敌阵中心横坐标 @param {number} y 敌阵中心纵坐标
 * @param {boolean} reduced 减少动态 @param {Set<string>} skip 隐藏件 @param {boolean} arc 显示刀光
 * @returns {void}
 */
function lotusPass(c, player, t, x, y, reduced, skip, arc) {
  if (t <= lotusRush.start) return;
  const u = Math.min(1, (t - lotusRush.start) / (lotusRush.end - lotusRush.start));
  const head = reduced ? -79 : -92 - x + 627 * u;
  const retract = 1 - easePhase(u, 0.78, 1);
  c.save();
  c.translate(x, y);
  c.rotate(-0.169);
  if (arc) {
    if (!reduced && u < 1) {
      lotusInk.draw(c, 'brush', head - 229, 15, -522, 84 * retract, 0.12, retract);
      lotusInk.draw(c, 'flame', head - 220, -8, 497, 125 * retract, 0.12, retract);
      lotusInk.draw(c, 'flame', head - 139, 4, 281, -48 * retract, -0.06, retract);
    }
    // 单道极细刀丝。火光沿刃滑行，到右侧时骤停，亮度在停刀期间保持不变。
    const end = reduced ? 470 : head + 57;
    const start = -504;
    const glint = reduced ? 45 : Math.min(end - 14, Math.max(-215, 312 - x));
    const { wine, red, paper } = pigment;
    for (const [i, color] of [wine, red, paper].entries()) {
      const width = [3.2, 1.15, 0.42][i] + (reduced ? 0 : retract * (2 - i));
      c.fillStyle = color;
      c.beginPath();
      c.moveTo(start, 2);
      c.quadraticCurveTo(-62, -width * 1.6, end, 0);
      c.quadraticCurveTo(-62, width * 1.7, start, 2);
      c.fill();
    }
    if (u > 0.74 && !reduced) {
      lotusEdge.draw(c, 'flash', glint + 23, 0, 111, 13, -0.03, 0.76);
      c.save();
      c.translate(glint, 0);
      c.scale(0.52 + retract, 0.52 + retract);
      c.fillStyle = paper;
      c.beginPath();
      c.moveTo(-42, 0);
      c.quadraticCurveTo(0, -0.8, 3, -14);
      c.quadraticCurveTo(0, -0.8, 48, 0);
      c.quadraticCurveTo(0, 0.8, -3, 14);
      c.quadraticCurveTo(0, 0.8, -42, 0);
      c.fill();
      c.restore();
    }
  }
  if (u < 1) {
    const frame = 1.195 + 0.351 * u;
    const pose = player(null, 'awaken', frame);
    c.globalAlpha *= reduced ? Math.sin(u * Math.PI) : retract;
    c.translate(head, 0);
    c.scale(1.19, 1.19);
    c.translate(-pose.body.x - 18, -pose.body.y + 12);
    player(c, 'awaken', frame, undefined, skip);
  }
  c.restore();
}

/**
 * 一道向右上方收锋的火刃先划破墨色，随后前端出画，根部断成飞白。每个落点跟随敌人胸口。
 * @param {CanvasRenderingContext2D} c 已移至敌阵中心的画布 @param {object[]} targets 受击者
 * @param {number} age 命中后秒数 @param {boolean} reduced 减少动态 @param {boolean} print 反白帧
 * @param {number} x 敌阵中心横坐标 @param {number} y 敌阵中心纵坐标 @returns {void}
 */
function lotusCut(c, targets, age, reduced, print, x, y) {
  if (age >= 0.308) return;

  const fade = 1 - easePhase(age, 0.085, 0.29);
  const travel = reduced ? 0 : easePhase(age, 0.017, 0.266);
  c.save();
  c.rotate(-0.37);
  if (!reduced) {
    lotusInk.draw(c, 'brush', -53 + 179 * travel, 6, 620, 94 * fade, -0.06, print ? 0.34 : fade);
    lotusInk.draw(c, 'flame', -36 + 185 * travel, -6, 632, (print ? 91 : 122) * fade, 0.055, fade);
  }
  c.restore();
  for (const [i, p] of targets.entries()) {
    c.save();
    c.translate(p.x - x, p.y - y);
    c.rotate(-0.43 - 0.13 * (i % 3));
    const size = Math.min(1.33, Math.max(0.83, p.size));
    const sweep = reduced ? 0 : easePhase(age, 0.02, 0.28);
    const blade = reduced ? 181 : 370;
    lotusEdge.draw(
      c,
      'cut',
      (-25 + 141 * sweep) * size,
      0,
      blade * size,
      (print ? 43 : 57) * size * (0.55 + 0.45 * fade),
      0,
      fade,
    );
    if (!reduced && age < 0.168) {
      const light = 1 - easePhase(age, 0.038, 0.168);
      const w = (147 + 86 * (1 - light)) * size;
      lotusEdge.draw(c, 'flash', 0.21 * w, -1, w, 96 * size, 0, light);
    }
    c.restore();
  }
}

/**
 * @param {CanvasRenderingContext2D} c 动作册画布 @param {HTMLImageElement} background 第一关合图
 * @param {number} h 取景高度 @returns {void} 只用右上角桥面，避开左侧召集转盘和底部操作栏。
 */
function drawPreviewBridge(c, background, h) {
  // 预览取第一关右半边木桥，单独对齐桥沿，以适配动作册的横、竖两种取景。
  const { width, height } = background;
  const sh = Math.min(0.548, (0.34 * h) / 400);
  const lip = Math.round(h * 0.635);
  const sx = width * 0.505,
    sw = width - sx;
  c.drawImage(background, sx, height * (0.548 - sh), sw, height * sh, 0, 0, 400, lip);
  c.drawImage(background, sx, height * 0.548, sw, height * 0.072, 0, lip, 400, h - lip);
}
