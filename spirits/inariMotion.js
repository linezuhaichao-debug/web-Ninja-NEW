'use strict';
/**
 * 稻荷狐的局部姿势。每行从秒数开始，依次为顺时针角、右移、上移、等比缩放、不透明度。
 * @param {boolean} big 觉醒伸爪展开九尾，普通技能向前探爪送火
 * @param {object} parts 按骨骼名排列的原画关节表
 * @returns {object} 分件父骨、离地换爪时段、局部轨道、原件上的特效挂点、包围盒及命中秒数
 */
function inariMotion(big, parts) {
  const hit = big ? 1.31 : 0.60;
  const end = big ? 2 : 1.28;
  const parents = {
    body: 'root', head: 'neck', bell: 'neck', spark: 'bell', guardian: 'root',
    hand: 'arm', handFar: 'armFar', calf: 'leg', calfFar: 'legFar', heel: 'calf', heelFar: 'calfFar',
  };
  const pins = { chime: ['bell', 0.5, 0.69], palm: ['hand', .944, .861] };
  // [附件组，原件，离地秒数，落地前恢复踏爪的秒数]。前爪先后伸出，后爪在蹬离地面后再伸直。
  const swaps = big ? {
    hand: ['air', 'hand', .441, 1.525], handFar: ['air', 'handFar', .512, 1.507],
    heel: ['air', 'heel', .584, 1.561], heelFar: ['air', 'heelFar', .595, 1.519],
  } : {
    hand: ['air', 'hand', .257, .874], handFar: ['air', 'handFar', .368, .776],
    heel: ['air', 'heel', .43, .818], heelFar: ['air', 'heelFar', .446, .782],
  };
  const tracks = big ? inariPounce() : inariBow();
  inariStride(tracks, parts, big);
  if (big) {
    pins.eye = ['guardian', .835, .485];
    pins.fang = ['guardian', .9, .685];
  }
  // 每根尾巴均有独立时差，展开时从上至下点火，收尾时最下方先回拢。
  for (let i = 0; i < (big ? 9 : 3); i++) {
    const tail = i ? 'tail' + i : 'tail';
    const [u, v] = big ? [0.015, 0.37] : [[.038, .15], [.047, .783], [.127, .975]][i % 3];
    pins['tip' + i] = [tail, u, v];
    const d = 0.019 * i;
    // 收势时让三束主尾留在轮廓上，其余六条随起跳显形，避免九条细线在背后叠成一排。
    const closed = i % 3 === 1 ? 1 : 0;
    const rest = big ? -32 + 12 * i : 0;
    tracks[tail] = big
      ? [
          [0, rest, 0, 0, 0.68, closed], [0.3 + d, rest - 11, 0, 0, 0.59, closed],
          [0.63 + d, rest * 0.4 + 12, 0, 0, 0.8], [0.9 + d, 17 - i, 0, 0, 1.02],
          [1.12 + d * 0.5, 9 - i * 0.7], [hit, -6 + i * 1.9],
          [1.42 + d * 0.5, -14 + i * 4, 0, 0, 0.93],
          [1.79 - d * 0.45, rest + 12, 0, 0, .69, closed], [end, rest, 0, 0, .68, closed],
        ]
      : [
          [0, rest], [0.206 + d, -8, 0, 0, 0.94], [0.43 + d, 11 - 3 * i],
          [hit, -4 + 4 * i], [0.815 + d, -10 + i * 5], [1.096 + d, rest + 5], [end, rest],
        ];
  }
  return { parents, tracks, pins, swaps, hit, bounds: { x: -135, y: -12, width: big ? 415 : 228, height: 232 } };
}

/**
 * 每行给出 [时间, 躯干顺时针角, 前移, 抬高]，后接近前、远前、近后、远后的离地姿势。
 * 前腿填上臂方向和腕部转角，后腿填大腿、小腿方向和跗部转角。方向从竖直向下顺时针量起。
 * 空项为支撑期，锁定脚掌。近前爪先伸，远后爪先离地，落地时前后爪分担冲力。
 * @param {object} tracks 待生成局部轨道的动作
 * @param {object} parts 原件装配位置
 * @param {boolean} big 觉醒时压低胸口再腾跃
 * @returns {void} 写入躯干及四肢的父子旋转和平移，游戏与 Spine 共用
 */
function inariStride(tracks, parts, big) {
  const poses = big ? [
    [[0, 0, 0, 0]], [[.18, -3, -1, 1]], [[.31, 2, -4, -2]], [[.395, 4, -6, -3]],
    [[.46, -2, -5, 0], [-24, -11]],
    [[.534, -14, -3, 6], [-21, -25], [22, -30]],
    [[.607, -18, 1, 16.6], [-24, -30], [24, -36], [36, 66, 11], [-24, 59, 39]],
    [[.82, -18, 2, 36], [-29, -36], [12, -42], [34, 57, 6], [-19, 57, 46]],
    [[1.034, -9, 0, 49], [-47, -38], [21, -45], [19, 56, -1], [-32, 59, 36]],
    [[1.158, -6, 3, 48], [-26, -22], [24, -41], [12, 48, -6], [-31, 52, 31]],
    [[1.31, -3, 17, 34], [-64, -38], [-9, -58], [49, 68, 14], [14, 63, 55]],
    [[1.39, 3, 20, 29], [-68, -43], [-25, -61], [57, 72, 20], [25, 66, 63]],
    [[1.49, 9, 17, 14], [-42, -20], [16, -31], [53, 74, 21], [8, 62, 54]],
    [[1.548, 7, 9, 6], [-33, -3], [34, -12], [36, 71, 6], [-23, 61, 16]],
    [[1.6, 2, 3, 0], null, null, [35, 81, 1]],
    [[1.663, 1, 0, -2.1]], [[1.81, -2, -1, .7]], [[1.94, 0, 0, 0]], [[2, 0, 0, 0]],
  ] : [
    // 伏身蓄力后再蹬地。命中保留 0.10 秒伸爪姿势，躯干仍缓缓下沉，铃和尾继续摆动。
    [[0, 0, 0, 0]], [[.11, 1, -1.2, -.7]], [[.23, 2, -3, -1.7]],
    [[.324, -5, -3, 2.65], [-23, -19]],
    [[.39, -10, -1, 5.75], [-34, -30], [30, -24]],
    [[.48, -9, 3, 11], [-59, -40], [19, -34], [38, 63, 10], [-23, 66, 49]],
    [[.60, -3, 9, 10.6], [-52, -29], [16, -41], [43, 65, 13], [-22, 65, 55]],
    [[.70, -3, 9, 10], [-52, -29], [16, -41], [43, 65, 13], [-22, 65, 55]],
    [[.82, 4, 6, 5], [-43, -12], [30, -17], [32, 74, 6], [-32, 66, 12]],
    [[.90, 2, 2, 1], [-33, -2], [40, -3]],
    [[.97, 1, 1, -.85]], [[1.09, -1, -.6, .4]], [[1.21, 0, 0, 0]], [[1.28, 0, 0, 0]],
  ];
  tracks.body = poses.map(row => row[0]);
  const rad = Math.PI / 180;
  const turn = ([x, y], angle) => {
    const a = angle * rad;
    return [x * Math.cos(a) + y * Math.sin(a), y * Math.cos(a) - x * Math.sin(a)];
  };
  const diff = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const direction = ([x, y]) => Math.atan2(-x, -y) / rad;
  const at = key => parts[key].slice(1, 3);
  const origin = at('body');
  for (const [i, side] of ['', 'Far'].entries()) {
    const [arm, hand, leg, calf, heel] = ['arm', 'hand', 'leg', 'calf', 'heel'].map(n => n + side);
    const chain = [arm, hand, leg, calf, heel];
    for (const name of chain) tracks[name] = [];
    const humerus = diff(at(hand), at(arm));
    const thigh = diff(at(calf), at(leg)), shin = diff(at(heel), at(calf));
    const a = Math.hypot(...thigh), b = Math.hypot(...shin);
    for (const pose of poses) {
      const [time, pitch, dx, dy] = pose[0], front = pose[1 + i], rear = pose[3 + i];
      // 静止时直接使用绑定姿势，避免反三角函数的浮点误差写入循环首尾。
      if (!front && !rear && !pitch && !dx && !dy) {
        for (const name of chain) tracks[name].push([time, 0]);
        continue;
      }
      // 把刚性躯干上的关节换到世界坐标，脚掌接地期间固定肘端和跗关节。
      const world = key => {
        const [x, y] = turn(diff(at(key), origin), pitch);
        return [x + origin[0] + dx, y + origin[1] + dy];
      };
      // 肩胛随胸廓滑动。肘点由支撑爪决定，离地后由肩发力带动前臂。
      const toElbow = diff(at(hand), world(arm));
      const upper = (front ? front[0] : direction(toElbow)) - direction(humerus);
      const slide = front ? [0, 0] : turn(diff(toElbow, turn(humerus, upper)), -pitch);
      tracks[arm].push([time, upper - pitch, ...slide]);
      tracks[hand].push([time, (front?.[1] || 0) - upper]);

      // 髋、膝、跗用余弦定理反解膝角，始终选膝在前、跗在后的那一支。
      const toHock = diff(at(heel), world(leg));
      const span = Math.max(.001, Math.hypot(...toHock));
      const bend = (x, y) => Math.acos(Math.max(-1, Math.min(1, (span * span + x * x - y * y) / (2 * span * x)))) / rad;
      const thighTurn = (rear ? rear[0] : direction(toHock) - bend(a, b)) - direction(thigh);
      const calfTurn = (rear ? rear[1] : direction(toHock) + bend(b, a)) - direction(shin);
      tracks[leg].push([time, thighTurn - pitch]);
      tracks[calf].push([time, calfTurn - thighTurn]);
      tracks[heel].push([time, (rear?.[2] || 0) - calfTurn]);
    }
  }
}

/** @returns {object} 狐火，低伏、摇铃、扬爪送火、压爪收势。铃与披帛在躯干制动后继续摆动。 */
function inariBow() {
  const tracks = {
    neck: [[0, 0], [.23, 4, -1, -1], [.4, -5, 1, 2], [.60, 3, 1, 1], [.85, 4, 0, -2], [1.28, 0]],
    head: [[0, -1], [.25, 4], [.425, -7], [.532, 7], [.60, -8], [.785, -10], [.915, 2], [1.13, -9], [1.28, -1]],
    bell: [[0, 0], [.20, -33], [.38, 39], [.585, -36], [.795, 28], [.995, -17], [1.16, 7], [1.28, 0]],
    ribbon: [[0, 0], [.286, -17], [.53, 12], [.73, 16], [.915, -14], [1.11, 5], [1.28, 0]],
    spark: [[0, -40, 0, 0, .18, 0], [.18, -40, 3, -2, .46, 0], [.31, 0, 14, -5, 1],
      [.425, 34, 25, 0, 1.25], [.51, 56, 32, 6, .55, 0], [1.28, -40, 0, 0, .18, 0]],
  };
  return tracks;
}

/** @returns {object} 九尾流火，先屈身压低重心，九尾随蹬伸展开，悬停唤灵，扑出后前后足错拍落地。 */
function inariPounce() {
  const tracks = {
    neck: [[0, -4], [.22, -8, 0, 3], [.41, 8, -2, -2], [.78, -10, 0, 4],
      [1.09, 2, 1, 2], [1.31, 7, 1, 0], [1.59, 8, 0, -2], [1.81, -10], [2, -4]],
    head: [[0, 0], [.21, -6], [.417, 6], [.605, -2], [.8, 12], [1.05, -5], [1.173, 5],
      [1.31, -6], [1.4, -9], [1.625, 2], [1.838, 6], [2, 0]],
    ribbon: [[0, -2], [.28, -17], [.48, 18], [.738, -14], [1.04, 16], [1.18, 8],
      [1.31, 12], [1.477, 21], [1.635, -11], [1.845, 12], [2, -2]],
    bell: [[0, 0], [.185, 24], [.37, -32], [.58, 35], [.873, -22], [1.08, 20],
      [1.213, 35], [1.31, 12], [1.48, -40], [1.68, 30], [1.87, -18], [2, 0]],
    spark: [[0, 0, 0, 0, .2, 0], [.28, 0, 0, 0, .2, 0], [.52, -12, 21, -3, .91],
      [.69, 26, 34, 4, 1.35], [.78, 48, 48, 8, .34, 0], [2, 0, 0, 0, .2, 0]],
    // 狐灵单独挂在场地根骨，头部离开召唤者后不受转身和落地影响。
    guardian: [[0, -12, -42, -23, .4, 0], [.732, -12, -42, -23, .4, 0],
      [.943, -4, 80, -2, .87, .96], [1.087, 1, 92, -3, 1.02], [1.176, 1, 92, -3, 1.02],
      [1.31, 16, 130, -21, 1.02], [1.41, 17, 151, -35, .9, .57],
      [1.55, 18, 167, -53, .59, 0], [2, -12, -42, -23, .4, 0]],
  };
  return tracks;
}
if (typeof module !== 'undefined') module.exports = inariMotion;
