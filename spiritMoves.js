'use strict';
/**
 * @param {number} id 7 太鼓狸、8 稻荷狐、9 雪狛、10 蛙仙、11 镰鼬
 * @param {object} rig 已装配的战斗骨架
 * @returns {void} 写入常态关节的旋转、位移和唯一命中事件。觉醒由 boardRig 装配。
 */
function spiritMoves(id, rig) {
  // 每行动作依次为蓄力与释放角。狸槌交替，狐尾扇开，狛犬压爪，蛙仙结印，镰鼬反手切风。
  const styles = {
    7: {
      head: [6, -4],
      hand: [13, -163],
      handFar: [-4, 4],
      stick: [9, -46],
      stickFar: [13, 35],
      drum: [-3, 6],
      tail: [7, -12],
    },
    8: {
      head: [-6, 9],
      hand: [-19, 17],
      bell: [-16, 23],
      tail: [-14, 13],
      tail1: [-7, 2],
      tail2: [3, -10],
      handFar: [15, -26],
    },
    9: {
      head: [-10, 12],
      hand: [11, -4],
      orb: [-13, 29],
      tail: [9, -11],
      handFar: [8, -6],
    },
    10: {
      head: [-4, 7],
      hat: [-6, 5],
      hand: [-7, 6],
      handFar: [9, -9],
      gourd: [-6, 15],
    },
    11: {
      head: [-6, 5],
      blade: [-17, 39],
      bladeFar: [-9, 28],
      hand: [-25, 33],
      handFar: [-13, 17],
      scarf: [-9, 16],
      scroll: [8, -9],
      tail: [15, -17],
    },
  }[id];
  const n = (x) => +x.toFixed(5);
  const hit = 0.38;
  const clip = (rig.animations.skill = { bones: {}, events: [{ time: hit, name: 'hit' }] });
  // 先收后放。道具与身体分开回弹，起势和结束都落在该招的绑定姿势。
  const times = [0, hit * 0.33, hit * 0.71, hit * 0.88, hit, hit + 0.06, hit + 0.16, 0.73, 0.82];
  for (const { name } of rig.bones.slice(1)) {
    const [gather = 0, strike = 0] = styles[name] || [];
    const track = (clip.bones[name] = { rotate: [], translate: [] });
    times.forEach((time, i) => {
      const prep = [0, 0.52, 1, 0.38, 0, 0, 0, 0, 0][i];
      const snap = [0, 0, 0, 0.42, 1, 0.87, 0.4, -0.08, 0][i];
      let angle = (gather * prep + strike * snap) * 0.68,
        x = 0,
        y = 0;
      if (name === 'body') {
        x = [6, 10, 12, 3, 22][id - 7] * snap - 8 * prep;
        y = [5, 14, 4, 13, 3][id - 7] * snap - 7 * prep;
        angle = 8 * prep - (id === 10 ? 1 : 6) * snap;
      } else if (name === 'leg' || name === 'legFar') {
        angle = (name === 'legFar' ? -1 : 1) * (prep * 4 + snap * 3);
      } else if (name === 'orb') y = Math.sin(snap * Math.PI) * 4;
      track.rotate.push({ time: n(time), angle: n(angle) });
      track.translate.push({ time: n(time), x: n(x), y: n(y) });
    });
  }
}
if (typeof module !== 'undefined') module.exports = spiritMoves;
