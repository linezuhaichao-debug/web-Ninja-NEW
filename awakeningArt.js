'use strict';

/**
 * @param {CanvasRenderingContext2D} c 已设置本帧淡入淡出透明度的画笔。
 * @param {number} h 逻辑宽 400 的战场高度。
 * @param {string} [shade] 墨色的两位十六进制透明度。
 * @param {number} [bleed] 场景原有的四边出血量，单位为逻辑像素。
 * @returns {void} 画布内按原顺序压暗，画布外延续同一层墨色，不改变角色坐标。
 */
function drawAwakeningShade(c, h, shade = 'ff', bleed = 0) {
  c.fillStyle = pigment.ink + shade;
  c.fillRect(-bleed, -bleed, 400 + 2 * bleed, h + 2 * bleed);
  const alpha = Math.round(c.globalAlpha * parseInt(shade, 16));
  c.canvas.style?.setProperty('--awakening-shade', pigment.ink + alpha.toString(16).padStart(2, '0'));
}

/**
 * 觉醒用的透明图集。部件按原稿留白分区，旋转和落点以部件中心为准。
 * @param {string} src 透明图集地址
 * @param {Object<string, number[]>} frames 每个部件的左上角和宽高，单位为原图像素
 * @returns {{image:HTMLImageElement, draw:Function}} 可等待解码的图集和单件绘制函数
 */
function awakeningSheet(src, frames) {
  const image = new Image();
  image.src = src;
  /**
   * @param {CanvasRenderingContext2D} c 画布 @param {string} key 部件名
   * @param {number} x 落点横坐标 @param {number} y 落点纵坐标
   * @param {number} w 目标宽度 @param {number} h 目标高度，负数为翻面
   * @param {number} angle 弧度 @param {number} opacity 不透明度
   * @returns {void}
   */
  function draw(c, key, x, y, w, h, angle = 0, opacity = 1) {
    if (!image.naturalWidth || opacity <= 0 || Math.abs(w * h) < 0.5) return;
    const [sx, sy, sw, sh] = frames[key];
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(w / sw, h / sh);
    c.globalAlpha *= opacity;
    c.drawImage(image, sx, sy, sw, sh, -sw / 2, -sh / 2, sw, sh);
    c.restore();
  }
  return { image, draw };
}

/**
 * 与战场时钟分开的命中数字。优先让出敌人的脸，避免多目标或屏边的伤害读数重叠。
 * @param {CanvasRenderingContext2D} c 画布，逻辑宽 400
 * @param {object[]} targets 按站位排列，含本次实际扣血量与暴击标记
 * @param {number} age 命中后秒数 @param {boolean} reduced 减少动态
 * @returns {void}
 */
function awakeningDamage(c, targets, age, reduced) {
  const { ink, paper, gold, red, wine } = pigment;
  const placed = [];
  for (const [i, p] of targets.entries()) {
    if (!p.amount) continue;
    c.save();
    c.globalAlpha *= 1 - easePhase(age, 0.44, 0.66);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const punch = reduced ? 0 : 0.36 * (1 - easePhase(age, 0.016, 0.122));
    const size = (p.crit ? 34 : 28) * (1 + punch);
    c.font = '900 ' + size + 'px Impact, "Arial Black", sans-serif';
    const text = String(p.amount);
    const radius = c.measureText(text).width / 2 + 8;
    const left = p.x > 306 || (i % 2 && p.x > 100 && p.x <= targets[i - 1].x);
    const x = Math.min(400 - radius, Math.max(radius, p.x + (left ? -46 : 41)));
    let y = p.y - 55 * p.size - (reduced ? 21 : 15 + 36 * Math.sqrt(age));
    for (const other of placed) {
      if (Math.abs(x - other.x) < radius + other.radius && Math.abs(y - other.y) < 37) y = other.y + 38;
    }
    placed.push({ x, y, radius });
    c.translate(x, y);
    c.rotate(-0.105);
    c.transform(1, 0, -0.15, 1, 0, 0);
    c.lineJoin = 'round';
    c.lineWidth = 5.5;
    c.strokeStyle = ink;
    c.strokeText(text, -1, 2);
    c.strokeText(text, 0, 0);
    c.lineWidth = 1.45;
    c.strokeStyle = age < 0.18 ? red : wine;
    c.strokeText(text, -0.7, 1.6);
    c.fillStyle = p.crit ? gold : paper;
    c.fillText(text, 0, 0);
    c.restore();
  }
}
