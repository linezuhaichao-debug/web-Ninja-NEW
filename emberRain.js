'use strict';
// 原画见 design/moonrise/ember-rain.png。四个区块各自留有透明边，刀尖、尾焰和火浪共用接触点。
const emberRain = awakeningSheet('assets/ember-rain.webp', {
  blade: [0, 0, 470, 622],
  jet: [773, 0, 371, 638],
  blast: [0, 748, 685, 434],
  ring: [688, 640, 566, 614],
});

/**
 * @param {CanvasRenderingContext2D} c 以目标脚底为原点的画布
 * @param {number} i 主刃为 0，两侧小刃为 -1、1 @param {number} age 相对主刃命中的秒数
 * @param {boolean} reduced 减少动态时只保留主刃和静止落点
 * @returns {void} 刀尖沿斜线加速，扎入地面后刀身停住，尾焰继续往下追。
 */
function emberBlade(c, i, age, reduced) {
  const t = age - (i < 0 ? 0.034 : i > 0 ? 0.067 : 0);
  const appear = easePhase(t, -0.295, -0.183);
  if (!appear || t >= 0.32) return;
  const fly = reduced ? 1 : clamp01((t + 0.145) / 0.145);
  const height = (i ? 97 : 122) * (1 - fly * fly);
  // 高处呈扇形散开，接近落点时收束，三把刀的红绸和刀尖始终能分辨。
  const angle = -0.32 + i * 0.095;
  const size = (i ? 47 : 80) * (reduced ? 0.83 : 0.68 + 0.32 * appear);
  const alpha = appear * (1 - easePhase(t, 0.12, 0.32));
  c.save();
  c.translate(i * 35 + 9, i ? -2 : 1);
  c.rotate(angle);
  c.translate(0, -height);
  if (!reduced) {
    const fire = easePhase(t, -0.18, -0.035) * (1 - easePhase(t, 0, 0.135));
    const length = size * (0.77 + 1.24 * fire);
    emberRain.draw(c, 'jet', length * 0.038, -0.46 * length, size * (0.58 + 0.29 * fire), length, 0, fire);
    // 尾焰在刀身两侧交错。刀尖先抵达，灼亮的火芯随后收拢。
    emberRain.draw(c, 'jet', -0.03 * length, -0.39 * length, -size * 0.49, length * 0.86, 0, fire * 0.85);
  }
  // 原图刀尖在 (384, 610)，红绸使纹理的中心偏向左侧，旋转必须绕刀尖。
  emberRain.draw(c, 'blade', -0.24 * size, -0.481 * size, 0.756 * size, size, 0, alpha);
  if (!reduced && t < -0.055)
    lotusEdge.draw(c, 'flash', 0, -2, 29, 9, -angle - 0.14, appear * (1 - fly));
  c.restore();
}

/**
 * @param {CanvasRenderingContext2D} c 世界画布 @param {object} p 实际目标或预览落点
 * @param {number} age 距命中秒数，负数用于蓄势 @param {boolean} reduced 减少动态效果
 * @returns {void} 同一落点贯穿预告、穿刺和火浪。副刃只参与演出，不触发伤害。
 */
function emberImpact(c, p, age, reduced) {
  if (age < -0.3 || age >= 0.44) return;
  c.save();
  c.imageSmoothingQuality = 'high';
  c.translate(p.x, p.y);
  const z = Math.min(1.17, Math.max(0.7, p.size));
  c.scale(z, z);
  const mark = easePhase(age, -0.3, -0.15) * (1 - easePhase(age, 0.09, 0.36));
  c.save();
  c.scale(1, 0.255);
  const width = reduced ? 98 : 53 + 54 * mark + 30 * easePhase(age, 0, 0.09);
  emberRain.draw(c, 'ring', 0, 0, width, width, reduced ? 0 : 8 * age, mark);
  c.restore();
  if (!reduced) {
    emberBlade(c, -1, age, false);
    emberBlade(c, 1, age, false);
  }
  emberBlade(c, 0, age, reduced);
  if (age >= 0) {
    // 火浪先横向裂开、再向上翻卷，最后由飞石和余烬接过速度。
    const wave = reduced ? 1 : 1 - (1 - clamp01(age / 0.185)) ** 4;
    const spread = 51 + 111 * wave;
    const h = reduced ? 54 : 16 + 75 * wave - 54 * easePhase(age, 0.1, 0.35);
    const fade = 1 - easePhase(age, 0.11, 0.345);
    emberRain.draw(c, 'blast', 2, -h * 0.348, spread, h, 0, fade);
    if (!reduced) {
      lotusEdge.draw(c, 'flash', 4, -9, 151, 58, -0.12, 1 - easePhase(age, 0.018, 0.12));
      c.translate(3, -5);
      c.scale(0.5, 0.53);
      lotusSparks(c, age);
    }
  }
  c.restore();
}

/**
 * @param {CanvasRenderingContext2D} c 世界画布 @param {object} from 施术者及其右手腕扣
 * @param {object[]} foes 在场敌人 @param {number} v 0 起势、1 落掌、2 归位
 * @param {boolean} reduced 减少动态效果 @returns {void} 落掌后只有实际命中的目标继续播放。
 */
function emberCast(c, from, foes, v, reduced) {
  if (v < 1) {
    for (const p of foes) emberImpact(c, p, (v - 1) * 0.38, reduced);
  }
  if (v < 0.2 || v >= 1.72) return;
  c.save();
  c.imageSmoothingQuality = 'high';
  c.translate(from.x, from.y);
  c.scale(from.size, from.size);
  if (v < 1) {
    const q = easePhase(v, 0.2, 0.66);
    c.translate((from.hand.x - from.x) / from.size, (from.hand.y - from.y) / from.size);
    const r = reduced ? 27 : 12 + 35 * q;
    if (!reduced)
      emberRain.draw(c, 'jet', -4, -r * 0.28, r * 0.55, r * 0.94, -0.47, q);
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
