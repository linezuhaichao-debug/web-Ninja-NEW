'use strict';
// 原画见 design/moonrise/ember-rain.png。四个区块各自留有透明边，刀尖、尾焰和火浪共用接触点。
const emberRain = awakeningSheet('assets/ember-rain.webp', {
  blade: [0, 0, 470, 622],
  jet: [773, 0, 371, 638],
  blast: [0, 748, 685, 434],
  ring: [688, 640, 566, 614],
});

/**
 * @param {CanvasRenderingContext2D} c 阵心局部坐标，地面为零
 * @param {number} i 中央主刃为 0，左、右护刃分别为 -1、1
 * @param {number} age 相对落掌的秒数 @param {boolean} reduced 减少动态效果
 * @returns {void} 先亮刃悬停，主刃加速扎地，护刃沿一座阵的两翼依次落下。
 */
function emberBlade(c, i, age, reduced) {
  const t = age - (i < 0 ? 0.058 : i > 0 ? 0.103 : 0);
  const appear = easePhase(t, -0.46, -0.31);
  if (!appear || t >= 0.4) return;
  const drop = clamp01((t + 0.194) / 0.194);
  const lift = 1 - easePhase(t, -0.41, -0.185);
  const height = reduced ? 0 : (i ? 83 : 117) * (1 - drop ** 2.6) - 13 * lift;
  const angle = -0.25 + i * 0.115;
  const size = (i ? 49 : 84) * (reduced ? 0.82 : 0.71 + 0.29 * appear);
  const alpha = appear * (1 - easePhase(t, 0.17, 0.4));
  c.save();
  c.translate(i * 61, i ? -3 : 0);
  c.rotate(angle);
  c.translate(0, -height);
  if (!reduced) {
    // 刃尖先到、焰尾随后压缩。突降前的一瞬让三把刀的红绸和金环显出来。
    const fire = easePhase(t, -0.225, -0.065) * (1 - easePhase(t, 0.01, 0.16));
    const length = size * (0.79 + 1.12 * fire);
    emberRain.draw(c, 'jet', length * 0.038, -0.46 * length, size * (0.58 + 0.25 * fire), length, 0, fire);
    emberRain.draw(c, 'jet', -0.03 * length, -0.39 * length, -size * 0.49, length * 0.86, 0, fire * 0.8);
  }
  // 原图刀尖在 (384, 610)，绕刀尖旋转才能让刀刃始终扎在同一处。
  emberRain.draw(c, 'blade', -0.24 * size, -0.481 * size, 0.756 * size, size, 0, alpha);
  if (!reduced && t < -0.095) {
    const glow = easePhase(t, -0.39, -0.23) * (1 - easePhase(t, -0.21, -0.095));
    lotusEdge.draw(c, 'flash', 8, -1, i ? 37 : 64, i ? 11 : 21, -angle - 0.21, glow);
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
  if (age < -0.52 || age >= 0.58) return;
  c.save();
  c.imageSmoothingQuality = 'high';
  c.translate(area.x, area.y);
  // 横向固定覆盖整行。小屏只压低纵向高度，不缩短火浪的射程。
  c.scale(area.width / 212, area.size);
  const mark = easePhase(age, -0.52, -0.27) * (1 - easePhase(age, 0.15, 0.46));
  const width = reduced ? 204 : 58 + 144 * mark + 12 * easePhase(age, 0, 0.082);
  c.save();
  c.scale(1, 0.18);
  emberRain.draw(c, 'ring', 0, 0, width, width, reduced ? 0 : 5.4 * age, 0.88 * mark);
  c.restore();
  if (!reduced) {
    emberBlade(c, -1, age, false);
    emberBlade(c, 1, age, false);
  }
  emberBlade(c, 0, age, reduced);
  if (age >= 0) {
    // 亮线瞬间贯通阵地，两翼先冲开再向上翻卷。收势时外焰化作飞散的火星。
    const wave = reduced ? 1 : 1 - (1 - clamp01(age / 0.205)) ** 3;
    const crest = reduced ? 0.52 : easePhase(age, 0, 0.15) - easePhase(age, 0.175, 0.49);
    const fade = 1 - easePhase(age, 0.2, 0.5);
    const h = 33 + 64 * crest;
    emberRain.draw(c, 'blast', 0, -h * 0.354, 72 + 141 * wave, h, 0, fade);
    if (!reduced) {
      const surge = 1 - easePhase(age, 0.06, 0.245);
      for (const side of [-1, 1]) {
        lotusInk.draw(c, 'flame', side * (31 + 19 * wave), -6 - 2 * wave, side * 116, 23, -side * 0.085, surge);
      }
      lotusEdge.draw(c, 'flash', 34, -6, 206, 67, -0.035, 1 - easePhase(age, 0.032, 0.15));
      c.translate(0, -5);
      c.scale(0.64, 0.52);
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
