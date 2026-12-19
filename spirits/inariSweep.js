'use strict';
// 狐火按目标行施放一次。用同一条亮边把三束卷尾连成单个向右翻卷的火浪。
const inariSweep = (() => {
  const { ink, wine, red, amber, gold, paper } = pigment;
  // 单位为战场像素。横向 216 覆盖敌方半场，纵向以脚底为零，焰尖向后收。
  const brand = new Path2D('M0 0 Q54 -7 122 -4 L100 -6 Q174 -7 216 -2 Q165 4 78 4 L97 2 Q26 4 0 0Z');
  const edge = new Path2D('M0 -23 C30 -9 52 -23 76 -17 Q63 -25 34 -29 C65 -36 84 -21 111 -21 Q77 -35 86 -49 C95 -34 136 -41 154 -30 Q140 -46 121 -44 C151 -59 176 -38 185 -39 Q178 -47 161 -50 C184 -54 208 -44 211 -28 Q217 -32 216 -39 C224 -12 196 -4 169 -2 Q115 5 38 -5 L65 -6 Q17 -6 0 -23Z');
  const scarlet = new Path2D('M6 -19 C40 -8 63 -22 86 -13 Q70 -25 46 -28 C74 -29 107 -13 133 -20 Q97 -24 88 -43 C103 -30 134 -42 162 -23 Q154 -40 130 -44 C159 -52 170 -35 192 -35 Q183 -46 171 -49 C196 -48 210 -37 210 -22 L216 -31 Q216 -6 158 -4 Q90 1 51 -4 L86 -6 Q30 -7 6 -19Z');
  const blaze = new Path2D('M17 -16 Q47 -9 87 -13 L75 -17 C109 -10 138 -19 154 -15 Q144 -23 115 -28 L137 -27 Q117 -33 100 -33 C129 -37 161 -23 180 -27 Q171 -40 146 -43 C173 -45 191 -27 201 -32 Q195 -41 185 -43 C210 -39 219 -14 183 -9 Q126 1 70 -7 L94 -8 Q45 -7 17 -16Z');
  const core = new Path2D('M36 -13 C94 -5 136 -18 173 -14 C201 -12 199 -35 181 -26 C191 -30 194 -20 185 -19 C174 -17 172 -28 181 -31 C207 -38 213 -4 149 -10 L167 -12 Q125 -14 101 -10 L127 -13 Q73 -7 36 -13Z M179 -17 Q161 -17 145 -27 L160 -22 L155 -27Z');
  const stroke = new Path2D('M0 -10 Q62 1 144 -9 Q75 6 0 -10Z M104 -3 Q192 -5 215 -24 Q197 3 104 -3Z');
  const flick = new Path2D('M0 0 C-10 -11 -18 2 -34 -7 C-22 6 -6 -5 0 0Z');
  const spark = new Path2D('M-11 0 Q-1 -2 3 0 Q-3 2 -11 0Z');
  const flash = new Path2D('M-31 5 L-6 -1 L-17 -10 L-4 -5 L-6 -22 L2 -6 L20 -18 L7 -3 L29 -5 L7 2 L15 11 L3 5 L5 20 L-2 6 L-18 16 L-8 3Z');
  const embers = [gold, amber, paper];
  const flame = [[wine, edge], [red, scarlet], [gold, blaze], [paper, core]];

  /**
   * @param {CanvasRenderingContext2D} c 按脚底深度插入的战场画布
   * @param {object} f 含目标行脚底、战场高度和相对命中秒数，位置不跟随某个敌人
   * @returns {void} 地面先亮出整行，火浪掠过后向右收尖。减动模式只改变明暗。
   */
  function row(c, { age, rowY, h, preview, reduced }) {
    if (rowY == null || age <= -.28 || age >= .32) return;
    const gain = easePhase(age, -.28, -.14) * (1 - easePhase(age, .12, .32));
    const fire = easePhase(age, -.188, -.065) * (1 - easePhase(age, .055, .28));
    const advance = reduced ? 1 : easePhase(age, -.181, -.006);
    const exit = reduced ? 0 : easePhase(age, .04, .29);
    c.save();
    c.translate(178, rowY);
    c.scale(1, preview ? 1 : Math.min(1, h / 480));
    c.globalAlpha *= gain;
    c.lineJoin = 'round';
    c.fillStyle = wine;
    c.fill(brand);
    c.save();
    c.scale(1, .58);
    c.fillStyle = red;
    c.fill(brand);
    c.scale(1, .55);
    c.fillStyle = gold;
    c.fill(brand);
    c.restore();
    if (fire > 0) {
      c.globalAlpha *= fire;
      c.save();
      c.translate(166 * exit, 0);
      const lift = reduced ? .64 : (.36 + .33 * advance + .065 * Math.sin(34 * age)) * (1 - .76 * exit);
      c.scale((.21 + .79 * advance) * (1 - .77 * exit), lift);
      c.strokeStyle = ink;
      c.lineWidth = 1.65;
      c.stroke(edge);
      for (const [color, path] of flame) {
        c.fillStyle = color;
        c.fill(path);
      }
      c.fillStyle = paper;
      c.fill(stroke);
      if (!reduced) {
        // 分离的焰梢沿火势向上翻卷，亮芯留在脚底，给胸口的受击星让出位置。
        const twist = Math.sin(36 * age);
        c.translate(104 + 8 * twist, -36);
        c.rotate(.1 + .18 * twist);
        c.fillStyle = red;
        c.fill(flick);
        c.translate(-39, 11);
        c.scale(.6, .7);
        c.fillStyle = gold;
        c.fill(flick);
      }
      c.restore();
      if (!reduced) {
        // 只在火锋经过处带起少量碎焰，按时间求位置，逐帧回退也能复原。
        for (let i = 0; i < 11; i++) {
          const k = (age + .155 - .014 * i) / .30;
          if (k <= 0 || k >= 1) continue;
          c.save();
          c.translate(9 + i * 16 + 48 * k, -(9 + i * 7 % 20 + (10 + i % 3 * 4) * k));
          c.rotate(-.36 - .19 * (i % 3));
          const s = Math.sin(k * Math.PI);
          c.scale(s, s * 1.25);
          c.fillStyle = embers[i % 3];
          c.fill(spark);
          c.restore();
        }
      }
    }
    c.restore();
  }

  /**
   * @param {CanvasRenderingContext2D} c 战场画布
   * @param {number} x 受击者胸口横坐标 @param {number} y 受击者胸口纵坐标
   * @param {number} size 受击者画面比例 @param {number} age 本次受击后的秒数
   * @param {boolean} reduced 减动时固定星芒，略去飞散火星
   * @returns {void} 一次短促的纸白受击星，不生成弹道或第二道火浪
   */
  function contact(c, x, y, size, age, reduced) {
    if (age < 0 || age >= .21) return;
    const p = age / .21;
    const scale = Math.max(.58, Math.min(1, size)) * (reduced ? .76 : .89 - .35 * p);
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
  return { row, contact };
})();
