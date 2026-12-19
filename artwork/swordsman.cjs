'use strict';
const assembly = require('./joints.cjs');
/**
 * 赤影样板。原件名与各张画稿的格序一一对应。觉醒复用衣甲，替换头、发、
 * 双飘带、双靴、前臂、探掌和刀。手指包住握把的中段，两侧露出的缠绳与完整刀柄同轴。
 * @param {number} id 人形编号
 * @param {object} sources 按 Spine 路径索引的原件表
 * @returns {object} 两套形态按远近排列的独立装配表。位置是相对父骨的右、上偏移。
 */
module.exports = function swordsman(id, sources) {
  const keys = [''];
  for (const [suffix, names] of [
    ['', 'head body belt offArm arm forearm grip edge offGrip'],
    ['-step', 'lock sash streamer backLeg leg shin backShin foot backFoot'],
    ['-fire', 'head lock palm sash streamer edge arc cloud spark'],
    ['-face', 'focus shout flinch rest'],
    ['-hands', 'wrap thrust reverse trail'],
    ['-neck.svg', 'neck'],
    ['-inward.svg', 'inward'],
    ['-stance.svg', 'stance'],
    ['-cuff.svg', 'cuff'],
    ['-flight', 'overhead reach pointe tuck'],
  ]) {
    names.split(' ').forEach((name, cell) => {
      const path = (suffix === '-fire' || suffix === '-flight' ? 'strike' : 'c') + id + '_' + name;
      sources[path] = { sheet: id + suffix, cell, group: 'combat' };
      keys.push(path);
    });
  }
  /**
   * @param {number} cell 手型在原稿中的顺序
   * @param {number[]} size 手套宽高
   * @param {number[]} cuff 腕扣中心，随小臂末端运动
   * @param {number[]} hilt 被指节包住的缠绳中心，随腕扣转动
   * @param {{roll?:number,fire?:boolean,mirror?:boolean}} options 手套预转角、是否使用火刃、是否镜像手套和锚点
   * @returns {object} 以腕扣为关节的手和以拳心为关节的刀，指节覆盖刀柄
   */
  function hold(cell, size, cuff, hilt, { roll = 0, fire = false, mirror = false } = {}) {
    const { put, parts } = assembly(keys);
    const wrist = fire ? 13.1 : 12.2;
    // 插槽都画在拳心上。从手套测出腕扣相对握点的向量，再反向求刀骨相对手腕的位置。
    const [x, y] = put('grip', cell, [0, -wrist], size, hilt, roll, mirror)(...cuff);
    put(
      'edge',
      fire ? 24 : 8,
      [-x, -wrist - y],
      fire ? [72, 21.8] : [59, 11.9],
      fire ? [0.126, 0.688] : [0.153, 0.459],
      // 火刀绕刀柄中轴上下翻面，刀尖向下弯。只变换刀的附件，不改变拳心和刀骨的轨迹。
      fire ? 180 : 0,
      fire,
    );
    return parts;
  }
  const wrap = hold(32, [13.7, 13.5], [0.327, 0.254], [0.532, 0.764]);
  const thrust = hold(33, [13.75, 10.8], [0.165, 0.445], [0.608, 0.589]);
  const reverse = hold(34, [13.7, 13.5], [0.65, 0.211], [0.418, 0.729], { roll: 180 });
  const fistPivot = [0, -16.7];
  /** @returns {object} 红莲专用的腾空装配。双腿从髋部向外展开，鞋尖朝后，前掌夸张透视。 */
  function lotus() {
    const { put, parts } = assembly(keys);
    // 设计坐标范围 [150, 540] × [5, 290]，横纵比例和实战的火弧一致。
    put('arc', 25, [0, 0], [161.46, 146.205]);
    put('spark', 27, [0, 0], [27, 21]);
    put('sparkLow', 27, [0, 0], [16, 13]);
    put('streamer', 23, [-6, 27], [78, 62], [0.91, 0.3]);
    put('sash', 22, [-6, 27], [90, 65], [0.91, 0.49]);
    put('lock', 20, [-7.8, 13.4], [39, 29], [0.86, 0.72]);
    // 两只腾空靴都以靴筒对准绑腿。屈膝腿从侧上方看，蹬腿保持侧视，绑腿末端插入靴筒。
    put('foot', 43, [0, -22], [10.3, 18.3], [0.45, 0.18]);
    put('shin', 15, [0, -23], [11.6, 30.7], [0.54, 0.185], -4);
    put('leg', 14, [6, -1], [20, 34], [0.46, 0.165], 6);
    put('backFoot', 42, [0, -23], [12.2, 18.4], [0.395, 0.185]);
    put('backShin', 16, [0, -24], [11.2, 30.7], [0.52, 0.185], -1);
    put('backLeg', 13, [-6, -1], [22, 36], [0.58, 0.165], -10);
    // 上举时腕口在拳底，刀柄横穿指根。用腕带和握点反推刀骨偏移，刀刃由拳带动。
    put('arm', 5, [3, 26], [12.8, 21.4], [0.5, 0.21]);
    put('hand', 41, [0, -14.6], [19.7, 7.6], [0.15, 0.49], 90);
    // 正握手背朝外，旋转半圈并左右翻面后，拇指仍靠近右侧刀镡，腕口斜向左下。
    const sword = hold(32, [15.9, 15.3], [0.303, 0.278], [0.532, 0.764], {
      roll: 180,
      mirror: true,
      fire: true,
    });
    parts.edge = sword.edge;
    parts.grip = sword.grip;
    // 颈部从围巾内侧接入。红巾压住颈根，下颌压住颈部上缘。
    put('neck', 36, [0, 27.5], [11.1, 8.5], [0.39, 0.925]);
    put('body', 2, [0, 0], [26.5, 33.4], [0.5, 0.91]);
    put('belt', 3, [0, 1], [34, 22.6], [0.5, 0.265]);
    put('head', 19, [0.15, 2.45], [34.6, 31.4], [0.53, 0.90]);
    // 近臂的肘窝藏入袖口。横置的前臂原件预转到骨轴方向，手掌与腕扣共用旋转中心。
    put('offArm', 4, [-7.3, 19.5], [13, 19.5], [0.5, 0.21]);
    put('offHand', 41, [0, -13.1], [23.3, 8.6], [0.151, 0.478], 90);
    put('palm', 21, [0, -15.5], [23, 20.5], [0.18, 0.71]);
    put('cloud', 26, [0, 0], [157, 148]);
    // 斜切镜头会放大到每个骨架单位约 9 像素。眼部、近肩和四肢末端保留双倍采样密度。
    for (const name of ['head', 'offArm', 'body', 'grip', 'offHand', 'foot', 'backFoot'])
      sources[parts[name][0]].closeUpScale = 2;
    return parts;
  }
  /** @returns {object} 常态原件尺寸和局部轴心 */
  function mount() {
    const { put, parts } = assembly(keys);
    // 丝带在领口交叠，两根分别受风，发束的铜环藏在鬓发后方。
    put('streamer', 12, [-6, 27], [53, 35], [0.944, 0.437]);
    put('sash', 11, [-6, 27], [63, 31], [0.92, 0.13]);
    put('lock', 10, [-7.8, 13.4], [39, 29], [0.85, 0.69]);
    // 脚踝是独立的控制点，固定脚底时膝盖可弯曲，移步时脚掌也可以蹬地。
    put('foot', 17, [28, 8], [15.2, 11.6], [0.235, 0.325]);
    put('shin', 15, [0, -24], [11.6, 30.7], [0.54, 0.185], -4);
    put('leg', 14, [6, -1], [20, 34], [0.46, 0.165], 6);
    // 常态宽站姿的靴身随脚掌，踝带随胫骨。两件绕同一踝点交叠，屈膝时仍遮住绑腿末端。
    put('backFoot', 38, [-36, 8], [12.5, 10.25], [0.61, 0.225]);
    put('backShin', 16, [0, -24], [11.2, 30.7], [0.52, 0.185], -1);
    put('backCuff', 39, [0, -23], [8, 7.8], [0.5, 0.61]);
    put('backLeg', 13, [-6, -1], [20.5, 34], [0.58, 0.165], -10);
    // 两侧短袖等宽，单独调节附件尺寸，保持肩肘间距和前臂比例。
    const sleeve = [12.1, 21.4];
    // 常态持刀臂固定在右肩，红莲保留独立肩轴。保持图集录入顺序，绘制顺序由骨架定义。
    put('arm', 5, [-8.1, 18.8], sleeve, [0.5, 0.21]);
    put('hand', 6, [0, -13], [8.2, 19.7], [0.49, 0.16], 4);
    parts.edge = wrap.edge;
    parts.grip = wrap.grip;
    put('body', 2, [0, 0], [26.5, 33.4], [0.5, 0.91]);
    // 颈根固定在领口。下缘贴着红巾内侧的弧线，盖住后领，留出前襟。头部另在上方转动。
    put('neck', 36, [0, 27.5], [11.4, 9.6], [0.39, 0.925]);
    put('belt', 3, [0, 1], [34, 22.6], [0.5, 0.265]);
    put('head', 1, [1.6, 0], [34.6, 31.4], [0.515, 0.865]);
    put('offArm', 4, [5.5, 22.5], sleeve, [0.5, 0.21]);
    put('offHand', 6, [0, -13], [8.2, 19.7], [0.49, 0.16], 4);
    put('offGrip', 37, fistPivot, [13.4, 9.4], [0.555, 0.5], 90);
    return parts;
  }
  const faces = assembly(keys);
  ['focus', 'shout', 'flinch', 'rest'].forEach((name, i) =>
    faces.put(name, 28 + i, [1.6, 0], [34.6, 31.4], [0.515, 0.865]),
  );
  const hands = assembly(keys);
  // 替换手型属于刀骨的插槽。沿用手套的绘制区域，局部坐标记录刀骨到腕扣的偏移。
  for (const [name, { grip, edge }] of Object.entries({ thrust, reverse })) {
    hands.parts[name] = [grip[0], edge[1], edge[2], ...grip.slice(3)];
  }
  hands.put('fistBack', 9, fistPivot, [10.2, 13.6], [0.47, 0.59]);
  // 右掌挂在刀骨上，空手时刀骨退到腕扣原点，向上预转 45°，手掌原件补回同样角度。
  const cuff = [0.818, 0.304];
  hands.put('trail', 35, [0, 0], [18.8, 12.8], cuff, -45);
  hands.put('farTrail', 35, [0, -12.2], [17.5, 11.8], cuff, 177, true);
  return { base: mount(), strike: lotus(), faces: faces.parts, hands: hands.parts };
};
