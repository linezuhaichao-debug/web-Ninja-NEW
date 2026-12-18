'use strict';
/**
 * 按设计稿排演人形关键姿势，再从屏幕绝对角转到 Spine 局部角。
 * @param {number} id 战斗编号
 * @param {object} rig 接收旋转和位移轨道的骨架
 * @param {Function} clip 按时间、局部角度、髋高写入动画
 * @returns {void} 站姿、握点和收招统一由 combatRig 最后校准
 */
function combatMoves(id, rig, clip) {
  const fan = id === 1 || id === 5;
  const heavy = [2, 6, 23].includes(id);
  // 躯干、持械上臂/前臂/刃、副手上臂/前臂、前后腿各两节、抬髋、横移
  const rest = [12, 56, -43, fan ? 22 : -21, -41, -92, -44, 11, 35, 38, 0, 0];
  const forms = {
    stand: rest,
    reel: [-27, -33, -111, -69, 64, 16, -25, 19, 23, 32, 4, -7],
    buckle: [11, -8, -65, 26, 24, -36, -86, 9, 25, 88, -12, -9],
    kneel: [39, 15, -57, 14, -36, -20, -81, 42, 12, 99, -19, -10],
    bowed: [51, 8, -64, 6, -42, -35, -91, 57, 17, 105, -21, -11],
    slump: [63, 11, -69, 4, -49, -46, -93, 56, 21, 109, -22, -9],
    brace: [25, 16, -31, 11, -48, -23, -84, 42, 15, 94, -18, -7],
    spring: [35, 47, -14, 76, -37, -42, -79, 26, 51, 64, -14, -6],
    flight: [38, -115, -138, -70, -95, -80, -90, 52, 38, 96, 28, 12],
    flash: [37, -83, -83, 6, -88, -102, -83, 41, 40, 76, 13, 25],
    trail: [42, -52, -72, 27, -48, -65, -72, 12, 51, 69, -9, 18],
    dive: [52, 60, 35, 151, -12, -36, -97, 38, 63, 91, -14, 8],
    skim: [56, -60, -76, 9, 74, 95, -86, 31, 54, 73, -13, 19],
    vanish: [36, -40, -66, 24, 52, 74, -79, 20, 51, 69, -14, 27],
    guard: [-6, -28, -123, -83, -49, -91, -64, 4, 41, 52, -6, -2],
    land: [22, -71, -92, 20, -14, -96, -77, 7, 41, 64, -10, 12],
    soar: [-14, -116, -130, -43, 76, 59, -80, 32, 32, 77, 19, 3],
    dance: [5, -83, -116, -4, 72, 52, -70, 42, 25, 69, 15, 16],
    palm: [16, 35, -20, 17, -97, -91, -61, 5, 21, 51, -5, 5],
    gather: [-14, 20, -77, -36, -49, -139, -53, 7, 36, 49, -4, -5],
    channel: [-22, -132, -169, -109, -76, -112, -91, 17, 26, 89, 26, -8],
    strikeDown: [20, -50, -77, 21, 66, 33, -48, 0, 27, 34, 0, 4],
    spark: [39, -84, -78, -8, 84, 105, -84, 49, 47, 81, 5, 22],
    rake: [39, 19, -36, 47, -63, -113, -81, 14, 38, 54, -13, -7],
    heave: [-9, -118, -114, -48, 68, 60, -63, 5, 26, 39, -1, 16],
    fling: [24, 69, 66, 143, -115, -83, -88, 51, 29, 75, 18, 17],
    strideA: [6, -17, -62, 10, 45, 17, -32, 1, 6, 31, 1, 0],
    passA: [3, -33, -72, 8, 18, 6, -12, 11, -20, 57, 5, 0],
    strideB: [6, -45, -85, 7, -9, -28, 6, 31, -32, 1, 1, 0],
    passB: [3, -31, -71, 8, 19, 7, -20, 57, -12, 11, 5, 0],
    draw: [27, 91, -10, 151, -86, -122, -69, 6, 50, 61, -10, 3],
    coil: [11, -29, -85, -11, 54, 32, -69, 1, 33, 44, -7, -3],
    raise: [-7, -76, -120, -59, 32, 16, -53, 4, 27, 34, -2, -3],
    high: [-12, -97, -125, -84, 30, 9, -49, 0, 31, 38, -2, -1],
    drive: [7, -100, -106, -55, 57, 38, -61, 4, 41, 46, -4, 4],
    cleave: [24, -79, -87, 9, 70, 61, -64, 2, 37, 45, -5, 6],
    finish: [29, -52, -70, 30, 78, 67, -69, 6, 44, 51, -8, 7],
    retract: [12, -23, id === 4 ? -79 : -67, id === 4 ? 2 : 25, 67, 53, -60, 2, 30, 37, -4, 2],
    extend: [19, -83, -89, 20, -12, -96, -51, 19, 44, 48, -4, 11],
    low: [45, -25, -65, 38, 53, 80, -78, 45, 66, 79, -18, 12],
    smash: [34, -46, -70, 32, 54, 78, -78, 15, 50, 58, -11, 9],
    sky: [-12, -106, -158, -120, -63, -123, -52, 3, 34, 56, -5, -6],
    leap: [-18, -119, -165, -133, -62, -122, -114, -16, 19, 74, 8, -4],
    fall: [26, -119, -115, -50, -97, -103, -81, 3, 12, 61, 4, 4],
    lift: [-7, -97, -142, -64, 51, 75, -54, 8, 31, 42, 3, -3],
    bloom: [-13, -54, -125, -39, -115, -159, -26, -8, 12, 36, 4, 0],
    float: [-10, -102, -121, -32, 66, 81, -49, 7, 21, 53, 5, 0],
    fan: [9, -58, -90, 8, -130, -160, -54, 11, 34, 43, -2, 4],
    toss: [0, 14, -96, -67, -52, -95, -66, 4, 24, 65, 0, 0],
    cross: [10, -19, -134, -96, -68, -157, -68, 33, 55, 62, -12, 0],
    thrust: [34, -75, -90, 14, 58, 95, -64, 10, 52, 65, -10, 10],
    rest: [4, 59, -32, 47, -40, -103, -39, 13, 29, 23, 0, 0],
  };

  // 每行分别为普通技、觉醒技。每列在同一命中拍会合；技能轨道按 .38/.82 秒导出。
  const plans = {
    0: [
      'coil raise drive cleave finish retract',
      'coil spring spring leap flight flight flash trail retract',
    ],
    1: ['toss lift bloom fan rest toss', 'toss fan lift soar soar bloom dance fan rest'],
    2: ['cross guard drive land land guard', 'cross sky leap leap sky fall smash smash retract'],
    3: ['low coil drive cleave finish retract', 'low dive dive spring coil drive skim vanish low'],
    4: [
      'coil raise high strikeDown finish retract',
      'coil high channel channel leap fall spark finish retract',
    ],
    5: ['fan gather bloom extend fan rest', 'gather guard lift bloom gather toss palm palm rest'],
    6: ['coil raise drive cleave finish low', 'cross raise sky sky leap fall smash low retract'],
    23: ['guard high drive cleave finish rest', 'coil low rake rake rake low heave lift rest'],
    12: ['low draw coil thrust low retract', 'draw spring spring dive leap flight fling low rest'],
  };
  function animate(name, steps, times) {
    const angles = {},
      lift = [],
      shifts = [];
    const poses =
      name === 'walk'
        ? [...steps, steps[0]]
        : name === 'down'
          ? ['stand', ...steps]
          : ['stand', ...steps, 'stand'];
    poses.forEach((s, i) => {
      const [b, a, h, w, o, g, l, k, r, q, y, x] = forms[s];
      const beat = name === 'walk' && i === steps.length ? 0 : i;
      const pose = {
        body: b - 12,
        head: (12 - b) * 0.8 + (name === 'down' ? [0, -8, 5, 16, 29, 30][i] : 0),
        arm: a - b - 44,
        hand: h - a + 99,
        edge: w - h - 22 - (fan ? 43 : 0),
        offArm: o - b + 53,
        offHand: g - o + 51,
        leg: l + 44,
        foot: k - l - 55,
        backLeg: r - 35,
        backFoot: q - r - 3,
        sash: s === 'stand' ? 0 : Math.sin(beat * 2.4) * 14 + 12 - b,
        lock: s === 'stand' ? 0 : Math.sin(beat * 1.9) * 16 + 12 - b,
      };
      for (const [bone, angle] of Object.entries(pose)) {
        const keys = (angles[bone] ??= []);
        // Follow the short arc around the joint through a wrap at 180 degrees.
        const prev = keys.at(-1) || 0;
        keys.push(prev + ((((angle - prev + 180) % 360) + 360) % 360) - 180);
      }
      lift.push(y);
      shifts.push(x);
    });
    clip(name, times, angles, lift);
    if (!fan && !heavy) {
      rig.animations[name].bones.arm.translate = times.map((time, i) => ({
        time,
        x: ['raise', 'high', 'drive'].includes(poses[i]) ? 6 : 0,
        y: 0,
      }));
    }
    const track = rig.animations[name].bones.hip.translate;
    track.forEach((key, i) => (key.x = shifts[i]));
  }

  animate('skill', plans[id][0].split(' '), [0, 0.28, 0.6, 0.81, 0.93, 1.18, 1.65, 2]);
  animate('awaken', plans[id][1].split(' '), [0, 0.18, 0.43, 0.65, 0.82, 1.02, 1.18, 1.31, 1.52, 1.84, 2]);
  // 后仰卸力，前腿折下，膝盖着地后让头发和武器延迟落下。
  animate(
    'down',
    ['reel', 'buckle', heavy ? 'brace' : 'kneel', heavy ? 'kneel' : 'bowed', heavy ? 'bowed' : 'slump'],
    [0, 0.14, 0.28, 0.46, 0.6, 0.75],
  );
  animate('walk', ['strideA', 'passA', 'strideB', 'passB'], [0, 0.22, 0.44, 0.66, 0.88]);
}
if (typeof module !== 'undefined') module.exports = combatMoves;
