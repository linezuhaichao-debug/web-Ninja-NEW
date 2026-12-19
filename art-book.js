'use strict';
// The book samples the actual rig and paint, so layout and colour changes
// can be judged in the same proof as the game.
const clamp01 = (v) => Math.max(0, Math.min(1, v));
for (const node of document.querySelectorAll('header span:first-child'))
  node.insertAdjacentHTML('afterbegin', panels.crest);
const chips = document.querySelector('#chips');
const colorNames = {
  ink: '墨黑', night: '夜蓝', slate: '石板蓝', mist: '雾蓝',
  paper: '纸白', wine: '酒红', red: '朱红', gold: '金黄',
  jade: '翠绿', sky: '天蓝', violet: '藤紫', amber: '琥珀橙',
};
for (const [name, hex] of Object.entries(pigment)) {
  const dark = ['ink', 'night', 'slate', 'wine'].includes(name);
  chips.insertAdjacentHTML(
    'beforeend',
    `<div style="--swatch:${hex};color:${dark ? pigment.paper : pigment.ink}"><strong>${colorNames[name]}</strong><code>${hex}</code></div>`,
  );
}
document.querySelector('.icons').innerHTML = [0, 1, 2, 3, 8, 9, 10]
  .map((id) => panels.badge(id))
  .join('');
const sheet = new Image();
sheet.src = 'assets/duel.png';
const plates = ['grove', 'heroes', 'faces', 'badges'].map((name) => {
  const img = new Image();
  img.src = 'assets/' + name + '.png';
  return img.decode();
});
const readyForPrint = Promise.all([
  sheet.decode(), lotusEdge.image.decode(), lotusInk.image.decode(), emberRain.image.decode(), document.fonts.ready, ...plates,
]).then(() => {
  function pen(canvas) {
    const ctx = canvas.getContext('2d');
    ctx.scale(2, 2);
    ctx.lineJoin = 'round';
    return ctx;
  }
  function pose(ctx, id, x, y, size, time) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, Math.abs(size));
    const { edge } = createPuppet(id, sheet)(ctx, time ? 'attack' : 'idle', time ? time / 0.66 : 0);
    ctx.restore();
    // 返回战场同款握柄坐标，手册上的刀光也从当帧刀尖发出。
    return { x: x + edge.x * size, y: y + edge.y * Math.abs(size), c: edge.c, s: edge.s };
  }
  const silhouettes = pen(document.querySelector('#shapes'));
  [0, 1, 2].forEach((id, i) => pose(silhouettes, id, 78 + i * 150, 92, 0.69));
  silhouettes.globalCompositeOperation = 'source-in';
  silhouettes.fillStyle = pigment.ink;
  silhouettes.fillRect(0, 0, 450, 101);

  const stage = pen(document.querySelector('#fight'));
  const fx = inkEffects(stage);
  for (const [id, x, y, size] of [
    [1, 65, 246, 0.72],
    [12, 278, 246, -0.7],
    [2, 117, 292, 0.79],
    [0, 69, 338, 0.86],
    [12, 293, 338, -0.8],
  ]) {
    fx.oval(x, y, 29, 5, pigment.ink);
    if (x === 293) {
      stage.save();
      stage.translate(x, y);
      stage.scale(1, 0.23);
      fx.ring(0, 0, 39, pigment.ink, 10);
      fx.ring(0, 0, 39, pigment.red, 6, -1, 4.3);
      stage.restore();
    }
    pose(stage, id, x, y, size);
  }
  for (const canvas of document.querySelectorAll('[data-frame]')) {
    const ctx = pen(canvas);
    const t = Number(canvas.dataset.frame);
    const brush = inkEffects(ctx);
    const atHit = t === 0.29;
    ctx.fillStyle = atHit ? pigment.gold : pigment.mist;
    ctx.fillRect(0, 0, 330, 150);
    brush.oval(atHit ? 151 : 131, 134, 69, 6, pigment.ink);
    if (atHit) brush.rays(210, 65, 105, 0.53, inkPalette[0], 16);
    const size = 0.9; // 让最高的一缕刀焰留在分解图的上缘以内。
    const hand = pose(ctx, 0, atHit ? 146 : 130, 134, size, t);
    if (atHit) {
      brush.shape(
        [
          [175, 82],
          [207, 61],
          [187, 28],
          [223, 49],
          [237, 6],
          [245, 47],
          [306, 15],
          [257, 61],
          [293, 93],
          [244, 79],
          [227, 120],
          [219, 86],
        ],
        pigment.paper,
      );
      brush.meleeSweep({ u: { id: 0 }, x: 146, y: 134, size, hand, t: t / 0.66 }, 0, false);
    }
  }
});
