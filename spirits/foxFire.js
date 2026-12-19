'use strict';
// 狐火的朱纹和尾尖向同一侧回卷。曲线在页面载入时创建，所有施法复用。
const foxFire = (() => {
  const { ink, night, wine, red, gold, paper } = pigment;
  const tip = new Path2D('M-1 1 C-18 -3 -19 -17 -7 -28 Q-10 -20 -6 -18 C-6 -31 12 -31 6 -46 Q20 -35 10 -21 Q8 -17 10 -15 L16 -21 Q19 -4 -1 1Z');
  const tongue = new Path2D('M-1 -1 C-12 -3 -17 -12 -10 -21 Q-10 -14 -5 -13 C-5 -28 10 -27 10 -39 C17 -26 2 -22 8 -10 L14 -15 Q11 -3 -1 -1Z');
  const curl = new Path2D('M-3 -2 Q-14 -8 -6 -16 Q-7 -10 -4 -10 C-3 -20 4 -19 4 -25 C6 -19 1 -17 6 -12 C14 -4 -1 3 -3 -6 Q-4 -11 1 -10 C-6 -9 1 -3 2 -8 C3 -17 -11 -9 -3 -2Z');
  const star = new Path2D('M-1 -1 L1 -14 L2 -2 L10 -1 L2 1 L0 13 L-1 2 L-9 1Z');
  const crescent = new Path2D('M-44 -46 A64 64 0 1 0 54 -34 C93 75 -73 80 -44 -46Z');

  /**
   * @param {CanvasRenderingContext2D} c 战场画布
   * @param {number} x 火根横坐标 @param {number} y 火根纵坐标
   * @param {number} s 火苗比例 @param {number} lean 顺时针弧度
   * @returns {void} 依次填酒红暗面、朱焰和回旋亮芯
   */
  function wisp(c, x, y, s, lean) {
    if (s <= 0) return;
    c.save();
    c.translate(x, y);
    c.rotate(lean);
    c.scale(s, s);
    c.fillStyle = wine;
    c.fill(tip);
    c.fillStyle = red;
    c.fill(tongue);
    c.fillStyle = gold;
    c.fill(curl);
    c.scale(.68, .7);
    c.fillStyle = paper;
    c.fill(curl);
    c.restore();
  }

  /**
   * @param {CanvasRenderingContext2D} c 画布
   * @param {number} x 发光点横坐标 @param {number} y 发光点纵坐标
   * @param {number} size 亮点大小 @param {number} tilt 旋转弧度
   * @returns {void} 纸白星芒与金色边缘
   */
  function glint(c, x, y, size, tilt) {
    if (size <= 0) return;
    c.save();
    c.translate(x, y);
    c.rotate(tilt);
    c.scale(size, size);
    c.fillStyle = gold;
    c.fill(star);
    c.scale(.57, .83);
    c.fillStyle = paper;
    c.fill(star);
    c.restore();
  }

  /**
   * @param {CanvasRenderingContext2D} c 战场画布
   * @param {number} radius 契印半径 @param {number} angle 外圈弧度
   * @param {number} count 朱印数，与展开的兽尾数一致
   * @param {boolean} moon 立起的觉醒后景显示弯月，贴地阵只保留外圈
   * @returns {void} 空心月轮，内外圈反向，保留中央角色的轮廓
   */
  function seal(c, radius, angle, count, moon = true) {
    if (radius < 1) return;
    c.save();
    c.scale(radius / 80, radius / 80);
    c.lineWidth = 3;
    c.strokeStyle = ink;
    c.fillStyle = gold;
    if (moon) {
      c.stroke(crescent);
      c.fill(crescent);
    }
    for (const [r, width, start, span, color] of [
      [79, 6, angle, 5.72, wine], [80, 2, angle, 5.49, red],
      [72, 2.5, -angle, 4.79, gold], [69, 1, -angle - 2, 1.79, paper],
    ]) {
      c.beginPath();
      c.arc(0, 0, r, start, start + span);
      c.strokeStyle = color;
      c.lineWidth = width;
      c.stroke();
    }
    c.rotate(angle);
    for (let i = 0; i < count; i++) {
      c.rotate(fullTurn / count);
      c.fillStyle = night;
      c.strokeStyle = gold;
      c.lineWidth = 1.7;
      c.beginPath();
      c.moveTo(-6, -79);
      c.lineTo(0, -89);
      c.lineTo(6, -79);
      c.lineTo(0, -69);
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = red;
      c.fillRect(-1.5, -82, 3, 6);
    }
    c.restore();
  }

  /**
   * 从 A 到 B 的弯曲火道。按当前进度重新截取路径两侧，移动中的弹头和余迹不会断开。
   * @param {CanvasRenderingContext2D} c 画布
   * @param {object} a 发射挂点 @param {object} b 着火点
   * @param {number} lift 弧高，正值上拱 @param {number} width 最宽处的半径
   * @param {number} start 退焰进度 @param {number} end 弹头进度
   * @returns {void} 带酒红外焰、金线和白芯的收尖曲线
   */
  function stream(c, a, b, lift, width, start, end) {
    if (start >= end) return;
    const dx = b.x - a.x, dy = b.y - a.y;
    const samples = [];
    for (let i = 0; i <= 18; i++) {
      const u = i / 18;
      const t = start + u * (end - start);
      const r = Math.atan2(dy - 4 * lift * (1 - 2 * t), dx);
      const w = width * Math.sin(Math.PI * u) * (.26 + u);
      samples.push({
        x: a.x + dx * t, y: a.y + dy * t - 4 * lift * t * (1 - t),
        nx: -Math.sin(r) * w, ny: Math.cos(r) * w, r,
      });
    }
    for (const [shade, k] of [[wine, 1.28], [red, 1], [gold, .48], [paper, .22]]) {
      c.beginPath();
      for (const p of samples) c.lineTo(p.x - k * p.nx, p.y - k * p.ny);
      for (let i = samples.length - 1; i >= 0; i--) {
        const p = samples[i];
        c.lineTo(p.x + k * p.nx, p.y + k * p.ny);
      }
      c.fillStyle = shade;
      c.fill();
    }
    const head = samples.at(-1);
    if (end < 1 && Math.abs(b.y - a.y) > 24)
      wisp(c, head.x, head.y, width / 10, head.r - Math.PI / 2);
  }
  return { wisp, glint, seal, stream };
})();
