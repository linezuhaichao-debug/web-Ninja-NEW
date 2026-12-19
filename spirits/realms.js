'use strict';

/**
 * 实战加载竖版，动作册和录像加载同一地点的横版。顺序与 artwork/realms.cjs 一致。
 * @param {string} src 四幅画横排的 WebP
 * @returns {{image:HTMLImageElement,paint:Function,views:object}} 当前入口独立加载的图集和战场后景绘制函数
 */
function createContractRealms(src) {
  const image = Object.assign(new Image(), { src });
  const { ink, amber, gold, paper, mist, jade } = pigment;
  // 取景中心各自靠近鼓面、石狛的眼睛、葫芦和风铃。短屏给雪岭上方的狛首留出更多空间。
  const views = {
    7:  { name: 'taiko', column: 0, x: .67, y: .50, shade: '4a' },
    9:  { name: 'komainu', column: 1, x: .69, y: .34, shade: '53' },
    10: { name: 'kaeru', column: 2, x: .72, y: .46, shade: '4a' },
    11: { name: 'kamaitachi', column: 3, x: .66, y: .40, shade: '45' },
  };

  /**
   * @param {CanvasRenderingContext2D} c 战场后景
   * @param {object} frame 兽编号、战场高度、出招秒数和命中时差
   * @returns {void} 全部运动取自出招时钟，倒拖和暂停时位置固定。收势跟随后景一起消失。
   */
  function atmosphere(c, { id, h, t, age }) {
    const time = t + .42;
    const count = id === 9 ? 31 : id === 7 ? 18 : 8;
    const alpha = c.globalAlpha;
    for (let i = 0; i < count; i++) {
      const u = (i * .618 + time * (.32 + .057 * (i % 4))) % 1;
      const x = 400 * ((.17 + i * .379) % 1);
      const y = h * (.16 + (i * .277 % 1) * .44);
      c.globalAlpha = alpha * Math.sin(Math.PI * u);
      if (id === 7) {
        // 祭台上暖色余烬向高处升起，敲鼓后再向外扬开。
        const jump = easePhase(age, -.05, .20);
        const dx = 8 * Math.sin(i + 6 * u) + jump * (x - 242) * .11;
        c.fillStyle = i % 3 ? amber : gold;
        c.beginPath();
        c.ellipse(x + dx, h * (.68 - .51 * u) - 15 * jump, .55 + .21 * (i % 3), 1.8, .52, 0, fullTurn);
        c.fill();
      } else if (id === 9) {
        c.fillStyle = i % 3 ? paper : mist;
        c.beginPath();
        c.ellipse(x + 84 - 164 * u, h * (.07 + .70 * u), .64, 1.35 + (i % 4) * .57, .92, 0, fullTurn);
        c.fill();
      } else if (id === 10) {
        // 涟漪只落在池面，不重复灵雨的绿色治疗标记。
        const r = 2 + 13 * u;
        c.strokeStyle = i % 2 ? jade : mist;
        c.lineWidth = .75;
        c.beginPath();
        c.ellipse(x, h * (.71 + i % 4 * .072), r, .17 * r, 0, .19, 5.5);
        c.stroke();
      } else {
        // 同风铃的纸签朝左。近处的风刃与枫叶由 maple.js 控制。
        const size = 6 + i % 4 * 2;
        contractArt.draw(c, 'leaf', 424 - 448 * u, y + 12 * Math.sin(7 * u + i), size,
          size * Math.cos(i + 8 * u), 5 * u + i, .87);
      }
    }
    c.globalAlpha = alpha;
  }

  /**
   * @param {CanvasRenderingContext2D} c 宽 400 的固定侧视战场
   * @param {object} frame 当前觉醒、视口和减动设置
   * @returns {void} 等比覆盖视口，图集内边各留两像素，防止相邻场景串色。
   */
  function paint(c, frame) {
    const { id, h, t, reduced } = frame;
    const view = views[id];
    if (!image.naturalWidth || !view) return;
    const width = image.naturalWidth / 4, height = image.naturalHeight;
    const zoom = reduced ? 1 : 1 + .038 * (1 - easePhase(t, -.32, .85));
    const scale = Math.max(400 / (width - 4), h / (height - 4)) * zoom;
    const w = 400 / scale, span = h / scale;
    const left = view.column * width + 2 + (width - 4 - w) * view.x;
    const top = 2 + (height - 4 - span) * view.y;
    c.drawImage(image, left, top, w, span, 0, 0, 400, h);
    c.fillStyle = ink + view.shade;
    c.fillRect(0, 0, 400, h);
    if (!reduced) atmosphere(c, frame);
  }

  return { image, paint, views };
}
