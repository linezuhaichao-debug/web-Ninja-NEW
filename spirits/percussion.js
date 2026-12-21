'use strict';
// 太鼓狸的焰浪从鼓心向两侧推开。觉醒时大鼓背后接续同心的两重火轮。
const percussion = (() => {
  const { draw, ring, glint } = contractArt;
  const { amber, gold, red, paper } = pigment;
  /**
   * @param {CanvasRenderingContext2D} c 战场 @param {object} f 觉醒蓄势帧
   * @returns {void} 绕五面祭鼓转动的日轮。留空的中心让位给神态与鼓槌
   */
  function charge(c, { x, y, t, age, size, big, reduced }) {
    if (!big || t < .24 || age >= .4) return;
    const q = easePhase(t, .24, .98);
    const v = 1 - easePhase(age, .08, .4);
    const d = size * (reduced ? 168 : 104 + q * 66 + 34 * (1 - v));
    draw(c, 'sun', x, y - 84 * size, d, d, reduced ? 0 : t * 1.9, q * v * .47);
  }

  /**
   * @param {CanvasRenderingContext2D} c 敌阵中心 @param {number} a 命中时差 @param {number} z 前后行距
   * @param {number} k 屏高系数 @param {boolean} front,reduced 前缘、减动
   * @returns {void} 鼓膜震波推出半环。火根沿冲击方向断开，余烬上升，弧光最后收尖
   */
  function area(c, a, z, k, front, reduced) {
    const open = easePhase(a, z ? -.39 : -.25, -.015);
    if (!open) return;
    const decay = easePhase(a, .07, .345);
    const radius = 52 + 54 * open + decay * 13;
    const y = (front ? 1 : -1) * z;
    if (!front) {
      c.save();
      c.scale(1, (z + 17) / 103);
      c.globalAlpha *= open * (1 - decay);
      draw(c, 'sun', 0, 0, radius * 2.2, radius * 2.2, a * 3);
      ring(c, radius, -.6 + a * 3, gold, 7);
      ring(c, radius * .76, -a * 3, red, 10);
      c.restore();
      if (z) {
        const d = 100 * k + 2 * z;
        draw(c, 'sun', 3, -d * .33, d, d, -a * 3, .89 * open * (1 - decay));
      }
    }
    const count = front ? 3 : z ? 5 : 3;
    for (let i = 0; i < count; i++) {
      const p = i / (count - 1) * 2 - 1;
      const offset = Math.abs(p) * .048 + (front ? .011 : 0);
      const rise = easePhase(a - offset, -.185, -.014);
      const out = easePhase(a - offset, front ? .023 : .065, front ? .215 : .32);
      if (rise === 0 || out === 1) continue;
      const h = (front ? 28 + 13 * Math.abs(p) : z ? 118 - i % 2 * 30 : 68 + (1 - Math.abs(p)) * 28) * k;
      const w = (count === 3 ? 96 : 78) * (1 - out * .34);
      // 收尾从下沿向焰尖裁退，保留上端的卷纹，让焰芯断开后仍有一点上冲。
      c.save();
      c.translate(p * (65 + 13 * out), y + (front ? 6 : 2) - Math.abs(p) * z * .14);
      c.beginPath();
      c.rect(-80, -185, 160, 190 - out * h * .74);
      c.clip();
      draw(c, 'flame', (p || .7) * out * 16, -h * (.31 * rise + out * .18),
        i % 2 ? -w : w, h * (.44 + .56 * rise), p * .12 + out * .26, rise * (1 - out ** 2));
      c.restore();
    }
    if (front) {
      const end = easePhase(a, -.19, -.015), start = easePhase(a, .03, .235);
      clanStroke(c, [[-116, y - 17], [4, y + 28], [112, y - 26]], start, end, 12, red, 1 - start);
      clanStroke(c, [[-101, y - 9], [21, y + 24], [116, y - 37]], start, end, 5, gold, 1 - start);
    } else if (!reduced) {
      for (let i = 0; i < (z ? 26 : 15); i++) {
        const u = (a + .063 - i % 6 * .028) / .46;
        inariFire.spark(c, u, i, (i * 47 % 187) - 92, y - 6, (i % 7 - 3) * 8, (44 + i % 5 * 18) * k);
      }
    }
  }

  /**
   * @param {CanvasRenderingContext2D} c 画布 @param {object} f 落槌时刻 @param {Function} pin 槌头、鼓心挂点
   * @returns {void} 槌头先亮，落鼓后在鼓皮高度推出两圈短促回声
   */
  function cast(c, { age, big, size, reduced, hidden, trails }, pin) {
    if (age < -.41 || age > .32) return;
    const glow = easePhase(age, -.4, -.08) * (1 - easePhase(age, 0, .10));
    for (const key of big ? ['mallet', 'other'] : ['mallet']) {
      if (hidden?.has((big ? 'pose_' : '') + (key === 'mallet' ? 'stick' : 'stickFar'))) continue;
      const tip = pin(key);
      // 只有外侧槌走过脸外的弧线。内槌贴近口鼻，保留槌头高光，避免长拖影扫过表情。
      if (key === 'other' && trails && age < .046) {
        const [tail, mid] = trails.map(frame => frame[key]);
        const control = [mid[0]*2 - (tail[0]+tip.x)*.5, mid[1]*2 - (tail[1]+tip.y)*.5];
        const span = Math.min(6 * size, Math.hypot(tip.x - tail[0], tip.y - tail[1]) * .23);
        clanStroke(c, [tail, control, [tip.x,tip.y]], 0, 1, span, amber, .74 * glow);
      }
      glint(c, tip.x, tip.y, (6 + 3 * glow) * size, gold, -.36, glow);
    }
    // 五面背鼓从中间向两侧错拍回应，震纹从各自的鼓心发出。
    if (big && !reduced) {
      for (const [i,key] of ['echoL','echoLeft','echo','echoRight','echoR'].entries()) {
        const u = (age + .015 - Math.abs(i - 2) * .032) / .224;
        if (u <= 0 || u >= 1 || hidden?.has('pose_' + key)) continue;
        const beat = pin(key + 'Center');
        c.save();
        c.translate(beat.x, beat.y);
        c.scale(size, size);
        c.globalAlpha *= (1 - u) * .88;
        ring(c, 13 + 23 * u, u + i, gold, 7 * (1 - u), 3);
        glint(c, 0, 0, 11 * (1 - u), paper, -.42);
        c.restore();
      }
    }
    if (age < -.02 || hidden?.has(big ? 'pose_drum' : 'drum')) return;
    const p = pin('skin');
    c.save();
    c.translate(p.x, p.y);
    c.scale(size, size * .42);
    for (let i = 0; i < 2; i++) {
      const t = (age + .02 - i * .052) / .26;
      if (t < 0 || t > 1) continue;
      c.globalAlpha *= 1 - t;
      ring(c, reduced ? 23 : 11 + 47 * Math.sqrt(t), i * 2 + t, i ? gold : paper, 7 * (1 - t));
    }
    c.restore();
  }
  /** @param {CanvasRenderingContext2D} c 受击中心 @param {number} v,q 强度与进度 @returns {void} 小鼓震圈与冲击点 */
  function impact(c, v, q) {
    ring(c, 7 + 18 * q, q * 2, amber, 7 * (1 - q), 4);
    glint(c, 0, 0, 20 * v, gold, -.4);
  }
  return { tint: amber, marks: 5, impact, trails: ['other'], particle: 'flame', size: 1.08, floor: 205, clear: 187, low: 132, spirit: .865, line: .56, origin: 105,
    props: ['halo','echoL','echoLeft','echo','echoRight','echoR'], entry: [[.755, .952],[1.399, 1.548]], arc: 28, ease: 1.54, area, cast, charge };
})();
