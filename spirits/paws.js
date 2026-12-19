'use strict';
/**
 * 两节前腿以肩胛滑动锁肘，三节后腿以膝关节弯折锁跗。起跳后各段改由原画师给定方向。
 * @param {object} tracks 当前招式的局部轨道，角度为顺时针正
 * @param {object} parts 绑定姿势中的肩、肘、髋、膝、跗坐标
 * @param {Array} poses 每帧依次为躯干和近前、远前、近后、远后，空值表示该脚支撑
 * @returns {void} 将世界坐标的落脚点转换为各节相对父骨的运动
 */
function solvePaws(tracks, parts, poses) {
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
if (typeof module !== 'undefined') module.exports = solvePaws;
