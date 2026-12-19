'use strict';

/**
 * 把扬槌、击鼓和回弹烘焙成普通 Spine 轨道。按实际鼓皮和槌球的位置定落点，
 * 在扬槌到命中之间锁定肘角，近手不翻腕，觉醒的远手向鼓面右半侧压腕。
 * @param {object} rig 已经装好槌头和鼓皮挂点的太鼓狸
 * @param {'skill'|'awaken'} clip 单槌或双槌
 * @param {number[]} beats 躯干的十三个节拍，时间单位为秒
 * @returns {void} 写回局部关键帧和肩袖网格，运行时无需另做碰撞求解。
 */
function bakeTaiko(rig, clip, beats) {
  const big = clip === 'awaken', key = name => big ? 'pose_' + name : name;
  const tracks = rig.animations[clip].bones, body = key('body');
  const lift = beats[5], hit = beats[7], home = beats[10];
  const degrees = 180 / Math.PI, round = x => +x.toFixed(5);
  const bind = typeof module === 'undefined' ? bindPuppet : require('../combatRig').bindPuppet;
  // 采样器会补齐绑定姿势的缺省值。复制骨表，轨道仍共享，袖子才能读取修正后的手臂。
  const sample = bind({ ...rig, bones: rig.bones.map(b => ({ ...b })) }, null, true);

  /** @param {string} name 拳骨 @param {number} angle 握槌偏角 @param {number[]} weights 各拍权重 @returns {void} */
  function grip(name, angle, weights) {
    let i = 1;
    for (const frame of tracks[key(name)].rotate) {
      while (frame.time > beats[i]) i++;
      const f = (frame.time - beats[i - 1]) / (beats[i] - beats[i - 1]);
      frame.angle = round(frame.angle - angle * (weights[i - 1] + f * (weights[i] - weights[i - 1])));
    }
  }
  grip('hand', -22, [.60,.65,.66,.70,.87,1,.45,0,0,big ? .26 : 0,.88,.71,.60]);
  grip('handFar', 15, [.64,.66,.72,.80,.90,1,big ? .53 : .92,big ? 0 : .80,big ? 0 : .65,.28,.78,.70,.64]);

  // 播放器复用世界坐标表，只保留计算两侧挥幅时需要的三个独立姿势。
  const [raised, impact, back] = [lift, hit, home].map(t => structuredClone(sample(null, clip, t)));
  const times = [lift];
  for (const [a, b] of [[lift, hit], [hit, home]]) {
    const count = Math.ceil((b - a) * 120);
    for (let i = 1; i < count; i++) times.push(round(a + (b - a) * i / count));
    times.push(b);
  }

  /** @param {boolean} far 觉醒副槌 @returns {void} 仅替换扬槌至收手间的轨道，保留入场与收势。 */
  function strike(far) {
    const side = far ? 'Far' : '', arm = key('arm' + side), fore = key('fore' + side);
    const hand = key('hand' + side), tip = key(far ? 'other' : 'mallet');
    const a = raised[arm], h = raised[hand], ball = raised[tip], shoulder = impact[arm];
    const ray = Math.atan2(ball.y - a.y, ball.x - a.x), length = Math.hypot(ball.x - a.x, ball.y - a.y);
    const dy = impact[tip].y - shoulder.y;
    let sweep = Math.asin(dy / length) - ray, wrist = 0;
    if (far) {
      // 副肩向鼓心收 9、上提 6。以肩到拳心和拳心到槌球为两边，取肘向外的解。
      const reach = Math.hypot(h.x - a.x, h.y - a.y), span = Math.hypot(ball.x - h.x, ball.y - h.y);
      const x = impact[key('skin')].x + 12 - shoulder.x + 9, y = dy + 6, d = Math.hypot(x, y);
      const angle = Math.atan2(y, x) - Math.acos((d*d + reach*reach - span*span) / (2*d*reach));
      sweep = angle - Math.atan2(h.y - a.y, h.x - a.x);
      wrist = Math.atan2(y - reach * Math.sin(angle), x - reach * Math.cos(angle))
        - Math.atan2(ball.y - h.y, ball.x - h.x) - sweep;
    }
    const drift = impact[tip].x - shoulder.x - Math.cos(ray + sweep) * length;
    const joints = [arm, fore, hand], parents = [body, arm, fore];
    const setup = joints.map(name => rig.bones.find(b => b.name === name).rotation || 0);
    const turns = joints.map(name => tracks[name].rotate.filter(k => k.time < lift));
    const slides = [{ time: 0, x: 0, y: 0 }];
    for (const time of times) {
      const torso = sample(null, clip, time)[body];
      const q = (time - lift) / (hit - lift), v = (time - hit) / (home - hit);
      // 触鼓先短促回弹，再抬肘还原。中途略微提肩，让槌头从眼睛上方通过。
      const f = Math.max(0, (v - .17) / .83), recover = f * f * (3 - 2 * f);
      const bounce = 1 - (1 - Math.max(0, Math.min(1, v / .20))) ** 3;
      const amount = time <= hit ? q*q*(1.24 - .24*q) : 1 - .16*bounce - .84*recover;
      const arc = Math.sin(amount * Math.PI);
      const x = far ? -9 * amount : (time > hit ? 6.8 : 5.6) * arc + drift * amount ** 4;
      const y = far ? 6 * amount : (time > hit ? 3.1 : 2.5) * arc;
      slides.push({ time, x: round(x * torso.c - y * torso.s), y: round(x * torso.s + y * torso.c) });
      for (const [i, name] of joints.entries()) {
        const parent = parents[i];
        let r = raised[name].r - raised[parent].r;
        if (i === 0) r = a.r + amount * sweep + (back[arm].r - a.r) * recover - torso.r;
        else r += (back[name].r - back[parent].r - r) * recover;
        if (name === hand) r += wrist * amount;
        turns[i].push({ time, angle: round(-r * degrees - setup[i]) });
      }
    }
    slides.push({ time: beats.at(-1), x: 0, y: 0 });
    tracks[arm].translate = slides;
    joints.forEach((name, i) => {
      tracks[name].rotate = turns[i].concat(tracks[name].rotate.filter(k => k.time > home));
    });
  }
  strike(false);
  if (big) strike(true);
  bindSleeve();

  /**
   * @returns {void} 将袖根固定在躯干的肩口，袖口固定在肘轴。两端共用朝向，
   * 袖宽始终为 19.5，肩口内留 8.8 的缝份，肘部向护腕内延伸 4.4。
   */
  function bindSleeve() {
    const grid = typeof module === 'undefined' ? combatGrid : require('../combatMesh').combatGrid;
    const elbow = key('fore'), arm = key('arm'), first = rig.bones.length;
    const root = { name: key('sleeve'), parent: body, x: -19, y: 5 };
    const cuff = { name: key('cuff'), parent: elbow, x: 0, y: 0 };
    for (const joint of [root, cuff]) tracks[joint.name] = { rotate: [] };
    for (const { time } of tracks[arm].rotate) {
      const w = sample(null, clip, time), b = w[body], e = w[elbow];
      const x = b.x + (root.x * b.c + root.y * b.s) * b.size;
      const y = b.y + (root.x * b.s - root.y * b.c) * b.size;
      const angle = Math.atan2(e.y - y, e.x - x);
      for (const joint of [root, cuff]) {
        const keys = tracks[joint.name].rotate;
        const local = (w[joint.parent].r - angle) * degrees;
        if (!time) joint.rotation = round(local - 360 * Math.round(local / 360));
        const turn = local - joint.rotation;
        // 穿过正负 180 度时沿上一帧继续转，避免衣袖反绕一圈。
        keys.push({ time, angle: round(turn + 360 * Math.round(((keys.at(-1)?.angle || 0) - turn) / 360)) });
      }
    }
    rig.bones.push(root, cuff);
    const slot = rig.skins[0].attachments[arm];
    slot[arm] = grid(slot[arm], 1, [0, 1], (x, y, u, row) =>
      [first + row, row ? 4.4 : -8.8, (u - .5) * 19.5, 1]);
  }
}
if (typeof module !== 'undefined') module.exports = bakeTaiko;
