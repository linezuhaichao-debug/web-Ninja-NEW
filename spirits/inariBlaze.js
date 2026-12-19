'use strict';
// 九尾流火只有一座焰阵。阵心取自敌方半场，前后两层共用投影与时钟，角色夹在中间。
const inariBlaze = (() => {
  const { ink, wine, red, amber, gold, paper } = pigment;
  const curl = new Path2D('M-6 -7 C27 -50 83 -9 59 38 C95 -2 47 -83 -24 -49 C-2 -52 15 -43 18 -34 C-6 -41 -25 -18 -6 -7Z');
  const ribbon = new Path2D('M-114 0 A114 114 0 0 1 14 -113 Q-66 -104 -87 -51 L-81 -72 Q-100 -55 -114 0Z');
  const streak = new Path2D('M-112 12 A112 112 0 0 1 -28 -109 Q-105 -82 -112 12Z');
  const cinder = new Path2D('M0 0 Q-5 -5 4 -14 Q5 -4 0 0Z');
  // 卷焰由同一根部向上收尖。金色内焰绕回一圈，呼应九条尾尖的朱纹。
  const flame = [
    [wine, 'M-45 0 Q-26 -2 -24 -19 Q-23 -10 -16 -10 C-7 -32 -49 -35 -37 -70 C-35 -57 -18 -58 -11 -46 C-27 -83 17 -83 -4 -113 C33 -96 6 -73 23 -60 Q25 -74 35 -77 C21 -49 58 -26 32 -7 Q15 7 -45 0Z'],
    [red, 'M-41 0 Q-24 -2 -19 -10 Q-20 -6 -14 -6 C-2 -35 -41 -36 -35 -62 Q-27 -51 -7 -41 C-24 -78 17 -84 0 -107 C27 -93 3 -70 24 -54 L31 -69 C26 -53 55 -24 30 -9 Q9 4 -41 0Z'],
    [gold, 'M-33 0 C22 -16 -27 -36 -29 -52 Q-16 -41 0 -40 C-11 -55 11 -72 9 -90 C8 -63 37 -45 24 -27 Q35 -34 35 -43 C43 -1 14 -2 -33 0Z'],
    [paper, 'M-22 -1 C26 -12 -2 -34 9 -61 C8 -47 29 -26 16 -17 C5 -11 0 -27 13 -29 C3 -22 14 -17 16 -25 C16 -43 -6 -31 3 -17 C11 -5 29 -15 33 -23 Q31 -1 -22 -1Z'],
  ].map(([color, d]) => [color, new Path2D(d)]);
  const crown = [[-94, .82], [-65, 1], [-20, .85], [37, 1.12], [83, .81]];
  const rim = [[-91, .66], [-46, .42], [19, .33], [76, .72]];

  /**
   * @param {CanvasRenderingContext2D} c 已移到阵心的画布
   * @param {boolean} front 前侧压低火舌，后侧向上翻卷
   * @param {number} depth 地面椭圆纵横比 @param {number} peak 焰高
   * @param {number} time 局部动画相位，减动时保持不变
   * @returns {void} 前四束与后五束共用阵沿，随风交替抬升与摆动
   */
  function plumes(c, front, depth, peak, time) {
    const sign = front ? 1 : -1;
    for (const [i, [anchor, length]] of (front ? rim : crown).entries()) {
      const phase = time + i * 2.3;
      const x = anchor + 4 * Math.sin(phase);
      const z = Math.sqrt(1 - (x / 108) ** 2);
      const y = sign * z * depth * 100;
      const height = length * peak * (front ? .62 : .61) * (1 + .17 * Math.cos(phase));
      const width = (front ? 1.08 : .82) * (.23 + .73 * z) * Math.min(1, peak * 2);
      c.save();
      c.translate(x, y);
      c.transform(-sign * width, depth * x * width / 146, (.19 * x / 100 - .09 * sign + .16 * Math.sin(phase)) * height, height, 0, 0);
      for (const [color, path] of flame) {
        c.fillStyle = color;
        c.fill(path);
      }
      c.restore();
    }
  }

  /**
   * @param {CanvasRenderingContext2D} c 阵心局部画布
   * @param {number} depth 椭圆纵横比 @param {number} turn 地纹偏转角
   * @param {number} flare 命中瞬间的亮度
   * @returns {void} 展开一块覆盖上中下三路的朱印，中心保留暗面衬托敌人
   */
  function floor(c, depth, turn, flare) {
    c.save();
    c.scale(1, depth);
    c.rotate(turn);
    c.beginPath();
    c.arc(0, 0, 106, 0, fullTurn);
    c.fillStyle = ink + '7c';
    c.fill();
    c.fillStyle = wine + '84';
    c.fill();
    c.strokeStyle = red;
    c.lineWidth = 5;
    c.stroke();
    c.fillStyle = red;
    c.globalAlpha *= .31 + .59 * flare;
    for (let i = 0; i < 3; i++) {
      c.rotate(fullTurn / 3);
      c.fillStyle = red;
      c.fill(curl);
      c.save();
      c.rotate(-.18);
      c.scale(.85, .85);
      c.globalAlpha *= flare * .72;
      c.fillStyle = gold;
      c.fill(curl);
      c.restore();
      c.beginPath();
      c.arc(0, 0, 83, .06, 1.77);
      c.lineWidth = 2.4;
      c.strokeStyle = amber;
      c.stroke();
    }
    c.restore();
  }

  /**
   * @param {CanvasRenderingContext2D} c 战场画布
   * @param {object} f 含相对全体命中的秒数、战场高度、动作册与减动标记
   * @param {boolean} front 后景绘地纹和高焰，前景只保留近侧的低焰与亮缘
   * @returns {void} 不读取目标列表。九束焰尾沿同一地面环面向外翻起再退成余烬。
   */
  return function blaze(c, { age, h, preview, reduced }, front) {
    if (age <= -.39 || age >= .56) return;
    const open = easePhase(age, -.39, -.1);
    const lift = easePhase(age, -.147, 0);
    const release = easePhase(age, .07, .47);
    const flare = (1 - easePhase(age, .01, .19)) * lift;
    const sweep = reduced ? 0 : easePhase(age, -.24, .28) * 1.65 + age * .91;
    const radius = reduced ? 1 : .61 + .35 * open + .06 * lift - .06 * release;
    const depth = (preview ? 44 : h * .149) / 104;
    const peak = reduced ? .74 : (.18 + .82 * lift) * (1 - .88 * release);
    c.save();
    c.translate(283, preview ? 265 : .812 * h);
    c.scale(radius, radius);
    c.globalAlpha *= open * (1 - easePhase(age, .22, .56));
    if (!front) floor(c, depth, sweep * .68, flare);
    plumes(c, front, depth, peak * (preview ? .84 : Math.min(1, h / 485)), reduced ? 0 : age * 25);
    // 前后各一段弧光，近侧火舌和后景地纹之间能看清被击单位。
    const start = front ? 0 : Math.PI;
    for (const [r, w, color] of [[102, 11, wine], [102, 8, red], [103, 4, gold], [104, 1, paper]]) {
      c.beginPath();
      c.ellipse(0, 0, r, depth * r, 0, start, start + Math.PI);
      c.lineWidth = (w + 1.25 * flare) * Math.min(1, .4 + peak);
      c.strokeStyle = color;
      c.stroke();
    }
    if (!front) {
      c.save();
      c.scale(1, depth);
      c.rotate(sweep * 1.9);
      for (let i = 0; i < 3; i++) {
        c.rotate(fullTurn / 3);
        c.fillStyle = gold;
        c.fill(ribbon);
        c.fillStyle = paper;
        c.fill(streak);
      }
      c.restore();
    }
    for (let i = 0; !reduced && i < 18; i++) {
      const a = sweep + i * fullTurn / 18;
      if ((Math.sin(a) > 0) !== front) continue;
      c.save();
      const u = (age * 2 + i * .31 + 2) % 1;
      c.translate(Math.cos(a) * 102, Math.sin(a) * depth * 102 - (front ? 29 : 82) * u * peak);
      c.rotate(a * .5 + i);
      c.globalAlpha *= Math.sin(u * Math.PI);
      c.fillStyle = i % 3 ? gold : red;
      c.fill(cinder);
      c.restore();
    }
    c.restore();
  };
})();
