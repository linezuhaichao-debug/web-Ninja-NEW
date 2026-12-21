'use strict';
// Spine 3.8 regions and weighted meshes. Art is painted in local, y-down coordinates.
// Both the offline export and the in-game player use the same skeleton data.
const combatIds = [0, 1, 2, 3, 4, 5, 6, 23, 12];
const combatArtSource = typeof module !== 'undefined' ? require('./art') : { pigment, castColors };
const combatTints = combatIds.map((id) =>
  id === 23
    ? combatArtSource.pigment.violet
    : id === 12
      ? combatArtSource.pigment.amber
      : combatArtSource.castColors[id],
);
const combatParts = [
  // name, parent, x, y, rest angle clockwise, attachment origin x/y, width, height
  ['root', null, 0, 0, 0],
  ['hip', 'root', 0, -42, 0],
  ['backLeg', 'hip', -5, 0, 35, 12, 10, 24, 40],
  ['backFoot', 'backLeg', 0, 21, 3, 12, 6, 34, 39],
  ['leg', 'hip', 5, 0, -44, 12, 10, 24, 40],
  ['foot', 'leg', 0, 21, 55, 12, 6, 34, 39],
  ['body', 'hip', 0, 0, 12, 27, 39, 54, 59],
  ['sash', 'body', -7, -28, -10, 76, 18, 84, 40],
  ['lock', 'body', -6, -32, -12, 46, 28, 55, 65],
  ['offArm', 'body', 5, -26, -53, 12, 9, 28, 41],
  ['offHand', 'offArm', 0, 19, -51, 10, 6, 24, 34],
  ['head', 'body', 1, -32, -12, 31, 46, 62, 59],
  ['arm', 'body', -7, -26, 44, 14, 10, 30, 41],
  ['hand', 'arm', 0, 19, -99, 10, 6, 24, 34],
  ['edge', 'hand', 0, 18, 22, 14, 38, 80, 49],
];
// Side-on guards, in world degrees. Keep a loaded front knee and brace on
// the ball of the rear foot. The cuff-to-sole distance is 27.8 atlas units.
const guardPoses = {
  //           front   rear  shin   torso  gaze   weapon arm   forearm  weapon    free arm and forearm
  1: {
    front: -44,
    rear: 35,
    shin: 32,
    torso: -4,
    gaze: -3,
    arm: -27,
    fore: -80,
    edge: -4,
    free: 58,
    fist: 43,
  },
  2: {
    front: -55,
    rear: 32,
    shin: 27,
    torso: -10,
    gaze: -5,
    arm: -42,
    fore: -66,
    edge: 17,
    free: -11,
    fist: -77,
  },
  3: {
    front: -54,
    rear: 29,
    shin: 32,
    torso: 0,
    gaze: -3,
    arm: -29,
    fore: -72,
    edge: 12,
    free: 62,
    fist: 48,
  },
  4: {
    front: -61,
    rear: 26,
    shin: 26,
    torso: 6,
    gaze: -5,
    arm: -22,
    fore: -85,
    edge: -10,
    free: 72,
    fist: 44,
  },
  5: {
    front: -41,
    rear: 29,
    shin: 28,
    torso: -6,
    gaze: 0,
    arm: -39,
    fore: -73,
    edge: -3,
    free: 63,
    fist: 51,
  },
  6: {
    front: -58,
    rear: 32,
    shin: 30,
    torso: -5,
    gaze: -4,
    arm: 10,
    fore: -63,
    edge: 16,
    free: -55,
    fist: -98,
  },
  23: {
    front: -56,
    rear: 27,
    shin: 34,
    torso: -4,
    gaze: -5,
    arm: 14,
    fore: -61,
    edge: 5,
    free: -48,
    fist: -110,
  },
  12: {
    front: -62,
    rear: 24,
    shin: 35,
    torso: 6,
    gaze: -5,
    arm: 48,
    fore: -8,
    edge: 149,
    free: -40,
    fist: -111,
  },
};
for (const pose of Object.values(guardPoses)) {
  pose.height = 27.8 + 21 * Math.cos((pose.front * Math.PI) / 180);
}
function combatRig(id, action = 'idle') {
  if (id === 0) {
    if (action === 'awaken') {
      const lotus = typeof module !== 'undefined' ? require('./lotusRig') : lotusRig;
      return lotus();
    }
    const make = typeof module !== 'undefined' ? require('./swordsmanRig') : swordsmanRig;
    return make(id);
  }
  if (!combatIds.includes(id) || (id >= 6 && action === 'awaken') || (id === 12 && action === 'skill'))
    throw new RangeError('该角色没有此动作 ' + id + ' ' + action);
  const make = typeof module !== 'undefined' ? require('./clanRig') : clanRig;
  return make(id, action === 'awaken');
}
const combatLayout = (() => {
  let x = 0;
  const parts = {};
  for (const [name, , , , , ox, oy, w, h] of combatParts)
    if (w) {
      parts[name] = { x: x + 2, y: 2, w, h, ox, oy };
      x += w + 4;
    }
  return { parts, width: x, row: 70, ratio: 3 };
})();
/**
 * @param {string} clip 动作名 @param {number} t 战场采样相位
 * @param {number} hit 技能命中事件秒数 @param {number} recovery 命中后收势秒数
 * @returns {number} 以命中帧为分界映射到骨架时间，保留不同角色的前摇和收势长度。
 */
function combatSeconds(clip, t, hit = 0.38, recovery = 0.44) {
  if (clip === 'attack') return t * 0.66;
  if (clip === 'skill') return t <= 0.93 ? (t * hit) / 0.93 : hit + ((t - 0.93) * recovery) / 1.07;
  return t;
}
/**
 * @param {number} id 图鉴或敌方编号
 * @param {HTMLImageElement|null} atlas 整页纹理，仅计算关节时可为空
 * @param {boolean} realtime 使用 Spine 秒数。旧刀光播放器使用归一化相位
 * @returns {Function} 按给定动作和时间画图并返回各关节世界坐标
 */
function createPuppet(id, atlas, realtime = false) {
  const beast = id >= 7 && id <= 11;
  const make = beast ? spiritRig : combatRig;
  const normal = bindPuppet(make(id, id === 12 ? 'idle' : 'skill'), atlas, beast || realtime, id);
  const awake = (id < 6 || beast) && bindPuppet(make(id, 'awaken'), atlas, true);
  const shot = { normal, awake, id };
  return (ctx, clip, t, blend, hidden, reduced, paintEdge) => {
    if (clip === 'awaken' && !awake) throw new RangeError('敌人没有觉醒技');
    if (!beast && ctx && clip === 'awaken' && typeof reduced === 'boolean')
      return playAwakening(shot, ctx, t, hidden, reduced);
    return (clip === 'awaken' ? awake : normal)(ctx, clip, t, blend, hidden, undefined, paintEdge);
  };
}
/**
 * @param {object[]} slots 绑定姿势的插槽顺序
 * @param {object[]} offsets Spine 帧内相对于绑定顺序的插槽位移
 * @returns {object[]} 先放置指定插槽，再按原相对顺序填入未移动的插槽。
 */
function puppetDrawOrder(slots, offsets) {
  if (!offsets.length) return slots;
  const ordered = Array(slots.length);
  const moves = new Map(offsets.map(({ slot, offset }) => [slot, offset]));
  const rest = [];
  slots.forEach((slot, i) => {
    if (moves.has(slot.name)) ordered[i + moves.get(slot.name)] = slot;
    else rest.push(slot);
  });
  let next = 0;
  return Array.from(ordered, slot => slot ?? rest[next++]);
}
/**
 * @param {object} data 当前形态的 Spine JSON
 * @param {HTMLImageElement|null} atlas 当前角色的纹理
 * @param {boolean} realtime 直接使用战斗秒数
 * @param {number} [id] 常态角色编号，决定混合动作所需的武器约束
 * @returns {Function} 仅在本骨架内部混合姿势，跨骨架遮挡由演出层负责
 */
function bindPuppet(data, atlas, realtime, id) {
  const solved = data.bones.some((bone) => bone.name === 'shin');
  const world = {};
  const slots = data.slots;
  const meshPainters = new Map();
  // 多张原件共用关节时，混合姿势需要同步它们的显隐。独立特效仍按演出时钟采样。
  const paired = new Set(slots.filter(s => s.name !== s.bone).map(s => s.bone));
  const tracks = {};
  const skillHit = data.animations.skill?.events?.[0]?.time;
  const seconds = (clip, t) => realtime ? t : combatSeconds(clip, t, skillHit, skillRecovery);
  for (const b of data.bones) {
    b.x ??= 0;
    b.y ??= 0;
    b.rotation ??= 0;
  }
  for (const [name, clip] of Object.entries(data.animations))
    tracks[name] = {
      bones: clip.bones,
      order: clip.drawOrder?.map(({ time, offsets }) => ({ time, slots: puppetDrawOrder(slots, offsets) })),
      alpha: Object.fromEntries(
        Object.entries(clip.slots || {})
          .filter(([, slot]) => slot.color)
          .map(([name, slot]) => [
            name,
            slot.color.map(({ time, color }) => ({ time, alpha: parseInt(color.slice(6), 16) / 255 })),
          ]),
      ),
      duration: Object.values(Object.values(clip.bones)[0])[0].at(-1).time,
    };
  const skillRecovery = skillHit && tracks.skill.duration - skillHit;
  function at(keys, t, prop, linear = false) {
    if (!keys) return 0;
    if (linear) {
      // 密集烘焙轨道与 Spine 一致，按相邻关键帧线性采样。
      let lo = 0,
        hi = keys.length - 1;
      while (hi - lo > 1) {
        const m = (lo + hi) >> 1;
        if (keys[m].time < t) lo = m;
        else hi = m;
      }
      const a = keys[lo],
        b = keys[hi];
      return a[prop] + (b[prop] - a[prop]) * Math.max(0, Math.min(1, (t - a.time) / (b.time - a.time)));
    }
    for (let i = 1; i < keys.length; i++) {
      const a = keys[i - 1],
        b = keys[i];
      if (t <= b.time) {
        // Ease into holds without slowing a swing at intermediate keys.
        const v = (t - a.time) / (b.time - a.time),
          delta = b[prop] - a[prop];
        const before = keys[i - 2],
          after = keys[i + 1];
        const enter = !before || (a[prop] - before[prop]) * delta <= 0;
        const exit = !after || (after[prop] - b[prop]) * delta <= 0;
        const smooth = v + v * (1 - v) * ((exit ? v : 0) - (enter ? 1 - v : 0));
        return a[prop] + delta * smooth;
      }
    }
    return keys.at(-1)[prop];
  }
  // hidden 仅供动作册检查遮挡。隐藏附件不影响子骨骼的位置、动作时钟和运行时图集。
  // paintEdge 可在武器骨的本地空间按扇轴展开扇面，仍由插槽决定手指和武器的遮挡。
  return (ctx, clip, time, blend, hidden, layer, paintEdge) => {
    const { bones, duration } = tracks[clip],
      t = ['idle', 'run', 'walk'].includes(clip) ? time % duration : seconds(clip, time);
    const prev = blend && tracks[blend.clip];
    // 持刀手和空手的腕扣随各自原件切换。位移和手型在同一拍换，肩肘和腕角保持连续。
    const oldHands = solved && prev && blend.weight > 0.5;
    for (const b of data.bones) {
      const p = world[b.parent],
        k = bones[b.name],
        m = (world[b.name] ??= {});
      const baked = solved || b.name.startsWith('pose_');
      let scale = k?.scale ? at(k.scale, t, 'x', baked) : 1;
      let angle = at(k?.rotate, t, 'angle', baked),
        x = b.x + at(k?.translate, t, 'x', baked),
        y = -b.y - at(k?.translate, t, 'y', baked);
      if (prev) {
        const old = prev.bones[b.name],
          sample = blend.clip === 'idle' ? blend.t % prev.duration : seconds(blend.clip, blend.t),
          weight = blend.weight;
        if (old?.scale || (solved && k?.scale)) {
          const before = old?.scale ? at(old.scale, sample, 'x', baked) : 1;
          scale += (before - scale) * weight;
        }
        const diff = at(old?.rotate, sample, 'angle', baked) - angle;
        angle += (diff - 360 * Math.round(diff / 360)) * weight;
        // 短锤的位移沿柄连续滑动，其余武器的位移随腕扣切换。
        const shift = solved && ((b.name === 'edge' && id !== 2) || b.name === 'offGrip') ? Number(oldHands) : weight;
        x += (b.x + at(old?.translate, sample, 'x', baked) - x) * shift;
        y += (-b.y - at(old?.translate, sample, 'y', baked) - y) * shift;
      }
      const r = (-(b.rotation + angle) * Math.PI) / 180 + (p?.r || 0);
      m.x = p ? p.x + (x * p.c - y * p.s) * p.size : 0;
      m.y = p ? p.y + (x * p.s + y * p.c) * p.size : 0;
      m.c = Math.cos(r);
      m.s = Math.sin(r);
      m.r = r;
      // 项目骨架使用等比缩放。绑定姿势的比例同时影响附件和后续子骨的偏移。
      m.size = (p?.size ?? 1) * (b.scaleX ?? 1) * scale;
    }
    const layers = data.animations[clip].slots;
    // 减动模式将同一招式混向命中姿势。离地爪形跟随占主要权重的姿势，避免伸腿时又切回踏爪。
    const poseTime = realtime && blend?.clip === clip && blend.weight > .5 ? blend.t : t;
    // 停步接近落地才收回侧靴。鞋身、踝带和鞋底校正须在同一帧切换。
    let boots = layers;
    if (solved && prev) {
      const previous = data.animations[blend.clip].slots;
      if (blend.weight > 0.15 && previous?.backFoot?.attachment?.[0].name === 'side') boots = previous;
      settleSwordsman(world, boots?.backFoot?.attachment?.[0].name === 'side');
      if (id === 2 && (clip === 'skill' || blend.clip === 'skill')) clearWardHammer(world);
    }
    if (!ctx) return world;
    // 若合握途中被打断，拳型和插槽层次应一起沿用上一动作被打断时的时间。
    const handTime = oldHands ? seconds(blend.clip, blend.t) : t;
    const order = (oldHands ? prev : tracks[clip]).order?.findLast(frame => frame.time <= handTime);
    for (const { name, bone, attachment } of order?.slots ?? slots) {
      const key = solved && clip === 'awaken' ? 'pose_' + name : name;
      if (hidden?.has(key)) continue;
      if (layer && (name === 'cloud' ? !layer.cloud : !layer.alpha)) continue;
      const held = oldHands && (bone === 'edge' || bone === 'grip' || bone === 'offGrip');
      const selected = held ? data.animations[blend.clip].slots : layers;
      const frames = (name === 'backFoot' || name === 'backCuff' ? boots : selected)?.[name];
      const value = frames?.attachment
        ? frames.attachment.findLast((key) => key.time <= (held ? handTime : t))?.name
        : attachment;
      if (!value) continue;
      const region = data.skins[0].attachments[name][value];
      const { x, y, w, h } = boardFrames[region.path];
      const m = world[bone];
      if (m.size <= 0.001) continue;
      ctx.save();
      if (layer && name !== 'cloud') ctx.globalAlpha *= layer.alpha;
      if (frames?.color) ctx.globalAlpha *= at(tracks[clip].alpha[name], paired.has(bone) ? poseTime : t, 'alpha', true);
      // 区域附件只用等量 RGB 乘色区分前后肢，透明度仍由插槽驱动。
      if (region.color) ctx.filter = 'brightness(' + parseInt(region.color.slice(0, 2), 16) / 255 + ')';
      if (region.type === 'mesh') {
        // 网格顶点已经叠加各骨的世界变换，此处不再施加插槽的父骨变换。
        if (!meshPainters.has(region))
          meshPainters.set(region, bindCombatMesh(region, data.bones, boardFrames[region.path]));
        meshPainters.get(region)(ctx, atlas, world);
        ctx.restore();
        continue;
      }
      ctx.transform(m.c, m.s, -m.s, m.c, m.x, m.y);
      if (m.size !== 1) ctx.scale(m.size, m.size);
      if (paintEdge && name === 'edge') {
        paintEdge(ctx, atlas, boardFrames[region.path], region);
        ctx.restore();
        continue;
      }
      ctx.translate(region.x, -region.y);
      if (region.rotation) ctx.rotate((-region.rotation * Math.PI) / 180);
      if (region.scaleX === -1) ctx.scale(-1, 1);
      ctx.drawImage(atlas, x, y, w, h, -region.width / 2, -region.height / 2, region.width, region.height);
      ctx.restore();
    }
    return world;
  };
}
if (typeof module !== 'undefined') module.exports = { combatIds, combatLayout, combatRig, bindPuppet };
