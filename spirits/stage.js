'use strict';
// 演出只消费战场已选好的对象。增加通灵兽时登记绘制方法，不在这里选敌或发放伤害。
const spiritShows = { 8: inariShow };

/**
 * 同一帧按后景、战场行、前景三次合成。动作册传入固定的演示目标，也可以直接跳到任一秒。
 * @param {CanvasRenderingContext2D} c 宽 400 个单位的画布
 * @param {Function} player 已绑定常态和觉醒的角色播放器
 * @param {object} input 角色编号、觉醒标记、秒数、高度、目标、行高、减动设置和可选的审片状态
 * @returns {object} 本帧的行高及三个图层的绘制函数
 */
function spiritStage(c, player, input) {
  const { id, big, t, h, reduced, preview, hidden, bones } = input;
  const show = spiritShows[id];
  const clip = big ? 'awaken' : 'skill';
  const { hit, duration } = big ? { hit: AWAKEN_HIT, duration: AWAKEN_DURATION } : skillTiming(id);
  const unit = preview ? 1 : Math.min(1, h / 480);
  const layout = show.place({ ...input, unit, hit });
  const { x, y, size } = layout;
  const frame = { ...input, ...layout, hit, duration, age: t - hit };
  const alpha = preview ? 1 : easePhase(t, 0, hit * .18) * (1 - easePhase(t, duration - .17, duration));
  const blend = reduced ? { clip, t: hit, weight: .87 } : undefined;
  const name = (key) => big ? 'pose_' + key : key;
  return {
    rowY: input.rowY,
    back() {
      if (!bones) show.back?.(c, frame);
    },
    row() {
      if (!bones && input.rowY != null) show.row?.(c, frame);
    },
    front() {
      c.save();
      c.globalAlpha *= alpha;
      c.translate(x, y);
      c.scale(size, size);
      if (!bones) show.under?.(c, frame);
      const world = player(c, clip, t, blend, hidden);
      if (bones) bones(c, world);
      c.restore();
      if (bones) return;
      // 将局部挂点转成战场坐标。隐藏插槽仅改变审片显示，不会挪动其子骨位置。
      const pin = (key) => {
        const p = world[name(key)];
        return { x: x + p.x * size, y: y + p.y * size };
      };
      c.save();
      c.globalAlpha *= alpha;
      show.over?.(c, frame, pin);
      c.restore();
    },
  };
}

/**
 * @param {object} cast 转盘已生成的施法记录
 * @param {object[]} actors 当前可见的双方单位及绘制坐标
 * @returns {object[]} 命中前预演目标，命中后严格沿用结算名单，后进场的增援不继承表现
 */
function castFoes(cast, actors) {
  return actors.filter(({ u }) => u.enemy && (cast.targets
    ? cast.targets.includes(u)
    : u.hp && (cast.super || u.lane === cast.target?.lane)));
}
