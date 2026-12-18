'use strict';
const boards = typeof module === 'undefined' ? poseData : require('./poseData');
const boardFrames = {};
for (const poses of Object.values(boards))
  for (const parts of Object.values(poses))
    for (const [key, , , , , , , , x, y, w, h] of Object.values(parts)) boardFrames[key] = { x, y, w, h };

/** @param {number[]} part 原图附件坐标 @returns {object} 以关节为原点的 Spine 区域 */
function boardPiece([path, , , width, height, x, y]) {
  return { path, width, height, x, y };
}
/**
 * @param {number} id 角色编号
 * @param {object} rig 已完成常态的战斗骨架
 * @returns {object} 为觉醒增添透视替换件。切换只改变可见附件，命中仍由原有 hit 事件派发。
 */
function addStrike(id, rig) {
  const parts = boards[id].strike;
  const [, cx, cy] = parts.body;
  const anim = rig.animations.awaken;
  const touches = (anim.slots = {});
  const airborne = [0, 1, 7, 8, 10, 11, 12].includes(id);
  const cast = [1, 5, 8, 10].includes(id);
  const start = cast ? 1.02 : 1.11,
    end = cast ? 1.72 : 1.6;
  const times = [0, start, 1.23, 1.31, 1.39, 1.51, end, 2];
  const xs = cast ? [-8, -8, -3, 0, 1, 2, 0, 0] : [-19, -19, -8, 0, 3, 5, 4, 4];
  const ys = airborne ? [6, 6, 5, 0, -1, 1, 5, 5] : [8, 8, 3, 0, 0, 0, 3, 3];
  // 透视改变后仍分层驱动。脚下冲击贴地，头发、尾束和武器在击中后延迟回摆。
  rig.bones.push({ name: 'burst', parent: 'root', x: cx, y: cy });
  anim.bones.burst = {
    translate: times.map((time, i) => ({ time, x: xs[i], y: ys[i] })),
    rotate: times.map((time, i) => ({ time, angle: (id === 23 ? -1 : 1) * [7, 7, 3, 0, -1, -1, 2, 2][i] })),
  };
  const switchAt = (rest, active) => ({
    attachment: [
      { time: 0, name: rest },
      { time: start, name: active },
      { time: end, name: rest },
    ],
  });
  for (const slot of rig.slots) touches[slot.name] = switchAt(slot.attachment, null);
  for (const [key, part] of Object.entries(parts)) {
    const name = 'pose_' + key,
      [, x, y, , , , , angle] = part;
    rig.bones.push({ name, parent: 'burst', x: x - cx, y: y - cy });
    rig.slots.push({ name, bone: name });
    rig.skins[0].attachments[name] = { [name]: boardPiece(part) };
    touches[name] = switchAt(null, name);
    const lag = /tail|ribbon|scarf|cape|hair|knot|wing/.test(key);
    const arc = key === 'arc';
    const curve = lag
      ? [0.7, 0.7, 0.95, 0, -0.43, -0.16, 0.39, 0.39]
      : [1, 1, 0.36, 0, -0.09, -0.12, 0.32, 0.32];
    const track = (anim.bones[name] = {
      rotate: times.map((time, i) => ({ time, angle: -angle * curve[i] })),
    });
    if (arc) {
      const size = [0.22, 0.22, 0.65, 1, 1.05, 1.13, 1.2, 1.2];
      track.scale = times.map((time, i) => ({ time, x: size[i], y: size[i] }));
      touches[name].color = times.map((time, i) => ({
        time,
        color: 'ffffff' + ['00', '00', 'b8', 'ff', 'ff', 'a0', '00', '00'][i],
      }));
    }
  }
  return rig;
}
/**
 * 将设计稿的肩肘腕和髋膝放到战斗骨上，保留原有的动作时钟。
 * @param {number} id 人形编号 @param {object} rig 人形数据 @returns {object} 带透视替换的骨架
 */
function dressGuard(id, rig) {
  const parts = boards[id].base,
    rest = rig.animations.idle.bones,
    world = {};
  const [, hx, hy] = parts.body;
  const n = (v) => +v.toFixed(5);
  // 后发和斗笠跟随头颈的位移。父骨排在子骨之前，绘制次序仍由插槽决定。
  const [lock] = rig.bones.splice(
    rig.bones.findIndex((b) => b.name === 'lock'),
    1,
  );
  lock.parent = 'head';
  rig.bones.push(lock);
  for (const b of rig.bones) {
    const parent = world[b.parent] || { x: 0, y: 0, r: 0 };
    const c = Math.cos(parent.r),
      s = Math.sin(parent.r);
    const part = parts[b.name] || ['', hx, hy];
    const px = b.name === 'root' ? 0 : part[1],
      py = b.name === 'root' ? 0 : part[2];
    const dx = px - parent.x,
      dy = py - parent.y;
    const tr = rest[b.name];
    const angle = (b.rotation || 0) + (tr?.rotate?.[0].angle || 0);
    const r = parent.r + (angle * Math.PI) / 180;
    world[b.name] = { x: px, y: py, r };
    b.x = n(dx * c + dy * s - (tr?.translate?.[0].x || 0));
    b.y = n(dy * c - dx * s - (tr?.translate?.[0].y || 0));
    if (!parts[b.name]) continue;
    const piece = boardPiece(part),
      { x, y } = piece;
    piece.x = n(x * Math.cos(r) + y * Math.sin(r));
    piece.y = n(y * Math.cos(r) - x * Math.sin(r));
    piece.rotation = n((-r * 180) / Math.PI);
    rig.skins[0].attachments[b.name][b.name] = piece;
  }
  // 发束以头颈为参照。给副手和衣摆限制局部转动，避免遮住五官。
  for (const [name, anim] of Object.entries(rig.animations)) {
    const tracks = anim.bones;
    const planted = ['skill', 'awaken'].includes(name);
    const limit = (joint, amount) => {
      const def = rest[joint].rotate[0].angle;
      for (const key of tracks[joint]?.rotate || []) {
        const delta = key.angle - def;
        key.angle = def + (delta - 360 * Math.round(delta / 360)) * amount;
      }
    };
    for (const key of ['sash', 'offArm', 'offHand']) limit(key, 0.13);
    limit('lock', 0.13);
    if (planted) {
      for (const key of ['leg', 'backLeg', 'foot', 'backFoot']) limit(key, name === 'skill' ? 0.14 : 0.39);
      for (const frame of tracks.hip.translate) {
        frame.y =
          rest.hip.translate[0].y + (frame.y - rest.hip.translate[0].y) * (name === 'skill' ? 0.17 : 0.54);
        if (name === 'skill') frame.x *= 0.54;
        // 岩藏长柄锤贴地时抬髋，保证换回常态后锤头仍在地表。
        if (id === 2 && name === 'awaken' && frame.time >= 1.31 && frame.time <= 1.52) frame.y += 9;
      }
    }
    if (name === 'down' || name === 'run' || name === 'walk' || name === 'break') {
      for (const key of ['leg', 'backLeg', 'foot', 'backFoot']) limit(key, 0.57);
    }
    if (name === 'down') {
      limit('head', 0.72);
      limit('body', 0.69);
      for (const frame of tracks.hip.translate) frame.y *= 0.67;
    }
  }
  // 膝部依新稿校正。支撑脚在出刀时固定，髋部位移由膝盖消化。
  const attack = rig.animations.attack.bones;
  for (const [thigh, foot] of [
    ['leg', 'foot'],
    ['backLeg', 'backFoot'],
  ]) {
    const child = rig.bones.find((b) => b.name === foot);
    const keys = attack[thigh].rotate;
    attack[foot].translate = attack.hip.translate.map(({ time, x, y }, i) => {
      const angle = world[thigh].r + ((keys[i].angle - keys[0].angle) * Math.PI) / 180;
      const dx = world[foot].x - world[thigh].x - x,
        dy = world[foot].y - world[thigh].y - y + attack.hip.translate[0].y;
      return {
        time,
        x: n(dx * Math.cos(angle) + dy * Math.sin(angle) - child.x),
        y: n(dy * Math.cos(angle) - dx * Math.sin(angle) - child.y),
      };
    });
  }
  // 遵循原画遮挡，武器始终在握拳的前层。
  const order = Object.keys(parts);
  rig.slots.sort((a, b) => order.indexOf(a.name) - order.indexOf(b.name));
  return addStrike(id, rig);
}
if (typeof module !== 'undefined') module.exports = { boards, boardPiece, addStrike, dressGuard };
