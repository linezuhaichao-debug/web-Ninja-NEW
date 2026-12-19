'use strict';
// 各音符只在实时时钟首次越过该拍时触发。依次为秒、起音 Hz、尾音 Hz、长度、音量、噪声比例。
const clanNotes = {
  1: [
    [0.18, 558, 663, 0.31, 0.06],
    [0.57, 883, 996, 0.33, 0.07],
    [1.26, 577, 1100, 0.33, 0.08, 0.15],
    [1.56, 990, 1400, 0.29, 0.06],
    [1.95, 436, 439, 0.47, 0.09],
    [1.95, 1317, 1322, 0.64, 0.05],
    [2.16, 881, 985, 0.45, 0.06],
  ],
  2: [
    [0.22, 107, 42, 0.23, 0.21, 0.52],
    [0.5, 114, 242, 0.28, 0.14, 0.32],
    [1.13, 486, 69, 0.3, 0.11, 0.42],
    [1.43, 118, 38, 0.15, 0.26, 0.51],
    [1.6, 97, 32, 0.51, 0.31, 0.9],
    [1.72, 126, 38, 0.37, 0.16, 0.75],
    [1.93, 208, 63, 0.25, 0.09, 0.62],
  ],
  3: [
    [0.36, 1435, 561, 0.31, 0.045, 0.12],
    [0.75, 1190, 138, 0.19, 0.07, 0.75],
    [1.17, 1540, 154, 0.17, 0.085, 0.76],
    [1.56, 940, 1550, 0.17, 0.05],
    [1.85, 256, 48, 0.34, 0.23, 0.63],
    [1.85, 2660, 720, 0.38, 0.07, 0.33],
  ],
  4: [
    [0.1, 174, 63, 0.15, 0.18],
    [0.27, 218, 77, 0.15, 0.18],
    [0.44, 273, 86, 0.16, 0.2],
    [0.61, 3500, 280, 0.23, 0.08, 0.8],
    [0.91, 281, 1304, 0.21, 0.09],
    [1.35, 148, 43, 0.31, 0.25, 0.93],
    [1.47, 2140, 309, 0.18, 0.07, 0.8],
    [1.51, 79, 34, 0.41, 0.18, 0.4],
  ],
  5: [
    [0.28, 294, 293, 0.36, 0.07],
    [0.82, 440, 441, 0.4, 0.08],
    [1.03, 553, 555, 0.4, 0.08],
    [1.25, 659, 660, 0.44, 0.09],
    [1.46, 880, 882, 0.41, 0.085],
    [1.73, 328, 659, 0.28, 0.074],
    [2.1, 132, 38, 0.41, 0.25, 0.54],
    [2.1, 1760, 1220, 0.48, 0.075],
    [2.22, 2400, 1650, 0.23, 0.04],
  ],
};
/**
 * @param {number} id 忍者 @param {number} last,t 两次绘制时刻
 * @returns {void} 按画面触发短音，不预排未来拍子，暂停或退出时不会继续播放后续段落。
 */
function clanSound(id, last, t) {
  if (!audio || !s.sound || !clanNotes[id]) return;
  const now = audio.currentTime;
  for (const [at, from, to, duration, volume, grain = 0] of clanNotes[id]) {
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
