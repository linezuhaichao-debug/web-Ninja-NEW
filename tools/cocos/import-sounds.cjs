'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const out = path.resolve(__dirname, '../../cocos/assets/bundles/shrine/audio');
fs.mkdirSync(out, { recursive: true });

/**
 * @param notes Web 版 ui.js 使用的基频序列。@param index 交互、领取、攻击或切换。
 * @returns 无。按相同扫频和衰减包络离线合成，供微信和 Web 共用。
 */
function synth(notes, index) {
  const rate = 44100;
  const samples = new Float32Array(Math.ceil(rate * (notes.length * 0.08 + 0.3)));
  notes.forEach((hz, i) => {
    let phase = 0;
    for (let n = 0; n < rate * 0.26; n++) {
      const t = n / rate;
      phase += 2 * Math.PI * hz * Math.pow(index === 2 ? 0.3 : 1.07, Math.min(t / 0.16, 1)) / rate;
      const wave = index === 2 ? 2 / Math.PI * Math.asin(Math.sin(phase)) : Math.sin(phase);
      samples[Math.floor(rate * i * 0.08) + n] += wave * 0.06 * Math.pow(1 / 600, t / 0.25);
    }
  });
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', String(rate), '-ac', '1', '-i', '-',
    '-b:a', '80k', path.join(out, 'tone' + index + '.mp3')], { windowsHide: true, input: Buffer.from(samples.buffer) });
}
[[420], [330, 495, 660, 990], [140, 85], [680, 860]].forEach(synth);
