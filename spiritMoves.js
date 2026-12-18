'use strict';
/**
 * @param {number} id 7 太鼓狸、8 稻荷狐、9 雪狛、10 蛙仙、11 镰鼬
 * @param {object} rig 已装配的战斗骨架
 * @returns {void} 写入常态关节的旋转、位移和唯一命中事件。大透视姿势由 boardRig 接管。
 */
function spiritMoves(id, rig) {
  const hits = { attack: 0.29, skill: 0.38, awaken: 1.31 };
  const durations = {
    idle: 2.56,
    walk: 0.96,
    run: 0.52,
    hurt: 0.28,
    down: 0.75,
    attack: 0.66,
    skill: 0.82,
    awaken: 2,
  };
  // 每行动作依次为蓄力与释放角。狸槌交替，狐尾扇开，狛犬压爪，蛙仙结印，镰鼬反手切风。
  const styles = {
    7: {
      head: [6, -4],
      hand: [11, -85],
      handFar: [12, -23],
      stick: [6, -108],
      stickFar: [16, 38],
      drum: [-3, 6],
      tail: [7, -12],
      spark: [9, -16],
      leaf: [-11, 13],
    },
    8: {
      head: [-6, 9],
      hand: [-19, 17],
      bell: [-16, 23],
      tail: [-14, 13],
      tail1: [-7, 2],
      tail2: [3, -10],
      ear: [-9, 6],
      earFar: [6, -3],
      cape: [-5, 12],
    },
    9: {
      head: [-10, 12],
      hand: [11, -4],
      orb: [-13, 29],
      tail: [9, -11],
      tailTip: [8, 11],
      collar: [-4, 3],
      charm: [12, -19],
      paper: [-4, 16],
    },
    10: {
      head: [-4, 7],
      hat: [-6, 5],
      seal: [0, -4],
      whisker: [-13, 18],
      tuft: [12, -17],
      hand: [-7, 6],
      handFar: [9, -9],
      gourd: [-6, 15],
      knot: [9, -17],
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
      tailTip: [6, -11],
    },
  }[id];
  const n = (x) => +x.toFixed(5);
  for (const [name, length] of Object.entries(durations)) {
    const clip = (rig.animations[name] = { bones: {} });
    const hit = hits[name],
      big = name === 'awaken',
      run = name === 'run',
      move = run || name === 'walk',
      dead = name === 'down';
    if (hit) clip.events = [{ time: hit, name: 'hit' }];
    const times = big
      ? [0, 0.22, 0.42, 0.65, 0.87, 1.09, 1.31, 1.59, 1.71, 1.84, 2]
      : hit
        ? [0, hit * 0.33, hit * 0.71, hit * 0.88, hit, hit + 0.06, hit + 0.16, length - 0.09, length]
        : Array.from({ length: 13 }, (_, i) => (length * i) / 12);
    for (const b of rig.bones.slice(1)) {
      const k = b.name;
      const foot = ['leg', 'legFar', 'back', 'rear'].includes(k);
      const side = ['legFar', 'back'].includes(k) ? -1 : 1;
      const [gather = 0, strike = 0] = styles[k] || [];
      const track = (clip.bones[k] = { rotate: [], translate: [] });
      times.forEach((time, i) => {
        const u = time / length,
          phase = u * 2 * Math.PI,
          wave = Math.sin(phase),
          beat = Math.sin(phase * 2);
        const prep = big
          ? [0, 0.4, 1, 0.91, 0.64, 0.1, 0, 0, 0, 0, 0][i]
          : hit
            ? [0, 0.52, 1, 0.38, 0, 0, 0, 0, 0][i]
            : 0;
        const snap = big
          ? [0, 0, 0, 0, 0, 0.32, 1, 0.84, 0.58, 0.12, 0][i]
          : hit
            ? [0, 0, 0, 0.42, 1, 0.87, 0.4, -0.08, 0][i]
            : 0;
        const push = name === 'attack' ? 0.62 : 1;
        const recoil = name === 'hurt' ? Math.sin(Math.PI * u) : 0;
        const fall = dead ? Math.min(1, Math.max(0, (u - 0.12) * 1.7)) : 0;
        let angle = push * (gather * prep + strike * snap) * 0.68,
          x = 0,
          y = 0;
        if (k === 'body') {
          const lunge = [6, 5, 10, 2, 18][id - 7],
            lift = [5, 11, 4, 10, 3][id - 7];
          x = push * (lunge * snap - 5 * prep) - 7 * recoil - 10 * fall;
          y = (big ? 19 : lift) * snap - 5 * prep + 6 * fall + 4 * recoil;
          angle = 5 * prep - (id === 10 ? 1 : 6) * snap + recoil * 9 + fall * (id === 10 ? 31 : 43);
          if (move) {
            y = (id === 10 ? 18 : run ? 8 : 4) * Math.abs(wave);
            angle = (run ? -9 : -3) + beat * 2;
          }
          if (name === 'idle') y = 1.2 * wave;
        } else if (foot) {
          if (move) {
            x = side * wave * (run ? 7 : 4);
            angle = side * wave * (run ? 22 : 13);
            y = Math.max(0, side * Math.cos(phase)) * (run ? 9 : 5);
          } else if (name === 'idle') y = -1.2 * wave;
          else angle = side * (prep * 4 + snap * 3) + fall * 10;
        } else {
          const delay = /tail|scarf|knot|leaf|stick|charm|ear|blade/.test(k);
          if (name === 'idle' || move) {
            const sway = delay ? wave * 0.8 + beat * 0.35 : wave;
            angle = (k === 'head' ? 2 : delay ? 5 : 1.6) * sway * (gather < 0 ? -1 : 1) * (run ? 1.65 : 1);
            if (id === 10 && k === 'seal') y = wave * 1.7;
            if (id === 7 && k === 'stickFar') angle = -beat * 6;
          }
          if (id === 7 && k === 'hand') {
            x = 4 * push * snap;
            y = -6 * push * snap;
          }
          if (k === 'seal') y += snap * 5 - prep * 2;
          if (k === 'orb') y += Math.sin(snap * Math.PI) * 4;
          if (k === 'head') angle += recoil * 9 - fall * 17;
          if (delay) angle += recoil * 9 + fall * 7;
        }
        track.rotate.push({ time: n(time), angle: n(angle) });
        track.translate.push({ time: n(time), x: n(x), y: n(y) });
      });
    }
  }
}
if (typeof module !== 'undefined') module.exports = spiritMoves;
