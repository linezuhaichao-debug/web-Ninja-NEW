'use strict';
// 角色本体、狐灵和第一簇铃火均在 Spine 中。战场叠加召唤印、单行火浪、觉醒分流和受击。
const inariShow = (() => {
  const gate = Object.assign(new Image(), { src: 'assets/inari-gate.webp' });
  const { wisp, glint, seal, stream } = foxFire;
  const { ink, gold, paper, wine, red } = pigment;

  /** @param {object} f 本帧时钟、战场高度与缩放 @returns {object} 召唤点、脚底和等比缩放 */
  function place({ h, big, unit, preview, bones, t, reduced }) {
    const size = preview ? (big ? .94 : 1.22) : (big ? .96 : 1.06) * unit;
    const lunge = !big || reduced ? 0 : easePhase(t, 1.16, 1.42) - easePhase(t, 1.59, 1.92);
    const floor = preview ? (big ? 206 : 216) : Math.max(h * (big ? .61 : .548), 120 + size * (big ? 177 : 110));
    // 拆解时隐藏敌阵，将三尾的身形摆到画面中央，缩放和采样时刻保持不变。
    // 低伏站姿的四足跨度更大，向左让出伸爪和第一名敌人之间的轮廓。
    const x = big ? 124 : preview && bones ? 202 : 128;
    return { x, y: floor + lunge * (preview ? 8 : h * .076), size };
  }

  /**
   * @param {CanvasRenderingContext2D} c 画布
   * @param {object} f 本帧的召唤位置和时钟
   * @returns {void} 仅压暗场景，战斗角色、预警和跳字在其上方
   */
  function back(c, { h, big, t, age, reduced, preview, x, y, size, inspect }) {
    const q = easePhase(t, 0, big ? .42 : .15) * (1 - easePhase(age, .08, big ? .51 : .29));
    c.save();
    // 以桥面为锚点，上路脚底在 70% 高处。独立审片时保留整段夜景，检查拆件时露出可切换的底色。
    if (big && !inspect && gate.naturalWidth) {
      c.save();
      c.globalAlpha *= preview ? 1 : q;
      c.drawImage(gate, -12, -h * .22, 424, h * 1.24);
      c.fillStyle = ink + '70';
      c.fillRect(-12, -12, 424, h + 24);
      c.restore();
    }
    c.globalAlpha *= q;
    if (!big && !preview && !reduced) {
      c.fillStyle = ink + '54';
      c.fillRect(-12, -12, 424, h + 24);
    }
    if (big) {
      c.translate(x - 7, y - size * 84);
      seal(c, size * (reduced ? 87 : 56 + 44 * easePhase(t, .14, .85)), reduced ? 0 : t * 1.53, 9);
    }
    c.restore();
  }

  /**
   * @param {CanvasRenderingContext2D} c 以召唤点为原点的局部画布
   * @param {object} f 当前动作与时钟
   * @returns {void} 角色下方的墨影和脚下随落地回弹的契印
   */
  function under(c, { t, big, reduced, age }) {
    c.save();
    const lift = big && !reduced ? easePhase(t, .38, .85) - easePhase(t, 1.36, 1.6) : 0;
    c.scale(1, .19);
    c.beginPath();
    c.arc(0, 0, 62 - lift * 33, 0, fullTurn);
    c.fillStyle = ink + '8a';
    c.fill();
    c.globalAlpha *= .87 * (1 - easePhase(age, .1, .44));
    seal(c, big ? 68 : 65, reduced ? 0 : -t * 2.2, big ? 9 : 3, false);
    c.restore();
  }

  /**
   * @param {CanvasRenderingContext2D} c 战场画布
   * @param {object} f 时钟、落点与战斗层提供的目标
   * @param {Function} pin 骨骼挂点名到战场坐标的映射
   * @returns {void} 扇尾依次点亮，普通技在掌尖闪光，只有觉醒会从狐灵口中分岔
   */
  function over(c, f, pin) {
    const { t, big, hit, age, size, rowY, foes, reduced, hidden } = f;
    const bell = pin('chime');
    const flick = big ? .49 : .18;
    if (!hidden?.has(big ? 'pose_bell' : 'bell')) {
      glint(c, bell.x, bell.y, size * (1 - Math.abs(t - flick) / .12), reduced ? 0 : t * 3);
    }
    if (reduced) return;
    const count = big ? 9 : 3;
    for (let i = 0; i < count; i++) {
      if (hidden?.has((big ? 'pose_' : '') + 'tail' + (i || ''))) continue;
      const u = big ? t - .45 - i * .056 : t - .05 - i * .04;
      if (u <= 0 || age > .15) continue;
      const tip = pin('tip' + i);
      const a = easePhase(u, 0, .1) * (1 - easePhase(age, -.1, .15));
      const angle = big ? -.28 - i * .31 : -.48 - i * .51;
      wisp(c, tip.x, tip.y, a * size * (.38 + .1 * Math.sin(t * 23 + i)), angle);
      glint(c, tip.x, tip.y, .52 * a, angle);
    }
    if (!big) {
      // 普通技能只在抬爪时点火。整行的火浪在 row 层独立绘制，不从爪尖连线到目标。
      if (rowY == null || hidden?.has('hand') || t <= .195 || age >= 0) return;
      const palm = pin('palm');
      const light = easePhase(t, .195, .24) * (1 - easePhase(t, .255, hit));
      glint(c, palm.x, palm.y, size * light, -.41);
      return;
    }
    if (hidden?.has('pose_guardian')) return;
    const eye = pin('eye');
    glint(c, eye.x, eye.y, 1.36 * (1 - Math.abs(t - 1.121) / .091), 1.48);
    if (t < 1.16 || age >= .23) return;
    const from = pin('fang');
    const fade = easePhase(age, 0, .23);
    c.globalAlpha *= 1 - fade;
    for (const p of foes) {
      const dest = { x: p.x, y: p.y - 55 * p.size };
      stream(c, from, dest, -26 + 9 * p.u.lane, 9 * size, fade, easePhase(t, 1.16, hit));
    }
  }

  /**
   * @param {CanvasRenderingContext2D} c 战场画布
   * @param {number} x 目标横坐标 @param {number} y 胸口纵坐标 @param {number} size 体型
   * @param {number} age 实际受击后秒数 @param {boolean} big 是否觉醒 @param {boolean} reduced 减少动态
   * @returns {void} 普通技只闪一次受击星。觉醒保留三瓣卷焰和余烬。
   */
  function contact(c, x, y, size, age, big, reduced) {
    if (!big) return inariSweep.contact(c, x, y, size, age, reduced);
    const q = clamp01(age / .48);
    if (q >= 1) return;
    c.save();
    c.translate(x, y);
    const s = Math.max(.78, size) * 1.17;
    c.scale(s, s);
    c.globalAlpha *= 1 - easePhase(q, .34, 1);
    const rise = reduced ? 0 : q * 21;
    const bloom = reduced ? 1 : .66 + .55 * easePhase(q, 0, .23);
    for (const side of [-1, 1]) {
      wisp(c, 5 * side, 18 - rise, bloom, side * .72);
    }
    wisp(c, -1, 22 - rise, 1.45 * bloom, -.14);
    if (!reduced) {
      for (let i = 0; i < 12; i++) {
        const d = (24 + i % 3 * 12) * (1 - (1 - q) ** 3);
        c.save();
        c.rotate(i * 2.4);
        c.fillStyle = [wine, red, gold, paper][i % 4];
        c.beginPath();
        c.moveTo(d, -2);
        c.lineTo(d + 15 * (1 - q), 0);
        c.lineTo(d - 6, 2);
        c.fill();
        c.restore();
      }
      glint(c, 0, 0, Math.max(0, 2.8 * (1 - age / .1)), .81);
    }
    c.restore();
  }
  return { gate, place, back, row: inariSweep.row, under, over, contact };
})();
