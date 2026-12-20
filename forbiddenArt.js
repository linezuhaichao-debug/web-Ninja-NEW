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
   * @param {CanvasRenderingContext2D} c 战场 @param {object} frame 本帧的禁术落点、开度与时钟
   * @returns {void} 火轮倒卷托起红莲，数束天火依次贯穿敌排，落地后喷出第二层花瓣。
   */
  function sun(c, { h, t, back, still, open, x, y }) {
    const cx = 187, cy = h * .46 - 16 * open;
    if (back) {
      const d = 154 + 113 * open;
      contractArt.draw(c, 'sun', cx, cy, d, d, .62 - t * 4);
      const bloom = 180 + 140 * open;
      lotusInk.draw(c, 'bloom', x - 18, y - bloom * .26, bloom, bloom * .71);
      for (let j = 0; j < 7; j++) {
        const p = clamp01((t - j * .037) / .25);
        const dx = (j - 3) * 47, end = y - j % 3 * 20;
        const drop = (1 - p) ** 2 * (end - 65);
        const bx = 264 + dx + drop * .32, by = end - drop;
        const a = 1 - easePhase(p, .68, 1);
        emberRain.draw(c, 'jet', bx + 32, by - 98, 70, 230, .32, a);
        if (p > .65) emberRain.draw(c, 'blast', bx, end - 10, 140, 80, 0, 1 - easePhase(p, .74, 1));
      }
      sign(c, 'sun', cx, cy, 105 + 46 * open);
      return;
    }
    const burst = 1 - (1 - clamp01(t / .3)) ** 3;
    emberRain.draw(c, 'blast', x + 3, y - 8, 120 + 99 * burst, 67, -.035, 1 - easePhase(t, .27, .49));
    lotusEdge.draw(c, 'flash', x + 20, y - 28, 311, 119, -.28, 1 - easePhase(t, .05, .25));
    if (still) return;
    for (let i = 0; i < 17; i++) {
      const a = -3.18 + i * .184, v = 1 - Math.exp(-5 * t);
      const r = (109 + i % 4 * 42) * v;
      lotusPetal(c, i, x - 36 + r * Math.cos(a), y - 29 + r * Math.sin(a) + 189 * t * t,
        (12 + i % 4 * 4) * v, i + t * 9, a, 1 - easePhase(t, .3, .68));
    }
  }

  /**
   * @param {CanvasRenderingContext2D} c 战场 @param {object} frame 施术者落点、战场高度与时钟
   * @param {number} gain 本次回复的查克拉 @param {Function} label 描边文字画笔
   * @returns {void} 双浪向内合拢，满月从涟漪中升起。沿花瓣弧线把月光引到施术者身边。
   */
  function moon(c, { h, t, back, still, open, x, y }, gain, label) {
    const cx = 184, cy = h * .49 - open * 23;
    const dest = Math.max(51, Math.min(336, x + (x > 110 ? -64 : 62)));
    if (back) {
      for (const side of [-1, 1]) {
        const size = 178 + open * 119;
        contractArt.draw(c, 'wave', cx + side * (152 - 52 * open), cy + 90, -side * size, size, side * .22);
        contractArt.draw(c, 'snow', cx, cy + 10, side * size, size, side * (t * 3 - .7));
      }
      sign(c, 'moon', cx, cy, 124 + 54 * open);
      c.save();
      c.translate(x, y - 4);
      c.scale(1, .25);
      for (let i = 0; i < 4; i++) {
        const r = 75 + 95 * open + 33 * t - i * 22;
        ring(c, r, i + t * 4, i % 2 ? sky : ink, 16);
        ring(c, r + 3, i - t * 3, paper, 5, 2);
      }
      c.restore();
      return;
    }
    const arc = [[cx, cy + 5], [dest - 73, cy - 56], [dest, y - 48]];
    const head = easePhase(t, 0, .24), tail = easePhase(t, .21, .58);
    clanStroke(c, arc, tail, head, 13, sky);
    if (!still) {
      for (let i = 0; i < 16; i++) {
        const a = i * 2.4 + t * 3.8, r = 47 + open * (78 + 19 * (i % 5));
        sakuraInk(c, i % 5 ? 'petal' : 'flower', cx + Math.cos(a) * r,
          cy + 82 + Math.sin(a) * r * .59 - 85 * t, 13 + i % 4 * 5, a + t * 4, .96);
      }
    }
    const lift = y - 32 - 32 * easePhase(t, .14, .68);
    lotusInk.draw(c, 'brush', dest + 5, lift + 1, 94, 37, -.09);
    sakuraInk(c, 'flower', dest - 27, lift, 34, t * 3, 1);
    glint(c, dest - 29, lift - 8, 16, sky, .3);
    label('+' + gain, dest + 10, lift, 28, paper, 'Georgia, serif');
  }

  const wisp = new Path2D('M0 0C-30 -9 -8 -31 -37 -40Q-17 -40 -11 -30Q-14 -53 -51 -62C-12 -68 15 -37 6 -20Q20 -27 16 -44Q34 -19 0 0Z');
  const imp = new Path2D('M-13 -10Q-21 -19 -17 -27L-8 -17Q1 -21 8 -17L17 -27Q21 -18 13 -10Q23 0 10 8L5 15L1 11L-5 17L-9 9Q-21 3 -13 -10Z');
  const eyes = new Path2D('M-12 -5Q-8 -5 -2 0Q-11 4 -12 -5M12 -5Q8 -5 2 0Q11 4 12 -5');
  /**
   * @param {CanvasRenderingContext2D} c 战场 @param {object} frame 追击目标、战场高度与时钟
   * @returns {void} 群鬼从两侧扑向敌人，在鬼面睁眼后交错斩过，脚下预警保持可见。
   */
  function star(c, { h, t, back, still, open, x, y }) {
    const cx = 191, cy = h * .46 - 12 * open;
    if (back) {
      for (let i = 0; i < 8; i++) {
        const side = i % 2 ? 1 : -1;
        const p = still ? 0 : easePhase(t, .06 + i * .019, .48 + i * .02);
        const sx = cx + side * (106 + i * 37 % 74), sy = cy - 33 + (i * 47 % 139);
        const bx = sx + (x - sx) * p, by = sy + (y - 55 - sy) * p - 51 * Math.sin(Math.PI * p);
        const s = (.66 + .14 * (i % 4)) * (1 - p * p) * (.65 + .35 * open);
        if (s < .05) continue;
        c.save();
        c.translate(bx, by);
        c.scale(-side * s, s);
        c.save();
        c.rotate(-.58 + .38 * Math.sin(i + 12 * t));
        for (const tone of [ink, violet, paper]) {
          c.fillStyle = tone;
          c.fill(wisp);
          c.scale(.8, .9);
        }
        c.restore();
        c.rotate(.14 * Math.sin(i + 11 * t));
        c.strokeStyle = violet;
        c.lineWidth = 3;
        c.stroke(imp);
        c.fillStyle = ink;
        c.fill(imp);
        c.fillStyle = paper;
        c.fill(eyes);
        c.restore();
      }
      const size = 112 + 52 * open;
      sign(c, 'star', cx, cy, size);
      for (const side of [-1, 1]) {
        const ex = cx + side * size * .103;
        glint(c, ex, cy - 5, 7 + 8 * (1 - easePhase(t, .12, .31)), red, side * -.3);
        clanStroke(c, [[ex, cy - 5], [ex + side * 54, cy - 9], [ex + side * 139, cy - 48]],
          0, open, 5, red, 1 - easePhase(t, .2, .41));
      }
      return;
    }
    for (const d of [-1, 1]) {
      const p = still ? .5 : clamp01((t - (d === 1 ? .12 : 0)) / .3);
      const path = [[x - 202, y - 77 + d * 78], [x - 27, y - 74 + d * 23], [x + 133, y - 70 - d * 155]];
      const head = easePhase(p, 0, .43), tail = easePhase(p, .31, 1);
      clanStroke(c, path, tail, head, still ? 11 : 17, ink);
      clanStroke(c, path, tail, head, still ? 7 : 12, violet);
    }
  }

  /**
   * @param {CanvasRenderingContext2D} c 战场 @param {object} e 命中或回气事件
   * @param {number} age 演出秒数 @param {boolean} back 是否在人物后方
   * @param {boolean} reduced 减动模式 @param {Function} label 文字画笔 @param {object} f 本场战斗
   * @returns {void} 一次群攻只展开一次天幕，命中跳字继续由各自目标绘制。
   */
  function draw(c, e, age, back, reduced, label, f) {
    const { x, y } = e.pos, key = e.crest;
    const h = 400 * c.canvas.height / c.canvas.width;
    const t = reduced ? .21 : age;
    const open = 1 - (1 - clamp01(t / .21)) ** 3;
    const frame = { h, t, back, still: reduced, open, x, y };
    c.save();
    c.globalAlpha *= 1 - easePhase(age, .46, forbiddenStage.duration);
    if (back) {
      c.save();
      c.globalAlpha *= (reduced ? .5 : .52 + .44 * easePhase(t, 0, .06)) * (1 - easePhase(age, .33, .72));
      forbiddenStage.skyfall(c, key, h, t, reduced);
      c.restore();
    }
    if (key === 'sun') sun(c, frame);
    if (key === 'moon') moon(c, frame, e.gain, label);
    if (key === 'star') star(c, frame);
    if (!back && !f.banner) {
      const danger = f.enemies.some(u => u.hp && u.boss && u.action?.all && f.time < u.action.hit);
      forbiddenStage.title(c, key, h, t, reduced, danger);
    }
    c.restore();
  }
  return { signs, draw };
})();
