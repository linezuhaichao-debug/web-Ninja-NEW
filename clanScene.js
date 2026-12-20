'use strict';
// 一张横排的五幅竖画。左右各留两像素内缩，防止插值时露出相邻场景。
const clanRealms = Object.assign(new Image(), { src: 'assets/clan-realms.webp' });
/**
 * @param {CanvasRenderingContext2D} c 宽度为 400 的战场 @param {number} id 忍者编号
 * @param {number} t 觉醒时间 @param {number} h 取景高度 @param {boolean} reduced 减少移动
 * @returns {void} 从樱潭、群山、藤月、雷云、云阙中取景，保留顶部和底部的操作区域。
 */
function clanLandscape(c, id, t, h, reduced) {
  c.fillStyle = pigment.night;
  c.fillRect(0, 0, 400, h);
  if (!clanRealms.naturalWidth) return;
  const w = clanRealms.width / 5;
  // 拉远时保留发光主体，横向动作册和高屏均按等比覆盖取景。
  const panel = w - 4,
    tall = clanRealms.height - 4;
  const travel = reduced ? 0 : easePhase(t, 0.09, [0, 1.28, 0.82, 0.61, 0.8, 0.86][id]);
  const close = reduced ? 0 : 1 - easePhase(t, 0.03, 0.28);
  const scale = Math.max(400 / panel, h / tall) * (1.015 + 0.105 * close + 0.024 * travel);
  const span = h / scale,
    across = 400 / scale;
  const y = [0, 0.49, 0.61, 0.48, 0.54, 0.49][id] + [0, 0.098, -0.21, 0.109, -0.11, 0.11][id] * travel;
  c.drawImage(
    clanRealms,
    (id - 1) * w + 2 + (panel - across) * (0.48 + 0.15 * travel),
    2 + (tall - span) * y,
    across,
    span,
    0,
    0,
    400,
    h,
  );
}

/**
 * @param {number} time 实秒 @param {number[][]} keys 按时间排列的 [实秒,骨架秒]。
 * @returns {number} 各镜头独立的关节采样时刻。允许停留和折返，拖动进度时不累计误差。
 */
function poseClock(time, keys) {
  for (let i = 1; i < keys.length; i++) {
    const [end, to] = keys[i],
      [begin, from] = keys[i - 1];
    if (time <= end) return from + (to - from) * clamp01((time - begin) / (end - begin));
  }
  return keys.at(-1)[1];
}
/**
 * @param {CanvasRenderingContext2D} c 画布 @param {number[][]} points 三点二次曲线
 * @param {number} a,b 起止进度 @param {number} width 最宽笔锋 @param {string} color 主色
 * @param {number} opacity 不透明度 @returns {void} 依运动路径写出两端收尖、内沿有纸白切面的实色笔画。
 */
function clanStroke(c, points, a, b, width, color, opacity = 1) {
  a = clamp01(a);
  b = clamp01(b);
  if (b <= a || opacity <= 0) return;
  const [[x, y], [u, v], [ex, ey]] = points;
  c.save();
  c.globalAlpha *= clamp01(opacity);
  for (const [size, tint, offset] of [
    [1, color, 0],
    [0.29, pigment.paper, -0.12],
  ]) {
    c.beginPath();
    for (const side of [-1, 1])
      for (let i = 0; i <= 22; i++) {
        const q = side < 0 ? i / 22 : 1 - i / 22,
          t = a + (b - a) * q,
          inv = 1 - t;
        const dx = (u - x) * inv + (ex - u) * t,
          dy = (v - y) * inv + (ey - v) * t;
        const k =
          (width * (offset + side * 0.5 * size) * Math.sin(Math.PI * q)) / Math.max(1, Math.hypot(dx, dy));
        c.lineTo(
          inv * inv * x + 2 * t * inv * u + t * t * ex - k * dy,
          inv * inv * y + 2 * t * inv * v + t * t * ey + k * dx,
        );
      }
    c.closePath();
    c.fillStyle = tint;
    c.fill();
  }
  c.restore();
}
/**
 * @param {CanvasRenderingContext2D} c 画布 @param {HTMLImageElement} atlas 共用原件
 * @param {Function} player 人形播放器 @param {number} id 施法者 @param {number} elapsed 实秒
 * @param {number} width,height 取景尺寸 @param {boolean} quiet 减少动态
 * @param {Set} hidden 预览中隐藏的附件 @param {object} field 角色站位、跳字和试演木桥
 * @returns {boolean} 专属背景是否仍独占镜头。战场开始显现时立即交还界面。
 */
function clanScene(c, atlas, player, id, elapsed, width, height, quiet, hidden, field) {
  const h = (400 * height) / width,
    { targets, background } = field;
  const { hit, duration } = awakeningTiming(id);
  const t = clanTime(id, elapsed);
  const intro = clanIntro(id, elapsed, h, !background, quiet);
  const age = elapsed - hit,
    left = duration - elapsed;
  const fade = easePhase(left, 0, 0.29);
  const mean = (k, alt) => (targets.length ? targets.reduce((n, p) => n + p[k], 0) / targets.length : alt);
  const x = mean('x', 251),
    y = mean('y', h * 0.69);
  const floor = Math.min(h * 0.907, y + Math.min(68, h * 0.16));
  const stamp = clanBrush(c, atlas);
  const skip = new Set(hidden);
  for (const part of [
    'arc',
    'burst',
    'blossom',
    'ridge',
    'ridgeL',
    'ridgeR',
    'butterfly',
    'drum',
    'drumL',
    'drumR',
    'mirror',
    'mirrorL',
    'mirrorR',
  ])
    skip.add('pose_' + part);
  c.save();
  c.scale(width / 400, width / 400);
  c.beginPath();
  c.rect(0, 0, 400, h);
  c.clip();
  if (background) drawPreviewBridge(c, background, h);
  let closeUp = false;
  /** @param {number} strength 战场压暗比例 @param {number} sky 专属场景显影比例 */
  function set(strength, sky = 0) {
    // 各角色直接用同一段渐变显出敌人和淡出背景，不能等到扣血才恢复战场。
    closeUp = sky === 1;
    c.save();
    const enter = background || quiet ? 1 : easePhase(elapsed, 0, 0.06);
    c.globalAlpha = fade * strength * enter;
    c.fillStyle = pigment.ink;
    c.fillRect(0, 0, 400, h);
    if (sky > 0) {
      c.globalAlpha = clamp01(sky) * enter;
      clanLandscape(c, id, t, h, quiet);
    }
    c.restore();
  }
  /** @param {number} pose 骨架秒 @param {number} px,py 脚下原点 @param {number} z 等比倍率
   * @param {object} opt 朝向、倾角与残像浓度。paintEdge 在武器局部绘制，localScale 使取样偏移跟随缩放。
   * @returns {Function} 将本地关节坐标换算为镜头中的坐标。
   */
  function hero(pose, px, py, z, opt = {}) {
    if (intro?.move) {
      const { head } = player(null, 'awaken', pose, undefined, skip);
      [px, py, z] = focusClanEye(intro, head, px, py, z);
    }
    const turn = opt.turn || 0,
      flip = opt.flip ? -1 : 1;
    c.save();
    c.translate(px, py);
    c.rotate(turn);
    c.scale(z * flip, z);
    c.globalAlpha *= clamp01((opt.alpha ?? 1) * fade * (intro?.visible ?? 1));
    const world = player(opt.alpha === 0 ? null : c, 'awaken', pose, undefined, skip, undefined, opt.paintEdge);
    c.restore();
    return (key, dx = 0, dy = 0) => {
      const p = world[key];
      if (opt.localScale) {
        dx *= p.size;
        dy *= p.size;
      }
      const u = (p.x + p.c * dx - p.s * dy) * flip * z,
        v = (p.y + p.s * dx + p.c * dy) * z;
      return [px + u * Math.cos(turn) - v * Math.sin(turn), py + u * Math.sin(turn) + v * Math.cos(turn)];
    };
  }
  /** @param {number} dx,dy 受力位移 @param {number} alpha 入场透明度 @param {number} spread 向外击飞强度 */
  function foes(dx = 0, dy = 0, alpha = 1, spread = 0) {
    if (alpha <= 0) return;
    for (const p of targets) {
      c.save();
      c.globalAlpha *= clamp01(alpha);
      if (!quiet && !p.armored) c.translate(dx + (p.x - x) * spread, dy);
      p.paint(c, false, age);
      c.restore();
    }
  }
  const stage = {
    c,
    t,
    elapsed,
    arena: !background,
    h,
    age,
    left,
    x,
    y,
    floor,
    quiet,
    fade,
    hero,
    foes,
    set,
    targets,
    allies: field.allies || [],
    stamp,
    hidden: (part) => hidden?.has('pose_' + part),
    effect: !hidden?.has('pose_arc'),
    stroke: (...args) => clanStroke(c, ...args),
    q: (a, b) => easePhase(t, a, b),
  };
  [null, sakuraScene, hammerScene, mothScene, thunderScene, mirrorScene][id](stage);
  if (intro) clanCurtain(stage, intro);
  if (age >= 0) awakeningDamage(c, targets, age, quiet);
  c.restore();
  return closeUp;
}
