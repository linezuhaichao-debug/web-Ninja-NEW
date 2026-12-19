'use strict';
// 人形特效与人形附件共用 duel 图集，动作册和实战分别传入自己的图集实例。
const clanInk = {
  wind: 'rites-fx0',
  rock: 'rites-fx1',
  sickle: 'rites-fx2',
  bolt: 'rites-fx3',
  ray: 'rites-fx4',
  butterfly: 'rites-fx5',
  lava: 'rites-fx6',
  claw: 'rites-fx7',
  star: 'rites-fx8',
  flower: 'crowns5',
  drum: 'crowns6',
  mirror: 'crowns7',
  spike: 'crowns8',
  crag: '2-quake-fx0',
  peaks: '2-quake-fx1',
  impact: '2-quake-fx2',
  dust: '2-quake-fx3',
};
/**
 * @param {CanvasRenderingContext2D} c 当前画布 @param {HTMLImageElement} atlas 人形图集
 * @returns {Function} 按名称、中心、宽高、弧度和不透明度绘制整件。负宽度水平翻转。
 */
function clanBrush(c, atlas) {
  return (name, x, y, w, h, angle = 0, alpha = 1) => {
    if (alpha <= 0 || !atlas.naturalWidth || !w || !h) return;
    const f = boardFrames['clan_' + clanInk[name]];
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    if (w < 0) c.scale(-1, 1);
    c.globalAlpha *= clamp01(alpha);
    c.drawImage(atlas, f.x, f.y, f.w, f.h, -Math.abs(w) * 0.5, -h * 0.5, Math.abs(w), h);
    c.restore();
  };
}
/**
 * @param {Function} stamp 透明件画笔 @param {number} id 忍者
 * @param {number} x,y 受击区域中心 @param {number} span 横向范围
 * @param {number} t 局部秒数 @param {boolean} reduced 减少动态时只画三件
 * @returns {void} 花、蝶、晶屑沿不同高度的弧线经过落点。姿势只取决于当前时间。
 */
function clanScatter(stamp, id, x, y, span, t, reduced) {
  const name = ['', 'flower', 'spike', 'butterfly', 'star', 'star'][id];
  for (let j = 0; j < (reduced ? 3 : 13); j++) {
    const q = clamp01((t - (j % 4) * 0.019) / 0.54);
    const r = reduced ? 0.66 : 1 - (1 - q) ** 3;
    const a = j * 2.4;
    const d = span * (0.018 + 0.009 * (j % 4)) * (id === 3 ? 1.65 : 1);
    const h = id === 2 ? 1.8 : 1;
    const flap = id === 3 && !reduced ? 0.6 + 0.4 * Math.sin(23 * q + j) : 1;
    stamp(
      name,
      x + Math.cos(a) * r * span * 0.53,
      y + Math.sin(a) * r * span * 0.32 + (q * q - 0.55 * r) * span * 0.24,
      d * flap,
      d * h,
      reduced ? a : a + q * 3,
      easePhase(q, 0, 0.06) * (1 - easePhase(q, 0.38, 1)),
    );
  }
}
/**
 * @param {CanvasRenderingContext2D} c 战场或预览画布 @param {HTMLImageElement} atlas 人形图集
 * @param {number} id 五名忍者编号 @param {object} from 人物与武器握点
 * @param {object} area 行中心、地面高度与行宽 @param {number} age 距命中秒数
 * @param {boolean} reduced 关闭高速移动、闪光和多余粒子
 * @returns {void} 一个施法事件对应一片区域，治疗按己方范围展开，完全不依赖受击人数。
 */
function clanField(c, atlas, id, from, area, age, reduced) {
  if (age < -0.38 || age >= 0.44) return;
  const stamp = clanBrush(c, atlas);
  const start = from.hand || from;
  const q = easePhase(age, -0.32, 0),
    burst = reduced ? 1 : 1 - (1 - clamp01(age / 0.137)) ** 3;
  const alpha = easePhase(age, -0.36, -0.19) * (1 - easePhase(age, 0.16, 0.43));
  const { x, y, width: w, size: s } = area;
  const travel = reduced ? 1 : q;
  const px = start.x + (x - start.x) * travel,
    py = start.y + (y - 49 * s - start.y) * travel;
  c.save();
  c.globalAlpha *= alpha;
  c.imageSmoothingQuality = 'high';
  if (id === 1) {
    // 从扇缘向上送风，花流包围队伍。绿治疗数值仍在最前层。
    const a = reduced ? 0 : age * 3;
    for (const side of [-1, 1]) {
      const d = w * (0.28 + 0.21 * q + 0.09 * burst);
      stamp('wind', x + side * w * 0.2, y - 26 * s - 43 * travel, side * d, d * 0.84, side * a, 0.91);
    }
    stamp('flower', start.x, start.y, 22, 22, a, 1 - burst);
  } else if (id === 2) {
    for (let j = -2; j <= 2; j++) {
      const lift = reduced ? 1 : 1 - (1 - clamp01((age + 0.033 - 0.022 * Math.abs(j)) / 0.126)) ** 3;
      const h = (78 - 11 * Math.abs(j)) * s;
      stamp('spike', x + j * w * 0.173, y - h * lift * 0.45, h * 0.53, h, j * 0.21, lift);
    }
    stamp('rock', x, y - 27 * s, w * (0.6 + 0.42 * burst), 61 * s, 0, burst);
    stamp('star', start.x, start.y, 38, 38, 0, 1 - burst);
  } else if (id === 3) {
    for (let j = -2; j <= 2; j++) {
      const d = j % 2 ? 29 : 21;
      stamp(
        'butterfly',
        px + j * travel * w * 0.18,
        py - (1 - Math.abs(j) * 0.4) * 18 - (j % 2) * 14,
        d * Math.max(0.32, Math.abs(Math.cos(reduced ? 0 : age * 15 + j))),
        d * 0.84,
        j * 0.39,
        0.95,
      );
    }
    stamp('sickle', x, y - 34 * s, w * (0.54 + 0.48 * burst), 81 * s, 0.01, burst * 0.86);
  } else if (id === 4) {
    const h = 184 * s;
    stamp('drum', x, y - h, 48, 48, reduced ? 0 : q * 1.4, 1 - burst);
    stamp('bolt', x, y - h * 0.49, h * (0.24 + 0.52 * burst), h, 0, easePhase(age, -0.084, 0.012));
    for (const dir of [-1, 1])
      stamp('bolt', x + dir * w * 0.23, y - 16 * s, 55 * s, w * 0.51, -dir * 1.49, burst * 0.88);
  } else {
    const d = s * (44 + 24 * q);
    stamp('mirror', px - 24 * travel, py, d, d, reduced ? 0 : (q - 1) * 1.2);
    stamp('ray', x, y - 36 * s, w * (0.23 + 0.81 * burst), 75 * s, 0, burst);
  }
  if (age >= 0) {
    if (!reduced && id !== 1) stamp('star', x, y - 39 * s, 54, 39, -0.13, 1 - easePhase(age, 0.008, 0.064));
    clanScatter(stamp, id, x, y - 43 * s, w, age * 1.55, reduced);
  }
  c.restore();
}
/**
 * @param {CanvasRenderingContext2D} c 战场画布 @param {HTMLImageElement} atlas 人形图集
 * @param {number} id 普攻编号 @param {number} x,y 落点 @param {number} t 距命中秒数
 * @param {boolean} reduced 是否关闭飞屑
 * @returns {void} 单体命中只画一小段武器余光。大范围落雷、岩阵和飞蝶留给技能。
 */
function clanTouch(c, atlas, id, x, y, t, reduced) {
  if (t < 0 || t > 0.29) return;
  const stamp = clanBrush(c, atlas);
  const fade = 1 - easePhase(t, 0.045, 0.29);
  const d = reduced ? 42 : 46 + 19 * easePhase(t, 0, 0.065);
  stamp(
    ['', 'wind', 'star', 'sickle', 'bolt', 'ray'][id],
    x,
    y,
    d,
    id === 4 ? d * 1.18 : d * 0.78,
    id === 4 ? -0.88 : 0.23,
    fade,
  );
  if (!reduced && id !== 2) stamp('star', x, y, 23, 21, -0.32, 1 - easePhase(t, 0.008, 0.072));
}

/**
 * @param {CanvasRenderingContext2D} c 画布 @param {HTMLImageElement} atlas 战斗图集
 * @param {number} id 扇系角色 @param {object} hand 握点 @param {object} target 目标中心
 * @param {number} age 相对命中时刻 @returns {void} 轻扇送花，金扇发射金光。
 */
function clanFan(c, atlas, id, hand, target, age) {
  if (age < -0.19 || age >= 0) return;
  const q = easePhase(age, -0.19, 0);
  const x = hand.x + (target.x - hand.x) * q,
    y = hand.y + (target.y - hand.y) * q;
  clanBrush(c, atlas)(
    id === 1 ? 'wind' : 'ray',
    x,
    y,
    39,
    id === 1 ? 24 : 16,
    Math.atan2(target.y - hand.y, target.x - hand.x),
  );
}
