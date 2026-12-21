'use strict';
// 演出只消费战场已选好的对象。增加通灵兽时登记绘制方法，不在这里选敌或发放伤害。
const spiritShows = { ...contractShows, 8: inariShow };

/**
 * @param {object} f 当前战斗。普通技跟随转盘时间，觉醒跟随横幅的实秒。
 * @returns {{id:number,big:boolean,t:number}|null} 揭晓后的入场采样，只读已经排好的格子。
 * 同一只兽连出两次时直接留场，跳过第二次入场。普通技与觉醒均在零秒切回原时钟。
 */
function spiritArrival(f) {
  const r = f.spin;
  if (!r || f.phase !== 'battle' || f.transition || f.outro || f.awake || f.result !== r) return null;
  const id = f.pet, lead = spiritShows[id]?.lead;
  if (!lead) return null;
  if (r.triple) {
    const banner = f.banner;
    if (banner?.cast.id !== id || banner.cast.slot !== 3) return null;
    const t = banner.elapsed - BANNER_DURATION;
    return t >= -lead ? { id, big: true, t } : null;
  }
  if (f.pending || r.icons[r.index] !== 3 || r.icons[r.index - 1] === 3) return null;
  const t = f.activeTime - r.next;
  return t >= -lead && t < 0 ? { id, big: false, t } : null;
}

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
  const { hit, duration } = big ? awakeningTiming(id) : skillTiming(id);
  const unit = preview ? 1 : Math.min(1, h / 480);
  const layout = show.place({ ...input, unit, hit });
  // 觉醒蓄势时将本体和契印一同推近。挂点、拖尾跟随同一变换，敌方范围仍锁定三路。
  if (input.focus) {
    layout.x += (185 - layout.x) * input.focus;
    layout.y += h * .14 * input.focus;
    layout.size *= 1 + .54 * input.focus;
  }
  const { x, y, size } = layout;
  const frame = { ...input, ...layout, hit, duration, age: t - hit };
  const entry = t < 0 && show.arrive?.(frame);
  const alpha = preview || input.stay ? 1 : 1 - easePhase(t, duration - .17, duration);
  const blend = reduced && !entry ? { clip, t: hit, weight: .87 * easePhase(t, 0, hit * .42) } : undefined;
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
      // 召唤印留在落点，身体沿入场弧线平移，脚掌和尾巴使用骨架本身的腾跃与着陆姿势。
      if (entry) c.translate(entry.dx, entry.dy);
      // 播放器复用同一份世界矩阵。先按当前时钟回采两次刃尖或槌头，复制坐标，再求最终显示姿势。
      // 倒拖、暂停和倍速都得到同一条刀路，入场、骨骼检查与减动模式无需额外采样。
      if (!entry && !reduced && !bones && show.trails && frame.age > -.46 && frame.age < .24) {
        frame.trails = [.115, .0575].map(lag => {
          const earlier = player(null, clip, Math.max(0, t - lag));
          return Object.fromEntries(show.trails.map(key => {
            const p = earlier[name(key)];
            return [key, [x + size * p.x, y + size * p.y]];
          }));
        });
      }
      const world = player(c, clip, entry ? entry.sample : t, blend, entry ? entry.hidden : hidden);
      if (bones) bones(c, world);
      c.restore();
      if (bones || entry) return;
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
