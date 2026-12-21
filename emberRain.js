'use strict';
// 原画见 design/moonrise/ember-rain.png。四个区块各自留有透明边，刀尖、尾焰和火浪共用接触点。
const emberRain = awakeningSheet('assets/ember-rain.webp', {
  blade: [0, 0, 470, 622],
  jet: [773, 0, 371, 638],
  blast: [0, 748, 685, 434],
  ring: [688, 640, 566, 614],
});

// 以落掌为零点。独立留刃从火浪完全消失的那一帧开始计时。
const emberWaveEnd = 0.4;
const emberFadeStart = emberWaveEnd + 0.45;
const emberFadeEnd = emberFadeStart + 0.2;

/**
 * @param {CanvasRenderingContext2D} c 原点位于该刃的地面落点，已转至刀轴方向
 * @param {number} t 召唤开始后的秒数 @param {number} y 悬停时的刀尖位置
 * @param {number} size 刀身高度 @param {number} i 左、中、右分别为 -1、0、1
 * @returns {void} 复用掌心的卷火印，先聚光再散出火星，悬停时让出刀形。
 */
function emberSeal(c, t, y, size, i) {
  if (t <= 0 || t >= 0.23) return;
  const open = 1 - (1 - clamp01(t / 0.14)) ** 3;
  const glow = easePhase(t, 0, 0.055) * (1 - easePhase(t, 0.10, 0.23));
  const diameter = size * (i ? 0.73 : 0.68);
  const d = diameter * (0.23 + 0.77 * open);
  c.save();
  // 护刃较低，印心抬到柄后，给相邻行的脸留出空间。闪光贴图的亮心在左侧约 29% 处。
  c.translate(0, y - size * (i ? 0.76 : 0.5));
  emberRain.draw(c, 'ring', 0, 0, d, d, 1.6 * open + 4 * t + i, glow);
  const light = glow * (1 - easePhase(t, 0.07, 0.16));
  lotusEdge.draw(c, 'flash', d * 0.27, -d * 0.06, d * 1.32, d * 0.62, -0.23, light);
  // 三段金印与外焰反向转开，留出断口，不给刀身套整圈光晕。
  c.strokeStyle = pigment.paper;
  c.lineWidth = 1.4;
  c.globalAlpha *= glow;
  for (let j = 0; j < 3; j++) {
    const a = (j * fullTurn) / 3 - open - 3 * t;
    c.beginPath();
    c.arc(0, 0, d * 0.31, a, a + 1.65);
    c.stroke();
  }
  // 火星贴着火印的旋向飞出，按局部时间取样，暂停和回拖时位置不会跳变。
  const u = clamp01((t - 0.065) / 0.165);
  c.globalAlpha *= easePhase(u, 0, 0.15);
  for (let j = 0; j < 5; j++) {
    const angle = j * 2.4 + i + u * 0.52;
    const radius = diameter * (0.33 + (0.26 + (j % 3) * 0.08) * u * (2 - u));
    c.save();
    c.rotate(angle);
    c.translate(radius, 0);
    c.rotate(0.7 + u);
    c.fillStyle = j % 2 ? pigment.paper : pigment.gold;
    c.beginPath();
    c.moveTo(2, 0);
    c.lineTo(0, 1.35);
    c.lineTo(-diameter * 0.12 * (1 - u), 0);
    c.lineTo(0, -1);
    c.fill();
    c.restore();
  }
  c.restore();
}

/**
 * @param {CanvasRenderingContext2D} c 阵心局部坐标，地面为零
 * @param {number} i 中央主刃为 0，左、右护刃分别为 -1、1
 * @param {number} age 相对落掌的秒数 @param {boolean} reduced 减少动态效果
 * @returns {void} 先亮刃悬停，主刃加速扎地，护刃沿一座阵的两翼依次落下。
 */
function emberBlade(c, i, age, reduced) {
  const t = age - (i < 0 ? 0.058 : i > 0 ? 0.103 : 0);
  // 显形的间隔短于落地的间隔。三刃在赤影腾空时同时停稳，直到俯冲才点燃尾焰。
  const summon = age + 0.62 - Math.abs(i) * 0.032;
  const appear = easePhase(summon, 0.05, 0.17);
  const alpha = appear * (1 - easePhase(age, emberFadeStart, emberFadeEnd));
  const hover = i ? 82 : 111;
  const drop = clamp01((t + 0.15) / 0.15);
  const height = reduced ? 0 : hover * (1 - drop ** 2.35) - 12 * (1 - appear);
  const angle = i < 0 ? -0.15 : i > 0 ? 0.138 : 0.035;
  const size = i ? 73 : 112;
  c.save();
  c.translate(5 + i * 60, i ? -3 : 0);
  if (!reduced && summon < 0.23) {
    c.save();
    c.rotate(angle);
    emberSeal(c, summon, -hover, size, i);
    c.restore();
  }
  if (!alpha) {
    c.restore();
    return;
  }
  c.globalAlpha *= alpha;
  c.save();
  if (t >= 0) {
    // 刀尖没入桥面，刃根压一条暗缝。退焰后仍能读出苦无插进地面的深度。
    const slit = i ? 8 : 12;
    c.fillStyle = pigment.ink + 'b0';
    c.beginPath();
    c.ellipse(0, 1, slit, 1.8, 0, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.rect(-size, -size * 2, size * 2, size * 2 + 1);
    c.clip();
  }
  c.rotate(angle);
  c.translate(0, -height + (t >= 0 && !reduced ? size * 0.075 : 0));
  if (!reduced && t > -0.16 && t < 0.16) {
    const fire = easePhase(t, -0.16, -0.04) * (1 - easePhase(t, 0.01, 0.16));
    const length = size * (0.75 + 0.71 * fire);
    emberRain.draw(c, 'jet', length * 0.038, -0.46 * length, size * (0.58 + 0.25 * fire), length, 0, fire);
    emberRain.draw(c, 'jet', -0.03 * length, -0.39 * length, -size * 0.49, length * 0.86, 0, fire * 0.8);
  }
  // 原图刀尖在 (384, 610)，绕刀尖旋转才能让刀刃始终扎在同一处。
  emberRain.draw(c, 'blade', -0.24 * size, -0.481 * size, 0.756 * size, size);
  if (!reduced && t < -0.095) {
    const glow = easePhase(t, -0.39, -0.23) * (1 - easePhase(t, -0.21, -0.095));
    lotusEdge.draw(c, 'flash', 8, -1, i ? 37 : 64, i ? 11 : 21, -angle - 0.21, glow);
  }
  c.restore();
  if (t >= 0) {
    lotusEdge.draw(c, 'cut', 2, 0.7, size * 0.37, 8, -0.03);
    lotusEdge.draw(c, 'flash', 5, 0, size * 0.34, 11, 0, 0.9);
  }
  c.restore();
}

/**
 * @param {CanvasRenderingContext2D} c 战场世界画布
 * @param {{x:number,y:number,width:number,size:number}} area 敌方半场的中心、行宽和高度缩放
 * @param {number} age 距主刃命中的秒数 @param {boolean} reduced 减少动态效果
 * @returns {void} 每次施法只有一座阵、一组落刃、一股横贯整行的火浪，与人数无关。
 */
function emberImpact(c, area, age, reduced) {
  if (age < -0.62 || age >= emberFadeEnd) return;
  c.save();
  c.imageSmoothingQuality = 'high';
  c.translate(area.x, area.y);
  // 横向固定覆盖整行。小屏只压低纵向高度，不缩短火浪的射程。
  c.scale(area.width / 212, area.size);
  const opening = easePhase(age, -0.52, -0.27);
  const mark = opening * (1 - easePhase(age, 0.15, 0.46));
  const width = reduced ? 204 : 58 + 144 * opening + 12 * easePhase(age, 0, 0.082);
  c.save();
  c.scale(1, 0.18);
  emberRain.draw(c, 'ring', 0, 0, width, width, reduced ? 0 : 5.4 * age, 0.88 * mark);
  c.restore();
  if (!reduced) {
    emberBlade(c, -1, age, false);
    emberBlade(c, 1, age, false);
  }
  emberBlade(c, 0, age, reduced);
  if (age >= 0 && age < emberWaveEnd) {
    // 亮线瞬间贯通阵地，两翼先冲开再向上翻卷。收势时外焰化作飞散的火星。
    const wave = reduced ? 1 : 1 - (1 - clamp01(age / 0.205)) ** 3;
    // 卷焰到达峰值后保持轮廓和触地点，只退透明度。让火浪先散，露出钉在地上的完整刀身。
    const h = reduced ? 66 : 33 + 64 * easePhase(age, 0, 0.15);
    const fade = 1 - easePhase(age, 0.15, emberWaveEnd);
    emberRain.draw(c, 'blast', 0, -h * 0.354, 72 + 141 * wave, h, 0, fade);
    if (!reduced) {
      const surge = 1 - easePhase(age, 0.06, 0.245);
      for (const side of [-1, 1]) {
        lotusInk.draw(c, 'flame', side * (31 + 19 * wave), -6 - 2 * wave, side * 116, 23, -side * 0.085, surge);
      }
      lotusEdge.draw(c, 'flash', 34, -6, 206, 67, -0.035, 1 - easePhase(age, 0.032, 0.15));
      c.translate(0, -5);
      c.scale(0.64, 0.52);
      c.globalAlpha *= 1 - easePhase(age, 0.31, emberWaveEnd);
      lotusSparks(c, age * 0.78);
    }
  }
  c.restore();
}

/**
 * @param {CanvasRenderingContext2D} c 世界画布 @param {object} from 施术者及其右手腕扣
 * @param {number} v 0 起势、1 落掌、2 归位 @param {boolean} reduced 减少动态效果
 * @returns {void} 只绘制赤影身上的掌焰和落掌印记。行攻击由战场的施法事件统一绘制。
 */
function emberCast(c, from, v, reduced) {
  if (v < 0.125 || v >= 1.72) return;
  c.save();
  c.imageSmoothingQuality = 'high';
  c.translate(from.x, from.y);
  c.scale(from.size, from.size);
  if (v < 1) {
    const q = easePhase(v, 0.125, 0.67);
    c.translate((from.hand.x - from.x) / from.size, (from.hand.y - from.y) / from.size);
    const r = reduced ? 27 : 12 + 35 * q;
    if (!reduced)
      emberRain.draw(c, 'jet', -4, -r * 0.28, r * 0.65, r * 1.08, -0.47, q);
    emberRain.draw(c, 'ring', 0, 0, r, r, reduced ? 0 : 8 * v, q);
    lotusEdge.draw(c, 'flash', 0, 0, r * 0.89, r * 0.33, -0.52, q);
  } else {
    const q = reduced ? 1 : easePhase(v, 1, 1.21);
    const alpha = 1 - easePhase(v, 1.19, 1.72);
    c.translate(47, 0);
    c.scale(1, 0.29);
    const r = reduced ? 68 : 32 + 76 * q;
    emberRain.draw(c, 'ring', 0, 0, r, r, reduced ? 0 : 4 * v, alpha);
    c.scale(1, 1 / 0.29);
    lotusEdge.draw(c, 'flash', 0, -3, 68, 22, 0, reduced ? 0 : 1 - q);
  }
  c.restore();
}
