'use strict';
// 共用入场落定、低伏、送力、定势与回稳的节拍。中段的身形、姿势和离地时间由各兽指定。
const contractMotion = (() => {
  const skill = [0, .12, .23, .36, .485, .6, .70, .815, .975, 1.105, 1.28];
  const awaken = [0, .18, .395, .69, 1.045, 1.31, 1.4, 1.52, 1.68, 1.83, 2];

  /**
   * @param {object} kit 当前的部件、节拍和局部轨道
   * @param {string} key 肢体名称
   * @param {number[]} angles 各腾空姿势的世界角，空值表示脚底承重
   * @returns {void} 承重时反解躯干到脚底的偏移。腾空时整条腿随肩髋运动，在离地和落地之间自然过渡。
   */
  function plant({ tracks, parts }, key, angles = []) {
    const [, bx, by] = parts.body, [, x, y] = parts[key];
    const dx = x - bx, dy = y - by;
    tracks[key] = tracks.body.map(([t, r, sx = 0, sy = 0], i) => {
      if (angles[i] != null) return [t, angles[i] - r, 0, 0];
      const a = r * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
      return [t, -r, (dx - sx) * c - (dy - sy) * s - dx, (dy - sy) * c + (dx - sx) * s - dy];
    });
  }

  /**
   * @param {object} kit 动作装配上下文
   * @param {string} key 法器名
   * @param {number} index 同一组法器依次亮起时的次序
   * @param {number} turn 出现时的反向转角
   * @returns {void} 觉醒专用部件从零透明度起步，入场时由战场层一并隐藏
   */
  function reveal({ tracks, parents }, key, index, turn) {
    parents[key] = 'root';
    const d = .095 * index;
    tracks[key] = [
      [0, turn, 0, -24, .25, 0], [.28 + d, turn, 0, -24, .25, 0],
      [.58 + d, -turn * .3, 0, 3, 1.08, .96], [1.04, 0, 0, 0, .96, 1],
      [1.31, turn * .18, 0, 5, 1.07, 1], [1.48, -turn * .14, 0, 1, .98, .89],
      [1.74 + d, -turn, 0, 15, .4, 0], [2, turn, 0, -24, .25, 0],
    ];
  }

  /**
   * @param {object} kit 两臂的金槌分别挂在拳心，主鼓锁在召唤台上
   * @returns {void} 普通技先扬左槌，觉醒双臂合击，出力后槌头与鼓皮分开反弹
   */
  function drum(kit) {
    const { big, pose, parents, pins } = kit;
    Object.assign(parents, { stick: 'hand', stickFar: 'handFar', drum: 'root' });
    Object.assign(pins, { mallet: ['stick', .5, .14], other: ['stickFar', .5, .14], skin: ['drum', .5, .14] });
    pose('body', 0, [4, 0, -2], [7, -2, -4], [-4, -2, 1], big ? [-12, -5, 20] : [-9, -4, 3],
      [9, 4, -3], [8, 4, -3], [0, 1, 3], [-3, -1, 0], [2, 0, -2], 0);
    pose('head', 0, 3, 6, -3, -7, 4, 7, -3, -4, 1, 0);
    pose('tail', 0, 4, -12, -19, -4, 23, 19, 4, -10, -3, 0);
    pose('hand', 0, -9, -23, -38, -22, 116, 106, 47, 18, -7, 0);
    // 投影角随肩转动。槌柄在拳心内的转角独立于手臂，敲击后略早于肩膀抬起。
    pose('stick', 0, -8, -17, -10, 9, -4, -13, -20, 4, -3, 0);
    pose('handFar', 0, -16, -31, 15, -4, big ? -27 : -10, big ? -23 : -13, -8, -14, 3, 0);
    pose('stickFar', 0, -6, 12, 22, big ? 45 : 19, big ? 190 : -8, big ? 164 : -10, 7, 1, 6, 0);
    pose('drum', 0, 0, 0, -2, 0, [1, 0, 0, .96], [-2, 0, 0, 1.04], 1, -1, 0, 0);
    plant(kit, 'leg', big ? { 4: 39 } : []);
    plant(kit, 'legFar', big ? { 4: -27 } : []);
    if (big) ['echoL', 'echoR', 'echo'].forEach((name, i) => reveal(kit, name, i, i === 0 ? 24 : -20));
  }

  /**
   * @param {object} kit 雪狛前脚支点与独立冰珠
   * @returns {void} 前掌抬起带出冰珠。觉醒向上纵跃，双掌着地的一拍引出冰峰
   */
  function snow(kit) {
    const { big, pose, parents, pins, swaps, tracks } = kit;
    parents.orb = 'root';
    pins.gem = ['orb', .50, .5];
    pins.horn = ['head', .76, .12];
    pose('body', 0, [3, -1, -1], [6, -3, -3], [-5, -1, 6],
      big ? [-12, 3, 26] : [-8, 1, 8], [6, 5, -3], [5, 4, -3], [0, 1, 1], [-2, -1, 0], [1, 0, -1], 0);
    pose('head', 0, 3, 6, -8, -12, 3, -1, -7, -2, 3, 0);
    pose('tail', 0, -8, -19, -14, 15, 29, 24, 4, -12, 1, 0);
    pose('charm', 0, -9, 3, 21, 28, -26, -29, 6, 12, -6, 0);
    pose('orb', 0, [14, 0, 2], [44, -3, 7], [84, -10, 13], [147, -4, 17, 1.15],
      [210, 0, -9, .78], [225, 1, -7, .85], [268, 1, 4], [301, -1, 2], [345, 0, -1], 360);
    plant(kit, 'hand', { 3: -29, 4: -62 });
    plant(kit, 'handFar', big ? { 3: -8, 4: -34 } : []);
    plant(kit, 'leg', big ? { 4: 39 } : []);
    plant(kit, 'legFar', big ? { 4: 18 } : []);
    swaps.hand = ['air', 'hand', big ? .61 : .325, big ? 1.209 : .549];
    if (big) {
      swaps.handFar = ['air', 'handFar', .72, 1.199];
      // 冰冠从背毛伸出，与躯干一起伏低。两束错峰断开。
      for (const [i, key] of ['crystal', 'crystalFar'].entries()) {
        const d = i * .095;
        tracks[key] = [[0, 0, 0, 0, .17, 0], [.24 + d, 16, 0, 0, .17, 0],
          [.80 + d, 5, 0, 0, .81, 1], [1.18, -5, 0, 0, 1.1, 1], [1.31, 0],
          [1.53 + d, -3, 0, 0, .91, .95], [1.77 + d, -19, 0, 0, .2, 0], [2, 0, 0, 0, .17, 0]];
      }
    }
  }

  /**
   * @param {object} kit 荷叶笠、药葫芦和两种不同的手势
   * @returns {void} 结印时指尖靠拢。觉醒时先举瓶，再翻腕倾倒，水流随瓶口反转而收尽
   */
  function rain(kit) {
    const { big, pose, parents, pins } = kit;
    parents.hat = 'head';
    pose('body', 0, [3, 0, -2], [6, -1, -4], [-5, -1, 1], big ? [-7, -3, 17] : [-4, 0, 4],
      [4, 3, big ? 11 : 1], [4, 3, big ? 9 : 1], [-1, 2, big ? 5 : 0], [-3, 0, -1], [2, 0, -2], 0);
    pose('hat', 0, -2, 4, 9, -8, -2, 4, 2, -4, 1, 0);
    pose('head', 0, 1, 5, -6, -5, -1, 3, -2, -4, 1, 0);
    plant(kit, 'leg', big ? { 4: 30, 5: 14, 6: 11 } : []);
    plant(kit, 'legFar', big ? { 4: -33, 5: -8, 6: -6 } : []);
    if (big) {
      parents.flask = 'grip';
      pins.spout = ['flask', .52, .073];
      pins.sign = ['palm', .94, .42];
      pose('grip', 0, 8, 15, -13, -40, -20, -19, -16, 3, 7, 0);
      pose('flask', 0, -5, -28, 9, 89, 123, 119, 88, 21, -10, 0);
      pose('palm', 0, -8, -21, 11, 31, 10, 6, -14, -9, 4, 0);
      reveal(kit, 'lotus', 1, -6);
    } else {
      pins.sign = ['hand', .82, .1];
      pins.other = ['handFar', .82, .1];
      pose('gourd', 0, -2, 14, 22, -5, -12, -14, 0, 8, -2, 0);
      pose('hand', 0, -11, -28, -14, -4, 5, 5, 2, -8, -4, 0);
      pose('handFar', 0, 15, 30, 17, 6, -5, -5, 1, 9, 3, 0);
    }
  }

  /**
   * @param {object} kit 低伏、蹬地、挥刃、收爪的局部轨道
   * @returns {void} 前镰先挑、远镰后切。尾端和围巾跟随重心折返，卷轴贴住背线
   */
  function wind(kit) {
    const { big, pose, parents, pins, tracks } = kit;
    Object.assign(parents, { blade: 'hand', bladeFar: 'handFar' });
    Object.assign(pins, { point: ['blade', .98, .12], other: ['bladeFar', .98, .12] });
    pose('body', 0, [3, -2, -1], [7, -5, -4], [-3, -2, 4], big ? [-12, 4, 29] : [-7, 2, 10],
      [4, big ? 18 : 12, big ? 16 : 9], [5, big ? 20 : 13, big ? 15 : 9], [-2, 5, 8],
      [5, 2, -2], [-2, -1, -1], 0);
    pose('head', 0, -1, 3, -4, -8, -5, -4, 6, 2, -2, 0);
    pose('scarf', 0, -6, -18, -2, 24, 9, 4, 18, 37, 5, 0);
    pose('scroll', 0, -3, -6, 3, 11, 4, -3, -5, 8, 3, 0);
    pose('tail', 0, -5, -21, -27, -14, -42, -50, -12, 17, 9, 0);
    plant(kit, 'leg', { 3: 20, 4: 62, 5: 79, 6: 67, 7: 27 });
    plant(kit, 'legFar', { 4: 24, 5: 43, 6: 42, 7: 8 });
    plant(kit, 'hand', { 3: -19, 4: -65, 5: -25, 6: -13, 7: -8 });
    plant(kit, 'handFar', { 3: -5, 4: -23, 5: -64, 6: -60, 7: -27 });
    pose('blade', 0, -3, -17, -19, -3, 47, 59, 23, 4, -5, 0);
    pose('bladeFar', 0, -7, -12, -17, 1, -12, -6, 14, -7, 0, 0);
    if (big) {
      for (const [i, name] of ['leaf', 'leafLow'].entries()) {
        // 两片引风枫叶环绕阵眼漂浮，脱离躯干后继续前飞。
        parents[name] = 'root';
        const d = i ? -1 : 1;
        tracks[name] = [[0, 0, 0, 0, .2, 0], [.57, -70, -54, -23 * d, .2, 0],
          [.97, 40, -16, -19 * d, .8, .85], [1.31, 132, 0, 0, 1, 1],
          [1.54, 230, 19, 18 * d, .5, .5], [1.76, 315, 32, 23 * d, .1, 0], [2, 0, 0, 0, .2, 0]];
      }
    }
  }

  /**
   * @param {Function} write 写入当前通灵兽的关节与挂点
   * @returns {Function} 供 spiritRig 和离线导出调用的 (big, parts) 动作工厂
   */
  function motion(write) {
    return (big, parts) => {
      const times = big ? awaken : skill;
      const tracks = {};
      const kit = {
        big, parts, tracks, parents: { body: 'root' }, pins: {}, swaps: {},
        hit: times[5], bounds: { x: -116, y: -22, width: 250, height: 180 },
        /** @param {string} name 局部骨骼名 @param {...(number|number[])} rows 角度或完整姿势 @returns {void} */
        pose(name, ...rows) {
          if (rows.length !== times.length) throw Error('节拍数不符 ' + name);
          tracks[name] = times.map((t, i) => [t].concat(rows[i]));
        },
      };
      write(kit);
      return kit;
    };
  }
  return { 7: motion(drum), 9: motion(snow), 10: motion(rain), 11: motion(wind) };
})();
if (typeof module !== 'undefined') module.exports = contractMotion;
