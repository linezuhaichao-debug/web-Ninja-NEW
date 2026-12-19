'use strict';
// 角色本体、狐灵和第一簇铃火均在 Spine 中。战场叠加召唤印、单行火浪、全场焰阵和受击。
const inariShow = (() => {
  const gate = Object.assign(new Image(), { src: 'assets/inari-gate.webp' });
  const { wisp, glint, seal } = foxFire;
  const { ink, paper } = pigment;
  const lead = .42;

  /**
   * @param {object} f 负秒数表示揭晓后的入场段，x 是落点，size 是战场缩放
   * @returns {object} 相对落点的局部位移、关节采样秒数和本帧隐藏的附件
   * 前爪先探、收腕落地、再用后腿卸力。只采样关节，不触发动画中的命中和特效。
   */
  function arrive({ t, x, size, big, reduced, hidden }) {
    const p = clamp01((t + lead) / lead);
    const jump = Math.min(1, p / .72);
    const land = easePhase(p, .72, 1);
    const dx = -(x / size + 115) * (1 - jump) ** 1.44;
    const dy = reduced ? 0 : -31 * Math.sin(jump * Math.PI);
    // 减动时直接从伸腕着地段起步，去掉高抛，仍保留画外到落点的方向。
    const flight = reduced ? .8 + .2 * jump : jump;
    // 入场仍占 0.42 秒。分别取伸爪、落地和站稳三段姿势，不把出招时长加到入场上。
    const sample = big ? 1.305 + .305 * flight + .39 * land : .48 + .49 * flight + .31 * land;
    const mask = new Set(hidden);
    if (big) {
      // 额外六尾和狐灵要等到真正的觉醒蓄势时才展开。
      for (const key of ['guardian', 'tail', 'tail2', 'tail3', 'tail5', 'tail6', 'tail8'])
        mask.add('pose_' + key);
    }
    return { dx, dy, sample, hidden: mask };
  }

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
   * @returns {void} 绘制夜景、月轮与敌方焰阵后沿，保留角色及预警层
   */
  function back(c, frame) {
    const { h, big, t, age, reduced, preview, x, y, size, inspect } = frame;
    const q = easePhase(t, 0, big ? .42 : .24) * (1 - easePhase(age, .08, big ? .51 : .46));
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
    if (big) inariBlaze(c, frame, false);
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
    if (!big) inariSweep.behind(c, frame);
  }

  /**
   * @param {CanvasRenderingContext2D} c 以召唤点为原点的局部画布
   * @param {object} f 当前动作与时钟
   * @returns {void} 角色下方的墨影和脚下随落地回弹的契印
   */
  function under(c, { t, big, reduced, age }) {
    c.save();
    if (t < 0) {
      const open = easePhase(t, -lead, -.12);
      c.globalAlpha *= open;
      if (!reduced) c.scale(.54 + .46 * open, .54 + .46 * open);
    }
    const lift = big && !reduced ? easePhase(t, .38, .85) - easePhase(t, 1.36, 1.6) : 0;
    c.scale(1, .19);
    c.beginPath();
    c.arc(0, 0, 62 - lift * 33, 0, fullTurn);
    c.fillStyle = ink + '8a';
    c.fill();
    c.globalAlpha *= .87 * (1 - easePhase(age, big ? .1 : .22, big ? .44 : .68));
    if (big) seal(c, 68, reduced ? 0 : -t * 2.2, 9, false);
    else inariSweep.seal(c, t, reduced);
    if (!reduced && t > -.13 && t < 0) {
      // 落爪时一道亮缘从印内向外散开，到蓄力首帧前退净。
      const q = (t + .13) / .13;
      c.globalAlpha *= Math.sin(q * Math.PI);
      c.beginPath();
      c.arc(0, 0, 48 + 36 * q, 0, fullTurn);
      c.lineWidth = 3 * (1 - q) + .8;
      c.strokeStyle = paper;
      c.stroke();
    }
    c.restore();
  }

  /**
   * @param {CanvasRenderingContext2D} c 战场画布
   * @param {object} f 时钟、落点与战斗层提供的目标
   * @param {Function} pin 骨骼挂点名到战场坐标的映射
   * @returns {void} 扇尾依次点亮，普通技在掌尖闪光，觉醒在敌阵前缘卷起火环
   */
  function over(c, f, pin) {
    const { t, big, hit, age, size, rowY, reduced, hidden } = f;
    const bell = pin('chime');
    const flick = big ? .49 : .31;
    if (!hidden?.has(big ? 'pose_bell' : 'bell')) {
      glint(c, bell.x, bell.y, size * (1 - Math.abs(t - flick) / .12), reduced ? 0 : t * 3);
    }
    if (big) inariBlaze(c, f, true);
    if (reduced) return;
    const count = big ? 9 : 3;
    for (let i = 0; i < count; i++) {
      if (hidden?.has((big ? 'pose_' : '') + 'tail' + (i || ''))) continue;
      const u = big ? t - .45 - i * .056 : t - .09 - i * .065;
      if (u <= 0 || age > .15) continue;
      const tip = pin('tip' + i);
      const a = easePhase(u, 0, .1) * (1 - easePhase(age, -.1, .15));
      const angle = big ? -.28 - i * .31 : -.48 - i * .51;
      wisp(c, tip.x, tip.y, a * size * (.38 + .1 * Math.sin(t * 23 + i)), angle);
      glint(c, tip.x, tip.y, .52 * a, angle);
    }
    if (!big) {
      // 普通技抬爪时只点亮掌尖，整行狐火分前后景绘制。
      if (rowY == null || hidden?.has('hand') || t <= .34 || age >= 0) return;
      const palm = pin('palm');
      const light = easePhase(t, .34, .405) * (1 - easePhase(t, .43, hit));
      glint(c, palm.x, palm.y, size * light, -.41);
      return;
    }
    if (hidden?.has('pose_guardian')) return;
    const eye = pin('eye');
    glint(c, eye.x, eye.y, 1.36 * (1 - Math.abs(t - 1.121) / .091), 1.48);
    const fang = pin('fang');
    const light = easePhase(age, -.15, -.025) * (1 - easePhase(age, 0, .105));
    glint(c, fang.x, fang.y, light * size * 1.35, .22);
  }

  /**
   * @param {CanvasRenderingContext2D} c 战场画布
   * @param {number} x 胸口横坐标 @param {number} y 胸口纵坐标 @param {number} size 受击者比例
   * @param {number} age 受击后秒数 @param {boolean} big 觉醒标记 @param {boolean} reduced 减动模式
   * @returns {void} 两招共用斜向火花，觉醒加长亮芯。只在图集未就绪时使用星芒。
   */
  function contact(c, x, y, size, age, big, reduced) {
    if (!inariFire.image.naturalWidth) foxFire.contact(c, x, y, size, age, big, reduced);
    else inariFire.hit(c, x, y, size, age, reduced, big);
  }
  return { gate, lead, arrive, place, back, row: inariSweep.row, under, over, contact };
})();
