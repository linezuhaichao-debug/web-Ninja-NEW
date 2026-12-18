'use strict';
/**
 * 将兽形动作烘焙成独立 Spine 旋转、平移、缩放关键帧。角度逆时针为正。
 * @param {number} id 7 炎虎、8 白焰、9 霜狼、10 青岚、11 金羽
 * @param {object} rig 已挂好图的骨架
 * @returns {void} 写入动画与单次命中事件
 */
function spiritMoves(id, rig) {
  const fox = id === 8,
    wolf = id === 9,
    dragon = id === 10,
    bird = id === 11;
  const pawNames = ['nearFore', 'farFore', 'nearHind', 'farHind'];
  const beats = { attack: 0.29, skill: 0.38, awaken: 1.31 };
  const clocks = {
    idle: [0, 0.32, 0.64, 0.96, 1.28, 1.6, 1.92, 2.24, 2.56],
    walk: [0, 0.12, 0.24, 0.36, 0.48, 0.6, 0.72, 0.84, 0.96],
    run: [0, 0.065, 0.13, 0.195, 0.26, 0.325, 0.39, 0.455, 0.52],
    hurt: [0, 0.07, 0.16, 0.28],
    down: [0, 0.14, 0.34, 0.53, 0.75],
    attack: [0, 0.1, 0.2, 0.26, 0.29, 0.35, 0.49, 0.66],
    skill: [0, 0.1, 0.22, 0.31, 0.38, 0.46, 0.59, 0.82],
    awaken: [0, 0.18, 0.36, 0.56, 0.76, 0.93, 1.07, 1.19, 1.31, 1.39, 1.54, 1.78, 2],
  };
  for (const [name, times] of Object.entries(clocks)) {
    const bones = {};
    const hit = beats[name],
      big = name === 'awaken',
      skill = name === 'skill';
    const run = name === 'run',
      move = run || name === 'walk',
      dead = name === 'down';
    const anim = (rig.animations[name] = { bones });
    if (hit) anim.events = [{ time: hit, name: 'hit' }];
    times.forEach((time, i) => {
      const u = time / times.at(-1),
        phase = 2 * Math.PI * u;
      const wave = Math.sin(phase);
      const fall = dead ? [0, 0, 0.56, 1, 0.97][i] : 0;
      const hurt = name === 'hurt' ? [0, 1, 0.35, 0][i] : dead ? [0, 1, 0.45, 0, 0][i] : 0;
      // 压缩、跃起、命中和回弹分别采样。觉醒独有腾空段，普通技直接由蓄力进入击发。
      const wind = big
        ? [0, 0.4, 1, 1, 0.4, 0, 0, 0, 0, 0, 0, 0, 0][i]
        : hit
          ? [0, 0.82, 1, 0.1, 0, 0, 0, 0][i]
          : 0;
      const rise = big ? [0, 0, 0, 0, 0.45, 1, 1, 0.65, 0, 0, 0, 0, 0][i] : 0;
      const punch = big
        ? [0, 0, 0, 0, 0, 0, 0.15, 0.63, 1, 0.95, 0.62, 0.08, 0][i]
        : hit
          ? [0, 0, 0, 0.62, 1, 0.72, 0.26, 0][i]
          : 0;
      const impact = big
        ? [0, 0, 0, 0, 0, 0, 0, 0, 1, 0.8, 0.35, 0, 0][i]
        : hit
          ? [0, 0, 0, 0, 1, 0.72, 0, 0][i]
          : 0;
      const live = hit || dead || name === 'hurt' ? 0 : wave;
      const tilt = move ? (run ? -9 : -3) : 0;
      /** @param {string} joint 骨名 @param {number} angle 相对绑定姿势的转角 */
      function turn(joint, angle) {
        const track = (bones[joint] ??= {});
        (track.rotate ??= []).push({ time, angle });
      }
      function shift(joint, x, y) {
        const track = (bones[joint] ??= {});
        (track.translate ??= []).push({ time, x, y });
      }
      function grow(joint, size) {
        const track = (bones[joint] ??= {});
        (track.scale ??= []).push({ time, x: size, y: size });
      }
      if (dragon) {
        // 以各节的目标世界角计算局部弯曲，使抬头喷雨时尾端仍能滞后回卷。
        const coil = [4, 27, 67, 126, 163, 135, 66, 2, -36];
        const reach = [-12, -8, 0, 12, 28, 56, 97, 143, 181];
        const extend = (run ? 0.58 : 0) + (big ? punch : skill ? 0.21 * punch : 0.11 * punch);
        shift(
          'core',
          -12 * wind + 25 * extend - 8 * hurt,
          5 * live - 5 * wind + 18 * rise + 12 * punch - 43 * fall + (move ? 24 : 0),
        );
        let previous = 0;
        coil.forEach((angle, k) => {
          const target =
            angle +
            (reach[k] - angle) * extend +
            (k < 2 ? 28 : -12) * wind +
            (move ? 17 : 6) * Math.sin(phase - k * 0.68) * (1 - fall) +
            rise * (k < 3 ? 18 : -15) -
            fall * angle * 0.86;
          turn('link' + k, target - previous - (k === 0 ? 12 : 0));
          previous = target;
        });
        turn('tail', -9 + live * 12 + 22 * wind + 49 * extend + 38 * fall);
        turn(
          'head',
          8 + 6 * live + 29 * wind + 21 * rise - (skill ? 35 : 16) * punch + 24 * hurt - 26 * fall,
        );
        turn('nearClaw', -12 * live - 26 * wind + (big ? 14 : -21) * punch - 22);
        turn('farClaw', 8 * live - 39 * rise + 26 * punch);
      } else if (bird) {
        const flap = (run ? 54 : move ? 43 : 27) * live;
        const dive = big ? 38 : skill ? 8 : 21;
        shift(
          'core',
          -8 * wind + 17 * punch - 8 * hurt,
          live * 6 - 6 * wind + 25 * rise - 27 * fall + (skill ? 16 : -9) * punch,
        );
        turn('core', tilt + 20 * wind - dive * punch + 15 * hurt - 18 * fall);
        turn('head', -6 - 12 * wind + 14 * punch + 10 * hurt - 30 * fall);
        turn('tail', live * 14 + 20 * wind - 29 * rise - 6 * punch - 26 * fall);
        turn('nearWing', flap - 25 * wind - 16 * rise + (skill ? 79 : big ? 52 : -8) * punch + 61 * fall);
        turn(
          'farWing',
          flap * 0.76 - 12 * wind - 44 * rise + (skill ? 97 : big ? 16 : 12) * punch + 79 * fall,
        );
        turn('nearClaw', 8 * live - 54 * wind - 31 * rise + (big ? 122 : 51) * punch + 20 * fall);
        turn('farClaw', -7 * live - 41 * wind - 44 * rise + (big ? 91 : 15) * punch - 44 * fall);
        for (const side of ['nearWing', 'farWing'])
          for (let k = 0; k < 3; k++) {
            grow(side + k, (big ? 0.55 : skill ? 0.48 : 0) * punch);
            shift(side + k, -impact * (23 + 6 * k), impact * (14 + 6 * k));
          }
      } else {
        const rear =
          (wolf
            ? big
              ? 26
              : skill
                ? -4
                : -12
            : fox
              ? big
                ? 23
                : skill
                  ? 5
                  : -12
              : big
                ? -9
                : skill
                  ? 6
                  : -4) * punch;
        const lift = rise * (fox ? 10 : 20) + (big && fox ? 14 * punch : 0);
        shift(
          'core',
          -7 * wind + (wolf ? 1 : big ? 17 : 8) * punch - 9 * hurt,
          (move ? (run ? 8 : 3) * Math.abs(wave) : 0) +
            lift -
            9 * wind -
            22 * fall +
            Math.max(0, rear) * 0.31,
        );
        turn('core', -5 * wind + rear + 8 * rise + 10 * hurt - 12 * fall);
        turn('body', live * 1.7);
        turn(
          'head',
          live * 3 -
            21 * wind +
            (wolf ? (big ? 22 : skill ? -27 : -34) : fox ? 3 : -13) * punch +
            12 * hurt -
            25 * fall,
        );
        for (let k = 0; k < (fox ? 3 : 1); k++) {
          const bloom = fox ? (k - 1) * (big ? 47 : skill ? 9 : 0) : 0;
          turn(
            'tail' + k,
            -rear +
              live * (8 + k * 3) +
              (move ? 14 * wave : 0) +
              wind * 16 -
              18 * rise +
              punch * (bloom + (fox ? -14 : 16)) +
              19 * fall,
          );
        }
        pawNames.forEach((joint, j) => {
          const fore = j < 2,
            far = j % 2;
          const stride = phase + (run ? [0, 0.88, 3.14, 4.02] : [0, 3.14, 3.75, 0.61])[j];
          const swing = move ? Math.sin(stride) : 0;
          const reach = fore ? (fox ? 17 : wolf ? -13 : big ? 56 : skill ? 38 : 22) : -34;
          turn(
            joint,
            (run ? 46 : 28) * swing +
              (fore ? -30 : 27) * wind +
              (fore ? 25 : -49) * rise +
              (reach - (far ? 13 : 0)) * punch +
              (fore ? 79 : -68) * fall,
          );
          turn(
            joint + 'Paw',
            -(run ? 39 : 27) * Math.max(0, swing) +
              (fore ? 48 : -56) * wind +
              (fore ? -54 : 27) * rise +
              (fore ? 11 : 23) * punch +
              (fore ? -19 : 76) * fall,
          );
        });
        if (!fox) {
          grow('crest', big ? rise * 0.75 + punch : 0);
          grow('strike', (big ? 1.32 : skill ? 0.75 : 0) * punch);
          shift('strike', impact * (wolf ? 30 : 42), impact * (wolf ? 10 : -12));
        }
      }
    });
  }
}
if (typeof module !== 'undefined') module.exports = spiritMoves;
