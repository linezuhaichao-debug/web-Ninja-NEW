'use strict';

// 只有禁术能换天色、落朱印和报招。场地坐标按宽 400 计算，始终让出头像、血条和下方转盘。
const forbiddenStage = (() => {
  const { ink, paper, red, gold, wine, amber, sky, violet } = pigment;
  const { glint } = contractArt;
  // 相邻两次忍者技能最快相隔 0.82 秒。余辉须在下次命中前收净，不能挤占出招时间。
  const duration = .78;
  const styles = {
    sun: { realm: 2, accent: amber, notes: [[0, 136, 37, .46, .15, .44], [0, 922, 132, .29, .04]] },
    moon: { realm: 4, accent: sky, notes: [[0, 587, 587, .58, .066], [0, 879, 880, .53, .049], [0, 1759, 1760, .34, .03]] },
    star: { realm: 3, accent: violet, notes: [[0, 185, 62, .48, .09], [0, 196, 57, .39, .076], [0, 2350, 216, .27, .04, .28]] },
  };

  /**
   * @param {CanvasRenderingContext2D} c 战场 @param {string} key 禁术编号
   * @param {number} h 场地高度 @param {number} t 命中后的秒数 @param {boolean} still 减动模式
   * @returns {void} 动作只发生在人物背后。天幕由中线向外撕开，边缘的集中线指向主图。
   */
  function skyfall(c, key, h, t, still) {
    const { realm, accent } = styles[key];
    const open = still ? 1 : 1 - (1 - clamp01(t / .13)) ** 3;
    c.save();
    c.fillStyle = ink;
    c.fillRect(-25, -25, 450, h + 50);
    const extent = 128 + open * (h * .6 + 20);
    c.beginPath();
    c.moveTo(-20, h * .46 - extent + 46);
    c.lineTo(420, h * .46 - extent - 46);
    c.lineTo(420, h * .46 + extent - 46);
    c.lineTo(-20, h * .46 + extent + 46);
    c.closePath();
    c.clip();
    c.save();
    c.translate(-12, -12);
    c.scale(1.06, 1.06);
    c.globalAlpha *= .80;
    clanLandscape(c, realm, t, h, still);
    c.restore();
    if (!still) {
      c.translate(200, h * .45);
      const thrust = 1 - easePhase(t, .05, .38);
      for (let i = 0; i < 44; i++) {
        c.rotate(2.39996);
        const d = 157 + i * 53 % 100 - thrust * 52;
        c.fillStyle = i % 3 === 0 ? paper : i % 3 === 1 ? ink : accent;
        c.beginPath();
        c.moveTo(d, 0);
        c.lineTo(375, -2 - i % 5);
        c.lineTo(375, i % 2 ? 1 : 6);
        c.fill();
      }
    }
    c.restore();
  }

  const tail = new Path2D('M-124 23L-80 10L-105 11L-49 -10L119 -20L115 14L74 14L99 16L-99 25L-55 18Z');
  const seal = new Path2D('M-13 -22L13 -21L14 21L-12 23Z');
  /**
   * @param {CanvasRenderingContext2D} c 战场 @param {string} key 禁术编号
   * @param {number} h 战场高度 @param {number} t 命中后的秒数
   * @param {boolean} still 减动模式 @param {boolean} danger 首领重击蓄力中
   * @returns {void} 题字落在右侧墨锋上。遇到重击预警时下移一行，与左边的连击数错开。
   */
  function title(c, key, h, t, still, danger) {
    const { accent } = styles[key];
    const enter = 1 - easePhase(t, 0, .115);
    const press = still ? 0 : 1 - easePhase(t, .04, .17);
    c.save();
    c.translate((danger ? 304 : 290) + 9 * enter, Math.max(105, .23 * h) + (danger ? 84 : 26));
    c.rotate(-.083);
    if (danger) c.scale(.84, .84);
    c.fillStyle = accent;
    c.fill(tail);
    lotusInk.draw(c, 'brush', 7, -2, -258, 76, .02);
    c.fillStyle = ink;
    c.beginPath();
    c.moveTo(-87, -21);
    c.lineTo(121, -17);
    c.lineTo(108, 12);
    c.lineTo(-90, 20);
    c.fill();
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    const name = scrollBook[key][1];
    c.save();
    c.transform(1, 0, -.095, 1, 14, 0);
    c.font = 'bold 37px Brush, KaiTi, serif';
    c.strokeStyle = ink;
    c.lineWidth = 6;
    c.strokeText(name, 0, 0);
    c.fillStyle = wine;
    c.fillText(name, 0, 2);
    c.fillStyle = gold;
    c.fillText(name, 0, -1);
    c.beginPath();
    c.rect(-90, -25, 180, 20);
    c.clip();
    c.fillStyle = paper;
    c.fillText(name, 0, -1);
    c.restore();
    c.save();
    c.translate(-78, -1);
    c.rotate(-.08);
    c.scale(1 + .44 * press, 1 + .44 * press);
    c.fillStyle = wine;
    c.strokeStyle = ink;
    c.lineWidth = 5;
    c.stroke(seal);
    c.fill(seal);
    c.lineWidth = 2;
    c.strokeStyle = gold;
    c.stroke(seal);
    c.fillStyle = red;
    c.fillRect(-10, -18, 20, 36);
    c.font = 'bold 19px Brush, KaiTi, serif';
    c.fillStyle = paper;
    c.fillText('禁', 0, -9);
    c.fillText('术', 0, 9);
    c.restore();
    glint(c, 84, -16, 9 + press * 16, accent, .26);
    c.restore();
  }
  /** @param {string} key 首个实际命中的禁术编号 @returns {void} 一次群攻只响一次。 */
  function sound(key) {
    playBattleNotes(styles[key].notes, -1, 0);
  }
  return { skyfall, title, sound, duration };
})();
