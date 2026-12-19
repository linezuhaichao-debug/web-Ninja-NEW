'use strict';
// 两张整件原画各保留一个受力点。水浪从尾端伸出，花冠从底部撞击点绽开。
const sakuraSurge = Object.assign(new Image(), { src: 'assets/sakura-surge.webp' });
const sakuraBreak = Object.assign(new Image(), { src: 'assets/sakura-break.webp' });

/**
 * @param {CanvasRenderingContext2D} c 镜头画布 @param {HTMLImageElement} image 透明原画
 * @param {number[]} pin 原画的归一化锚点 @param {number[]} point 实战锚点
 * @param {number} w 等比宽度 @param {number} angle 旋转弧度 @param {number} alpha 浓度
 * @returns {void} 相对锚点缩放，退场只改变透明度。
 */
function sakuraPrint(c, image, pin, point, w, angle, alpha) {
  if (alpha <= 0 || w < 1 || !image.naturalWidth) return;
  const h = (w * image.naturalHeight) / image.naturalWidth;
  c.save();
  c.globalAlpha *= clamp01(alpha);
  c.translate(...point);
  c.rotate(angle);
  c.drawImage(image, -w * pin[0], -h * pin[1], w, h);
  c.restore();
}

/**
 * @param {number} open 开度，1 时直接显示整扇
 * @returns {Function|undefined} 按扇钉旋转两侧的扇骨，折叠时相邻扇叶重合。指节仍叠在钉上。
 */
function sakuraFold(open) {
  if (open >= 0.999) return;
  return (c, atlas, frame, region) => {
    const { x, y, w, h } = frame;
    const { width, height } = region;
    const half = 1.25 / 11;
    // 从外到内合拢，正中一叶始终朝向武器轴。给裁剪边一小段交叠，消除像素缝。
    for (let j = 5; j >= 0; j--) {
      for (const side of j ? [-1, 1] : [1]) {
        const a = side * 2 * j * half;
        c.save();
        c.rotate(a * open);
        c.beginPath();
        c.moveTo(0, 0);
        const rim = j === 5 ? 0.48 : half + 0.012;
        c.arc(
          0,
          0,
          width,
          -Math.PI / 2 - (side < 0 ? rim : half + 0.012),
          -Math.PI / 2 + (side > 0 ? rim : half + 0.012),
        );
        c.closePath();
        c.clip();
        c.rotate(-a);
        c.drawImage(atlas, x, y, w, h, region.x - width / 2, -region.y - height / 2, width, height);
        c.restore();
      }
    }
  };
}

// 花瓣的缺口、背面暗红切面与迎光边界分开。翻滚经过侧面时仅剩一笔金白。
const sakuraPetalFace = new Path2D(
  'M-1 0Q-.4 -.8 .66 -.59Q1 -.53 1 -.23L.68 -.04Q1.2 .02 .82 .32Q.26 .86 -1 0Z',
);
const sakuraPetalShade = new Path2D('M-1 0Q-.14 .17 .68 -.04Q1.2 .02 .82 .32Q.26 .86 -1 0Z');
const sakuraPetalLight = new Path2D('M-.9 -.05Q-.22 -.86 .85 -.43Q.28 -.59 -.9 -.05Z');
/**
 * @param {CanvasRenderingContext2D} c 画布 @param {number} x,y 位置
 * @param {number} r 半长 @param {number} angle 顺时针弧度 @param {number} roll 翻面相位
 * @param {number} opacity 浓度 @returns {void} 只绘单瓣，逆风翻面时交替露出深色背面。
 */
function sakuraPetal(c, x, y, r, angle, roll, opacity = 1) {
  if (opacity <= 0 || r <= 0) return;
  const { red, wine, paper, gold } = pigment;
  const depth = Math.cos(roll);
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(r, r * (depth < 0 ? -1 : 1) * (0.12 + 0.88 * Math.abs(depth)));
  c.globalAlpha *= clamp01(opacity);
  c.fillStyle = depth > 0 ? paper : red;
  c.fill(sakuraPetalFace);
  c.fillStyle = depth > 0 ? red + '77' : paper + '60';
  c.fill(sakuraPetalFace);
  c.fillStyle = depth > 0 ? red : wine;
  c.fill(sakuraPetalShade);
  c.fillStyle = depth > 0 ? paper : gold;
  c.fill(sakuraPetalLight);
  c.restore();
}

/**
 * @param {object} stage 实战画笔 @param {number} x,y 光心 @param {number} size 主锋长
 * @param {number} theta 主锋弧度 @param {number} opacity 浓度 @returns {void} 扇钉和水面共用的十字反光。
 */
function sakuraGleam({ c, stroke }, x, y, size, theta, opacity) {
  if (size < 0.5 || opacity <= 0) return;
  c.save();
  c.translate(x, y);
  c.rotate(theta);
  c.globalAlpha *= clamp01(opacity);
  for (const w of [size, size * 0.42]) {
    stroke(
      [
        [-w, 0],
        [0, 0],
        [w, 0],
      ],
      0,
      1,
      1 + size * 0.105,
      pigment.gold,
    );
    c.rotate(Math.PI / 2);
  }
  c.restore();
}

const sakuraSlice = Object.assign(new Image(), { src: 'assets/sakura-slice.webp' });
/**
 * @param {CanvasRenderingContext2D} c 画布 @param {number[]} start 起锋 @param {number[]} end 收锋
 * @param {number} side 1 向左上拱，-1 翻转 @param {number} opacity 弧光浓度
 * @returns {void} 原画两端位于宽度的 5% 与 95%。以这两点拟合笔锋，短距离时自然收尖。
 */
function sakuraCrest(c, start, end, side, opacity) {
  if (opacity <= 0) return;
  const dx = end[0] - start[0],
    dy = end[1] - start[1];
  const width = Math.hypot(dx, dy) / 0.9;
  c.save();
  c.translate(...start);
  c.rotate(Math.atan2(dy, dx));
  c.scale(1, side);
  sakuraPrint(c, sakuraSlice, [0.05, 0.813], [0, 0], width, 0, opacity);
  c.restore();
}
