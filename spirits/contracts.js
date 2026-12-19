'use strict';
// 四只通灵兽共用转盘的揭晓时间。特效只看当前秒数，拖到命中帧或暂停重画不会重新选敌。
const contractShows = (() => {
  const lead = .42;

  /**
   * @param {object} style 每只兽的落点、法器挂点和范围演出
   * @returns {object} 供实战和动作册使用的同一组分层方法
   */
  function present(style) {
    return {
      lead, trails: style.trails,
      /** @param {object} f 负时刻帧 @returns {object} 画外位移、腾空至回稳的采样秒数与隐藏的觉醒法器 */
      arrive({ t, x, size, big, reduced, hidden }) {
        const u = clamp01((t + lead) / lead);
        const jump = Math.min(1, u / .75);
        const settle = easePhase(u, .75, 1);
        const dx = -(x / size + 166) * (1 - jump) ** style.ease;
        const dy = reduced ? 0 : -4 * Math.min(style.arc, big ? 26 : 36) * jump * (1 - jump);
        const fly = reduced ? .9 + .1 * jump : jump;
        const [launch, land] = style.entry?.[Number(big)] || (big ? [1.045, 1.68] : [.485, .975]);
        const sample = launch + (land - launch) * fly + ((big ? 2 : 1.28) - land) * settle;
        const mask = new Set(hidden);
        if (big) for (const name of style.props) mask.add('pose_' + name);
        return { dx, dy, sample, hidden: mask };
      },
      /** @param {object} f 战场高度和缩放 @returns {object} 固定落脚处和当前体型 */
      place({ preview, bones, big, h, unit }) {
        // 上方留出招式栏，下方让出上路角色的头顶。短屏按最高的帽尖、祭鼓或尾端缩小。
        const y = preview ? style.floor : (style.line ?? .514) * h;
        const peak = big ? style.clear : (style.low ?? style.clear - 14);
        const natural = (big ? style.spirit ?? style.size * .97 : style.size) * (preview ? 1.18 : unit);
        const size = preview ? Math.min(natural, y / peak) : Math.min(natural, (y - h * .26) / peak);
        return { x: bones ? big && style.spirit ? 136 : 188 : preview ? style.origin ?? 124 : 122, y, size };
      },
      /** @param {CanvasRenderingContext2D} c 战场 @param {object} f 出招帧 @returns {void} 先于双方站位合成的场景与范围 */
      back(c, f) {
        const { t, age, h, big, preview, inspect, reduced } = f;
        if (!inspect) {
          c.save();
          const fade = easePhase(t, -.38, big ? .36 : .21) * (1 - easePhase(age, .15, .55));
          if (big) {
            c.globalAlpha *= preview ? 1 : fade;
            contractRealms.paint(c, f);
          } else {
            c.globalAlpha *= reduced || preview ? 0 : fade;
            c.fillStyle = pigment.ink + '48';
            c.fillRect(-10, -10, 420, h + 20);
          }
          c.restore();
        }
        // 契印在角色之前画，避开上路队友跑动时扬起的头发。
        c.save();
        c.translate(f.x, f.y);
        c.scale(f.size, f.size);
        if (!preview && !f.stay) c.globalAlpha *= 1 - easePhase(t, f.duration - .17, f.duration);
        contractArt.seal(c, f, style);
        c.restore();
        if (t < 0) return;
        style.charge?.(c, f);
        contractArt.field(c, f, style, false);
      },
      /** @param {CanvasRenderingContext2D} c 画布 @param {object} f 目标行帧 @returns {void} 在更靠前的角色之前画地面笔触 */
      row(c, f) {
        contractArt.field(c, f, style, true);
      },
      /** @param {CanvasRenderingContext2D} c 画布 @param {object} f 出招帧 @param {Function} pin 骨骼挂点 @returns {void} 仅这里叠加全场前沿 */
      over(c, f, pin) {
        if (f.big) contractArt.field(c, f, style, true);
        style.cast(c, f, pin);
      },
      contact: (...args) => contractArt.touch(style, ...args),
    };
  }
  return { 7: present(percussion), 9: present(frost), 10: present(lotusRain), 11: present(maple) };
})();
