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
/**
 * @param {number} id 图鉴编号，沿用图鉴、暂停界面的取图逻辑。
 * @param {boolean} big 是否为觉醒技。
 * @returns {string} 技名、图标和从出招起算的判定与结束时间。
 */
function moveCell(id, big) {
  const { hit, duration } = big ? awakeningTiming(id) : skillTiming(id);
  return `<td><span>${skillIcon(id, big)}${big ? finisher(id) : slotSkill(id)}
    <small>${hit.toFixed(2)} / ${duration.toFixed(2)}</small></span></td>`;
}
document.querySelector('#banner').textContent = BANNER_DURATION;
document.querySelector('#moves').innerHTML = ids.slice(0, 2).map((group, i) =>
  `<table><thead><tr><th>${i ? '通灵兽' : '忍者'}</th><th>技能</th><th>觉醒技</th></tr></thead>
  <tbody>${group.map(id => `<tr><th scope="row">${names[id]}</th>${moveCell(id, false)}${moveCell(id, true)}</tr>`).join('')}</tbody></table>`
).join('');
const sheet = new Image();
sheet.src = 'assets/duel.png';
const readyForPrint = Promise.all([
  sheet.decode(), lotusEdge.image.decode(), lotusInk.image.decode(), emberRain.image.decode(),
  document.fonts.ready, ...Array.from(document.images, img => img.decode()),
]).then(() => {
  /** @param {HTMLCanvasElement} canvas 双倍采样画布。@returns {CanvasRenderingContext2D} 按逻辑像素绘制的画笔。 */
  function pen(canvas) {
    const ctx = canvas.getContext('2d');
    ctx.scale(2, 2);
    ctx.lineJoin = 'round';
    return ctx;
  }
  /**
   * @param {CanvasRenderingContext2D} ctx 手册画笔。@param {number} id 忍者编号。
   * @param {number} x 脚底横坐标。@param {number} y 脚底纵坐标。
   * @param {number} size 骨架比例。@param {number} [time] 普攻秒数，省略时画待机。
   * @returns {object} 刀柄位置和朝向，供同帧刀光取样。
   */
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
    brush.meleeSweep({ u: { id: 0 }, x: atHit ? 146 : 130, y: 134, size, hand, t: t / 0.66 }, t - 0.29, false);
  }
});
