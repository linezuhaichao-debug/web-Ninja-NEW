'use strict';

// 选卷与实战共用三枚禁术原画。网页取 WebP，单文件复用已注册的 Blob，不重复内嵌。
const forbiddenArt = (() => {
  const { paper, sky, violet, red, ink } = pigment;
  const { glint, ring } = contractArt;
  const signs = {};
  for (const key of ['sun', 'moon', 'star'])
    signs[key] = Object.assign(new Image(), { src: uiSource(tomeImages[key]) });

  /**
   * @param {CanvasRenderingContext2D} c 战场画布 @param {string} key 禁术编号
   * @param {number} x,y 纹章中心 @param {number} w 展开宽度
   * @returns {void} 保留原画宽高比和透明边，未解码时其余笔触照常绘制。
   */
  function sign(c, key, x, y, w) {
    const img = signs[key];
    if (!img.naturalWidth) return;
    const h = w * img.naturalHeight / img.naturalWidth;
    c.drawImage(img, x - w / 2, y - h / 2, w, h);
  }

  /**
   * @param {CanvasRenderingContext2D} c 原点为受击胸口 @param {number} t 自火雨命中起的秒数
   * @param {boolean} back 后景绘制整片天火，前景只保留撞击与飞瓣
   * @param {boolean} still 减动模式 @returns {void}
   */
  function sun(c, t, back, still) {
    const open = 1 - (1 - clamp01(t / .18)) ** 3;
    if (back) {
      // 火雨沿同一斜线穿过敌阵，落点高低交错。火莲从桥面向两侧铺开。
      for (let i = 0; i < 5; i++) {
        const p = clamp01((t - i * .022) / .27);
        const x = (i - 2) * 38 - 25, y = 33 - i % 2 * 22;
        const d = (1 - p) ** 2 * (145 + (i % 3) * 28);
        emberRain.draw(c, 'jet', x + d * .38, y - d - 40, 49, 122, .37, 1 - easePhase(p, .67, 1));
      }
      const w = 92 + 114 * open;
      lotusInk.draw(c, 'bloom', -9, 54 - w * .29, w, w * .68);
      return;
    }
    const w = 48 + 44 * open;
    sign(c, 'sun', -16, 50 - open * 7, w);
    emberRain.draw(c, 'blast', -8, 56, 78 + 71 * open, 44, -.035, .98);
    lotusEdge.draw(c, 'flash', 31, 2, 177, 79, -.35, 1 - easePhase(t, .04, .16));
    if (!still) {
      for (let i = 0; i < 10; i++) {
        const a = -2.96 + i * .286, v = 1 - Math.exp(-6 * t);
        const r = (74 + i % 3 * 32) * v;
        lotusPetal(c, i, -23 + r * Math.cos(a), 35 + r * Math.sin(a) + 153 * t * t,
          (9 + i % 4 * 3) * v, i + t * 9, a, 1 - easePhase(t, .28, .58));
      }
    }
  }

  /**
   * @param {CanvasRenderingContext2D} c 原点为施术者胸口 @param {number} t 回气后秒数
   * @param {boolean} back 水纹在脚后，月轮、花瓣与查克拉读数在身前。
   * @param {boolean} still 减动模式 @param {number} gain 本次实际提供的查克拉
   * @param {number} side 施术者靠近画面左侧时，改在右侧展开
   * @param {Function} label 战场文字画笔 @returns {void}
   */
  function moon(c, t, back, still, gain, label, side) {
    const rise = 1 - (1 - clamp01(t / .26)) ** 3;
    if (back) {
      c.translate(0, 50);
      c.scale(1, .27);
      for (let i = 0; i < 3; i++) {
        const r = 28 + 51 * rise + 14 * t - i * 13;
        ring(c, r, i + t * 6, i ? sky : ink, 11);
        ring(c, r + 3, i - t * 4, paper, 4, 2);
      }
      return;
    }
    const x = side * 63, y = 33 - 24 * rise;
    sign(c, 'moon', x, y, 40 + 35 * rise);
    if (!still) {
      for (let j = 0; j < 7; j++) {
        const a = j * 2.4 + t * 5;
        const r = 45 + rise * (17 + 3 * (j % 3));
        sakuraInk(c, 'petal', x + Math.cos(a) * r, 25 + Math.sin(a) * r * .47 - 55 * t,
          10 + j % 3 * 3, a + t * 3, .95);
      }
    }
    glint(c, x + 23, y - 18, 14, sky, .3);
    label('+' + gain, x, y + 23, 21, paper, 'Georgia, serif');
  }

  const wisp = new Path2D('M0 0C-30 -9 -8 -31 -37 -40Q-17 -40 -11 -30Q-14 -53 -51 -62C-12 -68 15 -37 6 -20Q20 -27 16 -44Q34 -19 0 0Z');
  /**
   * @param {CanvasRenderingContext2D} c 敌人胸口 @param {number} t 追击落地后的秒数
   * @param {boolean} back 后景鬼火，前景面具与分身共用一次出场。
   * @param {boolean} still 减动模式 @returns {void}
   */
  function star(c, t, back, still) {
    const rush = 1 - (1 - clamp01(t / .19)) ** 3;
    const x = -109 + 38 * rush, y = -42 - 27 * rush;
    if (!back) {
      sign(c, 'star', x, y, 56 + 31 * rush);
      for (const side of [-1, 1]) glint(c, x + side * 9, y - 3, 7, red, side * -.3);
      return;
    }
    if (still) return;
    for (let i = 0; i < 6; i++) {
      const a = i * 2.4 + t * 3;
      c.save();
      c.translate(x + Math.cos(a) * 59 * rush, y + Math.sin(a) * 36 + 46 - t * 60);
      c.rotate(a * .1 - .89);
      const s = .64 + .19 * Math.sin(i + 16 * t);
      c.scale(s, s);
      for (const tone of [ink, violet, paper]) {
        c.fillStyle = tone;
        c.fill(wisp);
        c.scale(.72, .8);
      }
      c.restore();
    }
  }

  /**
   * @param {CanvasRenderingContext2D} c 战场 @param {object} e 本次命中或回气事件
   * @param {number} age 演出秒数 @param {boolean} back 是否在人物后方
   * @param {boolean} reduced 减动模式 @param {Function} label 文字画笔
   * @returns {void} 一次群攻只展开一幅主图，逐个目标的刀痕和伤害另画。
   */
  function draw(c, e, age, back, reduced, label) {
    if (!e.crest || age < 0 || age >= .62) return;
    const { x, y, size } = e.pos;
    const scale = Math.min(1, Math.max(.82, size));
    const lo = e.crest === 'star' ? 150 : 35;
    c.save();
    c.translate(Math.max(lo, Math.min(365, x)), y - 55 * size);
    c.scale(scale, scale);
    c.globalAlpha *= 1 - easePhase(age, .31, .62);
    const t = reduced ? .17 : age;
    if (e.crest === 'sun') sun(c, t, back, reduced);
    if (e.crest === 'moon') moon(c, t, back, reduced, e.gain, label, x > 104 ? -1 : 1);
    if (e.crest === 'star') star(c, t, back, reduced);
    c.restore();
  }
  return { signs, draw };
})();
