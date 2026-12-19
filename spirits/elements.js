'use strict';
// 四套演出只共享图集采样、空间基准和受击笔触。各自的范围与消散曲线在招式文件中。
const contractArt = (() => {
  const names = ['flame', 'sun', 'leaf', 'peak', 'ice', 'snow', 'wave', 'lotus', 'gust'];
  const cells = Object.fromEntries(names.map((key, i) => [key, [i % 3 * 384, Math.floor(i / 3) * 384, 384, 384]]));
  const { image, draw } = awakeningSheet('assets/contract-elements.webp', cells);
  const { paper, ink, gold } = pigment;

  /**
   * @param {CanvasRenderingContext2D} c 画布 @param {number} x,y 中心 @param {number} r 半径
   * @param {string} color 本招主色 @param {number} angle 转角 @param {number} opacity 光强
   * @returns {void} 细长的十字笔锋用在槌头、刃尖、冰珠和受击交点
   */
  function glint(c, x, y, r, color, angle = 0, opacity = 1) {
    if (r < .12 || opacity <= 0) return;
    c.save();
    c.globalAlpha *= opacity;
    c.translate(x, y);
    c.rotate(angle);
    c.scale(r, r);
    for (const [tone, s] of [[color, 1], [paper, .81]]) {
      c.save();
      c.scale(s, s);
      c.fillStyle = tone;
      c.beginPath();
      c.moveTo(-1, 0);
      c.quadraticCurveTo(-.11, -.09, 0, -.72);
      c.quadraticCurveTo(.08, -.09, 1, 0);
      c.quadraticCurveTo(.09, .08, 0, .72);
      c.quadraticCurveTo(-.08, .11, -1, 0);
      c.fill();
      c.restore();
    }
    c.restore();
  }

  /**
   * @param {CanvasRenderingContext2D} c 当前笔触空间 @param {number} radius 环半径
   * @param {number} turn 转角 @param {string} color 光带颜色 @param {number} width 最宽处
   * @param {number} n 缺口数 @returns {void} 环形的几段笔锋逐渐变细，避开等宽描边
   */
  function ring(c, radius, turn, color, width, n = 3) {
    if (width <= .04 || radius <= 0) return;
    c.save();
    c.rotate(turn);
    for (let i = 0; i < n; i++) {
      c.rotate(fullTurn / n);
      c.beginPath();
      for (let j = 0; j <= 20; j++) {
        const f = j / 20, a = f * fullTurn * .925 / n;
        const r = radius + width * (1 - f) * Math.sin(Math.PI * f);
        c.lineTo(r * Math.cos(a), r * Math.sin(a));
      }
      c.arc(0, 0, radius, fullTurn * .925 / n, 0, true);
      c.fillStyle = color;
      c.fill();
    }
    c.restore();
  }

  /**
   * @param {object} style 招式笔触 @param {CanvasRenderingContext2D} c 战场
   * @param {number} x,y 受击者胸口 @param {number} size 角色比例 @param {number} age 受击后秒数
   * @param {boolean} big,reduced 觉醒、减动标志 @returns {void} 每人一个短促的笔锋和少量元素碎片
   */
  function touch(style, c, x, y, size, age, big, reduced) {
    if (age < 0 || age >= .275) return;
    const q = age / .275;
    const s = Math.max(.72, size) * (big ? 1.15 : 1);
    const v = reduced ? .65 : .51 + .52 * easePhase(q, 0, .22);
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    c.globalAlpha *= 1 - easePhase(q, .33, 1);
    if (!reduced) {
      for (let j = 0; j < 5; j++) {
        const a = j * 2.4 - .61;
        const r = (14 + j * 4) * (1 - (1 - q) ** 3);
        const d = (j === 1 ? 16 : 10) * (1 - q * .68);
        draw(c, style.particle, r * Math.cos(a), r * Math.sin(a), d, d, a + q * 2);
      }
    }
    if (style.impact) style.impact(c, v, reduced ? .25 : q);
    else {
      glint(c, 0, 0, 32 * v, style.tint, -.57);
      glint(c, 0, 0, 14 * v, gold, .28);
    }
    c.restore();
  }

  /**
   * @param {CanvasRenderingContext2D} c 战场 @param {object} f 出招帧 @param {object} style 招式定义
   * @param {boolean} front 前沿在单位之后绘制
   * @returns {void} 单行取脚底，全场取三路中心和前后间距。同一画面与敌人个数、击退距离无关。
   */
  function field(c, f, style, front) {
    const { big, age, h, preview, rowY, reduced } = f;
    if ((!big && rowY == null) || age < (big ? -.55 : -.32) || age >= .58) return;
    const depth = big ? (preview ? 43 : h * .13) : 0;
    const height = preview ? 1 : Math.min(1, h / 475);
    c.save();
    c.translate(286, big ? preview ? 263 : h * .81 : rowY);
    if (reduced) c.globalAlpha *= easePhase(age, -.21, -.09) * (1 - easePhase(age, .08, .27));
    style.area(c, reduced ? .015 : age, depth, height, front, reduced);
    c.restore();
  }

  /**
   * @param {CanvasRenderingContext2D} c 落脚点局部画布 @param {object} f 时间与减动设置
   * @param {object} style 招式配色与纹样 @returns {void} 揭晓时印记先展开，承重后平稳转动
   */
  function seal(c, { t, reduced, age }, style) {
    const open = easePhase(t, -.42, -.105);
    const pulse = easePhase(age, -.11, .02) - easePhase(age, .02, .24);
    const r = reduced ? 57 : 39 + open * 18 + 6 * pulse;
    const turn = reduced ? 0 : t * .91 + pulse * .4;
    c.save();
    c.globalAlpha *= open;
    c.scale(1, .19);
    c.beginPath();
    c.arc(0, 0, r + 2, 0, fullTurn);
    c.fillStyle = ink + 'b2';
    c.fill();
    const marks = style.marks ?? 3;
    ring(c, r, turn, style.tint, 7, marks);
    ring(c, r - 5, -turn, paper, 2.6, 2);
    for (let i = 0; i < marks; i++) {
      c.rotate(fullTurn / marks);
      draw(c, style.particle, 0, r, 16, 32, 0, .9);
    }
    c.restore();
  }
  return { image, draw, ring, glint, touch, field, seal };
})();
