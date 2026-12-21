'use strict';
// 各音符只在实时时钟首次越过该拍时触发。依次为秒、起音 Hz、尾音 Hz、长度、音量、噪声比例。
const clanNotes = {
  1: [
    // 踏水的低音接风铃上行，扇风交汇时响起和弦，三声泛音随回流逐层消退。
    [0.045, 745, 1491, 0.27, 0.045, 0.085],
    [0.155, 558, 663, 0.31, 0.06],
    [0.68, 685, 116, 0.23, 0.056, 0.23],
    [0.753, 2640, 1318, 0.37, 0.046],
    [0.895, 318, 1920, 0.44, 0.054, 0.23],
    [1.008, 440, 659, 0.52, 0.073, 0.17],
    [1.16, 883, 996, 0.33, 0.06],
    [1.65, 880, 436, 0.39, 0.071, 0.24],
    [1.82, 1230, 1320, 0.53, 0.063, 0.17],
    [2.01, 984, 994, 0.42, 0.062],
    [2.18, 1480, 1482, 0.38, 0.037],
    [2.3, 220, 112, 0.39, 0.165, 0.27],
    [2.3, 440, 436, 0.57, 0.1],
    [2.3, 659, 664, 0.67, 0.082],
    [2.44, 881, 887, 0.52, 0.054],
    [2.57, 1317, 1322, 0.62, 0.046],
    [2.72, 1758, 1761, 0.62, 0.033],
  ],
  2: [
    [0.059, 158, 52, 0.2, 0.25, 0.68],
    [0.126, 223, 67, 0.19, 0.105, 0.82],
    [0.39, 107, 42, 0.23, 0.21, 0.52],
    // 甲片扣紧、蹬地、锤风、金铁先着地，低频跟着岩层第二次断开。
    [0.65, 915, 466, 0.14, 0.07, 0.21],
    [0.78, 163, 49, 0.22, 0.18, 0.69],
    [0.8, 104, 262, 0.31, 0.102, 0.27],
    [1.29, 578, 62, 0.25, 0.115, 0.61],
    [1.53, 851, 162, 0.13, 0.13, 0.4],
    [1.53, 145, 39, 0.2, 0.29, 0.39],
    [1.69, 391, 192, 0.11, 0.08, 0.85],
    [1.8, 111, 32, 0.54, 0.3, 0.66],
    [1.8, 193, 61, 0.28, 0.18, 0.92],
    [1.91, 161, 47, 0.36, 0.13, 0.65],
    [2.13, 298, 54, 0.21, 0.08, 0.7],
    [2.37, 366, 192, 0.12, 0.052, 0.81],
  ],
  3: [
    [0.081, 1157, 1523, 0.48, 0.046, 0.12],
    [0.293, 2089, 1190, 0.29, 0.046],
    [0.66, 1435, 561, 0.31, 0.045, 0.12],
    [1, 1190, 138, 0.19, 0.07, 0.75],
    [1.43, 1540, 154, 0.17, 0.085, 0.76],
    [1.75, 940, 1550, 0.17, 0.05],
    [2.1, 256, 48, 0.34, 0.23, 0.63],
    [2.1, 2660, 720, 0.38, 0.07, 0.33],
  ],
  4: [
    [0.027, 2954, 118, 0.155, 0.08, 0.83],
    [0.106, 91, 42, 0.21, 0.173, 0.38],
    [0.39, 174, 63, 0.15, 0.18],
    [0.52, 218, 77, 0.15, 0.18],
    [0.63, 273, 86, 0.16, 0.2],
    [0.78, 3500, 280, 0.23, 0.08, 0.8],
    [1.05, 281, 1304, 0.21, 0.09],
    [1.5, 148, 43, 0.31, 0.25, 0.93],
    [1.62, 2140, 309, 0.18, 0.07, 0.8],
    [1.66, 79, 34, 0.41, 0.18, 0.4],
  ],
  5: [
    [0.059, 659, 659, 0.56, 0.073],
    [0.263, 1319, 1320, 0.59, 0.054],
    [0.577, 990, 982, 0.34, 0.06],
    [0.84, 294, 293, 0.36, 0.07],
    [1.19, 440, 441, 0.4, 0.08],
    [1.41, 553, 555, 0.4, 0.08],
    [1.61, 659, 660, 0.44, 0.09],
    [1.77, 880, 882, 0.41, 0.085],
    [2.06, 328, 659, 0.28, 0.074],
    [2.45, 132, 38, 0.41, 0.25, 0.54],
    [2.45, 1760, 1220, 0.48, 0.075],
    [2.57, 2400, 1650, 0.23, 0.04],
  ],
};
/**
 * @param {number} id 忍者 @param {number} last,t 两次绘制时刻
 * @returns {void} 按画面触发短音，不预排未来拍子，暂停或退出时不会继续播放后续段落。
 */
function clanSound(id, last, t) {
  playBattleNotes(clanNotes[id], last, t);
}
/**
 * @param {number[][]} notes 按时间排列的合成音符，字段同上。
 * @param {number} last,t 上一帧与本帧的演出秒数
 * @returns {void} 觉醒和禁术共用音色与音量控制，不启动额外的计时器。
 */
function playBattleNotes(notes, last, t) {
  if (!audio || !s.sound || !notes) return;
  const now = audio.currentTime;
  for (const [at, from, to, duration, volume, grain = 0] of notes) {
    if (at <= last || at > t || t - at > 0.125) continue;
    const tone = audio.createOscillator(),
      amp = audio.createGain();
    tone.type = from < 250 ? 'sine' : 'triangle';
    tone.frequency.setValueAtTime(from, now);
    tone.frequency.exponentialRampToValueAtTime(to, now + duration);
    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.linearRampToValueAtTime(volume, now + 0.006);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    tone.connect(amp).connect(audio.destination);
    tone.start(now);
    tone.stop(now + duration);
    if (!grain) continue;
    const noise = audio.createBufferSource(),
      filter = audio.createBiquadFilter(),
      gain = audio.createGain();
    noise.buffer = battleNoise();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(Math.min(6800, from * 4 + 690), now);
    filter.frequency.exponentialRampToValueAtTime(to + 130, now + duration);
    gain.gain.setValueAtTime(0.51 * grain, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    noise.connect(filter).connect(gain).connect(audio.destination);
    noise.start(now);
    noise.stop(now + duration);
  }
}
