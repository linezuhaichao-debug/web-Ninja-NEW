'use strict';
// 狐火的朱纹和尾尖向同一侧回卷。曲线在页面载入时创建，所有施法复用。
const foxFire = (() => {
  const { ink, night, wine, red, gold, paper } = pigment;
  const tip = new Path2D('M-1 1 C-18 -3 -19 -17 -7 -28 Q-10 -20 -6 -18 C-6 -31 12 -31 6 -46 Q20 -35 10 -21 Q8 -17 10 -15 L16 -21 Q19 -4 -1 1Z');
  const tongue = new Path2D('M-1 -1 C-12 -3 -17 -12 -10 -21 Q-10 -14 -5 -13 C-5 -28 10 -27 10 -39 C17 -26 2 -22 8 -10 L14 -15 Q11 -3 -1 -1Z');
  const curl = new Path2D('M-3 -2 Q-14 -8 -6 -16 Q-7 -10 -4 -10 C-3 -20 4 -19 4 -25 C6 -19 1 -17 6 -12 C14 -4 -1 3 -3 -6 Q-4 -11 1 -10 C-6 -9 1 -3 2 -8 C3 -17 -11 -9 -3 -2Z');
  const flash = new Path2D('M-31 5 L-6 -1 L-17 -10 L-4 -5 L-6 -22 L2 -6 L20 -18 L7 -3 L29 -5 L7 2 L15 11 L3 5 L5 20 L-2 6 L-18 16 L-8 3Z');
  const spark = new Path2D('M-11 0 Q-1 -2 3 0 Q-3 2 -11 0Z');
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
   * @param {CanvasRenderingContext2D} c 战场画布
   * @param {number} x 受击者胸口横坐标 @param {number} y 受击者胸口纵坐标
   * @param {number} size 受击者画面比例 @param {number} age 本次受击后的秒数
   * @param {boolean} big 觉醒加重一拍 @param {boolean} reduced 减动时固定星芒，略去飞散火星
   * @returns {void} 一次短促的纸白受击星，不生成弹道或第二道火浪
   */
  function contact(c, x, y, size, age, big, reduced) {
    const p = age / (big ? .25 : .21);
    if (p < 0 || p >= 1) return;
    const scale = (big ? 1.24 : 1) * Math.max(.58, Math.min(1, size)) * (reduced ? .76 : .89 - .35 * p);
    c.save();
    c.translate(x, y);
    c.scale(scale, scale);
    c.globalAlpha *= 1 - easePhase(p, .23, 1);
    c.lineJoin = 'round';
    c.lineWidth = 2.4;
    c.strokeStyle = wine;
    c.stroke(flash);
    c.fillStyle = gold;
    c.fill(flash);
    if (!reduced) {
      for (const a of [-.91, -.32, .43, 2.84]) {
        c.save();
        c.rotate(a);
        c.translate(19 + 34 * p, 0);
        c.fill(spark);
        c.restore();
      }
    }
    c.scale(.74, .76);
    c.fillStyle = paper;
    c.fill(flash);
    c.restore();
  }
  return { wisp, glint, seal, contact };
})();
