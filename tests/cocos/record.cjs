'use strict';
const { check, player } = require('./player.cjs');
const { seedRaid, fast } = require('./journey.cjs');
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');

/**
 * @param browser 独立发布版浏览器。@returns 无。录制实际渲染帧，使用测试时钟快进重复交战段。
 * 原始逐帧内容仅写入本地。不要将受控随机源或自动化输入带入发布包。
 */
async function record(browser) {
  const { page, start, drag, tap, wait, close } = await player(browser, 390, 844);
  const temp = fs.mkdtempSync(path.resolve('cocos/local/capture-'));
  const target = path.resolve('cocos/local/Gameplay.mp4');
  const client = await page.context().newCDPSession(page);
  const frames = [];
  client.on('Page.screencastFrame', frame => {
    const file = 'frame-' + frames.length + '.jpg';
    fs.writeFileSync(path.join(temp, file), Buffer.from(frame.data, 'base64'));
    frames.push({ file, at: frame.metadata.timestamp });
    client.send('Page.screencastFrameAck', { sessionId: frame.sessionId }).catch(() => {});
  });
  await start();
  await client.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: 390, maxHeight: 844 });
  const hold = ms => page.waitForTimeout(ms);
  await hold(900);
  await drag();
  await wait('Game/Result');
  await hold(1050);
  await tap('Game/Result/Border/Sheet/Done');
  await tap('Game/Dock/Tab4');
  await hold(700);
  await tap('Game/Stage0');
  await hold(800);
  await seedRaid(page);
  await tap('Game/Formation/Border/Sheet/Start');
  await wait('Battle/Deck/Spin');
  await tap('Battle/Hud/Speed');
  await tap('Battle/Hud/Auto');
  await hold(5000);
  for (let i = 0; i < 120; i++) {
    const [phase, wave, end] = await fast(page);
    if (end) break;
    if (phase === 'draft') {
      await hold(680);
      await tap('Battle/Draft/Pick0/Learn');
      await hold(wave === 4 ? 2900 : 700);
    }
  }
  await wait('Battle/Report/Return');
  await hold(1400);
  await tap('Battle/Report/Return');
  await hold(800);
  await client.send('Page.stopScreencast');
  await close();
  const list = frames.map(({ file, at }, i) =>
    "file '" + file + "'\nduration " + Math.max(0.016, Math.min(1.4, (frames[i + 1]?.at || at + 0.6) - at))).join('\n');
  fs.writeFileSync(path.join(temp, 'list.txt'), list);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-i', 'list.txt', '-vf', 'fps=24',
    '-c:v', 'libx264', '-crf', '21', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', target], { cwd: temp, windowsHide: true });
  console.log(frames.length, 'frames', fs.statSync(target).size, target);
}
check(record).catch(e => { console.error(e); process.exitCode = 1; });
