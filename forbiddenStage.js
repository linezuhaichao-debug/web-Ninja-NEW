'use strict';

// 只有禁术能换天色、落朱印和报招。场地坐标按宽 400 计算，始终让出头像、血条和下方转盘。
const forbiddenStage = (() => {
  const { ink, paper, red, gold, wine, amber, sky, violet } = pigment;
  const { glint } = contractArt;
  // 相邻两次忍者技能最快相隔 0.82 秒。余辉须在下次命中前收净，不能挤占出招时间。
  const duration = .78;
  const styles = {
    sun: { column: 0, accent: amber, notes: [[0, 136, 37, .46, .15, .44], [0, 922, 132, .29, .04]] },
    moon: { column: 1, accent: sky, notes: [[0, 587, 587, .58, .066], [0, 879, 880, .53, .049], [0, 1759, 1760, .34, .03]] },
    star: { column: 2, accent: violet, notes: [[0, 185, 62, .48, .09], [0, 196, 57, .39, .076], [0, 2350, 216, .27, .04, .28]] },
  };

  /**
   * @returns {string} 共用同一张图集与三组集中线。SVG 在独立的裁切框内等比铺满竖屏，
   * 不扩展或重建角色画布，避免改变桥面坐标。图集三格各 512 × 1024，四边内缩两像素。
   */
  function backdropArt() {
    const paths = ['', '', ''];
    for (let i = 0; i < 32; i++) {
      const angle = (i + 1) * 2.39996;
      const dx = Math.cos(angle), dy = Math.sin(angle);
      const r = 219 + i * 53 % 125;
      const tip = (x, y) => Math.round(x * dx - y * dy) + ' ' + Math.round(x * dy + y * dx);
      paths[i % 3] += 'M' + tip(r, 0) + 'L' + tip(820, -4 - i % 6) + 'L' + tip(820, i % 2 ? 1 : 8) + 'Z';
    }
    return `<div class="forbiddenSky" aria-hidden="true" hidden>
      <svg width="100%" height="100%" viewBox="0 0 508 1020" preserveAspectRatio="xMidYMid slice">
        <image href="${uiSource('forbidden.realms')}" x="-2" y="-2" width="1536" height="1024" opacity=".89"/>
        <g transform="translate(254 335)">
          <path d="${paths[0]}" fill="${paper}"/><path d="${paths[1]}" fill="${ink}"/>
          <path d="${paths[2]}" fill="currentColor"/>
        </g>
      </svg>
    </div>`;
  }

  /**
   * @param {HTMLElement} layer 与整块战斗界面等大的禁术背景
   * @param {object} f 战斗状态 @param {Map<string,number>} marks 各卷印上次触发的演出秒数
   * @param {boolean} still 减动模式只保留整幅背景的淡出
   * @returns {void} 只在切换禁术时更新图集位置，退场时全屏按同一透明度还原。
   */
  function backdrop(layer, f, marks, still) {
    const key = f.scrolls[FORBIDDEN_WAVE - 1];
    const at = marks.get(key);
    if (at == null || f.sceneTime - at >= duration || f.awake || f.transition || f.phase === 'draft') {
      if (!layer.hidden) layer.hidden = true;
      return;
    }
    const t = f.sceneTime - at;
    const rays = layer.querySelector('g');
    if (layer.hidden || layer.dataset.key !== key) {
      const { column, accent } = styles[key];
      layer.dataset.key = key;
      layer.style.color = accent;
      layer.querySelector('image').setAttribute('x', -2 - column * 512);
      layer.hidden = false;
    }
    layer.style.opacity = 1 - easePhase(t, .41, duration);
    const thrust = 1 - easePhase(t, .05, .38);
    rays.setAttribute('opacity', still ? 0 : .25 + .49 * thrust);
    if (!still) rays.setAttribute('transform', 'translate(254 335) scale(' + (1 - .28 * thrust) + ')');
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
  return { backdropArt, backdrop, title, sound, duration };
})();
