'use strict';

// 不动阵的持续效果。以脚底为原点，右侧迎敌，双角与岩缝沿用技能图标的轮廓。
// 每块甲片的金边、暗面、亮切面分别合为一条路径，三名队员复用同一份原画。
const drawStoneArmor = (() => {
  const { ink, night, slate, wine, amber, gold, paper } = pigment;
  const foot = new Path2D(`
    M-46 -9 L-43 -4 L-44 -8 Q-38 2 -18 5 L-24 5 L-12 8 Q-49 5 -46 -9Z
    M5 9 Q39 6 45 -9 L44 -3 L49 -8 Q45 5 15 8 L21 9Z`);
  const rim = new Path2D('M-45 -4 Q-37 2 -24 5 Q-38 4 -45 -4 M18 7 Q39 2 44 -5 Q38 4 18 7');
  // 后翼以断笔收尖，头顶、躯干和双脚之间都留透景。
  const wing = new Path2D(`
    M-35 -80 Q-46 -72 -49 -57 L-46 -61 L-44 -69 L-42 -69Z
    M-49 -52 L-46 -56 L-47 -41 L-45 -39 L-46 -32 L-51 -44Z
    M-45 -26 L-43 -31 L-39 -19 L-34 -11 L-41 -18Z`);
  const bevel = new Path2D(`
    M-35 -80 Q-46 -72 -49 -57 L-45 -68Z
    M-49 -52 L-46 -56 L-49 -44 L-47 -38 L-51 -44Z M-45 -26 L-43 -28 L-40 -18Z`);
  const cap = new Path2D(`
    M27 -91 L39 -85 L46 -75 L45 -70 L37 -79 L36 -83Z
    M52 -36 L54 -30 L48 -20 L44 -19 L44 -16 L34 -8 L43 -24 L44 -29Z`);
  const bronze = new Path2D(`
    M38 -83 L46 -75 L45 -70 L42 -78Z
    M52 -36 L54 -30 L48 -20 L44 -19 L44 -16 L34 -8 L47 -24Z`);
  const edge = new Path2D(`
    M27 -91 L39 -85 L44 -77 L36 -85Z M37 -82 L43 -74 L38 -79Z
    M44 -29 L52 -36 L46 -27 L39 -16Z M48 -22 L53 -32 L53 -30Z`);
  const aura = new Path2D(`
    M-27 -89 L-45 -69 L-50 -46 L-44 -21 L-31 -9 L-36 -21 L-40 -44 L-38 -62Z
    M26 -92 L50 -73 L58 -54 L50 -27 L30 -6 L41 -33 L39 -65Z`);
  // 顺着甲片转折穿过接缝的金光。两端逐渐收细，轮廓停在肩侧。
  const flare = new Path2D(`
    M37 -85 Q53 -71 53 -55 L49 -67 L49 -64Z
    M45 -43 L53 -53 L49 -33 L43 -22 L46 -32 L40 -25Z
    M-49 -63 Q-53 -44 -43 -28 L-46 -42 L-45 -40 L-47 -53Z`);
  const spark = new Path2D(`
    M-53 -54 L-54 -46 L-55 -51Z M-40 -14 L-39 -10 L-43 -16Z
    M48 -80 L53 -72 L50 -74Z M57 -28 L52 -20 L54 -26Z
    M44 -77 L50 -69 L51 -60Z M50 -46 L48 -34 L44 -29Z`);
  // 中甲的两角向外翻起，盾芯保留一条折线金脉，命中时从同一处向外分叉。
  const plate = new Path2D(`
    M41 -62 Q34 -66 35 -76 Q38 -69 45 -68 L49 -71 L55 -67 Q61 -69 61 -76
    Q65 -67 59 -61 L61 -58 L58 -47 L55 -46 L50 -39 L40 -34
    L41 -44 L38 -49 L38 -58Z`);
  const facets = new Path2D(`
    M35 -76 Q37 -67 45 -68 L41 -62 Q34 -66 35 -76Z
    M55 -67 Q62 -66 61 -76 Q65 -67 59 -61Z
    M49 -71 L61 -58 L58 -47 L55 -46 L50 -39 L40 -34 L47 -43 L53 -50 L57 -59Z`);
  const core = new Path2D('M41 -57 L49 -66 L57 -59 L54 -50 L50 -48 L48 -43 L43 -40 L44 -46 L41 -50Z');
  const plane = new Path2D('M41 -57 L49 -66 L51 -59 L46 -54 L41 -50Z M48 -52 L54 -55 L52 -50 L47 -46Z');
  const vein = new Path2D(`
    M41 -49 L46 -56 L50 -56 L56 -60 L51 -54 L47 -54 L45 -51 L44 -45 L44 -50Z
    M46 -55 L46 -61 L48 -55Z M50 -55 L53 -51 L50 -48Z`);
  const shine = new Path2D(`
    M38 -58 L49 -71 L47 -66 L41 -60 L39 -52Z M35 -76 Q39 -69 44 -68 L41 -66Z
    M61 -76 Q62 -68 56 -65 L55 -67 Q60 -69 61 -76Z M42 -46 L43 -41 L41 -37Z
    M43 -57 L49 -65 L47 -60Z M46 -56 L53 -57 L49 -55Z`);
  const crack = new Path2D(`
    M32 -40 L45 -53 L42 -58 L50 -55 L56 -62 L55 -58 L68 -65 L57 -54
    L64 -51 L54 -52 L51 -45 L51 -53 L46 -52Z`);
  const shard = new Path2D('M0 -5 L2.5 -1 L1 2 L-2 5 L-2.5 0Z');
  const glint = new Path2D('M0 -6 L1 -1 L4 0 L1 1 L0 6 L-1 1 L-4 0 L-1 -1Z');
  const hitDuration = .32;

  /**
   * @param {CanvasRenderingContext2D} c 已对齐人物脚底的画布
   * @param {Path2D} path 甲片或碎光轮廓
   * @param {string} color 切面颜色
   * @param {number} [width] 只在外轮廓压墨，内缘靠色块区分
   * @param {string} [outline] 轮廓颜色，碎金薄边用透底的酒红
   * @returns {void}
   */
  function paint(c, path, color, width = 0, outline = ink) {
    if (width) {
      c.lineWidth = width;
      c.strokeStyle = outline;
      c.stroke(path);
    }
    c.fillStyle = color;
    c.fill(path);
  }

  /**
   * @param {CanvasRenderingContext2D} c 角色局部画布
   * @param {number} age 本人触发减伤后的演出秒数
   * @returns {void} 岩纹只在盾芯亮一次。碎片前快后慢，离开盾缘后落下、消散。
   */
  function deflect(c, age) {
    const t = clamp01(age / hitDuration);
    c.save();
    c.globalAlpha *= 1 - easePhase(t, .14, .65);
    paint(c, crack, gold);
    paint(c, vein, paper);
    c.restore();
    const travel = 1 - (1 - t) ** 3;
    for (let i = 0; i < 5; i++) {
      const angle = -1.38 + i * .63;
      const r = 11 + travel * (i % 2 ? 29 : 21);
      c.save();
      c.translate(51 + Math.cos(angle) * r, -54 + Math.sin(angle) * r + t * t * 13);
      c.rotate(angle + t * 2);
      c.globalAlpha *= 1 - easePhase(t, .4, 1);
      paint(c, i % 2 ? shard : glint, i % 2 ? gold : paper, i % 2 ? 1.6 : 0);
      c.restore();
    }
  }

  /**
   * @param {CanvasRenderingContext2D} c 尚未缩放盾芯的角色局部画布
   * @param {number} age 受击后的演出秒数
   * @returns {void} 敌人贴身时正面岩纹可能被挡住，冲击沿后翼向脚边传递。
   */
  function echo(c, age) {
    const t = clamp01(age / hitDuration);
    c.save();
    c.globalAlpha *= 1 - easePhase(t, .16, .86);
    paint(c, wing, paper, 3, gold);
    paint(c, cap, paper, 3, gold);
    paint(c, flare, gold);
    for (let i = 0; i < 3; i++) {
      const u = easePhase(t, i * .08, .85);
      c.save();
      c.translate(-48 - (i === 1 ? 19 : 10) * u, -56 + i * 13 + (i - 1) * u * 15);
      c.rotate((i - 1) * .7 + u);
      paint(c, i === 1 ? glint : shard, paper, 2, gold);
      c.restore();
    }
    c.restore();
  }

  /**
   * @param {CanvasRenderingContext2D} c 已应用镜头变换的战场画布
   * @param {object[]} actors 当帧完成姿势混合与取景的单位
   * @param {object} f 不动阵生效中的战斗，演出时间与判定时间分开采样
   * @param {boolean} reduced 减少动态时保留完整静态轮廓
   * @returns {void} 在所有人物之前绘制，近身交错时也不覆盖其他角色。
   */
  return function drawStoneArmor(c, actors, f, reduced) {
    const age = f.sceneTime - f.guardSince;
    const rise = reduced ? 1 : easePhase(age, 0, .18);
    const fade = reduced ? 1 : easePhase(f.guard - f.time, 0, .2);
    for (const { u, x, y, size, opacity } of actors) {
      if (u.enemy || !u.hp || opacity <= 0) continue;
      const phase = age * 4 + u.slot * 1.8;
      const hit = f.sceneTime - u.hurt;
      const recoil = !reduced && u.hurt >= f.guardSince && hit < hitDuration;
      c.save();
      c.translate(x, y);
      c.scale(size, size);
      c.globalAlpha *= opacity * fade;
      paint(c, foot, gold, 1.4, wine + 'ba');
      paint(c, rim, paper);
      // 起阵时下缘贴住脚底，避免低处的甲片落进转盘。
      c.scale(1, .78 + .22 * rise);
      if (!reduced) c.translate(0, 1.6 * Math.sin(phase));
      c.globalAlpha *= .35 + .65 * rise;
      paint(c, aura, gold + '42');
      paint(c, flare, gold + 'a6');
      paint(c, wing, gold, 1.5, wine + 'aa');
      paint(c, bevel, paper);
      c.translate(recoil ? -3 * (1 - easePhase(hit, 0, .15)) : 0, 0);
      paint(c, cap, gold, 1.9, wine + 'ea');
      paint(c, bronze, amber);
      paint(c, edge, paper);
      paint(c, spark, paper, 1.2, gold);
      if (recoil) echo(c, hit);
      // 每人错开一道沿甲缘掠过的短反光，受击瞬间让位给岩缝。
      const t = (phase % fullTurn) / fullTurn;
      if (!reduced && !recoil && t > 0 && t < .36) {
        c.save();
        c.translate(38 + 20 * Math.sin(t * 6.2), -84 + 138 * t);
        const light = Math.sin(t * Math.PI / .36);
        c.scale(light, light);
        paint(c, glint, paper, 2, gold);
        c.restore();
      }
      // 将盾芯缩到约 19 × 29 个战场单位，金角朝上，岩纹与受击碎屑共用局部坐标。
      c.translate(15, -16);
      c.scale(.7, .7);
      paint(c, plate, gold, 2.8);
      paint(c, facets, amber);
      paint(c, core, night, 1.5);
      paint(c, core, wine + '82');
      paint(c, plane, slate);
      paint(c, plane, amber + 'aa');
      paint(c, vein, gold);
      paint(c, shine, paper);
      if (recoil) deflect(c, hit);
      c.restore();
    }
  };
})();
